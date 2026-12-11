import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { numbers, terms } from '../plugins/drft/skills/drft/scripts/lib/text.mjs';
import { assignIds, parseResume, render } from '../plugins/drft/skills/drft/scripts/lib/resume.mjs';
import { fileStem, findBrowser, layout, pageFor, toHtml, toPdf } from '../plugins/drft/skills/drft/scripts/lib/export.mjs';
import { checkEdit, checkStuffing, lintResume } from '../plugins/drft/skills/drft/scripts/lib/tells.mjs';
import { measureVoice } from '../plugins/drft/skills/drft/scripts/lib/voice.mjs';
import { parseEdits, parsePlan, setEditStatus } from '../plugins/drft/skills/drft/scripts/lib/workspace.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cli = path.join(root, 'plugins/drft/skills/drft/scripts/drft.mjs');
// Tests never launch a browser; the PDF path has its own test below.
process.env.DRFT_NO_PDF = '1';
const example = fs.readFileSync(path.join(root, 'examples/alex-morgan.md'), 'utf8');

function ctx(facts = '', job = '', keywords = []) {
  const resume = parseResume(assignIds(example).text);
  return {
    resume,
    voice: measureVoice(resume),
    resumeText: resume.lines.map((l) => l.text).join('\n'),
    facts,
    job,
    keywords,
  };
}
const tells = (findings) => findings.map((f) => f.tell);
const edit = (target, before, after) => ({ id: 'e1', target, before, after, hide: false, status: 'proposed' });

test('numbers keep their unit, so 40% never matches 40 pipelines', () => {
  assert.deepEqual([...numbers('40 pipelines for six teams')].sort(), ['40', '6']);
  assert.ok(numbers('up 40%').has('40%'));
  assert.ok(numbers('up 40 percent').has('40%'));
  assert.ok(numbers('400M events').has('400m'));
  assert.ok(numbers('400 million events').has('400m'));
  assert.ok(numbers('saved $2.4M').has('$2.4m'));
  assert.ok(numbers('1,200 users').has('1200'));
  assert.ok(!numbers('up 40%').has('40'));
});

test('terms find tools and names, not ordinary words or units', () => {
  const found = [...terms('Built ETL on Kubernetes with Node.js and C++ serving 400M events').values()];
  assert.deepEqual(found.sort(), ['C++', 'ETL', 'Kubernetes', 'Node.js']);
  assert.equal(terms('Built data pipelines.').size, 0);
});

test('ids are assigned once, kept, and never put on headings or the header', () => {
  const { text, added } = assignIds(example);
  assert.equal(added, 7);
  const again = assignIds(text);
  assert.equal(again.added, 0);
  assert.equal(again.text, text);
  const resume = parseResume(text);
  assert.ok(resume.lines.filter((l) => l.kind !== 'bullet' && l.kind !== 'para').every((l) => !l.id));
});

test('locked roles are locked', () => {
  const c = ctx();
  const locked = [...c.resume.byId.values()].find((l) => l.text.startsWith('Led a team of four'));
  assert.ok(locked.locked);
  assert.deepEqual(tells(checkEdit(edit(locked.id, locked.text, 'Led a team of four.'), c)), ['locked-line']);
});

test('an edit using only confirmed facts passes', () => {
  const c = ctx('- f1: Built about 40 data pipelines, used by six product teams.');
  const line = [...c.resume.byId.values()].find((l) => l.text === 'Built data pipelines for product teams.');
  assert.deepEqual(checkEdit(edit(line.id, line.text, 'Built 40 data pipelines used by six product teams.'), c), []);
});

test('phantom metric: a number nobody gave it is blocked, and the job description is named', () => {
  const c = ctx('- f1: Built about 40 data pipelines.', 'Improve data quality by 40% a year.');
  const line = [...c.resume.byId.values()].find((l) => l.text.startsWith('Worked with stakeholders'));
  const findings = checkEdit(edit(line.id, line.text, 'Worked with stakeholders to improve data quality by 40%.'), c);
  assert.deepEqual(tells(findings), ['phantom-metric']);
  assert.ok(findings[0].block);
  assert.match(findings[0].message, /job description/);
});

