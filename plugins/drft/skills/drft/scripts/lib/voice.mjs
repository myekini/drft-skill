// A voice fingerprint measured from the resume itself. No AI involved: these
// are counts. The checks use it to tell an edit that sounds like you from one
// that sounds like a chatbot.

import { BUZZWORDS } from './tells.mjs';
import { FIRST_PERSON, firstWord, hasPhrase, isPast, wordCount, wordList } from './text.mjs';
import { editableLines } from './resume.mjs';

const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] : 0);

export function measureVoice(parsed) {
  const lines = editableLines(parsed);
  // Skills and similar lists aren't sentences, so they don't count towards voice.
  const bullets = lines.filter((l) => l.kind === 'bullet' && !/skill|language|tool|technolog|interest|certif/i.test(l.section ?? ''));
  const all = lines.map((l) => l.text).join('\n');
  const lengths = bullets.map((l) => wordCount(l.text)).sort((a, b) => a - b);

  const openers = new Map();
  let past = 0;
  for (const b of bullets) {
    const w = firstWord(b.text);
    if (!w) continue;
    openers.set(w, (openers.get(w) ?? 0) + 1);
    if (isPast(w)) past++;
  }

  const words = wordList(all);
  const british = words.filter((w) => /(optimis|organis|prioritis|analys|standardis|colour|behaviour|centre|licence)/.test(w)).length;
  const american = words.filter((w) => /(optimiz|organiz|prioritiz|analyz|standardiz|color|behavior|center|license)/.test(w)).length;

  return {
    lines: lines.length,
    bullets: bullets.length,
    medianWords: pct(lengths, 0.5),
    p90Words: pct(lengths, 0.9),
    openers: [...openers.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([w]) => w),
    pastTense: bullets.length ? Math.round((past / bullets.length) * 100) : 0,
    firstPerson: lines.some((l) => FIRST_PERSON.test(l.text)),
    emDash: all.includes('—'),
    digits: (all.match(/\d/g) ?? []).length > 0,
    percentSign: all.includes('%'),
    spelling: british > american ? 'British' : american > british ? 'American' : 'not enough signal',
    ownBuzzwords: BUZZWORDS.filter((b) => hasPhrase(all, b)),
    withResult: bullets.filter((b) => /\d/.test(b.text)).length,
  };
}

export function voiceMarkdown(v) {
  const yes = (b) => (b ? 'yes' : 'no');
  return `# Voice

Measured from resume.md by \`drft voice\`. No AI wrote this. Edits are checked against it.

| Signal | Yours |
|---|---|
| Editable lines | ${v.lines} (${v.bullets} bullets) |
| Words per bullet | median ${v.medianWords}, longest usual ${v.p90Words} |
| Opening verbs you use | ${v.openers.join(', ') || 'none yet'} |
| Bullets opening in past tense | ${v.pastTense}% |
| First person ("I", "my") | ${yes(v.firstPerson)} |
| Em dashes | ${yes(v.emDash)} |
| Numbers as digits | ${yes(v.digits)} |
| Percent sign | ${yes(v.percentSign)} |
| Spelling | ${v.spelling} |
| Bullets with a number | ${v.withResult} of ${v.bullets} |
| Buzzwords you chose yourself | ${v.ownBuzzwords.join(', ') || 'none'} |

## Rules this gives every edit

- Stay near ${v.medianWords} words. Never go past ${Math.round(v.p90Words * 1.35) || 30}.
- Open with verbs from your own list before reaching for new ones.
- ${v.firstPerson ? 'First person is part of your style. Keep it consistent.' : 'No "I", "my" or "me". You don’t write that way.'}
- ${v.emDash ? 'Em dashes are yours to use.' : 'No em dashes. You never use them, and recruiters read them as AI.'}
- ${v.spelling === 'not enough signal' ? 'Keep whatever spelling the line already uses.' : `${v.spelling} spelling.`}
`;
}
