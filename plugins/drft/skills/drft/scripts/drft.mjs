#!/usr/bin/env node
// drft: the zero-token half of DRFT. Everything here runs without an AI model,
// an API key or a network connection. The AI proposes; this decides.

import fs from 'node:fs';
import path from 'node:path';
import { assignIds, editableLines, parseResume, render, toHtml } from './lib/resume.mjs';
import { TELLS, checkEdit, checkStuffing, lintResume } from './lib/tells.mjs';
import { measureVoice, voiceMarkdown } from './lib/voice.mjs';
import {
  STATUSES, frontMatter, listApplications, parseEdits, parsePlan, read, resolveApplication,
  setEditStatus, slugify, today, withFrontMatter, write,
} from './lib/workspace.mjs';

const VERSION = '0.1.0';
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

function cmdInit() {
  const src = rest[0];
  if (!src) fail('Usage: drft init <resume.md>  (convert PDF or Word to Markdown first; see reference/format.md)');
  const from = path.resolve(src);
  if (!fs.existsSync(from)) fail(`Can't find ${src}.`);
  const { text, added } = assignIds(read(from));
  write(P.resume, text);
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
  if (flags.json) return say(JSON.stringify({ dir, lines: editableLines(resume).length, added, voice }, null, 2));
  say(`${green('✓')} ${bold('Resume ready')} at ${path.relative(process.cwd(), P.resume) || P.resume}`);
  say(`  ${editableLines(resume).length} editable lines, ${added} new ids. Headings and your contact block can't be edited by the AI.`);
  say(`  Voice measured: about ${voice.medianWords} words a bullet, opens with ${voice.openers.slice(0, 3).join(', ') || 'n/a'}.`);
  say(dim('  Next: drft lint   (see what a recruiter sees)   ·   drft new "Company" "Role"'));
}

function cmdVoice() {
  const { resume, voice } = loadResume();
  write(P.voice, voiceMarkdown(voice));
  if (flags.json) return say(JSON.stringify(voice, null, 2));
  say(voiceMarkdown(voice));
  void resume;
}

function cmdLint() {
  const file = rest[0] ? path.resolve(rest[0]) : P.resume;
  const text = read(file);
  if (!text) fail(`Nothing to lint at ${file}.`);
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
  return { ctx, edits, results, editsPath };
}

function cmdCheck() {
  const app = appOrFail();
  const { results } = evaluate(app);
  const live = results.filter((r) => r.edit.status !== 'rejected');
  const blocked = live.filter((r) => r.findings.some((f) => f.block));
  if (flags.json) {
    say(JSON.stringify({ app: app.slug, edits: results.map((r) => ({ ...r.edit, findings: r.findings })) }, null, 2));
  } else {
    say(bold(`DRFT check · ${app.company ?? app.slug} · ${app.role ?? ''}`) + dim('  · no AI used'));
    if (!results.length) say(dim('  No edits yet.'));
    for (const { edit, findings } of results) {
      const state = edit.status === 'rejected' ? dim('rejected') : findings.some((f) => f.block) ? red('blocked') : findings.length ? yellow('review') : green('clean');
      say('');
      say(`  ${bold(edit.id)} ${edit.hide ? 'hide ' : ''}${edit.target} · ${edit.status} · ${state}`);
      if (!edit.hide && edit.status !== 'rejected') {
        say(dim(`    − ${edit.before}`));
        say(`    + ${edit.after}`);
      }
      for (const f of findings) printFinding(f);
    }
    say('');
    say(blocked.length ? red(`${blocked.length} edit${blocked.length === 1 ? '' : 's'} blocked. They can't be accepted until fixed.`) : green('✓ Nothing invented. Every number and name traces to resume.md or facts.md.'));
  }
  process.exit(blocked.length ? 1 : 0);
}

function cmdDecide(status) {
  const app = appOrFail();
  const { results, editsPath } = evaluate(app);
  const wanted = rest.slice(1);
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
  if (flags.json) return say(JSON.stringify({ [status]: done }, null, 2));
  if (done.length) say(`${green('✓')} ${status} ${done.join(', ')}`);
}