test('borrowed claim, title creep and silent deletion are blocked', () => {
  const c = ctx('', 'Kubernetes required.', ['Kubernetes']);
  const line = [...c.resume.byId.values()].find((l) => l.text.startsWith('Built batch ETL'));
  const found = tells(checkEdit(edit(line.id, line.text, 'Led batch ETL on Kubernetes for product teams.'), c));
  assert.ok(found.includes('borrowed-claim'));
  assert.ok(found.includes('title-creep'));
  assert.ok(found.includes('silent-deletion')); // 400M is gone
});

test('style tells warn without blocking', () => {
  const c = ctx();
  const line = [...c.resume.byId.values()].find((l) => l.text.startsWith('Worked with stakeholders'));
  const findings = checkEdit(edit(line.id, line.text, 'I spearheaded various data quality wins — seamlessly.'), c);
  const found = tells(findings);
  for (const t of ['buzzword-soup', 'i-slip', 'vague-quantifier', 'em-dash']) assert.ok(found.includes(t), t);
  assert.ok(findings.every((f) => !f.block));
});

test('a stale edit is blocked', () => {
  const c = ctx();
  const line = [...c.resume.byId.values()][1];
  assert.deepEqual(tells(checkEdit(edit(line.id, 'Some older text.', line.text + ' Again.'), c)), ['stale-edit']);
});

test('keyword stuffing is caught across the whole version', () => {
  const built = 'Spark. Spark jobs. Spark tuning. More Spark.';
  assert.equal(checkStuffing(built, 'Spark.', ['Spark']).length, 1);
  assert.equal(checkStuffing('Spark and Spark.', 'Spark.', ['Spark']).length, 0);
});

test('lint finds slop in a resume without any AI', () => {
  const resume = parseResume(fs.readFileSync(path.join(root, 'examples/slop-resume.md'), 'utf8'));
  const results = lintResume(resume);
  const all = results.flatMap((r) => r.findings.map((f) => f.tell));
  for (const t of ['buzzword-soup', 'weak-opener', 'vague-quantifier', 'i-slip', 'em-dash', 'no-result']) assert.ok(all.includes(t), t);
  // The README shows this exact count. Change both together.
  assert.equal(all.length, 26);
  assert.equal(results.length, 6);
  assert.equal(lintResume(parseResume(example)).flatMap((r) => r.findings).filter((f) => f.tell === 'buzzword-soup').length, 0);
});

