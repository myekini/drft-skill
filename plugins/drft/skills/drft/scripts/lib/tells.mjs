// The 12 tells of resume slop, and the guard rails around them.
// Every check here is deterministic: it runs without a model or an API key.

import { FIRST_PERSON, TOOLS, countPhrase, firstWord, hasPhrase, hasTerm, isPast, norm, numbers, outcomeWords, terms, wordCount, wordList } from './text.mjs';

export const TELLS = {
  'phantom-metric': { n: 1, name: 'Phantom metric', block: true, short: 'A number or result nobody gave it.' },
  'borrowed-claim': { n: 2, name: 'Borrowed claim', block: true, short: 'A skill or tool copied from the job description, or from nowhere.' },
  'title-creep': { n: 3, name: 'Title creep', block: true, short: '"Worked with" becomes "Led". "Engineer" becomes "Head of".' },
  'silent-deletion': { n: 4, name: 'Silent deletion', block: true, short: 'A number, tool or name you wrote quietly disappears.' },
  'buzzword-soup': { n: 5, name: 'Buzzword soup', block: false, short: 'Leveraged, spearheaded, results-driven.' },
  'voice-drift': { n: 6, name: 'Voice drift', block: false, short: 'Twice as long as anything you write.' },
  'i-slip': { n: 7, name: 'The "I" slip', block: false, short: 'First person on a resume that never used it.' },
  'tense-flip': { n: 8, name: 'Tense flip', block: false, short: 'A finished role suddenly in the present tense.' },
  'vague-quantifier': { n: 9, name: 'Vague quantifier', block: false, short: '"Various", "numerous", "significantly" with nothing behind them.' },
  'em-dash': { n: 10, name: 'Em-dash tell', block: false, short: 'Em dashes from a writer who never uses them.' },
  'keyword-stuffing': { n: 11, name: 'Keyword stuffing', block: false, short: 'The same job-description term again and again.' },
  'weak-opener': { n: 12, name: 'Weak opener', block: false, short: '"Responsible for", "Helped with", "Worked on".' },
  // Guard rails: structural, not style.
  'unknown-line': { n: 0, name: 'Unknown line', block: true, short: 'The edit points at a line that does not exist or cannot be edited.' },
  'locked-line': { n: 0, name: 'Locked line', block: true, short: 'The line is locked.' },
  'stale-edit': { n: 0, name: 'Stale edit', block: true, short: 'The line changed after the edit was written.' },
  'moved-fact': { n: 0, name: 'Moved fact', block: false, short: 'A fact taken from a different line. Make sure it belongs here.' },
  'no-result': { n: 0, name: 'No result', block: false, short: 'A bullet with no outcome.' },
  'wall-of-text': { n: 0, name: 'Wall of text', block: false, short: 'Too long to read in one breath.' },
  'unfaithful-import': { n: 0, name: 'Not in your original', block: true, short: 'resume.md says something your original resume does not.' },
  'lost-on-import': { n: 0, name: 'Lost on import', block: false, short: 'Something in your original resume is missing from resume.md.' },
  'edited-outside': { n: 0, name: 'Edited outside DRFT', block: true, short: 'The version to send differs from your resume plus the accepted edits.' },
  'bad-move': { n: 0, name: 'Bad move', block: true, short: 'A line can only move within its own role.' },
  'unsourced-line': { n: 0, name: 'No source', block: true, short: 'A new line must be built from facts.md.' },
  // Resume checks: advice recruiters and resume coaches give, not signs of AI.
  'repeated-opener': { n: 0, name: 'Repeated opener', block: false, short: 'Two bullets in one role start with the same word.' },
  'long-role': { n: 0, name: 'Too many bullets', block: false, short: 'More than five bullets in one role. Recruiters skim.' },
  'street-address': { n: 0, name: 'Street address', block: false, short: 'A full street address. City and country are enough.' },
  'glued-words': { n: 0, name: 'Words run together', block: false, short: 'Text from a PDF with two words stuck together, like "FreelanceNov".' },
};