function cmdBuild() {
  const app = appOrFail();
  const { ctx, results } = evaluate(app);
  const accepted = results.filter((r) => r.edit.status === 'accepted');
  const bad = accepted.filter((r) => r.findings.some((f) => f.block));
  if (bad.length) fail(`Accepted edits ${bad.map((r) => r.edit.id).join(', ')} now fail the checks. Run \`drft check ${app.slug}\`.`, 1);

  const overrides = new Map();
  const hidden = new Set();
  for (const { edit } of accepted) {
    if (edit.hide) hidden.add(edit.target);
    else overrides.set(edit.target, edit.after.replace(/\s+/g, ' ').trim());
  }
  const md = render(ctx.resume, { overrides, hidden });
  const base = render(ctx.resume);
  write(path.join(app.folder, 'resume.md'), md);
  write(path.join(app.folder, 'resume.html'), toHtml(md));
  const stuffing = checkStuffing(md, base, ctx.keywords);

  if (flags.json) return say(JSON.stringify({ app: app.slug, edited: overrides.size, hidden: hidden.size, warnings: stuffing }, null, 2));
  say(`${green('✓')} ${bold('Built')} ${path.relative(process.cwd(), path.join(app.folder, 'resume.html'))}`);
  say(`  ${overrides.size} line${overrides.size === 1 ? '' : 's'} edited, ${hidden.size} hidden for this version only. Your base resume is untouched.`);
  for (const f of stuffing) printFinding(f, '  ');
  say(dim('  Open resume.html and print to PDF. Then: drft status ' + app.slug + ' applied'));
}

function cmdMatch() {
  const app = appOrFail();
  const { ctx, results } = evaluate(app);
  const { requirements, keywords } = ctx.plan;
  if (!requirements.length) fail(`No requirements in ${app.slug}/plan.md yet. Map the job description first.`);
  const hidden = new Set(results.filter((r) => r.edit.status === 'accepted' && r.edit.hide).map((r) => r.edit.target));
  const overrides = new Map(results.filter((r) => r.edit.status === 'accepted' && !r.edit.hide).map((r) => [r.edit.target, r.edit.after]));
  const built = render(ctx.resume, { overrides, hidden });

  const problems = [];
  let score = 0;
  for (const r of requirements) {
    const missing = r.ids.filter((id) => !ctx.resume.byId.has(id));
    const gone = r.ids.filter((id) => hidden.has(id));
    if (missing.length) problems.push(`"${r.label}" cites ${missing.join(', ')}, which don't exist.`);
    if (gone.length) problems.push(`"${r.label}" cites ${gone.join(', ')}, hidden in this version.`);
    const valid = r.ids.length > 0 && !missing.length && gone.length < r.ids.length;
    if (r.mark === 'x' && valid) score += 1;
    else if (r.mark === '~' && valid) score += 0.5;
  }
  const gaps = requirements.filter((r) => r.mark === ' ');
  const met = requirements.length - gaps.length;
  const coverage = Math.round((score / requirements.length) * 100);
  const ofMet = met ? Math.round((score / met) * 100) : 0;
  const kwFound = keywords.filter((k) => new RegExp(`(^|[^a-z0-9])${k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(built.toLowerCase()));

  if (flags.json) return say(JSON.stringify({ coverage, ofWhatYouHave: ofMet, requirements: requirements.length, gaps: gaps.map((g) => g.label), keywords: { found: kwFound, missing: keywords.filter((k) => !kwFound.includes(k)) }, problems }, null, 2));
  say(bold(`DRFT match · ${app.company ?? app.slug} · ${app.role ?? ''}`));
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

Generated by \`drft list\`. Edit status with \`drft status <application> <status>\`.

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

function cmdTells() {
  if (flags.json) return say(JSON.stringify(TELLS, null, 2));
  say(bold('The 12 tells of resume slop'));
  for (const [id, t] of Object.entries(TELLS)) if (t.n) say(`  ${String(t.n).padStart(2)}. ${bold(t.name)} ${t.block ? red('blocks') : yellow('warns')}  ${t.short}  ${dim(id)}`);
}

function help() {
  say(`${bold('drft')} ${VERSION} · AI edits. You decide.

  ${bold('drft init')} <resume.md>          set up a workspace and measure your voice
  ${bold('drft lint')} [file]               find resume slop in any resume. No AI used
  ${bold('drft tells')}                     the 12 tells of resume slop
  ${bold('drft voice')}                     re-measure your voice fingerprint
  ${bold('drft new')} "Company" "Role"      start an application
  ${bold('drft check')} <app>               check proposed edits for invented facts
  ${bold('drft accept')} <app> <e1…|all>    accept edits that pass
  ${bold('drft reject')} <app> <e1…|all>    keep your own wording
  ${bold('drft build')} <app>               write the tailored resume.md and resume.html
  ${bold('drft match')} <app>               requirement coverage, gaps and keywords
  ${bold('drft status')} <app> <status>     ${STATUSES.join(' | ')}
  ${bold('drft list')}                      every application and where it stands

  --dir <path>   workspace folder (default ./drft)     --json   machine-readable output`);
}

const commands = {
  init: cmdInit, voice: cmdVoice, lint: cmdLint, tells: cmdTells, new: cmdNew, check: cmdCheck,
  accept: () => cmdDecide('accepted'), reject: () => cmdDecide('rejected'), build: cmdBuild,
  match: cmdMatch, status: cmdStatus, list: cmdList, help,
};

if (flags.version) say(VERSION);
else if (flags.help || !command) help();
else if (!commands[command]) fail(`Unknown command "${command}". Run drft help.`);
else commands[command]();
