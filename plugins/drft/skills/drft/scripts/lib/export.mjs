// Files to send: a Word document built here with no dependencies, and a PDF
// printed by a Chromium browser already on the machine (Chrome, Edge, Chromium, Brave).
// Both are single-column, real text, no tables: what applicant tracking systems read best.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// ---------- a minimal zip (stored, no compression) ----------

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function zip(files) {
  const locals = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of files) {
    const data = Buffer.from(content, 'utf8');
    const fname = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(0, 8); // stored
    local.writeUInt32LE(0, 10); // time and date
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(fname.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, fname, data);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(0, 10);
    entry.writeUInt32LE(0, 12);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(fname.length, 28);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, fname);
    offset += 30 + fname.length + data.length;
  }
  const dirSize = central.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dirSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...central, end]);
}

// ---------- one layout for the page, the PDF and the Word file ----------
//
// Centered name, title and contact links; uppercase section headings over a rule;
// "Title | Organisation" with the dates right-aligned; an italic line under a role;
// hanging bullets; bold labels on "Label: items" lines. Calibri 9.5pt, navy accents.

const NAVY = '1F2A44';
const LINK = '1F4E8C';
const US = /\b(USA|U\.S\.|United States|Canada|AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|ON|BC|AB|QC)\b/;
const DATE = /\b(19|20)\d{2}\b|present|current|now/i;

const urlish = (s) => /@|https?:\/\/|www\.|\b[\w-]+\.(com|io|dev|org|net|me|co|ai|app|uk|ng)\b/i.test(s);
function hrefFor(item) {
  const md = item.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
  if (md) return { text: md[1], href: md[2] };
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(item)) return { text: item, href: `mailto:${item}` };
  if (urlish(item) && !/\s/.test(item)) return { text: item, href: /^https?:\/\//.test(item) ? item : `https://${item}` };
  return { text: item, href: null };
}

// Markdown (as rendered by drft) → blocks.
export function layout(markdown) {
  const blocks = [];
  let inHeader = false;
  let section = '';
  let afterEntry = false;
  for (const line of markdown.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    if (t.startsWith('# ')) { blocks.push({ type: 'name', text: t.slice(2) }); inHeader = true; continue; }
    if (t.startsWith('## ')) { inHeader = false; section = t.slice(3); afterEntry = false; blocks.push({ type: 'section', text: section }); continue; }
    if (inHeader) {
      // A plain line with no links, digits or commas is a title; anything else is contact details.
      const tagline = !urlish(t) && !/\d|,/.test(t) && !blocks.some((b) => b.type === 'contact');
      blocks.push(tagline ? { type: 'tagline', text: t } : { type: 'contact', items: t.split(/\s+[·|•]\s+/).map(hrefFor) });
      continue;
    }
    if (t.startsWith('### ')) {
      const parts = t.slice(4).split(/\s+\|\s+/);
      const date = parts.length > 1 && DATE.test(parts[parts.length - 1]) ? parts.pop() : '';
      blocks.push({ type: 'entry', title: parts[0], org: parts.slice(1).join(' | '), date });
      afterEntry = true;
      continue;
    }
    const isBullet = /^[-*•]\s+/.test(t);
    const text = t.replace(/^[-*•]\s+/, '');
    if (!isBullet && afterEntry && text.length <= 100) { blocks.push({ type: 'sub', text }); afterEntry = false; continue; }
    afterEntry = false;
    const m = text.match(/^([^:]{2,40}):\s+(\S.*)$/);
    const labelled = m && m[1].split(/\s+/).length <= 4 && (!isBullet || /skill|tool|technolog|language|certif/i.test(section));
    blocks.push({ type: isBullet ? 'bullet' : 'para', text: labelled ? m[2] : text, label: labelled ? m[1] : null });
  }
  return blocks;
}

