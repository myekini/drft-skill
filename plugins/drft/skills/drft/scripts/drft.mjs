#!/usr/bin/env node
// drft: the zero-token half of DRFT. Everything here runs without an AI model,
// an API key or a network connection. The AI proposes; this decides.

import fs from 'node:fs';
import path from 'node:path';
import { fileStem, pageFor, toDocx, toHtml, toPdf } from './lib/export.mjs';
import { assignIds, editableLines, parseResume, render } from './lib/resume.mjs';
import { TELLS, checkEdit, checkImport, checkStuffing, lintResume, parseMove } from './lib/tells.mjs';
import { TOOLS, hasTerm, terms, wordList } from './lib/text.mjs';
import { measureVoice, voiceMarkdown } from './lib/voice.mjs';
import {
  STATUSES, frontMatter, listApplications, parseEdits, parsePlan, read, resolveApplication,
  setEditStatus, slugify, today, withFrontMatter, write,
} from './lib/workspace.mjs';

const VERSION = '0.3.1';
const tty = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const bold = paint(1);
const dim = paint(2);
const green = paint(32);
const yellow = paint(33);
const red = paint(31);

const say = (...a) => console.log(...a);
const fail = (msg, code = 2) => {
  console.error(red('✕ ') + msg);
  process.exit(code);
};

// ---------- arguments ----------
const argv = process.argv.slice(2);
const flags = {};
const args = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--json') flags.json = true;
  else if (a === '--dir') flags.dir = argv[++i];
  else if (a.startsWith('--dir=')) flags.dir = a.slice(6);
  else if (a === '--url') flags.url = argv[++i];
  else if (a === '--source') flags.source = argv[++i];
  else if (a === '--tells') flags.tells = true;
  else if (a === '--no-pdf') flags.noPdf = true;
  else if (a === '--page') flags.page = String(argv[++i] ?? '').toLowerCase();
  else if (a.startsWith('--page=')) flags.page = a.slice(7).toLowerCase();
  else if (a === '-h' || a === '--help') flags.help = true;
  else if (a === '-v' || a === '--version') flags.version = true;
  else args.push(a);
}
const [command, ...rest] = args;

function workspaceDir() {
  if (flags.dir) return path.resolve(flags.dir);
  if (fs.existsSync(path.resolve('drft', 'resume.md'))) return path.resolve('drft');
  if (fs.existsSync(path.resolve('resume.md')) && fs.existsSync(path.resolve('facts.md'))) return path.resolve('.');
  return path.resolve('drft');
}
const dir = workspaceDir();
const P = {
  resume: path.join(dir, 'resume.md'),
  voice: path.join(dir, 'voice.md'),
  facts: path.join(dir, 'facts.md'),
  tracker: path.join(dir, 'applications.md'),
  source: path.join(dir, 'source.txt'),
};

function loadResume() {
  const text = read(P.resume);
  if (!text) fail(`No resume at ${P.resume}. Run \`drft init <your-resume.md>\` first.`);
  const resume = parseResume(text);
  return { text, resume, voice: measureVoice(resume) };
}

const resumeCorpus = (resume) => resume.lines.filter((l) => l.kind !== 'blank').map((l) => l.text).join('\n');

function context(app) {
  const { resume, voice } = loadResume();
  const plan = parsePlan(read(path.join(app.folder, 'plan.md')));
  return {
    resume,
    voice,
    resumeText: resumeCorpus(resume),
    facts: read(P.facts),
    job: frontMatter(read(path.join(app.folder, 'job.md'))).body,
    keywords: plan.keywords,
    plan,
  };
}

function printFinding(f, indent = '    ') {
  const t = TELLS[f.tell];
  const mark = f.block ? red('✕') : yellow('!');
  const label = t.n ? `${t.name} (tell ${t.n})` : t.name;
  say(`${indent}${mark} ${bold(label)}: ${f.message}`);
}

// ---------- commands ----------