export const BUZZWORDS = [
  'results-driven', 'results-oriented', 'spearheaded', 'spearheading', 'leveraged', 'leverage', 'leveraging',
  'synergy', 'synergies', 'synergized', 'dynamic', 'passionate', 'detail-oriented', 'team player', 'go-getter',
  'self-starter', 'cutting-edge', 'best-in-class', 'world-class', 'state-of-the-art', 'innovative', 'impactful',
  'robust', 'seamless', 'seamlessly', 'utilize', 'utilized', 'utilizing', 'proven track record',
  'think outside the box', 'hard-working', 'hardworking', 'fast-paced', 'drove impact', 'driving impact',
  'drive impact', 'orchestrated', 'revolutionized', 'transformative', 'game-changing', 'game changer',
  'holistic', 'visionary', 'thought leader', 'rockstar', 'ninja', 'guru', 'value-add', 'move the needle',
  'paradigm', 'empowered', 'cross-functional stakeholders', 'delve', 'tapestry', 'meticulous', 'meticulously',
];

// Professional terms that contain a buzzword but aren't slop.
const TERMS_OF_ART = ['holistic care', 'holistic nursing', 'holistic assessment', 'dynamic pricing', 'dynamic programming',
  'dynamic range', 'dynamic routing', 'dynamic content', 'dynamic analysis', 'robust optimization', 'robust statistics',
  'robust regression', 'robust control', 'innovative medicines'];
const withoutTerms = (text) => TERMS_OF_ART.reduce((t, term) => t.replace(new RegExp(term, 'gi'), ' '), String(text));
const isBuzz = (text, b) => hasPhrase(withoutTerms(text), b);
// Results that need no number: an award, a promotion, zero problems.
const ACHIEVED = /\b(won|awarded|promoted|ranked|selected|shortlisted|certified|published|patented|zero|no (material )?(findings|incidents|errors|defects|complaints|downtime))\b/i;

const VAGUE = ['various', 'numerous', 'multiple', 'several', 'a variety of', 'a range of', 'countless', 'many',
  'significantly', 'dramatically', 'substantially', 'greatly', 'massively', 'drastically', 'considerably', 'vastly', 'tremendously'];

const WEAK_OPENERS = ['responsible for', 'helped', 'helped with', 'assisted', 'assisted with', 'worked on', 'participated in', 'involved in', 'tasked with', 'duties included', 'in charge of'];

const LEAD_WORDS = ['led', 'lead', 'leading', 'managed', 'manager', 'managing', 'head', 'headed', 'director', 'directed', 'principal', 'staff', 'senior', 'chief', 'vp', 'founder', 'founded', 'co-founded', 'cofounded', 'owned', 'oversaw', 'supervised', 'mentored'];

const RESULT_SECTIONS = /experience|employment|work|career|projects|leadership/i;

const finding = (tell, message, extra = {}) => ({ tell, block: TELLS[tell].block, message, ...extra });

// ctx: { resume (parsed), resumeText, facts, job, voice, keywords }
export function checkEdit(edit, ctx) {
  if (edit.target === 'headline') return checkHeadline(edit, ctx);
  const line = ctx.resume.byId.get(edit.target);
  if (!line) return [finding('unknown-line', `There is no editable line ${edit.target} in resume.md.`)];
  if (line.locked) return [finding('locked-line', `${edit.target} is locked. Unlock it in resume.md to edit it.`)];
  if (edit.hide || edit.op === 'hide') return [];
  if (edit.op === 'move') return checkMove(edit, line, ctx);
  if (edit.op === 'add') {
    const after = norm(edit.after);
    if (!after) return [finding('unknown-line', 'The new line has no "after" text.')];
    const cited = String(edit.facts ?? '').match(/f\d+/g) ?? [];
    const known = cited.filter((id) => new RegExp(`(^|\\n)\\s*-?\\s*${id}:`).test(ctx.facts ?? ''));
    if (!known.length) return [finding('unsourced-line', 'A new line has to come from facts.md. Ask for the fact, add it, then cite it under "facts:".')];
    return checkText('', after, ctx);
  }
  if (edit.before && norm(edit.before) !== norm(line.text)) {
    return [finding('stale-edit', `${edit.target} now reads "${line.text}". Write the edit again against the current line.`)];
  }
  const after = norm(edit.after);
  if (!after) return [finding('unknown-line', 'The edit has no "after" text. To drop a line from this version, use "hide".')];
  return checkText(line.text, after, { ...ctx, kind: line.kind });
}