test('edits and plans parse, and status changes touch only the heading', () => {
  const text = '## e1 · b4 · proposed\nbefore: a\nafter: b\n\n## e2 · hide b1 · proposed\nwhy: space';
  const edits = parseEdits(text);
  assert.equal(edits.length, 2);
  assert.equal(edits[1].hide, true);
  assert.match(setEditStatus(text, ['e2'], 'accepted'), /## e2 · hide b1 · accepted/);
  const plan = parsePlan('## Requirements\n- [x] Pipelines — b1, b3\n- [ ] Kubernetes — gap\n## Keywords\nSpark, Kafka');
  assert.deepEqual(plan.requirements[0].ids, ['b1', 'b3']);
  assert.deepEqual(plan.keywords, ['Spark', 'Kafka']);
});

test('render hides lines for one version and drops a section left empty', () => {
  const resume = parseResume(assignIds(example).text);
  const summary = [...resume.byId.values()][0];
  const out = render(resume, { hidden: new Set([summary.id]) });
  assert.ok(!out.includes('## Summary'));
  assert.ok(!out.includes('{#'));
  assert.ok(out.includes('## Education'));
});

test('end to end: init, new, check, accept, match, track', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drft-'));
  const run = (...a) => execFileSync(process.execPath, [cli, '--dir', dir, ...a], { encoding: 'utf8' });
  run('init', path.join(root, 'examples/alex-morgan.md'));
  fs.writeFileSync(path.join(dir, 'facts.md'), '- f1: Built about 40 data pipelines, used by six product teams.\n');
  run('new', 'Ledgerline', 'Senior Data Engineer');
  const [slug] = fs.readdirSync(path.join(dir, 'applications'));
  const folder = path.join(dir, 'applications', slug);
  fs.writeFileSync(path.join(folder, 'plan.md'), '## Requirements\n- [x] Pipelines at scale — b4\n- [ ] Kubernetes — gap\n## Keywords\nSpark\n');
  fs.writeFileSync(path.join(folder, 'edits.md'), [
    '## e1 · b4 · proposed', 'before: Built data pipelines for product teams.', 'after: Built 40 data pipelines used by six product teams.', '',
    '## e2 · b3 · proposed', 'before: Worked with stakeholders to improve data quality.', 'after: Worked with stakeholders to improve data quality by 40%.',
  ].join('\n'));

  const check = spawnSync(process.execPath, [cli, '--dir', dir, 'check', slug], { encoding: 'utf8' });
  assert.equal(check.status, 1);
  assert.match(check.stdout, /Phantom metric/);

  run('accept', slug, 'all');
  const edits = fs.readFileSync(path.join(folder, 'edits.md'), 'utf8');
  assert.match(edits, /## e1 · b4 · accepted/);
  assert.match(edits, /## e2 · b3 · proposed/);

  // accept rebuilt the version to send.
  const built = fs.readFileSync(path.join(folder, 'resume.md'), 'utf8');
  assert.match(built, /Built 40 data pipelines used by six product teams\./);
  assert.doesNotMatch(built, /by 40%/);
  assert.match(fs.readFileSync(path.join(folder, 'resume.html'), 'utf8'), /<li>Built 40 data pipelines/);
  assert.match(fs.readFileSync(path.join(folder, 'resume.html'), 'utf8'), /size: letter/); // San Francisco, CA
  assert.match(fs.readFileSync(path.join(dir, 'resume.md'), 'utf8'), /Built data pipelines for product teams\. \{#b4\}/);

  // and the Word file to send, named after the person.
  const docx = fs.readFileSync(path.join(folder, 'Alex-Morgan-Resume.docx'));
  assert.equal(docx.subarray(0, 2).toString(), 'PK');
  assert.match(docx.toString('utf8'), /Built 40 data pipelines used by six product teams\./);
  assert.match(docx.toString('utf8'), /word\/numbering\.xml/);

  // export rewrites the files; fit and sync are the clearer names.
  fs.rmSync(path.join(folder, 'Alex-Morgan-Resume.docx'));
  assert.match(run('export', slug), /Ready to send/);
  assert.ok(fs.existsSync(path.join(folder, 'Alex-Morgan-Resume.docx')));
  assert.equal(JSON.parse(run('fit', slug, '--json')).coverage, 50);
  assert.match(run('sync'), /Voice re-measured/);

  const match = JSON.parse(run('match', slug, '--json'));
  assert.equal(match.coverage, 50);
  assert.equal(match.ofWhatYouHave, 100);
  assert.deepEqual(match.gaps, ['Kubernetes']);

  run('track', slug, 'applied');
  assert.match(fs.readFileSync(path.join(dir, 'applications.md'), 'utf8'), /Ledgerline \| Senior Data Engineer \| applied/);
  assert.match(run('track'), /Ledgerline/);

  // Editing the version to send by hand is caught.
  fs.appendFileSync(path.join(folder, 'resume.md'), '- Led a team of 12 engineers.\n');
  const outside = spawnSync(process.execPath, [cli, '--dir', dir, 'check', slug], { encoding: 'utf8' });
  assert.equal(outside.status, 1);
  assert.match(outside.stdout, /Edited outside DRFT/);

  // So is an AI quietly changing the base resume.
  const base = path.join(dir, 'resume.md');
  fs.writeFileSync(base, fs.readFileSync(base, 'utf8').replace('Built data pipelines for product teams.', 'Built data pipelines on Kubernetes for product teams.'));
  const imported = spawnSync(process.execPath, [cli, '--dir', dir, 'check', slug], { encoding: 'utf8' });
  assert.equal(imported.status, 1);
  assert.match(imported.stdout, /Not in your original: "Kubernetes"/);
  const refused = spawnSync(process.execPath, [cli, '--dir', dir, 'accept', slug, 'all'], { encoding: 'utf8' });
  assert.equal(refused.status, 1);
});

test('init checks the import against the original text', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drft-'));
  const original = path.join(dir, 'original.txt');
  const md = path.join(dir, 'resume.md');
  fs.writeFileSync(original, 'Alex Morgan\nEXPERIENCE\nData Engineer, Northwind, 2021 to 2024\nBuilt pipelines serving 400M events daily.\nUsed Spark and Airflow.\n');
  fs.writeFileSync(md, '# Alex Morgan\n## Experience\n### Data Engineer | Northwind | 2021 – 2024\n- Built pipelines serving 500M events daily.\n- Used Spark.\n');
  const r = spawnSync(process.execPath, [cli, '--dir', path.join(dir, 'drft'), 'init', md, '--source', original], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /"500m" is in resume.md but not in your original/);
  assert.match(r.stdout, /"400m" is in your original but not in resume.md/);
  assert.match(r.stdout, /"Airflow" is in your original but not in resume.md/);
});

test('match only fully counts citations that mention the requirement', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drft-'));
  const run = (...a) => execFileSync(process.execPath, [cli, '--dir', dir, ...a], { encoding: 'utf8' });
  run('init', path.join(root, 'examples/alex-morgan.md'));
  run('new', 'Acme', 'Engineer');
  const [slug] = fs.readdirSync(path.join(dir, 'applications'));
  fs.writeFileSync(path.join(dir, 'applications', slug, 'plan.md'), '## Requirements\n- [x] Data pipelines — b4\n- [x] Kubernetes in production — b4\n');
  const m = JSON.parse(run('match', slug, '--json'));
  assert.equal(m.coverage, 75);
  assert.ok(m.problems.some((p) => p.includes('Kubernetes in production')));
});

test('edits that invent results or borrow lowercase tools are blocked', () => {
  const resume = parseResume('## Experience\n- Built data pipelines for product teams. {#b1}\n');
  const ctx = { resume, resumeText: 'Built data pipelines for product teams.', facts: '', job: 'We use pandas and Kubernetes.', voice: { ownBuzzwords: [], p90Words: 20 }, keywords: [] };
  const tells = (after) => checkEdit({ target: 'b1', after }, ctx).map((f) => f.tell);
  assert.ok(tells('Built data pipelines in pandas for product teams.').includes('borrowed-claim'));
  assert.ok(tells('Kubernetes pipelines built for product teams.').includes('borrowed-claim'));
  assert.ok(tells('Built data pipelines for product teams that increased revenue.').includes('phantom-metric'));
  assert.ok(tells('Built data pipelines for product teams, doubling throughput.').includes('phantom-metric'));
  assert.ok(tells('Built data pipelines for product teams, significantly faster.').includes('vague-quantifier'));
  assert.deepEqual(tells('Built data pipelines used by product teams.'), []);
});

test('v0.3: move a bullet within its role, add one from facts.md, and match can cite it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drft-'));
  const run = (...a) => execFileSync(process.execPath, [cli, '--dir', dir, ...a], { encoding: 'utf8' });
  run('init', path.join(root, 'examples/alex-morgan.md'));
  fs.writeFileSync(path.join(dir, 'facts.md'), '- f1: Built about 40 data pipelines, used by six product teams.\n- f2: Cut data quality incidents by about 30% in 2023.\n');
  run('new', 'Ledgerline', 'Senior Data Engineer');
  const [slug] = fs.readdirSync(path.join(dir, 'applications'));
  const folder = path.join(dir, 'applications', slug);
  fs.writeFileSync(path.join(folder, 'plan.md'), '## Requirements\n- [x] Data quality — e3\n## Keywords\nSpark\n');
  fs.writeFileSync(path.join(folder, 'edits.md'), [
    '## e1 · move b4 · proposed', 'to: before b2', 'why: The pipelines line matches this job best, so it goes first.', '',
    '## e2 · move b4 · proposed', 'to: before b5', 'why: Wrong role.', '',
    '## e3 · add after b3 · proposed', 'after: Cut data quality incidents by about 30%.', 'why: A result you told me.', 'facts: f2', '',
    '## e4 · add after b3 · proposed', 'after: Mentored three junior engineers.', 'why: Not from facts.', '',
    '## e5 · add after b3 · proposed', 'after: Cut costs by 50% on Kubernetes.', 'facts: f2',
  ].join('\n'));

  const check = JSON.parse(spawnSync(process.execPath, [cli, '--dir', dir, 'check', slug, '--json'], { encoding: 'utf8' }).stdout);
  const by = Object.fromEntries(check.edits.map((e) => [e.id, e.findings.map((f) => f.tell)]));
  assert.deepEqual(by.e1, []);
  assert.ok(by.e2.includes('locked-line') || by.e2.includes('bad-move'));
  assert.deepEqual(by.e3, []);
  assert.deepEqual(by.e4, ['unsourced-line']);
  assert.ok(by.e5.includes('phantom-metric') && by.e5.includes('borrowed-claim'));

  run('accept', slug, 'all');
  const built = fs.readFileSync(path.join(folder, 'resume.md'), 'utf8');
  const at = (s) => built.indexOf(s);
  assert.ok(at('Built data pipelines for product teams.') < at('Built batch ETL'), 'moved line comes first');
  assert.ok(at('Cut data quality incidents by about 30%.') > at('Worked with stakeholders'), 'added line follows its anchor');
  assert.ok(at('Cut data quality incidents') < at('### Data Engineer'), 'added line stays in its role');
  assert.doesNotMatch(built, /Mentored|50%/);
  assert.match(fs.readFileSync(path.join(dir, 'resume.md'), 'utf8'), /Built batch ETL[^\n]*\n[^\n]*\n- Built data pipelines/, 'base resume order is untouched');

  const match = JSON.parse(run('match', slug, '--json'));
  assert.equal(match.coverage, 100);
  assert.deepEqual(match.problems, []);
  // Hand edits still can't sneak in next to an added line.
  const clean = spawnSync(process.execPath, [cli, '--dir', dir, 'check', slug], { encoding: 'utf8' });
  assert.doesNotMatch(clean.stdout, /Edited outside DRFT/);
});

