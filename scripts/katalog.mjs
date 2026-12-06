// Jämför testkatalogen med testerna, så att katalogen aldrig ljuger.
// Rött om: ett ✅ i katalogen saknar test, ett test saknas i katalogen, ett 📋 redan har ett test, eller ett ID finns två gånger.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const rot = join(import.meta.dirname, '..');
const ID = /^[A-Z0-9]+-\d+$/;

// 1. Katalogen: rader i tabellerna som börjar med ett ID. Statusen är sista kolumnen.
const katalog = new Map();
const fel = [];
for (const rad of readFileSync(join(rot, 'docs/testkatalog.md'), 'utf8').split('\n')) {
  const celler = rad.split('|').map((c) => c.trim());
  if (!ID.test(celler[1] ?? '')) continue;
  const [id, status] = [celler[1], celler.at(-2)];
  if (katalog.has(id)) fel.push(`${id} står två gånger i katalogen`);
  katalog.set(id, status.startsWith('✅') ? 'klar' : status.startsWith('📋') ? 'planerad' : 'bortvald');
}

// 2. Testerna: ID:t först i testnamnet, till exempel test('API-01 ...').
const tester = new Map();
for (const fil of readdirSync(join(rot, 'tests'), { recursive: true })) {
  if (!fil.endsWith('.spec.ts')) continue;
  for (const [, id] of readFileSync(join(rot, 'tests', fil), 'utf8').matchAll(/\btest\(\s*['`"]([A-Z0-9]+-\d+)\s/g)) {
    if (tester.has(id)) fel.push(`${id} finns i två tester (${tester.get(id)} och ${fil})`);
    tester.set(id, fil);
  }
}

// 3. Jämför åt båda hållen.
for (const [id, status] of katalog) {
  if (status === 'klar' && !tester.has(id)) fel.push(`${id} är ✅ i katalogen men har inget test`);
  if (status !== 'klar' && tester.has(id)) fel.push(`${id} har ett test (${tester.get(id)}) men står inte som ✅`);
}
for (const [id, fil] of tester) {
  if (!katalog.has(id)) fel.push(`${id} (${fil}) saknas i katalogen`);
}

const antal = (s) => [...katalog.values()].filter((v) => v === s).length;
if (fel.length) {
  console.error(`Katalogen stämmer inte med testerna:\n- ${fel.join('\n- ')}`);
  process.exit(1);
}
console.log(
  `Katalogen stämmer: ${antal('klar')} automatiserade, ${antal('planerad')} planerade, ${antal('bortvald')} bortvalda.`,
);
