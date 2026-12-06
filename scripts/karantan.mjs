// Vakt för karantänen: varje test med taggen @karantän måste ha en issue och ett slutdatum som inte passerat:
//   test('API-03 …', { tag: '@karantän', annotation: { type: 'karantän', description: '#12 till 2026-12-13' } }, …)
// Ett test i karantän körs fortfarande (det syns när det blivit stabilt), men får bara stå där en begränsad tid.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const rot = join(import.meta.dirname, '..', 'tests');
const idag = new Date().toISOString().slice(0, 10);
const fel = [];
let antal = 0;

for (const fil of readdirSync(rot, { recursive: true })) {
  if (!fil.endsWith('.spec.ts')) continue;
  const kod = readFileSync(join(rot, fil), 'utf8');
  for (const träff of kod.matchAll(/'@karantän'/g)) {
    antal++;
    // Beskrivningen ska stå strax efter taggen, i samma test.
    const efter = kod.slice(träff.index, träff.index + 300);
    const m = efter.match(/description: '#(\d+) till (\d{4}-\d{2}-\d{2})'/);
    if (!m) fel.push(`${fil}: @karantän saknar description: '#<issue> till <ÅÅÅÅ-MM-DD>'`);
    else if (m[2] < idag)
      fel.push(`${fil}: karantänen för issue #${m[1]} gick ut ${m[2]}: laga testet eller ta bort det`);
  }
}

if (fel.length) {
  console.error(`Karantänen stämmer inte:\n- ${fel.join('\n- ')}`);
  process.exit(1);
}
console.log(`Karantänen stämmer: ${antal} test i karantän.`);
