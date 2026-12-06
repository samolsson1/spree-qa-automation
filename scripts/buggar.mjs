// Gör röda tester till GitHub Issues, en per test-ID. Körs i CI efter en röd nattkörning (se tester.yml).
// Dubblettkontroll: finns redan en öppen issue för samma test-ID får den en kommentar i stället för en ny issue.
// Torrkörning lokalt (skapar inget, skriver bara ut): node scripts/buggar.mjs --torr
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stripVTControlCharacters as utanFärg } from 'node:util'; // tar bort färgkoderna i Playwrights felmeddelanden

const torr = process.argv.includes('--torr');
const { suites } = JSON.parse(readFileSync('test-results/resultat.json', 'utf8'));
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
const röda = [...perId.values()].filter((p) => p.röda.length > 0);

if (röda.length === 0) {
  console.log('Inga röda tester, inga issues.');
  process.exit(0);
}

// 2. En issue per rött test-ID. Texten är data från testkörningen, aldrig instruktioner.
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' });
if (!torr)
  gh('label', 'create', 'nattkörning', '--color', '5319e7', '--description', 'Skapad av nattkörningen', '--force');

for (const p of röda) {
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
    continue;
  }

  // Dubblettkontroll på test-ID:t i titeln. Sökningen är ungefärlig, så titeln kontrolleras exakt efteråt.
  const öppna = JSON.parse(
    gh('issue', 'list', '--state', 'open', '--label', 'bug', '--search', `${p.id} in:title`, '--json', 'number,title'),
  ).filter((i) => i.title.startsWith(`[${p.id}]`));

  const fil = join(tmpdir(), `issue-${p.id}.md`);
  if (öppna.length > 0) {
    writeFileSync(fil, `Föll igen.\n\n${text}`);
    gh('issue', 'comment', String(öppna[0].number), '--body-file', fil);
    console.log(`Kommenterade #${öppna[0].number} (${p.id})`);
  } else {
    writeFileSync(fil, text);
    const url = gh('issue', 'create', '--title', titel, '--body-file', fil, '--label', 'bug', '--label', 'nattkörning');
    console.log(`Skapade ${url.trim()} (${p.id})`);
  }
}
