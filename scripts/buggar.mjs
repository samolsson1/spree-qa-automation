// Håller GitHub Issues i takt med nattkörningen (se tester.yml), en issue per test-ID:
//  - rött test utan öppen issue: ny issue (etiketterna bug och nattkörning)
//  - rött test med öppen issue: kommentar "Föll igen" (dubblettkontroll), och etiketten grön-igen tas bort
//  - grönt test med öppen issue: kommentar och etiketten grön-igen, EN gång. Issuen stängs inte: det beslutar en människa.
// Torrkörning lokalt (ändrar inget, skriver bara ut): node scripts/buggar.mjs --torr
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stripVTControlCharacters as utanFärg } from 'node:util'; // tar bort färgkoderna i Playwrights felmeddelanden

const torr = process.argv.includes('--torr');
const resultat = 'test-results/resultat.json';
if (!existsSync(resultat)) {
  console.log('Ingen testrapport (testerna kördes inte), inget att göra.');
  process.exit(0);
}
const { suites } = JSON.parse(readFileSync(resultat, 'utf8'));
const körning = process.env.GITHUB_RUN_ID
  ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
  : '(lokal körning)';

// 1. Samla varje test-ID: hur många körningar, hur många röda, och det första felet.
const perId = new Map();
const gå = (svit) => {
  for (const s of svit.suites ?? []) gå(s);
  for (const spec of svit.specs ?? []) {
    const id = spec.title.match(/^[A-Z0-9]+-\d+/)?.[0];
    if (!id) continue;
    for (const test of spec.tests) {
      const sista = test.results.at(-1); // sista försöket räknas (ett omförsök som blev grönt = flaky, inte rött)
      const post = perId.get(id) ?? {
        id,
        titel: spec.title.replace(id, '').trim(),
        fil: spec.file.replaceAll('\\', '/'),
        rad: spec.line,
        projekt: test.projectName,
        körningar: 0,
        röda: [],
      };
      post.körningar++;
      if (test.status === 'unexpected' && sista) post.röda.push(sista);
      perId.set(id, post);
    }
  }
};
suites.forEach(gå);

// Fakta om miljön och katalogen, så att buggrapporten går att förstå utan att öppna repot.
const sha = process.env.GITHUB_SHA ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const repo = process.env.GITHUB_REPOSITORY ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}` : '';
const spree = readFileSync('docker/docker-compose.yml', 'utf8').match(/ghcr\.io\/spree\/spree:([\w.]+)/)?.[1] ?? '?';
const katalog = readFileSync('docs/testkatalog.md', 'utf8');
const riskFör = (id) => {
  const celler = katalog
    .split('\n')
    .find((r) => r.startsWith(`| ${id} `))
    ?.split('|')
    .map((c) => c.trim());
  return celler ? `${celler[3]} (${celler[4]})` : 'saknas i katalogen';
};

// Buggrapporten, i den ordning en utvecklare läser: vad, hur illa, hur man återskapar, bevis, beslut.
function buggrapport(p) {
  const första = p.röda[0];
  const fel = utanFärg(första.error?.message ?? 'Okänt fel');
  // Playwright skriver "Expected: …" och "Received: …" (eller ett "Error: …" när ett element saknas).
  const förväntat = fel.match(/^Expected[^:]*:\s*(.+)$/m)?.[1] ?? '(se felet nedan)';
  const faktiskt =
    fel.match(/^Received[^:]*:\s*(.+)$/m)?.[1] ?? fel.match(/^Error: (?!expect)(.+)$/m)?.[1] ?? '(se felet nedan)';
  const lokator = fel.match(/^Locator:\s*(.+)$/m)?.[1];
  const steg = (första.steps ?? []).filter((s) => s.category === 'test.step' || !s.category);
  const andel = p.röda.length === p.körningar ? 'alla körningar: troligen ihållande' : 'inte alla: kan vara instabilt';
  const kod = repo ? `${repo}/blob/${sha}/tests/${p.fil}#L${p.rad}` : `tests/${p.fil}:${p.rad}`;
  const commit = repo ? `[\`${sha.slice(0, 7)}\`](${repo}/commit/${sha})` : `\`${sha.slice(0, 7)}\``;

  return `## Sammanfattning
Testet **${p.id}** föll: *${p.titel}*.

| | |
| --- | --- |
| **Förväntat** | \`${förväntat}\` |
| **Faktiskt** | \`${faktiskt}\` |${lokator ? `\n| **Element** | \`${lokator}\` |` : ''}
| **Röd i** | ${p.röda.length} av ${p.körningar} körningar (${andel}) |
| **Risk enligt katalogen** | ${riskFör(p.id)} |
| **Lager** | ${p.projekt} |