// A4 unless the contact block points to the US or Canada.
export function pageFor(markdown, choice) {
  if (choice === 'a4' || choice === 'letter') return choice;
  const header = markdown.split(/\n##\s/)[0];
  return US.test(header) ? 'letter' : 'a4';
}

const PAGE = {
  a4: { css: 'A4', w: 11906, h: 16838 },
  letter: { css: 'letter', w: 12240, h: 15840 },
};
// Margins: 0.6in sides, 0.4in top, 0.35in bottom.
const MARGIN = { side: 864, top: 576, bottom: 504 };

// ---------- the page (and the PDF printed from it) ----------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (s) =>
  keepHyphens(esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>'));
// Keep hyphenated words whole: a PDF line break at the hyphen reads as "spendcategorization" to a parser.
const keepHyphens = (html) => html.split(/(<[^>]+>)/).map((p) => (p.startsWith('<') ? p : p.replace(/[^\s<>]*\w-\w[^\s<>]*/g, (m) => `<span class="nb">${m}</span>`))).join('');

export function toHtml(markdown, { page } = {}) {
  const size = PAGE[pageFor(markdown, page)];
  const body = [];
  let list = false;
  let name = 'Resume';
  const close = () => { if (list) body.push('</ul>'); list = false; };
  for (const b of layout(markdown)) {
    if (b.type !== 'bullet') close();
    if (b.type === 'name') { name = b.text; body.push(`<h1>${inline(b.text)}</h1>`); }
    else if (b.type === 'tagline') body.push(`<p class="tagline">${inline(b.text)}</p>`);
    else if (b.type === 'contact') body.push(`<p class="contact">${b.items.map((i) => (i.href ? `<a href="${esc(i.href)}">${esc(i.text)}</a>` : inline(i.text))).join('<span class="sep">|</span>')}</p>`);
    else if (b.type === 'section') body.push(`<h2>${inline(b.text)}</h2>`);
    else if (b.type === 'entry') body.push(`<div class="entry"><span><strong>${inline(b.title)}</strong>${b.org ? `<span class="sep">|</span>${inline(b.org)}` : ''}</span>${b.date ? `<strong class="date">${inline(b.date)}</strong>` : ''}</div>`);
    else if (b.type === 'sub') body.push(`<p class="sub">${inline(b.text)}</p>`);
    else {
      const content = `${b.label ? `<strong>${inline(b.label)}:</strong> ` : ''}${inline(b.text)}`;
      if (b.type === 'bullet') { if (!list) body.push('<ul>'); list = true; body.push(`<li>${content}</li>`); }
      else body.push(`<p>${content}</p>`);
    }
  }
  close();
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name.replace(/\*\*/g, ''))} - Resume</title>
<style>
  @page { size: ${size.css}; margin: 0.4in 0.6in 0.35in; }
  * { box-sizing: border-box; }
  body { margin: 0 auto; max-width: ${size.css === 'A4' ? '7.07in' : '7.3in'}; padding: 0.4in 0; color: #000; background: #fff;
         font: 9.5pt/1.22 Calibri, Carlito, "Segoe UI", Arial, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  h1 { color: #${NAVY}; font-size: 18pt; font-weight: 700; text-align: center; margin: 0; line-height: 1.15; }
  .tagline { font-size: 10.5pt; font-weight: 700; text-align: center; margin: 0 0 1pt; }
  .contact { text-align: center; margin: 0 0 1pt; }
  .contact a { color: #${LINK}; text-decoration: underline; }
  .sep { padding: 0 0.45em; }
  h2 { color: #${NAVY}; font-size: 10pt; font-weight: 700; text-transform: uppercase; margin: 5pt 0 2pt; padding-bottom: 1pt; border-bottom: 0.75pt solid #${NAVY}; break-after: avoid; }
  .entry { display: flex; justify-content: space-between; gap: 12pt; margin: 3pt 0 0; break-after: avoid; }
  .entry .date, .nb { white-space: nowrap; }
  .sub { font-size: 9pt; font-style: italic; margin: 0; break-after: avoid; }
  ul { margin: 0; padding-left: 12.5pt; }
  li { margin: 0.5pt 0 0; padding-left: 0; }
  li::marker { content: "•  "; }
  p { margin: 0; }
  a { color: inherit; text-decoration: none; }
  @media print { body { padding: 0; max-width: none; } }
</style>
</head>
<body>
${body.join('\n')}
</body>
</html>
`;
}

// ---------- Word ----------

const x = esc;

// **bold** and [text](url) become runs; links keep their text.
function runs(text, rPr = '') {
  const out = [];
  const plain = String(text).replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1');
  for (const part of plain.split(/(\*\*.+?\*\*)/g)) {
    if (!part) continue;
    const strong = /^\*\*.+\*\*$/.test(part);
    const t = strong ? part.slice(2, -2) : part;
    out.push(`<w:r><w:rPr>${rPr}${strong ? '<w:b/>' : ''}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`);
  }
  return out.join('');
}
const p = (pPr, body) => `<w:p><w:pPr>${pPr}</w:pPr>${body}</w:p>`;

export function toDocx(markdown, { page } = {}) {
  const size = PAGE[pageFor(markdown, page)];
  const tab = size.w - 2 * MARGIN.side;
  const links = [];
  const body = [];
  for (const b of layout(markdown)) {
    if (b.type === 'name') body.push(p('<w:jc w:val="center"/><w:spacing w:after="0"/>', runs(b.text, `<w:b/><w:color w:val="${NAVY}"/><w:sz w:val="36"/><w:szCs w:val="36"/>`)));
    else if (b.type === 'tagline') body.push(p('<w:jc w:val="center"/><w:spacing w:after="20"/>', runs(b.text, '<w:b/><w:sz w:val="21"/><w:szCs w:val="21"/>')));
    else if (b.type === 'contact') {
      const parts = b.items.map((i) => {
        if (!i.href) return runs(i.text);
        links.push(i.href);
        return `<w:hyperlink r:id="rIdL${links.length}"><w:r><w:rPr><w:color w:val="${LINK}"/><w:u w:val="single"/></w:rPr><w:t xml:space="preserve">${x(i.text)}</w:t></w:r></w:hyperlink>`;
      });
      body.push(p('<w:jc w:val="center"/><w:spacing w:after="20"/>', parts.join(runs('  |  '))));
    } else if (b.type === 'section') body.push(p(`<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="${NAVY}"/></w:pBdr><w:spacing w:before="100" w:after="40"/>`, runs(b.text.toUpperCase(), `<w:b/><w:color w:val="${NAVY}"/><w:sz w:val="20"/><w:szCs w:val="20"/>`)));
    else if (b.type === 'entry') body.push(p(`<w:keepNext/><w:tabs><w:tab w:val="right" w:pos="${tab}"/></w:tabs><w:spacing w:before="60"/>`, runs(b.title, '<w:b/>') + (b.org ? runs(`  |  ${b.org}`) : '') + (b.date ? `<w:r><w:rPr><w:b/></w:rPr><w:tab/></w:r>${runs(b.date, '<w:b/>')}` : '')));
    else if (b.type === 'sub') body.push(p('<w:keepNext/>', runs(b.text, '<w:i/><w:sz w:val="18"/><w:szCs w:val="18"/>')));
    else {
      const content = (b.label ? runs(`${b.label}: `, '<w:b/>') : '') + runs(b.text);
      // List numbering on the paragraph itself: Word, Google Docs and resume parsers read it there.
      if (b.type === 'bullet') body.push(p('<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:before="10"/><w:ind w:left="259" w:hanging="202"/>', content));
      else body.push(p('', content));
    }
  }

  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<w:body>${body.join('')}<w:sectPr><w:pgSz w:w="${size.w}" w:h="${size.h}"/><w:pgMar w:top="${MARGIN.top}" w:right="${MARGIN.side}" w:bottom="${MARGIN.bottom}" w:left="${MARGIN.side}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body>
</w:document>`;

  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:color w:val="000000"/><w:sz w:val="19"/><w:szCs w:val="19"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="${LINK}"/><w:u w:val="single"/></w:rPr></w:style>
</w:styles>`;

  const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="259" w:hanging="202"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/></w:rPr></w:lvl></w:abstractNum>
<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
</w:numbering>`;

  const rels = links.map((href, i) => `<Relationship Id="rIdL${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${x(href)}" TargetMode="External"/>`).join('');
  return zip([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
    ['word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>${rels}</Relationships>`],
    ['word/document.xml', document],
    ['word/styles.xml', styles],
    ['word/numbering.xml', numbering],
  ]);
}

// ---------- PDF ----------

function browserCandidates() {
  const env = process.env;
  if (process.platform === 'win32') {
    const roots = [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean);
    return roots.flatMap((r) => [
      path.join(r, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(r, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(r, 'Chromium', 'Application', 'chrome.exe'),
      path.join(r, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
    ]);
  }
  if (process.platform === 'darwin') {
    return ['Google Chrome', 'Microsoft Edge', 'Chromium', 'Brave Browser'].map((app) => `/Applications/${app}.app/Contents/MacOS/${app}`);
  }
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser'];
  return (env.PATH ?? '').split(path.delimiter).filter(Boolean).flatMap((d) => names.map((n) => path.join(d, n)));
}

export function findBrowser() {
  if (process.env.DRFT_BROWSER) return fs.existsSync(process.env.DRFT_BROWSER) ? process.env.DRFT_BROWSER : null;
  return browserCandidates().find((p) => { try { return fs.statSync(p).isFile(); } catch { return false; } }) ?? null;
}

// Print an HTML file to PDF. Returns the browser used, or null if there is none or it failed.
export function toPdf(htmlFile, pdfFile) {
  if (process.env.DRFT_NO_PDF) return null;
  const browser = findBrowser();
  if (!browser) return null;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'drft-pdf-'));
  try {
    fs.rmSync(pdfFile, { force: true });
    spawnSync(browser, [
      '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      `--user-data-dir=${profile}`, '--no-pdf-header-footer', '--print-to-pdf-no-header',
      `--print-to-pdf=${path.resolve(pdfFile)}`, pathToFileURL(path.resolve(htmlFile)).href,
    ], { stdio: 'ignore', timeout: 60000, windowsHide: true });
    return fs.existsSync(pdfFile) && fs.statSync(pdfFile).size > 0 ? path.basename(browser) : null;
  } catch {
    return null;
  } finally {
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

// "Alex Morgan" → "Alex-Morgan-Resume". Falls back to "Resume".
export function fileStem(markdown) {
  const name = (markdown.match(/^#\s+(.+)$/m)?.[1] ?? '').replace(/\*\*|\[|\]\([^)]*\)/g, '');
  const words = name.normalize('NFKD').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().split(/\s+/).filter(Boolean).slice(0, 4);
  return words.length ? `${words.join('-')}-Resume` : 'Resume';
}

// Pages in a PDF Chrome printed: count page objects, not the page tree.
export function pageCount(pdfFile) {
  try {
    const text = fs.readFileSync(pdfFile).toString('latin1');
    return (text.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length || null;
  } catch {
    return null;
  }
}
