#!/usr/bin/env node
// fetch-left-theory.mjs — the Left, in its own words: feminisms, Marxisms and
// what came after them, deconstruction, metamodernism, and the disabled, Indian,
// Indigenous and anti-colonial thinkers who argued with all of them.
//
//  22-commons/left-theory/  whole works or whole essays, each public domain in
//                           the US or carrying a stated Creative Commons licence
//
// LP22 decides what is here: a text is VENDED only with evidence of the rights,
// written per item below and copied into the file's frontmatter and the
// manifest. Everything else is a pointer (pointers/pointers.json, ids `left-*`).
// The rights of a translation are judged on the translator's edition.
//
//   node scripts/fetch-left-theory.mjs                 # everything missing
//   node scripts/fetch-left-theory.mjs --only spivak   # ids containing "spivak"
//   node scripts/fetch-left-theory.mjs --check         # re-hash the held files against the manifest, no network
//   node scripts/fetch-left-theory.mjs --cache <dir>   # keep the downloads (default: the system temp folder)
//
// One request at a time, 11 s apart (the longest crawl delay asked by a site
// used here is 10 s). Needs pdftotext (poppler) for the PDF items.
// Every regular expression here is about file format (markup, page furniture),
// never about language. // regex-ok: markup and page furniture

import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'url';
import { wordsIn, sleep, MIN_WORDS } from './lib/corpus-util.mjs';
import { SOURCES } from './left-theory-sources.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTDIR = '22-commons/left-theory';
const OUT = path.join(ROOT, OUTDIR);
const MANIFEST = path.join(ROOT, 'manifests', 'left-theory-manifest.json');
const UA = 'live_priors corpus builder';
const DELAY_MS = 11000;

const arg = name => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const CACHE = arg('--cache') || path.join(os.tmpdir(), 'left-theory-cache');
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