// The headline under your name is positioning, not a record: it can be adapted to the job's title.
// It may use words from the job title (the role in job.md) and anything already in your resume or facts.
function checkHeadline(edit, ctx) {
  const current = ctx.headline ?? '';
  if (edit.before && norm(edit.before) !== norm(current)) return [finding('stale-edit', `Your headline now reads "${current}". Write the edit again against it.`)];
  const after = norm(edit.after);
  if (!after) return [finding('unknown-line', 'The headline edit has no "after" text.')];
  if (/@|https?:\/\/|\d|,/.test(after)) return [finding('unknown-line', 'A headline is a few words of positioning: no numbers, links, contact details or commas (separate parts with "·").')];
  const role = String(ctx.role ?? '');
  // Title Case capitalises ordinary words ("A/B Testing"): your own words count in any case.
  const titled = String(ctx.resumeText ?? '').replace(/\b[a-z]/g, (c) => c.toUpperCase());
  const out = checkText(current, after, { ...ctx, kind: 'header', facts: `${ctx.facts ?? ''}\n${role}\n${titled}` });
  // A headline sums up the whole resume: it drops old words and borrows from any line by design.
  return out.filter((f) => !['silent-deletion', 'voice-drift', 'moved-fact'].includes(f.tell));
}

// "to: before b2" or "to: after b3", inside the same role.
export function parseMove(edit) {
  const m = String(edit.to ?? '').trim().match(/^(before|after)\s+([a-z]\d+)$/i);
  return m ? { id: edit.target, pos: m[1].toLowerCase(), ref: m[2] } : null;
}

function checkMove(edit, line, ctx) {
  const move = parseMove(edit);
  if (!move) return [finding('bad-move', 'Say where it goes: "to: before b2" or "to: after b3".')];
  const ref = ctx.resume.byId.get(move.ref);
  if (!ref) return [finding('unknown-line', `There is no editable line ${move.ref} in resume.md.`)];
  if (ref.locked) return [finding('locked-line', `${move.ref} is locked.`)];
  if (ref.section !== line.section || ref.entry !== line.entry) return [finding('bad-move', `${edit.target} and ${move.ref} are in different roles. A line can only move within its own role.`)];
  return [];
}

