// Avgör om körningen är godkänd. Röda tester fäller körningen, UTOM tester i karantän (taggen @karantän):
// de körs och syns i rapporten, men fäller inte bygget. Saknas rapporten fäller det också (då kördes inget).
import { existsSync, readFileSync } from 'node:fs';

const fil = 'test-results/resultat.json';
if (!existsSync(fil)) {
  console.error('Ingen testrapport: testerna kördes inte.');
  process.exit(1);
}

const röda = [];
const iKarantän = [];
const gå = (svit) => {
  for (const s of svit.suites ?? []) gå(s);
  for (const spec of svit.specs ?? []) {
    if (!spec.tests.some((t) => t.status === 'unexpected')) continue;
    (spec.tags.includes('karantän') ? iKarantän : röda).push(spec.title);
  }
};
JSON.parse(readFileSync(fil, 'utf8')).suites.forEach(gå);

for (const t of new Set(iKarantän)) console.log(`Röd men i karantän (fäller inte): ${t}`);
if (röda.length > 0) {
  console.error(`Röda tester:\n- ${[...new Set(röda)].join('\n- ')}`);
  process.exit(1);
}
console.log('Godkänd: inga röda tester utanför karantän.');