let last = 0;
async function download(url, cookiePage) {
  const file = path.join(CACHE, sha256(url).slice(0, 24));
  if (fs.existsSync(file)) return fs.readFileSync(file);
  const headers = { 'User-Agent': UA };
  if (cookiePage) { // the site hands its files only to a visitor who has opened the book's page
    const page = await fetch(cookiePage, { headers, signal: AbortSignal.timeout(60000) });
    headers.Cookie = page.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
    headers.Referer = cookiePage;
    last = Date.now();
  }
  await sleep(Math.max(0, last + DELAY_MS - Date.now()));
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(240000) });
  last = Date.now();
  // A refusal is an answer: no retry, no other address, no other name.
  if (!res.ok) throw new Error(`${res.status} at ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(file, buf);
  return buf;
}

const NAMED = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', hellip: '…', sect: '§', copy: '©', middot: '·', deg: '°', pound: '£', frac12: '½', frac14: '¼', frac34: '¾', ensp: ' ', emsp: ' ', thinsp: ' ', shy: '', oelig: 'œ', aelig: 'æ', AElig: 'Æ', szlig: 'ß', ordm: 'º', ordf: 'ª', iexcl: '¡', iquest: '¿', times: '×', dagger: '†', Dagger: '‡', bull: '•', zwnj: '', lrm: '' };
const ACCENT = { grave: '\u0300', acute: '\u0301', circ: '\u0302', tilde: '\u0303', uml: '\u0308', ring: '\u030a', cedil: '\u0327', caron: '\u030c' };
function entities(s) {
  return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&([A-Za-z][A-Za-z0-9]*);/g, (m, n) => {
      if (n in NAMED) return NAMED[n];
      const a = n.match(/^([A-Za-z])(grave|acute|circ|tilde|uml|ring|cedil|caron)$/);
      if (a) return (a[1] + ACCENT[a[2]]).normalize('NFC');
      throw new Error(`entity not known: ${m}`);
    });
}

function tidy(s) {
  return s.normalize('NFC').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').replace(/[\u00ad\u200b\u200e\u200f]/g, '')
    .replace(/[\t\u00a0 ]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Remove balanced <tag …attr matching re…> … </tag> elements. */
function dropElements(html, re) {
  for (;;) {
    const m = html.match(re);
    if (!m) return html;
    const tag = m[0].match(/^<(\w+)/)[1];
    const walk = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    walk.lastIndex = m.index;
    let depth = 0, end = html.length, w;
    while ((w = walk.exec(html))) { depth += w[1] ? -1 : 1; if (depth === 0) { end = walk.lastIndex; break; } }
    html = html.slice(0, m.index) + html.slice(end);
  }
}

function htmlToText(html, src) {
  let h = html;
  if (src.from) { const i = h.search(src.from); if (i < 0) throw new Error(`start mark not found: ${src.from}`); h = h.slice(i); }
  if (src.to) { const i = h.search(src.to); if (i < 0) throw new Error(`end mark not found: ${src.to}`); h = h.slice(0, i); }
  h = h.replace(/ data-(mw|ooui)=('[^']*'|"[^"]*")/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|sup class="reference"[^>]*|head)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  for (const re of src.drop || []) h = dropElements(h, re);
  h = h.replace(/\s+/g, ' ').replace(/<br\b[^>]*>/gi, '\n')
    .replace(/<\/?(p|div|h[1-6]|li|ul|ol|dl|dt|dd|blockquote|tr|table|hr|center|section|article|pre)\b[^>]*>/gi, '\n\n')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '');
  return tidy(entities(h));
}

function gutenbergText(raw) {
  const a = raw.indexOf('*** START OF'), b = raw.indexOf('*** END OF');
  if (a < 0 || b < 0) throw new Error('Gutenberg marks not found');
  return raw.slice(raw.indexOf('\n', a) + 1, b).normalize('NFC').replace(/\r\n?/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim();
}

function wikitext(raw, src) {
  let t = raw;
  if (src.from) t = t.slice(t.search(src.from));
  if (src.to) { const i = t.search(src.to); if (i > 0) t = t.slice(0, i); }
  if (!src.from) t = t.replace(/^\s*\{\{Encabezado[\s\S]*?\n\}\}/, '');
  t = t.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>/]*>([\s\S]*?)<\/ref>/gi, ' [$1] ').replace(/<ref[^>]*\/>/gi, '')
    .replace(/\[\[(?:Categor[ií]a|Category|分类|分類):[^\]]*\]\]/gi, '');
  for (const [re, to] of src.templates || []) t = t.replace(re, to);
  t = t.replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/\[\[([^\]]*)\]\]/g, '$1')
    .replace(/'{2,}/g, '').replace(/^=+\s*(.*?)\s*=+\s*$/gm, '\n$1\n').replace(/<br\b[^>]*>/gi, '\n').replace(/<\/?[a-z][^>]*>/gi, '');
  const left = t.match(/\{\{[^}]*\}\}|\{\||\[\[/);
  if (left) throw new Error(`wiki markup left: ${left[0].slice(0, 80)}`);
  return tidy(entities(t));
}

/** PDF text without page furniture. What was removed is returned, so the manifest can say so. */
function pdfText(buf, src) {
  const tmp = path.join(CACHE, 'work.pdf');
  fs.writeFileSync(tmp, buf);
  const range = src.pages ? ['-f', String(src.pages[0]), '-l', String(src.pages[1])] : [];
  // Symbol fonts without a character map come out as U+F0xx: the low byte is the character.
  const raw = execFileSync('pdftotext', ['-q', '-enc', 'UTF-8', ...range, tmp, '-'], { maxBuffer: 1 << 28, encoding: 'utf8' })
    .replace(/[\uf020-\uf0ff]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xf000));
  fs.unlinkSync(tmp);
  const removed = {};
  const pages = raw.split('\f').map(p => {
    const lines = p.split('\n').map(l => l.replace(/\u2010/g, '-').replace(/[\t\u00a0\u00ad ]+/g, ' ').trim());
    const filled = lines.map((l, i) => (l ? i : -1)).filter(i => i >= 0);
    const n = src.edge ?? 4;
    const edge = new Set([...filled.slice(0, n), ...filled.slice(-n)]);
    const drop = i => {
      const l = lines[i];
      const hit = src.anywhere?.some(re => re.test(l)) || (edge.has(i) && (/^\d{1,3}$/.test(l) || src.heads.some(re => re.test(l))));
      if (hit && src.keepFirstHead && !/\d/.test(l) && !(l in removed)) { removed[l] = 0; return false; }
      if (hit) { const k = l.replace(/\d+/g, '#'); removed[k] = (removed[k] || 0) + 1; }
      return hit;
    };
    return lines.filter((l, i) => !l || !drop(i)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  });
  return { text: tidy(pages.filter(Boolean).join('\n\n')), removed };
}

const yaml = v => (/[:#"']|^[\s\-[{]/.test(v) ? JSON.stringify(v) : v);
function frontmatter(s) {
  const f = { title: s.title, author: s.author, ...(s.translator ? { translator: s.translator } : {}), date: s.date, collection: OUTDIR, tradition: s.tradition, note: s.note, source: s.source, source_url: s.urls[0], language: s.language, license: s.license, rights_evidence: s.evidence, ...(s.elsewhere ? { rights_elsewhere: s.elsewhere } : {}), ...(s.text ? { text: s.text } : {}) };
  return ['---', ...Object.entries(f).map(([k, v]) => `${k}: ${yaml(String(v))}`), '---', ''].join('\n');
}

async function build(s) {
  if (s.kind === 'held') {
    // Read off page images by hand-corrected OCR; no script can make it again. Checked: the scan is the same scan.
    const got = sha256(await download(s.urls[0]));
    if (got !== s.scanSha256) throw new Error(`the scan changed: ${got}`);
    const held = fs.readFileSync(path.join(OUT, `${s.id}.txt`), 'utf8');
    return { text: held.slice(held.indexOf('\n---\n') + 5).trim(), removed: null };
  }
  const parts = [], removed = {};
  for (const url of s.urls) {
    const buf = await download(url, s.cookiePage);
    if (s.kind === 'pdf') { const r = pdfText(buf, s); parts.push(r.text); for (const [k, v] of Object.entries(r.removed)) removed[k] = (removed[k] || 0) + v; continue; }
    const raw = buf.toString('utf8');
    const text = s.charset ? new TextDecoder(s.charset).decode(buf) : raw;
    if (text.includes('\uFFFD')) throw new Error(`not valid ${s.charset || 'UTF-8'}: ${url}`);
    if (s.kind === 'gutenberg') parts.push(gutenbergText(text));
    else if (s.kind === 'html') parts.push(htmlToText(text, s));
    else if (s.kind === 'wikitext') parts.push((s.partTitle ? `${decodeURIComponent(url.split('?')[0].split('/').pop()).replace(/_/g, ' ')}\n\n` : '') + wikitext(text, s));
    else if (s.kind === 'plain') parts.push(text.normalize('NFC').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').trim());
    else throw new Error(`kind ${s.kind}`);
  }
  let whole = parts.join('\n\n\n');
  for (const [re, to] of s.scrub || []) whole = whole.replace(re, to);
  return { text: whole.trim(), removed: Object.keys(removed).length ? removed : null };
}

function check() {
  const m = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  let bad = 0;
  for (const p of m.pulled) {
    const b = fs.existsSync(path.join(ROOT, p.file)) ? fs.readFileSync(path.join(ROOT, p.file)) : null;
    const t = b?.toString('utf8') ?? '';
    const why = !b ? 'missing' : sha256(b) !== p.sha256 ? 'sha256 differs' : t !== t.normalize('NFC') ? 'not NFC' : t.includes('\uFFFD') ? 'not UTF-8' : wordsIn(t) !== p.words ? 'word count differs' : '';
    if (why) bad++;
    console.log(`${why ? '✗' : '✓'} ${p.file} ${why}`);
  }
  const listed = new Set(m.pulled.map(p => path.basename(p.file)));
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.txt') && !listed.has(f)) { bad++; console.log(`✗ ${f} is not in the manifest`); }
  console.log(`${m.pulled.length} files, ${bad} wrong`);
  process.exit(bad ? 1 : 0);
}

async function main() {
  if (process.argv.includes('--check')) return check();
  const only = arg('--only');
  fs.mkdirSync(OUT, { recursive: true });
  const old = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { pulled: [] };
  const rows = new Map(old.pulled.map(p => [p.id, p]));
  const failed = [];
  for (const s of SOURCES) {
    if (only ? !s.id.includes(only) : rows.has(s.id) && fs.existsSync(path.join(OUT, `${s.id}.txt`))) continue;
    try {
      const { text, removed } = await build(s);
      const file = `${OUTDIR}/${s.id}.txt`;
      const bytes = Buffer.from(frontmatter(s) + text + '\n', 'utf8');
      const words = wordsIn(bytes.toString('utf8'));
      if (words < MIN_WORDS) throw new Error(`${words} words, under the floor`);
      fs.writeFileSync(path.join(ROOT, file), bytes);
      rows.set(s.id, { id: s.id, file, title: s.title, author: s.author, date: s.date, tradition: s.tradition, language: s.language, license: s.license, rights_evidence: s.evidence, source_urls: s.urls, ...(s.scanSha256 ? { source_sha256: s.scanSha256 } : {}), ...(s.pages ? { pdf_pages: s.pages } : {}), ...(removed ? { page_furniture_removed: removed } : {}), words, bytes: bytes.length, sha256: sha256(bytes), fetched_at: new Date().toISOString().slice(0, 10) });
      console.log(`  ✓ ${s.id} (${words} w)`);
    } catch (e) { failed.push(s.id); console.log(`  ✗ ${s.id}: ${e.message}`); }
    const pulled = SOURCES.map(x => rows.get(x.id)).filter(Boolean);
    fs.writeFileSync(MANIFEST, JSON.stringify({ purpose: 'left theory in its own words: feminisms, Marxisms, deconstruction, metamodernism, disability, Indigenous and anti-colonial left', rule: 'POLICIES.md LP22: vended only with evidence of rights; the rest are pointers left-*', script: 'scripts/fetch-left-theory.mjs', pulled }, null, 1) + '\n');
  }
  console.log(`\n${rows.size} held${failed.length ? `, ${failed.length} failed: ${failed.join(', ')}` : ''}`);
}
main().catch(e => { console.error(e); process.exit(1); });