test('v0.3: lint adds the resume checks recruiters ask for', () => {
  const text = [
    '# Sam Lee', '12 Baker Street, London · sam@example.com', '',
    '## Experience', '### Analyst | Acme | 2020 – 2024',
    '- Built a weekly sales report used by 40 managers.', '- Built the churn model that cut churn by 8%.',
    '- Cut reporting time from 2 days to 3 hours.', '- Ran 12 pricing tests.', '- Trained 5 new analysts.', '- Wrote 30 dashboards.',
  ].join('\n');
  const resume = parseResume(text);
  const found = lintResume(resume, measureVoice(resume)).flatMap((r) => r.findings.map((f) => f.tell));
  assert.ok(found.includes('street-address'));
  assert.equal(found.filter((t) => t === 'repeated-opener').length, 1);
  assert.ok(found.includes('long-role'));
  const city = parseResume('# Sam\nLondon, UK · sam@example.com\n\n## Experience\n### A | B | 2020\n- Ran 12 tests.\n');
  assert.ok(!lintResume(city, measureVoice(city)).some((r) => r.findings.some((f) => f.tell === 'street-address')));
});

test('no false positives on terms of art, I/O, or results without a number', () => {
  const md = [
    '# A', 'Leeds, UK', '', '## Experience', '### Nurse | NHS | 2020 – 2024',
    '- Deliver holistic care on a cardiac step-down unit.', '- Built a dynamic pricing calculator.',
    '- Improved I/O throughput with batched writes.', '- Managed the external audit with no material findings.',
    '- Won best use of data at HackManchester.',
  ].join('\n');
  const resume = parseResume(md);
  const found = lintResume(resume, measureVoice(resume)).flatMap((r) => r.findings.map((f) => `${r.line.text.slice(0, 12)}:${f.tell}`));
  assert.ok(!found.some((f) => /buzzword-soup|i-slip/.test(f)), found.join(', '));
  assert.ok(!found.some((f) => /^(Managed the|Won best use):no-result/.test(f)), found.join(', '));
  // Still catches the real thing.
  const slop = parseResume('## Experience\n### A | B | 2020\n- Leveraged dynamic synergies; I drove holistic impact.\n');
  const tells = lintResume(slop, measureVoice(slop)).flatMap((r) => r.findings.map((f) => f.tell));
  assert.ok(tells.includes('buzzword-soup') && tells.includes('i-slip'));
});

