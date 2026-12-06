// Skriver en kort sammanfattning av senaste körningen i Markdown, från Playwrights JSON-rapport.
// I CI hamnar den överst på körningens sida (GITHUB_STEP_SUMMARY). Lokalt: node scripts/sammanfattning.mjs
import { existsSync, readFileSync } from 'node:fs';

const fil = 'test-results/resultat.json';
if (!existsSync(fil)) {
  console.log('Ingen testrapport hittades (testerna kördes inte).');
  process.exit(0);
}

// stats från Playwright: expected = gröna, unexpected = röda, flaky = gröna först efter omförsök.
const { stats } = JSON.parse(readFileSync(fil, 'utf8'));
const totalt = stats.expected + stats.unexpected + stats.flaky + stats.skipped;

console.log(`## Testresultat

| Gröna | Röda | Flaky | Överhoppade | Totalt | Tid |
| ----- | ---- | ----- | ----------- | ------ | --- |
| ${stats.expected} | ${stats.unexpected} | ${stats.flaky} | ${stats.skipped} | ${totalt} | ${Math.round(stats.duration / 1000)} s |

Flaky = ett test som föll första gången och gick igenom vid omförsöket. Det räknas som instabilt, inte som grönt.`);