// The import check: resume.md against the raw text of the original resume.
function importFindings(text) {
  const source = read(P.source);
  if (!source) return [];
  const body = text.replace(/\s*\{(#[a-z]\d+|lock)\}/g, '');
  return checkImport(body, source, read(P.facts));
}

function printImport(findings) {
  const blocking = findings.filter((f) => f.block);
  if (!findings.length) return say(`  ${green('✓')} Matches your original: every number and name in resume.md is in it.`);
  say(blocking.length ? red(`  resume.md doesn't match your original (${blocking.length} problem${blocking.length === 1 ? '' : 's'}):`) : yellow('  resume.md may have lost something from your original:'));
  for (const f of findings) printFinding(f);
}

// After you edit resume.md or facts.md yourself: re-measure your style and re-check the import.
function cmdSync() {
  const { text, voice } = loadResume();
  write(P.voice, voiceMarkdown(voice));
  const found = importFindings(text);
  if (flags.json) return say(JSON.stringify({ dir, voice, import: found }, null, 2));
  say(`${green('✓')} Voice re-measured: about ${voice.medianWords} words a bullet.`);
  if (read(P.source)) printImport(found);
  process.exit(found.some((f) => f.block) ? 1 : 0);
}

function cmdInit() {
  const src = rest[0];
  if (!src) return cmdSync();
  const from = path.resolve(src);
  if (!fs.existsSync(from)) fail(`Can't find ${src}.`);
  const original = flags.source ? path.resolve(flags.source) : from;
  if (!fs.existsSync(original)) fail(`Can't find ${flags.source}.`);
  const { text, added } = assignIds(read(from));
  write(P.resume, text);
  write(P.source, read(original));
  if (!fs.existsSync(P.facts)) {
    write(P.facts, `# Facts

Things you confirmed that are not written in resume.md yet: real numbers, tools, scope.
Edits may only use what is in resume.md or here. Add one line per fact, with where it came from.

<!-- - f1: Built about 40 data pipelines at Northwind Payments, used by six product teams. (told DRFT, ${today()}) -->
`);
  }
  fs.mkdirSync(path.join(dir, 'applications'), { recursive: true });
  const resume = parseResume(text);
  const voice = measureVoice(resume);
  write(P.voice, voiceMarkdown(voice));
  writeTracker();
  const found = importFindings(text);
  if (flags.json) return say(JSON.stringify({ dir, lines: editableLines(resume).length, added, voice, import: found }, null, 2));
  say(`${green('✓')} ${bold('Resume ready')} at ${path.relative(process.cwd(), P.resume) || P.resume}`);
  say(`  ${editableLines(resume).length} editable lines, ${added} new ids. Headings and your contact block can't be edited by the AI.`);
  say(`  Style measured: about ${voice.medianWords} words a bullet, opens with ${voice.openers.slice(0, 3).join(', ') || 'n/a'}.`);
  if (flags.source) printImport(found);
  say(dim('  Next: drft lint to see what a recruiter notices, then drft new "Company" "Role" for a job.'));
  process.exit(found.some((f) => f.block) ? 1 : 0);
}

function cmdLint() {
  if (flags.tells) return cmdTells();
  const file = rest[0] ? path.resolve(rest[0]) : P.resume;
  const text = read(file);
  if (!text) fail(rest[0] ? `Nothing to lint at ${file}. Use a .md or .txt file; for a PDF or Word file, paste it at https://usedrft.com/skill#check.` : `No resume at ${file}. Pass a file: drft lint resume.txt`);
  // A plain resume with no "##" headings still lints: treat every line as content.
  const md = /^##\s/m.test(text) ? text : `## Resume\n${text}`;
  const resume = parseResume(md);
  const results = lintResume(resume, measureVoice(resume));
  const lines = editableLines(resume).length;
  const total = results.reduce((n, r) => n + r.findings.length, 0);
  if (flags.json) return say(JSON.stringify({ lines, tells: total, results: results.map((r) => ({ line: r.line.n, text: r.line.text, findings: r.findings })) }, null, 2));

  say(bold(`DRFT lint · ${path.basename(file)}`) + dim(`  · ${lines} lines · no AI used`));
  say('');
  for (const { line, findings } of results) {
    say(`${dim(String(line.n).padStart(4))}  ${line.text.length > 92 ? line.text.slice(0, 91) + '…' : line.text}`);
    for (const f of findings) say(`        ${yellow('!')} ${TELLS[f.tell].name}: ${f.message}`);
  }
  const byTell = {};
  for (const r of results) for (const f of r.findings) byTell[f.tell] = (byTell[f.tell] ?? 0) + 1;
  say('');
  if (!total) return say(green('✓ Clean. This reads like a person wrote it.'));
  say(bold(`${total} tell${total === 1 ? '' : 's'} in ${results.length} of ${lines} lines.`));
  say(Object.entries(byTell).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${TELLS[t].name} ×${n}`).join(' · '));
  const buzz = byTell['buzzword-soup'] ?? 0;
  if (buzz >= 3) say(dim('A recruiter has read these exact words a thousand times today.'));
}

function cmdNew() {
  const [company, role] = rest;
  if (!company || !role) fail('Usage: drft new "Company" "Role" [--url https://...]');
  loadResume();
  const slug = slugify(today().slice(0, 7), company, role);
  const folder = path.join(dir, 'applications', slug);
  if (fs.existsSync(folder)) fail(`${slug} already exists.`);
  write(path.join(folder, 'job.md'), withFrontMatter(
    { company, role, status: 'drafting', created: today(), applied: '', url: flags.url ?? '' },
    '\n<!-- Paste the full job description below this line. -->\n',
  ));
  write(path.join(folder, 'plan.md'), `# Match · ${company} · ${role}

Every requirement in the job description, mapped to the resume lines that prove it.
[x] met and visible · [~] met but buried or weak · [ ] a real gap. Gaps stay gaps.

## Requirements
<!-- - [x] Requirement as the job states it — b1, b3 -->

## Keywords
<!-- Exact terms from the job description, comma separated -->
`);
  write(path.join(folder, 'edits.md'), `# Edits · ${company} · ${role}

<!-- One block per edit. Statuses: proposed, accepted, rejected.
## e1 · b3 · proposed
before: exact current text of b3
after: the new text
why: one plain sentence
facts: f1
-->
`);
  writeTracker();
  if (flags.json) return say(JSON.stringify({ slug, folder }, null, 2));
  say(`${green('✓')} ${bold(slug)}`);
  say(`  Paste the job description into ${path.relative(process.cwd(), path.join(folder, 'job.md'))}`);
}

function appOrFail() {
  const { app, error } = resolveApplication(dir, rest[0]);
  if (error) fail(error);
  return app;
}

function evaluate(app) {
  const ctx = context(app);
  const editsPath = path.join(app.folder, 'edits.md');
  const edits = parseEdits(read(editsPath));
  const results = edits.map((e) => ({ edit: e, findings: e.status === 'rejected' ? [] : checkEdit(e, ctx) }));
  const imported = importFindings(read(P.resume));
  return { ctx, edits, results, editsPath, imported, outside: outsideFindings(app, ctx, results) };
}

function expected(ctx, results) {
  const overrides = new Map();
  const hidden = new Set();
  const moves = [];
  const adds = [];
  for (const { edit } of results) {
    if (edit.status !== 'accepted') continue;
    const text = edit.after.replace(/\s+/g, ' ').trim();
    if (edit.op === 'hide' || edit.hide) hidden.add(edit.target);
    else if (edit.op === 'move') { const m = parseMove(edit); if (m) moves.push(m); }
    else if (edit.op === 'add') adds.push({ after: edit.target, text });
    else overrides.set(edit.target, text);
  }
  const layout = { overrides, hidden, moves, adds };
  return { md: render(ctx.resume, layout), ...layout };
}

// The version to send must be exactly the base resume plus the accepted edits.
function outsideFindings(app, ctx, results) {
  const sent = read(path.join(app.folder, 'resume.md'));
  if (!sent) return [];
  const clean = (t) => t.replace(/\r\n/g, '\n').split('\n').map((l) => l.trimEnd()).filter(Boolean);
  const want = new Set(clean(expected(ctx, results).md));
  const extra = clean(sent).filter((l) => !want.has(l));
  return extra.slice(0, 5).map((l) => ({ tell: 'edited-outside', block: true, message: `"${l.length > 80 ? l.slice(0, 79) + '…' : l}" isn't your resume plus the accepted edits. Put the change in edits.md, then accept it.` }));
}

function cmdCheck() {
  const app = appOrFail();
  const { results, imported, outside } = evaluate(app);
  const live = results.filter((r) => r.edit.status !== 'rejected');
  const blocked = live.filter((r) => r.findings.some((f) => f.block));
  const baseBlocked = [...imported, ...outside].filter((f) => f.block);
  if (flags.json) {
    say(JSON.stringify({ app: app.slug, import: imported, outside, edits: results.map((r) => ({ ...r.edit, findings: r.findings })) }, null, 2));
  } else {
    say(bold(`DRFT check · ${app.company ?? app.slug} · ${app.role ?? ''}`) + dim('  · no AI used'));
    if (imported.length) { say(''); printImport(imported); }
    if (outside.length) { say(''); say(red('  This version was changed outside DRFT:')); outside.forEach((f) => printFinding(f)); }
    if (!results.length) say(dim('  No edits yet.'));
    for (const { edit, findings } of results) {
      const state = edit.status === 'rejected' ? dim('rejected') : findings.some((f) => f.block) ? red('blocked') : findings.length ? yellow('review') : green('clean');
      say('');
      const label = edit.op === 'move' ? `move ${edit.target} ${edit.to}` : edit.op === 'add' ? `add after ${edit.target}` : `${edit.hide ? 'hide ' : ''}${edit.target}`;
      say(`  ${bold(edit.id)} ${label} · ${edit.status} · ${state}`);
      if (edit.op === 'add' && edit.status !== 'rejected') say(`    + ${edit.after}`);
      else if (edit.op === 'edit' && !edit.hide && edit.status !== 'rejected') {
        say(dim(`    − ${edit.before}`));
        say(`    + ${edit.after}`);
      }
      for (const f of findings) printFinding(f);
    }
    say('');
    if (blocked.length) say(red(`${blocked.length} edit${blocked.length === 1 ? '' : 's'} blocked. They can't be accepted until fixed.`));
    else if (baseBlocked.length) say(red('Fix resume.md or this version first. Nothing can be accepted until it matches.'));
    else say(green(`✓ Nothing invented. Every number and name traces to ${read(P.source) ? 'your original resume' : 'resume.md'} or facts.md.`));
  }
  process.exit(blocked.length || baseBlocked.length ? 1 : 0);
}

function cmdDecide(status) {
  const app = appOrFail();
  const { results, editsPath, imported } = evaluate(app);
  const wanted = rest.slice(1);
  if (status === 'accepted' && imported.some((f) => f.block)) {
    say(red('✕ resume.md no longer matches your original, so nothing can be accepted:'));
    imported.filter((f) => f.block).forEach((f) => printFinding(f));
    process.exit(1);
  }
  if (!wanted.length) fail(`Usage: drft ${status === 'accepted' ? 'accept' : 'reject'} <application> <e1 e2 …|all>`);
  const ids = wanted.includes('all') ? results.filter((r) => r.edit.status === 'proposed').map((r) => r.edit.id) : wanted;
  const done = [];
  for (const id of ids) {
    const r = results.find((x) => x.edit.id === id);
    if (!r) fail(`No edit ${id} in ${app.slug}.`);
    if (status === 'accepted' && r.findings.some((f) => f.block)) {
      say(`${red('✕')} ${id} not accepted:`);
      r.findings.filter((f) => f.block).forEach((f) => printFinding(f));
      continue;
    }
    done.push(id);
  }
  if (done.length) write(editsPath, setEditStatus(read(editsPath), done, status));
  // Every decision rewrites the version to send, so it always matches edits.md.
  const built = buildApp(app);
  if (flags.json) return say(JSON.stringify({ [status]: done, ...built }, null, 2));
  if (done.length) say(`${green('✓')} ${status} ${done.join(', ')}`);
  printBuilt(app, built);
}

function buildApp(app) {
  const { ctx, results } = evaluate(app);
  const accepted = results.filter((r) => r.edit.status === 'accepted');
  const bad = accepted.filter((r) => r.findings.some((f) => f.block));
  if (bad.length) fail(`Accepted edits ${bad.map((r) => r.edit.id).join(', ')} now fail the checks. Run \`drft check ${app.slug}\`.`, 1);
  const { md, overrides, hidden, moves, adds } = expected(ctx, results);
  const html = path.join(app.folder, 'resume.html');
  write(path.join(app.folder, 'resume.md'), md);
  const page = pageFor(md, flags.page);
  write(html, toHtml(md, { page }));
  const stem = fileStem(md);
  const docx = path.join(app.folder, `${stem}.docx`);
  fs.writeFileSync(docx, toDocx(md, { page }));
  const pdf = path.join(app.folder, `${stem}.pdf`);
  const printed = flags.noPdf ? null : toPdf(html, pdf);
  return { app: app.slug, folder: app.folder, page, files: { docx, pdf: printed ? pdf : null, html }, edited: overrides.size, hidden: hidden.size, moved: moves.length, added: adds.length, warnings: checkStuffing(md, render(ctx.resume), ctx.keywords) };
}

function printBuilt(app, b) {
  const rel = (p) => path.relative(process.cwd(), p) || p;
  const parts = [`${b.edited} edited`, b.moved ? `${b.moved} moved` : '', b.added ? `${b.added} added` : '', `${b.hidden} hidden`].filter(Boolean).join(', ');
  say('');
  say(`  ${bold('Ready to send')} ${dim(`· ${parts} · ${b.page === 'a4' ? 'A4' : 'US Letter'}. Your base resume is untouched.`)}`);
  if (b.files.pdf) say(`    PDF   ${rel(b.files.pdf)}`);
  say(`    Word  ${rel(b.files.docx)}`);
  if (!b.files.pdf) say(`    Page  ${rel(b.files.html)}  ${dim(flags.noPdf ? '(PDF skipped)' : '(no Chrome or Edge found: open it and print to PDF)')}`);
  for (const f of b.warnings) printFinding(f, '  ');
  say(dim(`  Next: drft fit ${app.slug} to see requirement coverage, or drft track ${app.slug} applied once you send it.`));
}

// Rebuild the files to send without changing any decision.
function cmdBuild() {
  const app = appOrFail();
  const b = buildApp(app);
  if (flags.json) return say(JSON.stringify(b, null, 2));
  printBuilt(app, b);
}

const GENERIC = new Set(['experience', 'years', 'year', 'strong', 'ability', 'skills', 'skill', 'knowledge', 'working', 'work', 'with', 'using', 'excellent', 'proven', 'track', 'record', 'understanding', 'familiarity', 'familiar', 'plus', 'preferred', 'required', 'degree', 'equivalent', 'field', 'related', 'including', 'least', 'more', 'other', 'such', 'that', 'this', 'their', 'have', 'from', 'into', 'across', 'within', 'environment']);
const stem = (w) => (w.length >= 5 ? w.slice(0, 5) : w);
function shares(label, evidence) {
  // A requirement that names a tool or skill needs a citation that names it too.
  const named = [...terms(label).values(), ...TOOLS.filter((t) => hasTerm(label, t))];
  if (named.length) return named.every((t) => hasTerm(evidence, t));
  const want = wordList(label).filter((w) => w.length >= 4 && !GENERIC.has(w));
  if (!want.length) return true;
  const have = new Set(wordList(evidence).map(stem));
  return want.some((w) => have.has(stem(w)) || hasTerm(evidence, w));
}

function cmdMatch() {
  const app = appOrFail();
  const { ctx, results } = evaluate(app);
  const { requirements, keywords } = ctx.plan;
  if (!requirements.length) fail(`No requirements in ${app.slug}/plan.md yet. Map the job description first.`);
  const { md: built, hidden, overrides } = expected(ctx, results);
  const added = new Map(results.filter((r) => r.edit.status === 'accepted' && r.edit.op === 'add').map((r) => [r.edit.id, r.edit.after]));

  const problems = [];
  let score = 0;
  for (const r of requirements) {
    // A requirement can cite a resume line (b4) or an accepted new line (e5).
    const missing = r.ids.filter((id) => !ctx.resume.byId.has(id) && !added.has(id));
    const gone = r.ids.filter((id) => hidden.has(id));
    if (missing.length) problems.push(`"${r.label}" cites ${missing.join(', ')}, which don't exist.`);
    if (gone.length) problems.push(`"${r.label}" cites ${gone.join(', ')}, hidden in this version.`);
    const valid = r.ids.length > 0 && !missing.length && gone.length < r.ids.length;
    // A citation has to say something about the requirement, not just exist.
    const evidence = r.ids.filter((id) => !hidden.has(id)).map((id) => added.get(id) ?? overrides.get(id) ?? ctx.resume.byId.get(id)?.text ?? '').join(' ') + ' ' + ctx.facts;
    const proven = !valid || shares(r.label, evidence);
    if (valid && !proven) problems.push(`"${r.label}" cites ${r.ids.join(', ')}, but they don't mention it. Counted as half until they do.`);
    if (r.mark === 'x' && valid) score += proven ? 1 : 0.5;
    else if (r.mark === '~' && valid) score += 0.5;
  }
  const gaps = requirements.filter((r) => r.mark === ' ');
  const met = requirements.length - gaps.length;
  const coverage = Math.round((score / requirements.length) * 100);
  const ofMet = met ? Math.round((score / met) * 100) : 0;
  const kwFound = keywords.filter((k) => new RegExp(`(^|[^a-z0-9])${k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(built.toLowerCase()));

  if (flags.json) return say(JSON.stringify({ coverage, ofWhatYouHave: ofMet, requirements: requirements.length, gaps: gaps.map((g) => g.label), keywords: { found: kwFound, missing: keywords.filter((k) => !kwFound.includes(k)) }, problems }, null, 2));
  say(bold(`DRFT fit · ${app.company ?? app.slug} · ${app.role ?? ''}`));
  say(`  Requirements covered:      ${bold(coverage + '%')}  (${requirements.length} in the job description)`);
  say(`  Of what you actually have: ${bold(ofMet + '%')}  ${ofMet >= 90 ? green('✓ visible') : yellow('aim for 90%: make what you have easy to see')}`);
  say(`  Keywords present:          ${kwFound.length} of ${keywords.length}`);
  if (gaps.length) {
    say('');
    say(bold('  Real gaps') + dim('  (not hidden, not invented. Say so in the interview, or add to facts.md if they are true)'));
    gaps.forEach((g) => say(`    · ${g.label}`));
  }
  const missingKw = keywords.filter((k) => !kwFound.includes(k));
  if (missingKw.length) say(dim(`  Missing keywords: ${missingKw.join(', ')}`));
  if (problems.length) {
    say('');
    problems.forEach((p) => say(`  ${yellow('!')} ${p}`));
  }
}

function cmdStatus() {
  const app = appOrFail();
  const status = (rest[1] ?? '').toLowerCase();
  if (!STATUSES.includes(status)) fail(`Status must be one of: ${STATUSES.join(', ')}`);
  const file = path.join(app.folder, 'job.md');
  const { data, body } = frontMatter(read(file));
  data.status = status;
  if (status === 'applied' && !data.applied) data.applied = today();
  write(file, withFrontMatter(data, body));
  writeTracker();
  say(`${green('✓')} ${app.slug} → ${status}`);
}

function writeTracker() {
  const apps = listApplications(dir);
  const rows = apps.map((a) => `| ${a.company ?? ''} | ${a.role ?? ''} | ${a.status ?? ''} | ${a.created ?? ''} | ${a.applied ?? ''} | [${a.slug}](applications/${a.slug}/) |`);
  write(P.tracker, `# Applications

Generated by \`drft track\`. Change a status with \`drft track <application> <status>\`.

| Company | Role | Status | Created | Applied | Folder |
|---|---|---|---|---|---|
${rows.join('\n')}
`);
  return apps;
}

function cmdList() {
  const apps = writeTracker();
  if (flags.json) return say(JSON.stringify(apps.map(({ folder, ...a }) => a), null, 2));
  if (!apps.length) return say(dim('No applications yet. drft new "Company" "Role"'));
  const w = (s, n) => String(s ?? '').padEnd(n).slice(0, n);
  say(bold(`${w('Company', 18)} ${w('Role', 28)} ${w('Status', 10)} ${w('Applied', 11)} Folder`));
  for (const a of apps) say(`${w(a.company, 18)} ${w(a.role, 28)} ${w(a.status, 10)} ${w(a.applied, 11)} ${dim(a.slug)}`);
}

function cmdTrack() {
  if (rest.length >= 2) return cmdStatus();
  return cmdList();
}

function cmdTells() {
  if (flags.json) return say(JSON.stringify(TELLS, null, 2));
  say(bold('The 12 tells of resume slop'));
  for (const [id, t] of Object.entries(TELLS)) if (t.n) say(`  ${String(t.n).padStart(2)}. ${bold(t.name)} ${t.block ? red('blocks') : yellow('warns')}  ${t.short}  ${dim(id)}`);
}

function help() {
  say(`${bold('drft')} ${VERSION} · AI edits. You decide.

  ${bold('Set up')}
  ${bold('drft init')} <resume.md> [--source original.txt]   import your resume, measure your style, check the import
  ${bold('drft sync')}                         after you edit resume.md or facts.md yourself
  ${bold('drft lint')} [resume.md|.txt]        what a recruiter notices. --tells lists the 12 tells

  ${bold('Tailor to a job')}
  ${bold('drft new')} "Company" "Role"         start an application
  ${bold('drft check')} <app>                  check proposed edits for invented facts
  ${bold('drft accept')} <app> <e1…|all>       accept edits that pass and write the PDF and Word files
  ${bold('drft reject')} <app> <e1…|all>       keep your own wording and rewrite the files
  ${bold('drft fit')} <app>                    requirement coverage, real gaps and keywords
  ${bold('drft export')} <app>                 rewrite the PDF and Word files without changing anything

  ${bold('Keep track')}
  ${bold('drft track')} [app status]           every application, or set one's status (${STATUSES.join(', ')})

  --dir <path>  workspace folder (default ./drft)   --json  machine-readable   --no-pdf  skip the PDF
  --page a4|letter   paper size for the files (default: Letter for the US and Canada, A4 elsewhere)`);
}

const commands = {
  init: cmdInit, lint: cmdLint, new: cmdNew, check: cmdCheck,
  accept: () => cmdDecide('accepted'), reject: () => cmdDecide('rejected'),
  fit: cmdMatch, sync: cmdSync, export: cmdBuild, track: cmdTrack, help,
  // Older names, kept so scripts and habits keep working.
  match: cmdMatch, voice: cmdSync, tells: cmdTells, build: cmdBuild, status: cmdStatus, list: cmdList,
};

if (flags.version) say(VERSION);
else if (flags.help || !command) help();
else if (!commands[command]) fail(`Unknown command "${command}". Run drft help.`);
else commands[command]();