test('the PDF prints when a Chromium browser is installed', { skip: !findBrowser() && 'no Chrome, Edge, Chromium or Brave here' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drft-pdf-'));
  const html = path.join(dir, 'resume.html');
  fs.writeFileSync(html, toHtml('# Alex Morgan\n\n## Experience\n- Built 40 data pipelines.\n'));
  const saved = process.env.DRFT_NO_PDF;
  delete process.env.DRFT_NO_PDF;
  try {
    assert.ok(toPdf(html, path.join(dir, 'out.pdf')));
    assert.equal(fs.readFileSync(path.join(dir, 'out.pdf')).subarray(0, 5).toString(), '%PDF-');
  } finally {
    process.env.DRFT_NO_PDF = saved;
  }
});

test('file names come from the name heading', () => {
  assert.equal(fileStem('# Alex Morgan\n'), 'Alex-Morgan-Resume');
  assert.equal(fileStem('# José Núñez-Ruiz\n'), 'Jose-Nunez-Ruiz-Resume');
  assert.equal(fileStem('no heading'), 'Resume');
});

test('the layout reads a resume the way a recruiter scans it', () => {
  const md = [
    '# Sam Lee', 'Data Engineer · Payments', 'sam@example.com · linkedin.com/in/samlee · Lagos', '',
    '## Experience', '### Data Engineer | Paybank | Oct 2024 – Present', 'Remote', '- Built reconciliation across 33 providers.', '- Designed ETL/ELT: Airflow batch plus Kafka.', '',
    '## Technical Skills', 'Data engineering: Python, SQL, Spark', '- Cloud: AWS, GCP',
  ].join('\n');
  const b = layout(md);
  assert.deepEqual(b.map((x) => x.type), ['name', 'tagline', 'contact', 'section', 'entry', 'sub', 'bullet', 'bullet', 'section', 'para', 'bullet']);
  assert.deepEqual(b[2].items.map((i) => i.href), ['mailto:sam@example.com', 'https://linkedin.com/in/samlee', null]);
  assert.deepEqual(b[4], { type: 'entry', title: 'Data Engineer', org: 'Paybank', date: 'Oct 2024 – Present' });
  assert.equal(b[7].label, null); // a colon inside an experience bullet is not a label
  assert.equal(b[9].label, 'Data engineering');
  assert.equal(b[10].label, 'Cloud');
  assert.equal(pageFor(md), 'a4');
  assert.equal(pageFor('# A\nAustin, TX\n## X'), 'letter');
  assert.equal(pageFor(md, 'letter'), 'letter');
});