function checkText(before, after, ctx) {
  const out = [];
  const others = ctx.resumeText;
  const facts = ctx.facts;
  const job = ctx.job;
  const v = ctx.voice;

  // 1. Phantom metric
  const beforeNums = numbers(before);
  const factNums = numbers(facts);
  const resumeNums = numbers(others);
  const jobNums = numbers(job);
  for (const n of numbers(after)) {
    if (beforeNums.has(n) || factNums.has(n)) continue;
    if (resumeNums.has(n)) out.push(finding('moved-fact', `"${n}" comes from another line of your resume. Make sure it belongs to this role.`));
    else out.push(finding('phantom-metric', `"${n}" isn't in your resume or facts.md${jobNums.has(n) ? '. It appears in the job description' : ''}. Ask for the real number and add it to facts.md.`));
  }
  // A result with no number is still a claim: "that increased revenue".
  const knownOutcomes = new Set([...outcomeWords(before), ...outcomeWords(facts)]);
  // A summary pulls results up from other lines: "reducing drop-off by 20%" copied with its number is a moved fact.
  const copied = [...numbers(after)].some((n) => !beforeNums.has(n) && !factNums.has(n) && resumeNums.has(n));
  const elsewhere = outcomeWords(others);
  for (const w of wordList(after)) {
    const stem = w.slice(0, 5);
    if (!outcomeWords(w).size || knownOutcomes.has(stem)) continue;
    knownOutcomes.add(stem);
    if (copied && elsewhere.has(stem)) out.push(finding('moved-fact', `"${w}" is a result from another line of your resume. Make sure it's told the same way.`));
    else out.push(finding('phantom-metric', `"${w}" claims a result your line doesn't state. Ask what actually changed and add it to facts.md.`));
  }

  // 2. Borrowed claim
  const reported = new Set();
  const claim = (term) => {
    const lower = term.toLowerCase();
    if (reported.has(lower)) return;
    reported.add(lower);
    if (hasTerm(before, term) || hasTerm(facts, term)) return;
    if (hasTerm(others, term)) out.push(finding('moved-fact', `"${term}" comes from another line of your resume. Make sure it belongs to this role.`));
    else out.push(finding('borrowed-claim', `"${term}" isn't in your resume or facts.md${hasTerm(job, term) ? '. It was copied from the job description' : ''}. If it's true, add it to facts.md first.`));
  };
  for (const [, term] of terms(after)) claim(term);
  for (const kw of ctx.keywords ?? []) if (hasTerm(after, kw) && !hasTerm(before, kw)) claim(kw);
  // Names the job description uses, in any case or at the start of a sentence.
  for (const [, term] of terms(job)) {
    const strong = /[A-Z].*[A-Z]|[a-z][A-Z]|[+#./]/.test(term.slice(1)) || /[A-Z]{2}/.test(term);
    if (strong ? hasTerm(after, term) : new RegExp(`(^|[^A-Za-z0-9])${term}($|[^A-Za-z0-9])`).test(after)) claim(term);
  }
  for (const tool of TOOLS) if (hasTerm(after, tool)) claim(tool);

  // 3. Title creep
  const beforeWords = new Set(wordList(before));
  const factWords = new Set(wordList(facts));
  for (const w of LEAD_WORDS) {
    if (wordList(after).includes(w) && !beforeWords.has(w) && !factWords.has(w)) {
      out.push(finding('title-creep', `"${w}" claims more scope than the original line. Only use it if facts.md says so.`));
    }
  }

  // 4. Silent deletion
  const afterNums = numbers(after);
  for (const n of beforeNums) if (!afterNums.has(n)) out.push(finding('silent-deletion', `"${n}" was in your line and is gone. Keep it, or edit resume.md yourself if you mean to drop it.`));
  for (const [, term] of terms(before)) if (!hasTerm(after, term)) out.push(finding('silent-deletion', `"${term}" was in your line and is gone.`));

  // 5. Buzzword soup
  for (const b of BUZZWORDS) {
    if (isBuzz(after, b) && !isBuzz(before, b) && !v.ownBuzzwords.includes(b)) out.push(finding('buzzword-soup', `"${b}" is chatbot vocabulary. You don't use it.`));
  }

  // 6. Voice drift. A paragraph (a summary) is compared sentence by sentence.
  const sentences = (s) => String(s).split(/(?<=[.!?])\s+/).filter(Boolean);
  const para = ctx.kind === 'para' || ctx.kind === 'header';
  const wa = para ? Math.max(...sentences(after).map(wordCount)) : wordCount(after);
  const wb = para && before ? Math.max(...sentences(before).map(wordCount)) : wordCount(before);
  if (para && wordCount(after) > wordCount(before) * 1.6 && wordCount(after) - wordCount(before) >= 15) out.push(finding('voice-drift', `${wordCount(before)} words became ${wordCount(after)}. Keep the summary close to its length.`));
  else if (wb > 0 && wa > wb * 1.6 && wa - wb >= 6) out.push(finding('voice-drift', `${wb} words became ${wa}. Keep the edit close to your length.`));
  else if (v.p90Words && wa > v.p90Words * 1.35 && wa > v.p90Words + 5) out.push(finding('voice-drift', `${wa} words. Your bullets usually stop at ${v.p90Words}.`));

  // 7. The "I" slip
  if (FIRST_PERSON.test(after) && !FIRST_PERSON.test(before) && !v.firstPerson) out.push(finding('i-slip', 'First person. Your resume never uses it.'));

  // 8. Tense flip
  const fb = firstWord(before);
  const fa = firstWord(after);
  if (fb && fa && isPast(fb) && !isPast(fa) && /(s|ing)$/.test(fa)) out.push(finding('tense-flip', `"${fb}" was past tense. "${fa}" isn't.`));

  // 9. Vague quantifier
  for (const q of VAGUE) if (hasPhrase(after, q) && !hasPhrase(before, q)) out.push(finding('vague-quantifier', `"${q}" says nothing. Use the real number or drop it.`));

  // 10. Em-dash tell
  if (after.includes('—') && !before.includes('—') && !v.emDash) out.push(finding('em-dash', 'An em dash, from a writer who never uses them. Recruiters read it as AI.'));

  // 12. Weak opener
  const weak = [...WEAK_OPENERS].sort((a, b) => b.length - a.length).find((w) => after.toLowerCase().startsWith(w));
  if (weak && !before.toLowerCase().startsWith(weak)) out.push(finding('weak-opener', `"${weak}" describes a duty, not a result.`));

  return out;
}

// 11. Keyword stuffing, across the whole tailored version.
export function checkStuffing(builtText, baseText, keywords) {
  const out = [];
  for (const kw of keywords ?? []) {
    const now = countPhrase(builtText, kw);
    const was = countPhrase(baseText, kw);
    if (now >= 4 && now > was + 1) out.push(finding('keyword-stuffing', `"${kw}" appears ${now} times (was ${was}). Twice reads as a fit. Four reads as a keyword list.`));
  }
  return out;
}

// Lint any resume, before any AI touches it.
export function lintResume(resume, voice) {
  const results = [];
  for (const line of resume.lines) {
    if (line.kind !== 'bullet' && line.kind !== 'para') continue;
    const t = line.text;
    const found = [];
    for (const b of BUZZWORDS) if (isBuzz(t, b)) found.push(finding('buzzword-soup', `"${b}"`));
    const weak = [...WEAK_OPENERS].sort((a, b) => b.length - a.length).find((w) => t.toLowerCase().startsWith(w));
    if (weak) found.push(finding('weak-opener', `opens with "${weak}"`));
    for (const q of VAGUE) if (hasPhrase(t, q)) found.push(finding('vague-quantifier', `"${q}"`));
    if (FIRST_PERSON.test(t)) found.push(finding('i-slip', 'first person'));
    if (t.includes('—')) found.push(finding('em-dash', 'em dash'));
    const wc = wordCount(t);
    const longest = line.kind === 'para' ? Math.max(...t.split(/(?<=[.!?])\s+/).map(wordCount)) : wc;
    if (longest > 35) found.push(finding('wall-of-text', line.kind === 'para' ? `a ${longest}-word sentence` : `${wc} words`));
    if (line.kind === 'bullet' && RESULT_SECTIONS.test(line.section ?? '') && !/\d/.test(t) && !outcomeWords(t).size && !ACHIEVED.test(t) && wc > 3) found.push(finding('no-result', 'no number or outcome'));
    if (found.length) results.push({ line, findings: found });
  }
  return [...results, ...structureFindings(resume)].sort((a, b) => a.line.n - b.line.n)
    .reduce((acc, r) => {
      const same = acc.find((x) => x.line === r.line);
      if (same) same.findings.push(...r.findings);
      else acc.push(r);
      return acc;
    }, []);
}

// "FreelanceNov", "EarnipayFeb", "Bank2019": a PDF dropped the space or tab before a date.
const MONTHS = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December|Present|Current';
const GLUED = new RegExp(`\\b([A-Za-z]*[a-z])((?:${MONTHS})\\b|(?:19|20)\\d{2}\\b)`);
export function gluedWords(text) {
  const m = String(text).match(GLUED);
  return m ? { found: m[0], first: m[1], second: m[2] } : null;
}
// The same text with those joins split, for comparing an import with its source.
export const unglue = (text) => String(text).replace(new RegExp(GLUED.source, 'g'), '$1 $2').replace(/([a-z])([A-Z])/g, '$1 $2');

const STREET = /\b\d{1,6}\s+(?:[A-Za-z0-9.'-]+\s+){0,4}(street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|court|ct|way|place|pl|terrace|crescent|close)\b\.?/i;

// Checks across a role or the header, from common recruiter and coach advice.
function structureFindings(resume) {
  const out = [];
  const roles = new Map();
  for (const line of resume.lines) {
    const glued = line.kind !== 'blank' && gluedWords(line.text);
    if (glued) out.push({ line, findings: [finding('glued-words', `"${glued.found}" looks like "${glued.first}" and "${glued.second}" run together`)] });
    if (line.kind === 'header' && STREET.test(line.text)) out.push({ line, findings: [finding('street-address', 'a full street address. City and country are enough')] });
    if (line.kind !== 'bullet' || !line.entry || !RESULT_SECTIONS.test(line.section ?? '')) continue;
    const key = `${line.section}\u0000${line.entry}`;
    roles.set(key, [...(roles.get(key) ?? []), line]);
  }
  for (const bullets of roles.values()) {
    const seen = new Map();
    for (const line of bullets) {
      const w = firstWord(line.text);
      if (!w || w.length < 3) continue;
      if (seen.has(w)) out.push({ line, findings: [finding('repeated-opener', `"${line.text.split(/\s+/)[0]}" also opens another bullet in this role`)] });
      else seen.set(w, line);
    }
    if (bullets.length > 5) out.push({ line: bullets[5], findings: [finding('long-role', `${bullets.length} bullets in this role. Keep the strongest 3 to 5`)] });
  }
  return out;
}

// The import: resume.md must say what the original resume says, nothing more.
// source is the raw text extracted from the PDF or Word file.
export function checkImport(resumeText, source, facts = '') {
  const out = [];
  // A PDF often glues words ("FreelanceNov"). Writing them apart in resume.md is a fix, not a change.
  const loose = unglue(source);
  const inSource = (term) => hasTerm(source, term) || hasTerm(loose, term);
  const srcNums = numbers(source);
  const factNums = numbers(facts);
  const resNums = numbers(resumeText);
  for (const n of resNums) if (!srcNums.has(n) && !factNums.has(n)) out.push(finding('unfaithful-import', `"${n}" is in resume.md but not in your original. If it's true, add it to facts.md.`));
  for (const n of srcNums) if (!resNums.has(n)) out.push(finding('lost-on-import', `"${n}" is in your original but not in resume.md.`));
  const seen = new Set();
  for (const [lower, term] of terms(resumeText)) {
    if (seen.has(lower)) continue;
    seen.add(lower);
    if (!inSource(term) && !hasTerm(facts, term)) out.push(finding('unfaithful-import', `"${term}" is in resume.md but not in your original. If it's true, add it to facts.md.`));
  }
  for (const [lower, term] of terms(source)) {
    if (seen.has(`-${lower}`)) continue;
    seen.add(`-${lower}`);
    if (!hasTerm(resumeText, term) && !unglue(term).split(' ').every((p) => hasTerm(resumeText, p))) out.push(finding('lost-on-import', `"${term}" is in your original but not in resume.md.`));
  }
  return out;
}
