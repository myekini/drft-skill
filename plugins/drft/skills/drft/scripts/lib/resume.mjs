// The resume format: plain Markdown, one editable line per bullet or paragraph,
// each tagged with a stable id like {#b12}. Headings and the header block
// (name and contact lines above the first "##") carry no id, so they can't be
// edited by the AI at all. {lock} on a heading locks everything under it;
// {lock} on a line locks that line.

const MARK_RE = /\s*\{(#[a-z]\d+|lock)\}\s*$/;

export function parseResume(text) {
  const src = String(text).replace(/\r\n/g, '\n').split('\n');
  const lines = [];
  let section = null;
  let entry = null;
  let sectionLocked = false;
  let entryLocked = false;
  let seenSection = false;

  src.forEach((raw, i) => {
    let body = raw;
    let id = null;
    let lock = false;
    let m;
    while ((m = body.match(MARK_RE))) {
      if (m[1] === 'lock') lock = true;
      else id = m[1].slice(1);
      body = body.slice(0, m.index);
    }
    const trimmed = body.trim();
    let kind;
    if (!trimmed) kind = 'blank';
    else if (/^#\s/.test(trimmed)) kind = 'h1';
    else if (/^##\s/.test(trimmed)) {
      kind = 'h2';
      seenSection = true;
      section = trimmed.replace(/^##\s+/, '');
      entry = null;
      sectionLocked = lock;
      entryLocked = false;
    } else if (/^###\s/.test(trimmed)) {
      kind = 'h3';
      entry = trimmed.replace(/^###\s+/, '');
      entryLocked = lock;
    } else if (!seenSection) kind = 'header';
    else if (/^[-*•]\s+/.test(trimmed)) kind = 'bullet';
    else kind = 'para';

    const content =
      kind === 'bullet' ? trimmed.replace(/^[-*•]\s+/, '') : /^h\d$/.test(kind) ? trimmed.replace(/^#+\s+/, '') : trimmed;
    const editable = kind === 'bullet' || kind === 'para';
    lines.push({
      n: i + 1,
      raw,
      kind,
      text: content,
      id: editable ? id : null,
      locked: lock || (editable && (sectionLocked || entryLocked)),
      section,
      entry,
    });
  });

  const byId = new Map();
  for (const line of lines) if (line.id) byId.set(line.id, line);
  return { lines, byId };
}

export const editableLines = (parsed) => parsed.lines.filter((l) => l.kind === 'bullet' || l.kind === 'para');

// Give every editable line an id, keeping the ones it already has.
export function assignIds(text) {
  const parsed = parseResume(text);
  const seen = new Set();
  let max = 0;
  for (const l of parsed.lines) {
    const n = Number(l.id?.slice(1));
    if (Number.isFinite(n)) max = Math.max(max, n);
  }
  let added = 0;
  const out = parsed.lines.map((l) => {
    const editable = l.kind === 'bullet' || l.kind === 'para';
    if (!editable) return l.raw;
    if (l.id && !seen.has(l.id)) {
      seen.add(l.id);
      return l.raw;
    }
    const id = `b${++max}`;
    seen.add(id);
    added++;
    const cleaned = l.id ? l.raw.replace(new RegExp(`\\s*\\{#${l.id}\\}`), '') : l.raw;
    return `${cleaned.trimEnd()} {#${id}}`;
  });
  return { text: out.join('\n'), added };
}

// The resume as Markdown without ids or locks, with accepted edits applied
// and hidden lines left out. Nothing is ever removed from the base file.
// moves: [{ id, pos: 'before' | 'after', ref }] reorders a line within its role.
// adds: [{ after, text }] inserts a new bullet after a line.
export function arrange(parsed, { moves = [], adds = [] } = {}) {
  let order = [...parsed.lines];
  for (const m of moves) {
    const from = order.findIndex((l) => l.id === m.id);
    if (from < 0 || m.id === m.ref) continue;
    const [line] = order.splice(from, 1);
    const at = order.findIndex((l) => l.id === m.ref);
    if (at < 0) { order.splice(from, 0, line); continue; }
    order.splice(m.pos === 'after' ? at + 1 : at, 0, line);
  }
  const extra = new Map();
  for (const a of adds) extra.set(a.after, [...(extra.get(a.after) ?? []), a.text]);
  if (extra.size) {
    order = order.flatMap((l) => {
      const more = l.id ? extra.get(l.id) : null;
      return more ? [l, ...more.map((text) => ({ kind: 'bullet', text, id: null, section: l.section, entry: l.entry, added: true }))] : [l];
    });
  }
  return order;
}

export function render(parsed, { overrides = new Map(), hidden = new Set(), moves = [], adds = [] } = {}) {
  const out = [];
  for (const l of arrange(parsed, { moves, adds })) {
    if (l.id && hidden.has(l.id)) continue;
    const text = (l.id && overrides.get(l.id)) || l.text;
    if (l.kind === 'blank') out.push('');
    else if (l.kind === 'h1') out.push(`# ${text}`);
    else if (l.kind === 'h2') out.push(`## ${text}`);
    else if (l.kind === 'h3') out.push(`### ${text}`);
    else if (l.kind === 'bullet') out.push(`- ${text}`);
    else out.push(text);
  }
  // A section whose every line is hidden loses its heading too.
  const kept = [];
  for (let i = 0; i < out.length; i++) {
    if (out[i].startsWith('## ')) {
      let j = i + 1;
      while (j < out.length && !out[j].startsWith('## ') && !out[j].trim()) j++;
      if (j >= out.length || out[j].startsWith('## ')) {
        i = j - 1;
        continue;
      }
    }
    kept.push(out[i]);
  }
  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) =>
  esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');

// A clean, single-column, text-based page. Print it to PDF from any browser.
export function toHtml(markdown) {
  const lines = markdown.split('\n');
  const body = [];
  let list = false;
  let name = 'Resume';
  const close = () => {
    if (list) body.push('</ul>');
    list = false;
  };
  for (const line of lines) {
    const t = line.trim();
    if (!t) {
      close();
      continue;
    }
    if (t.startsWith('# ')) {
      close();
      name = t.slice(2);
      body.push(`<h1>${inline(name)}</h1>`);
    } else if (t.startsWith('## ')) {
      close();
      body.push(`<h2>${inline(t.slice(3))}</h2>`);
    } else if (t.startsWith('### ')) {
      close();
      const parts = t.slice(4).split(/\s+\|\s+/);
      const date = parts.length > 1 ? parts.pop() : '';
      body.push(`<div class="entry"><span>${parts.map(inline).join(' · ')}</span><span class="date">${inline(date)}</span></div>`);
    } else if (/^[-*•]\s+/.test(t)) {
      if (!list) body.push('<ul>');
      list = true;
      body.push(`<li>${inline(t.replace(/^[-*•]\s+/, ''))}</li>`);
    } else {
      close();
      body.push(`<p>${inline(t)}</p>`);
    }
  }
  close();
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)} - Resume</title>
<style>
  @page { size: auto; margin: 0.55in 0.6in; }
  * { box-sizing: border-box; }
  body { margin: 0 auto; max-width: 7.6in; padding: 0.4in 0.2in; color: #111; background: #fff;
         font: 10.5pt/1.42 "Helvetica Neue", Arial, sans-serif; }
  h1 { font-size: 20pt; font-weight: 600; letter-spacing: -0.01em; margin: 0 0 2pt; }
  h1 + p { color: #444; margin: 0 0 10pt; }
  h2 { font-size: 9.5pt; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase;
       border-bottom: 1px solid #ccc; padding-bottom: 2pt; margin: 14pt 0 6pt; }
  .entry { display: flex; justify-content: space-between; gap: 12pt; font-weight: 600; margin: 8pt 0 2pt; }
  .entry .date { font-weight: 400; color: #444; white-space: nowrap; }
  ul { margin: 2pt 0 0; padding-left: 14pt; }
  li { margin: 1.5pt 0; }
  p { margin: 3pt 0; }
  a { color: inherit; text-decoration: none; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
${body.join('\n')}
</body>
</html>
`;
}