test('glued words from a PDF are flagged, and fixing them is not an import change', async () => {
  const { checkImport, gluedWords } = await import('../plugins/drft/skills/drft/scripts/lib/tells.mjs');
  assert.equal(gluedWords('Cloud FinOps Analyst | FreelanceNov 2025').found, 'FreelanceNov');
  assert.equal(gluedWords('WAYA Bank2019').found, 'Bank2019');
  assert.equal(gluedWords('Built QuickSight dashboards in PostgreSQL'), null);
  assert.deepEqual(checkImport('### Analyst | Freelance | Nov 2025 – Present\n- Built QuickSight dashboards.', 'Analyst | FreelanceNov 2025 – Present\nBuilt QuickSight dashboards.'), []);
  const resume = parseResume('## Experience\n### Analyst | FreelanceNov 2025\n- Built dashboards for finance.\n');
  assert.ok(lintResume(resume, null).some((r) => r.findings.some((f) => f.tell === 'glued-words')));
});

test('fit: unclear requirements are listed, not counted; facts can be cited; changes.md explains the version', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drft-'));
  const run = (...a) => execFileSync(process.execPath, [cli, '--dir', dir, ...a], { encoding: 'utf8' });
  run('init', path.join(root, 'examples/alex-morgan.md'));
  fs.writeFileSync(path.join(dir, 'facts.md'), '- f1: Built about 40 data pipelines, used by six product teams. (evidence: team wiki, 2025)\n');
  run('new', 'Ledgerline', 'Senior Data Engineer');
  const [slug] = fs.readdirSync(path.join(dir, 'applications'));
  const folder = path.join(dir, 'applications', slug);
  fs.writeFileSync(path.join(folder, 'plan.md'), '## Requirements\n- [x] Pipelines at scale — b4, f1\n- [ ] Kubernetes — gap\n- [?] Top-tier company experience — not defined\n## Keywords\nSpark\n');
  fs.writeFileSync(path.join(folder, 'edits.md'), '## e1 · b4 · proposed\nbefore: Built data pipelines for product teams.\nafter: Built 40 data pipelines used by six product teams.\nwhy: scale\nfacts: f1\n');
  assert.match(run('check', slug), /Consistent with your sources[\s\S]*not truth/);
  run('accept', slug, 'all');
  const fit = JSON.parse(run('fit', slug, '--json'));
  assert.equal(fit.clear, 2);
  assert.equal(fit.coverage, 50);
  assert.deepEqual(fit.unclear, [{ requirement: 'Top-tier company experience', note: 'not defined' }]);
  assert.equal(fit.requirements[0].status, 'Supported');
  assert.deepEqual(fit.problems, []);
  const changes = fs.readFileSync(path.join(folder, 'changes.md'), 'utf8');
  assert.match(changes, /e1 · reworded:\*\* Built 40 data pipelines/);
  assert.match(changes, /\| 40 \| e1 \| f1, backed by evidence \(team wiki, 2025\) \|/);
  assert.match(changes, /Where does "40" come from/);
  assert.match(changes, /Kubernetes\*\*, and your resume doesn't show it/);
  assert.match(changes, /Unclear: \*\*Top-tier company experience\*\*/);
});