## Återskapa
\`\`\`bash
npm run env:setup
npx playwright test --project=${p.projekt} -g "${p.id}"
\`\`\`
${steg.length ? `\n## Steg i testet\n${steg.map((s) => `- ${s.error ? '❌' : '✅'} ${s.title}`).join('\n')}\n` : ''}
## Bevis
- **Testkoden:** ${kod}
- **Körningen:** ${körning}. Under Artifacts: rapporten med spår (\`playwright-rapport\`) och miljöns loggar (\`miljo-loggar\`)
- **Miljö:** commit ${commit}, Spree ${spree}, Chromium

<details><summary>Hela felet</summary>

\`\`\`
${fel.split('\n').slice(0, 25).join('\n')}
\`\`\`
</details>

## Triage (fylls i av en människa)
- [ ] Bugg i Spree: beskriv påverkan och sätt allvarlighetsgrad
- [ ] Fel i testet: rätta testet
- [ ] Miljöproblem: rätta miljön
- [ ] Instabilt test: karantän med \`@karantän\` (issue och slutdatum)`;
}

// 2. De öppna issues som nattkörningen äger, per test-ID i titeln ("[API-03] …"). En hämtning för alla.
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' });
const öppna = new Map();
if (!torr) {
  gh('label', 'create', 'nattkörning', '--color', '5319e7', '--description', 'Skapad av nattkörningen', '--force');
  gh('label', 'create', 'grön-igen', '--color', '0e8a16', '--description', 'Testet är grönt igen', '--force');
  // En etikett per lager (Playwright-projekt), så att issues kan filtreras på område: api, admin, butik.
  for (const lager of new Set([...perId.values()].map((p) => p.projekt))) {
    gh('label', 'create', `lager:${lager}`, '--color', 'c5def5', '--description', `Testlagret ${lager}`, '--force');
  }
  const lista = gh(
    'issue',
    'list',
    '--state',
    'open',
    '--label',
    'nattkörning',
    '--limit',
    '200',
    '--json',
    'number,title,labels,createdAt',
  );
  for (const i of JSON.parse(lista)) {
    const id = i.title.match(/^\[([A-Z0-9]+-\d+)\]/)?.[1];
    if (!id) continue;
    const grönIgen = i.labels.some((l) => l.name === 'grön-igen');
    öppna.set(id, { nummer: String(i.number), grönIgen, sedan: i.createdAt.slice(0, 10) });
  }
}
const skriv = (namn, text) => {
  const fil = join(tmpdir(), namn);
  writeFileSync(fil, text);
  return fil;
};

// 3. Gå igenom varje test-ID. Texten i issues är data från testkörningen, aldrig instruktioner.
for (const p of perId.values()) {
  const issue = öppna.get(p.id);

  if (p.röda.length === 0) {
    // Grönt i alla körningar. Har testet en öppen issue som inte redan är märkt: säg till en gång.
    if (!issue || issue.grönIgen) continue;
    const text = `Grönt igen i alla ${p.körningar} körningar: ${körning}\n\nStäng issuen om felet är åtgärdat, annars kan testet vara instabilt.`;
    gh('issue', 'comment', issue.nummer, '--body-file', skriv(`gron-${p.id}.md`, text));
    gh('issue', 'edit', issue.nummer, '--add-label', 'grön-igen');
    console.log(`Grönt igen: #${issue.nummer} (${p.id})`);
    continue;
  }

  const titel = `[${p.id}] ${p.titel}`;
  const text = buggrapport(p);

  if (torr) {
    console.log(`--- skulle skapa eller kommentera: ${titel}\n${text}\n`);
  } else if (issue) {
    gh(
      'issue',
      'comment',
      issue.nummer,
      '--body-file',
      skriv(`igen-${p.id}.md`, `**Föll igen.** Öppen sedan ${issue.sedan}.\n\n${text}`),
    );
    if (issue.grönIgen) gh('issue', 'edit', issue.nummer, '--remove-label', 'grön-igen');
    console.log(`Föll igen: #${issue.nummer} (${p.id})`);
  } else {
    const url = gh(
      'issue',
      'create',
      '--title',
      titel,
      '--body-file',
      skriv(`ny-${p.id}.md`, text),
      '--label',
      'bug',
      '--label',
      'nattkörning',
      '--label',
      `lager:${p.projekt}`,
    );
    console.log(`Skapade ${url.trim()} (${p.id})`);
  }
}
