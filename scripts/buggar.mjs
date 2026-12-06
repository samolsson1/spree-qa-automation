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
      const post = perId.get(id) ?? { id, titel: spec.title, fil: `${spec.file}:${spec.line}`, körningar: 0, röda: [] };
      post.körningar++;
      if (test.status === 'unexpected' && sista) post.röda.push(sista);
      perId.set(id, post);
    }
  }
};
suites.forEach(gå);

// 2. De öppna issues som nattkörningen äger, per test-ID i titeln ("[API-03] …"). En hämtning för alla.
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' });
const öppna = new Map();
if (!torr) {
  gh('label', 'create', 'nattkörning', '--color', '5319e7', '--description', 'Skapad av nattkörningen', '--force');
  gh('label', 'create', 'grön-igen', '--color', '0e8a16', '--description', 'Testet är grönt igen', '--force');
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
    'number,title,labels',
  );
  for (const i of JSON.parse(lista)) {
    const id = i.title.match(/^\[([A-Z0-9]+-\d+)\]/)?.[1];
    if (id) öppna.set(id, { nummer: String(i.number), grönIgen: i.labels.some((l) => l.name === 'grön-igen') });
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

  const första = p.röda[0];
  const steg = (första.steps ?? []).map((s) => `- ${s.error ? '❌' : '✅'} ${s.title}`).join('\n') || '- (inga steg)';
  const fel = utanFärg(första.error?.message ?? 'Okänt fel')
    .split('\n')
    .slice(0, 15)
    .join('\n');
  const titel = `[${p.id}] Föll i nattkörningen: ${p.titel.replace(p.id, '').trim()}`;
  const text = `**Test:** \`${p.fil}\`
**Röd i:** ${p.röda.length} av ${p.körningar} körningar
**Körning:** ${körning} (rapporten med spår och miljöns loggar finns under Artifacts)

### Steg
${steg}

### Fel
\`\`\`
${fel}
\`\`\`

### Triage
Bugg i Spree, fel i testet, miljöproblem eller instabilt test? Avgörs av en människa innan något ändras.`;

  if (torr) {
    console.log(`--- skulle skapa eller kommentera: ${titel}\n${text}\n`);
  } else if (issue) {
    gh('issue', 'comment', issue.nummer, '--body-file', skriv(`igen-${p.id}.md`, `Föll igen.\n\n${text}`));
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
    );
    console.log(`Skapade ${url.trim()} (${p.id})`);
  }
}
