// setup.mjs: bygger hela testmiljön FRÅN NOLL i ett svep, och kontrollerar att den blev rätt.
// Kör: node setup.mjs   (fungerar från vilken mapp som helst, och likadant i Windows och Linux/CI)
// OBS: raderar miljöns data först (docker compose down -v). Admin skapas igen från .env.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const mapp = import.meta.dirname; // kör alltid i skriptets mapp, oavsett var terminalen står
const start = Date.now();
const sekunder = () => Math.round((Date.now() - start) / 1000);
const steg = (text) => console.log(`\n== ${text} (${sekunder()} s)`);

// Kör ett kommando och visa utskriften. Misslyckas det stoppar skriptet direkt (execSync kastar ett fel).
const kör = (kommando) => execSync(kommando, { cwd: mapp, stdio: 'inherit' });

// Ställ en fråga till databasen inne i containern och få tillbaka svaret som text.
const fråga = (sql) =>
  execSync(`docker compose exec -T postgres psql -U postgres -d spree_production -t -A -c "${sql}"`, {
    cwd: mapp,
    encoding: 'utf8',
  }).trim();

steg('Kontrollerar konfigurationen (compose-filen och .env)');
kör('docker compose config --quiet');

steg('Raderar den gamla miljön: containrar, nätverk och data');
kör('docker compose down -v --remove-orphans');

steg('Startar Spree (databas, mejlfångare, web) och väntar tills de är friska');
// Inte butiken än: den behöver den NYA publika nyckeln, som skapas först när Spree startat på en tom databas.
kör('docker compose up -d --wait postgres mailpit web');

steg('Lägger in demodata');
kör('npx --yes @spree/cli sample-data');

steg('Gör betalsättet Check synligt i butiken');
kör('docker compose exec -T web bin/rails runner "Spree::PaymentMethod::Check.update_all(storefront_visible: true)"');

steg('Skriver in butikens nya publika nyckel i .env (nycklarna blir nya varje gång databasen är ny)');
const nyckel = fråga(
  "select token from spree_api_keys where key_type = 'publishable' and name = 'Default' and channel_id is null and revoked_at is null limit 1;",
);
if (!nyckel.startsWith('pk_')) throw new Error('Hittade ingen Default-nyckel i Spree');
const envFil = join(mapp, '.env');
const raderUtanNyckel = readFileSync(envFil, 'utf8')
  .split(/\r?\n/)
  .filter((rad) => rad && !rad.startsWith('STOREFRONT_PUBLISHABLE_KEY='));
writeFileSync(envFil, [...raderUtanNyckel, `STOREFRONT_PUBLISHABLE_KEY=${nyckel}`, ''].join('\n')); // nyckeln skrivs aldrig ut

steg('Bygger och startar butiken (produktionsläge) med den nya nyckeln');
kör('docker compose build storefront');
kör('docker compose up -d --wait storefront');

steg('Kontrollerar resultatet (lita aldrig på att det gick, bevisa det)');
const svar = await fetch('http://localhost:4000/up');
const fakta = {
  up: svar.status,
  produkter: Number(fråga('select count(*) from spree_products;')),
  admin: Number(fråga('select count(*) from spree_admin_users;')),
  check: fråga(
    "select storefront_visible from spree_payment_methods where type = 'Spree::PaymentMethod::Check' and deleted_at is null;",
  ),
  valuta: fråga('select default_currency from spree_stores;'),
};

// Butiken: sidan svarar, och en PRODUKTBILD laddar på riktigt genom butikens bildfunktion.
// (Den kontrollen hade fångat att bildfilerna saknades, i stället för att vi såg grå rutor.)
const butik = await fetch('http://localhost:3001/us/en/products?q=kettle');
fakta.butik = butik.status;
const bildlänk = (await butik.text()).match(/\/_next\/image\?url=([^&"\\]*rails[^&"\\]*)/)?.[1];
if (bildlänk) {
  const bild = await fetch(`http://localhost:3001/_next/image?url=${bildlänk}&w=384&q=75`);
  fakta.bild = bild.ok && (bild.headers.get('content-type') ?? '').startsWith('image/');
} else {
  fakta.bild = false;
}

const fel = [];
if (fakta.up !== 200) fel.push(`/up svarade ${fakta.up}, inte 200`);
if (fakta.produkter < 1) fel.push('inga produkter');
if (fakta.admin !== 1) fel.push(`${fakta.admin} admin-konton, väntade 1`);
if (fakta.check !== 't') fel.push('Check är inte synligt i butiken');
if (fakta.valuta !== 'USD') fel.push(`butikens valuta är ${fakta.valuta}, inte USD`);
if (fakta.butik !== 200) fel.push(`butiken svarade ${fakta.butik}, inte 200`);
if (!fakta.bild) fel.push('en produktbild laddade inte genom butiken');

if (fel.length) {
  console.error(`\nMISSLYCKADES efter ${sekunder()} s: ${fel.join('; ')}`);
  process.exit(1);
}
console.log(
  `\nKLART på ${sekunder()} s: ${fakta.produkter} produkter, 1 admin, Check synligt, valuta USD, /up 200, butik 200, bilder laddar.` +
    '\nButik: http://localhost:3001/us/en   Admin: http://localhost:4000/dashboard   Mejl: http://localhost:8026',
);