test('0.5: headline edits, quoted citations, "or" lists, a saved copy per job, and the match score', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drft-'));
  const run = (...a) => execFileSync(process.execPath, [cli, '--dir', dir, ...a], { encoding: 'utf8' });
  run('init', path.join(root, 'examples/alex-morgan.md'));
  fs.writeFileSync(path.join(dir, 'facts.md'), '- f1: Built about 40 data pipelines, used by six product teams. (told DRFT, 2026-12-01)\n');
  run('new', 'Ledgerline', 'Senior Data Engineer');
  const [slug] = fs.readdirSync(path.join(dir, 'applications'));
  const folder = path.join(dir, 'applications', slug);
  fs.writeFileSync(path.join(folder, 'plan.md'), [
    '## Requirements',
    '- [x] Degree in Computer Science or similar — "B.Sc. Computer Science"',
    '- [x] Python, Scala or Java — b7',
    '- [~] Pipelines at scale — b4',
    '- [x] Leadership — "Head of Data at Google"',
    '- [ ] Kubernetes — gap',
    '## Keywords',
    'Spark, Kafka, Terraform',
  ].join('\n'));
  fs.writeFileSync(path.join(folder, 'edits.md'), [
    '## e1 · headline · proposed', 'after: Senior Data Engineer · Pipelines & Platforms', 'why: say the role', '',
    '## e2 · b4 · proposed', 'before: Built data pipelines for product teams.', 'after: Built 40 data pipelines used by six product teams.', 'why: scale', 'facts: f1', '',
    '## e3 · headline · rejected', 'after: Kubernetes Platform Engineer', '',
  ].join('\n'));
  const check = run('check', slug, '--json');
  assert.deepEqual(JSON.parse(check).edits[0].findings, []);
  run('accept', slug, 'e1', 'e2');
  const md = fs.readFileSync(path.join(folder, 'resume.md'), 'utf8');
  assert.match(md, /^# Alex Morgan\nSenior Data Engineer · Pipelines & Platforms\nSan Francisco/);

  // A headline can't bring in a tool the sources don't have.
  const bad = checkEdit({ id: 'e9', op: 'edit', target: 'headline', before: '', after: 'Kubernetes Platform Engineer', hide: false, status: 'proposed' }, { ...ctx(), headline: '', role: 'Senior Data Engineer' });
  assert.ok(bad.some((f) => f.block));
  const comma = checkEdit({ id: 'e9', op: 'edit', target: 'headline', before: '', after: 'Data Engineer, Pipelines', hide: false, status: 'proposed' }, { ...ctx(), headline: '', role: '' });
  assert.ok(comma.some((f) => f.block), 'a comma would print the headline as contact details');
  const titled = checkEdit({ id: 'e9', op: 'edit', target: 'headline', before: '', after: 'Data Engineer · Product Teams', hide: false, status: 'proposed' }, { ...ctx(), headline: '', role: '' });
  assert.deepEqual(titled.filter((f) => f.block), [], 'your own words in Title Case are not borrowed');

  const fit = JSON.parse(run('fit', slug, '--json'));
  assert.equal(fit.requirements[0].status, 'Supported', 'a quoted degree heading counts');
  assert.equal(fit.requirements[1].status, 'Supported', '"or" needs one of the tools, not all');
  assert.equal(fit.requirements[3].status, 'Not shown', 'a quote that is not on the page does not count');
  assert.ok(fit.problems.some((p) => /Head of Data at Google/.test(p)));
  assert.ok(fit.stale.some((p) => /e2 changed b4/.test(p)), 'a weak row whose line changed asks to be re-marked');
  const later = new Date(Date.now() + 60_000);
  fs.utimesSync(path.join(folder, 'plan.md'), later, later);
  assert.deepEqual(JSON.parse(run('fit', slug, '--json')).stale, [], 'once the plan is saved after the edits, the hint stops');
  assert.equal(fit.score.parts.length, 3);
  assert.ok(fit.score.total > 0 && fit.score.total <= 100);
  assert.match(fit.score.parts[1].detail, /2 of 3/);
  assert.ok(['strong', 'fair', 'stretch'].includes(fit.score.band));

  // Every version is saved, named for the job, and the tracker shows the score.
  const saved = path.join(dir, 'resumes', `${fit.score && fs.readFileSync(path.join(folder, 'job.md'), 'utf8').match(/created: (\S+)/)[1]} Ledgerline - Senior Data Engineer`);
  assert.ok(fs.existsSync(path.join(saved, 'changes.md')));
  assert.ok(fs.readdirSync(saved).some((f) => f.endsWith('.docx')));
  assert.match(fs.readFileSync(path.join(dir, 'applications.md'), 'utf8'), new RegExp(`\\| ${fit.score.total}/100 \\|`));

  const changes = fs.readFileSync(path.join(folder, 'changes.md'), 'utf8');
  assert.match(changes, /## Match score[\s\S]*Not an ATS result/);
  assert.match(changes, /e1 · new headline:\*\* Senior Data Engineer · Pipelines & Platforms/);
  assert.match(changes, /f1, you told DRFT on 2026-12-01/);
  assert.doesNotMatch(changes, /told DRFT \(told DRFT/);
});

test('0.5: a result copied from another line is a moved fact, and a paragraph is judged by its sentences', () => {
  const c = ctx();
  const summary = c.resume.byId.get('b1');
  const moved = checkEdit(edit('b1', summary.text, 'Data engineer with seven years building pipelines; cut warehouse query costs by 35% by partitioning the largest tables.'), c);
  assert.ok(!moved.some((f) => f.block), JSON.stringify(moved));
  const para = parseResume('## Summary\nData engineer with seven years of pipelines. Built batch ETL serving product teams across the company every single day. Cut warehouse costs by partitioning the largest tables in the warehouse for analysts. Led a team of four engineers through a platform rebuild. {#b1}\n');
  assert.ok(!lintResume(para, null).some((r) => r.findings.some((f) => f.tell === 'wall-of-text')));
});

test('0.5: the PDF keeps hyphenated words whole, and overlapping roles get a prep note', () => {
  const html = toHtml('# A\n[linkedin.com/in/a-b](https://linkedin.com/in/a-b)\n## S\n- an LSTM spend-categorization model\n');
  assert.match(html, /<span class="nb">spend-categorization<\/span>/);
  assert.match(html, /href="https:\/\/linkedin.com\/in\/a-b">linkedin.com\/in\/a-b</);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drft-'));
  const run = (...a) => execFileSync(process.execPath, [cli, '--dir', dir, ...a], { encoding: 'utf8' });
  const file = path.join(dir, 'two.md');
  fs.writeFileSync(file, '# Sam Lee\nsam@example.com\n## Experience\n### Engineer | Mobi | Mar 2022 – Nov 2023\n- Built chatbots in Python.\n### Team Lead | Bincom | Mar 2022 – Aug 2023\n- Led a team of four engineers.\n### Analyst | Acme | Jan 2020 – Feb 2022\n- Built reports in SQL.\n');
  run('init', file);
  run('new', 'Ledgerline', 'Engineer');
  const [slug] = fs.readdirSync(path.join(dir, 'applications'));
  run('export', slug);
  const changes = fs.readFileSync(path.join(dir, 'applications', slug, 'changes.md'), 'utf8');
  assert.match(changes, /\*\*Engineer, Mobi\*\* and \*\*Team Lead, Bincom\*\* overlap/);
  assert.doesNotMatch(changes, /Acme\*\* overlap|Acme\*\* and/);
});
