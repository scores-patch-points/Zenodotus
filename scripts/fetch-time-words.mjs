#!/usr/bin/env node
// Fetch the primary sources behind a study of time-words: Sanskrit, Pali,
// Chinese, Arabic, Hebrew, K'iche', Aymara originals and three older English
// translations. Only public-domain or openly licensed text is vended; what is
// closed, or carries no stated licence, is a pointer in pointers/pointers.json
// (ids listed in POINTERS below), never bytes.
//
// Every document must carry the strings in its `must` list (so a navigation or
// error page is rejected, not saved) and clear the 600-word floor. Short Pali
// passages are aggregated into one document for that reason.
//
//   node scripts/fetch-time-words.mjs
//   node scripts/fetch-time-words.mjs --only maitri,rashi-exodus-21
//   node scripts/fetch-time-words.mjs --cache /some/dir   # reuse responses

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { wordsIn, sleep, MIN_WORDS } from './lib/corpus-util.mjs';
import { mediaWikiApi } from './lib/wikisource.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const MANIFEST = path.join(ROOT, 'manifests', 'time-words-manifest.json');
const UA = 'corpus-builder/1.0 (educational corpus)';
const RULE = '\n\n' + '─'.repeat(60) + '\n\n';

const SANSKRIT = '11-multi-language/sanskrit-originals';
const CHINESE = '11-multi-language/chinese-originals';
const ARABIC = '11-multi-language/arabic-originals';
const AYMARA = '11-multi-language/aymara-originals';
const MAYAN = '11-multi-language/mayan-originals';
const ENGLISH = '11-multi-language/translations-en';

const POINTERS = [
  'gretil-visuddhimagga',
  'gretil-ayaranga',
  'gretil-uttarajjhaya',
  'sat-shobogenzo-uji-bussho',
  'christenson-popol-vuh',
  'getty-florentine-codex-book-4',
  'allen-book-of-the-dead-saoc37',
  'anklesaria-greater-bundahishn',
];

const ALREADY_HELD = [
  { work: '禮記 (Liji, 49 chapters)', file: '24-global-literature/zh/zh-24048-Anonymous.txt' },
  { work: 'DN 16 (Pali and English)', file: '14-holy-texts/pali-suttas/dn16.txt' },
  { work: 'Mishnah Berakhot chapter 9 (inside the Bavli tractate)', file: '14-holy-texts/talmud-bavli/berakhot.txt' },
];

// ----------------------------------------------------------------- transport

let cacheDir = null;

async function get(url, { pauseMs = 1000, retries = 5 } = {}) {
  const key = cacheDir && path.join(cacheDir, crypto.createHash('sha1').update(url).digest('hex'));
  if (key && fs.existsSync(key)) return fs.readFileSync(key, 'utf8');
  await sleep(pauseMs);
  for (let attempt = 0; attempt < retries; attempt++) {
    let delay = 3000 * (attempt + 1);
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(180000) });
      if (res.ok) {
        const text = await res.text();
        if (key) fs.writeFileSync(key, text, 'utf8');
        return text;
      }
      if (res.status === 404) break;
      if (res.status === 429) delay = Math.max(Number(res.headers.get('retry-after')) * 1000 || 0, delay * 4);
    } catch { /* retry */ }
    await sleep(delay);
  }
  throw new Error(`fetch failed: ${url}`);
}

const apis = new Map();
function wiki(lang) {
  if (!apis.has(lang)) {
    const api = mediaWikiApi(`https://${lang}.wikisource.org/w/api.php`, { userAgent: UA, pauseMs: 1200, backoffMs: 4000 });
    apis.set(lang, async params => {
      const key = cacheDir && path.join(cacheDir, crypto.createHash('sha1').update(lang + JSON.stringify(params)).digest('hex'));
      if (key && fs.existsSync(key)) return JSON.parse(fs.readFileSync(key, 'utf8'));
      const data = await api(params);
      if (!data) throw new Error(`wikisource ${lang} request failed: ${JSON.stringify(params)}`);
      if (key && !data.error) fs.writeFileSync(key, JSON.stringify(data), 'utf8');
      return data;
    });
  }
  return apis.get(lang);
}

// -------------------------------------------------------------------- markup

const NAMED = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", mdash: '—', ndash: '–', hellip: '…',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', sect: '§', para: '¶', deg: '°', middot: '·',
  times: '×', laquo: '«', raquo: '»', aelig: 'æ', AElig: 'Æ', oelig: 'œ', oslash: 'ø', szlig: 'ß',
  frac12: '½', frac14: '¼', frac34: '¾', copy: '©', thorn: 'þ', eth: 'ð', iexcl: '¡', iquest: '¿', circ: 'ˆ',
};
const ACCENTS = { acute: '́', grave: '̀', circ: '̂', uml: '̈', tilde: '̃', ring: '̊', cedil: '̧', caron: '̌' };

function decode(s) {
  return s
    // regex-ok: HTML numeric character reference (file format)
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    // regex-ok: HTML hexadecimal character reference (file format)
    .replace(/&#[xX]([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    // regex-ok: HTML accented-letter entity (file format)
    .replace(/&([A-Za-z])(acute|grave|circ|uml|tilde|ring|cedil|caron);/g, (_, c, a) => (c + ACCENTS[a]).normalize('NFC'))
    // regex-ok: HTML named entity (file format)
    .replace(/&([A-Za-z0-9]+);/g, (m, n) => NAMED[n] ?? m);
}

const VOID = new Set(['br', 'img', 'hr', 'meta', 'link', 'input', 'wbr', 'source', 'area', 'col', 'base']);
const BLOCK = new Set(['p', 'div', 'br', 'li', 'tr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'ul', 'ol', 'dl', 'dd', 'dt', 'hr', 'center', 'blockquote', 'pre']);
const DROP_CLASS = new Set(['ws-header', 'noprint', 'ws-noexport', 'mw-editsection', 'catlinks', 'printfooter', 'licenseContainer', 'licensetpl', 'reference', 'references', 'mw-references-wrap', 'reflist', 'variant-tooltip', 'sisitem', 'toc', 'mw-empty-elt']);
const DROP_ID = new Set(['headerContainer', 'headertemplate', 'toc', 'ws-data', 'menu']);

/** Tag-aware text extraction: whole subtrees of page chrome are skipped, block
 *  elements break lines, inline elements add nothing. `collapse` treats source
 *  line breaks as spaces (hand-written HTML). */
function htmlToText(html, { collapse = false } = {}) {
  // regex-ok: HTML comment, declaration and tag tokens (file format)
  const tokens = html.split(/(<!--[\s\S]*?-->|<[^>]*>)/);
  const stack = [];
  let skipFrom = -1;
  let out = '';
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (i % 2 === 0) {
      if (skipFrom < 0) out += collapse ? tok.replace(/\s+/g, ' ') : tok; // regex-ok: HTML source whitespace (file format)
      continue;
    }
    // regex-ok: HTML tag name (file format)
    const tag = tok.match(/^<\/?([A-Za-z][A-Za-z0-9]*)/);
    if (!tag) continue;
    const name = tag[1].toLowerCase();
    if (tok.startsWith('</')) {
      const at = stack.lastIndexOf(name);
      if (at >= 0) stack.length = at;
      if (skipFrom >= 0 && stack.length <= skipFrom) skipFrom = -1;
    } else if (!VOID.has(name) && !tok.endsWith('/>')) {
      if (skipFrom < 0) {
        // regex-ok: HTML class attribute (file format)
        const classes = (tok.match(/\sclass="([^"]*)"/i)?.[1] ?? '').split(' ');
        // regex-ok: HTML id attribute (file format)
        const id = tok.match(/\sid="([^"]*)"/i)?.[1];
        if (name === 'style' || name === 'script' || name === 'title' || classes.some(c => DROP_CLASS.has(c)) || DROP_ID.has(id)) skipFrom = stack.length;
      }
      stack.push(name);
    }
    if (skipFrom < 0) {
      if (BLOCK.has(name)) out += '\n';
      else if (name === 'td' || name === 'th') out += ' ';
    }
  }
  return tidy(decode(out));
}

function tidy(text) {
  return text
    .replace(/\r/g, '') // regex-ok: line-ending bytes (file format)
    .replace(/[ \t ]+/g, ' ') // regex-ok: runs of layout blanks (file format)
    .replace(/ *\n */g, '\n') // regex-ok: blanks around line breaks (file format)
    .replace(/\n{3,}/g, '\n\n') // regex-ok: runs of blank lines (file format)
    .trim();
}

/** Plain wikitext (no transclusion, no templates that carry text) to text.
 *  Footnotes go; a link shows its label. */
function wikitextToText(wikitext) {
  if (wikitext.includes('<pages ')) throw new Error('page is a transclusion; its source holds no text');
  let source = wikitext
    .replace(/<ref[^>]*\/>/g, '') // regex-ok: empty footnote tag (file format)
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, ''); // regex-ok: footnote element (file format)
  // templates nest, so strip from the inside out
  for (let before = ''; before !== source;) {
    before = source;
    source = source.replace(/\{\{[^{}]*\}\}/g, ''); // regex-ok: MediaWiki template call (file format)
  }
  source = source
    // regex-ok: MediaWiki image link (file format)
    .replace(/\[\[\s*(?:File|चित्रम्|सञ्चिका)\s*:(?:[^\[\]]|\[\[[^\]]*\]\])*\]\]/g, '')
    .split('\n')
    // a line that is nothing but outward links (and their bracketed notes) is a
    // contributor's pointer to a video or a parallel, not part of the text
    // malformed image lines (single bracket or none) keep their |thumb| mark
    .filter(l => !l.includes('|thumb|'))
    .filter(l => !l.includes('[http')
      // regex-ok: MediaWiki external link and its parenthesised note (file format)
      || l.replace(/\[https?:[^\]]*\]|\([^()]*\)|'{2,}/g, '').trim() !== '')
    .join('\n')
    // regex-ok: MediaWiki external link, label kept (file format)
    .replace(/\[https?:\/\/[^\s\]]+\s*([^\]]*)\]/g, '$1')
    .replace(/https?:\/\/\S+/g, ''); // regex-ok: bare URL (file format)
  return htmlToText(source
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1') // regex-ok: MediaWiki link (file format)
    .replace(/'{2,}/g, '') // regex-ok: MediaWiki bold and italic marks (file format)
    .replace(/^[;:]\s*/gm, '')); // regex-ok: MediaWiki list and indent marks (file format)
}

// ------------------------------------------------------------------- writing

function yaml(v) {
  return v.includes(': ') || v.includes(' #') || v.startsWith('"') || v.startsWith("'") || v.startsWith('[')
    ? JSON.stringify(v) : v;
}

function save(w, body, extra = {}) {
  const missing = (w.must ?? []).filter(s => !body.includes(s));
  if (missing.length) throw new Error(`text check failed, missing ${JSON.stringify(missing)}`);
  const words = wordsIn(body);
  if (words < MIN_WORDS) throw new Error(`under ${MIN_WORDS} words (${words})`);
  const dir = path.join(ROOT, w.dir);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${w.slug}.txt`);
  const fields = {
    title: w.title,
    collection: w.dir,
    source: w.source,
    source_url: w.sourceUrl,
    language: w.language,
    format: w.format,
    license: w.license,
    note: w.note,
    ...extra,
  };
  const header = ['---', ...Object.entries(fields).filter(([, v]) => v).map(([k, v]) => `${k}: ${yaml(String(v))}`), '---', ''].join('\n');
  fs.writeFileSync(file, header + body + '\n', 'utf8');
  return {
    slug: w.slug, title: w.title, file: path.relative(ROOT, file), words,
    bytes: fs.statSync(file).size, license: fields.license, source_url: fields.source_url,
  };
}

// ------------------------------------------------------------------- sources

async function wikiPage(lang, title) {
  const data = await wiki(lang)({ action: 'parse', page: title, prop: 'text|wikitext', redirects: '1' });
  const html = data.parse?.text?.['*'];
  if (!html) throw new Error(`no page ${lang}:${title} (${data.error?.code ?? 'empty'})`);
  const text = htmlToText(html);
  if (!text) throw new Error(`empty page ${lang}:${title}`);
  // The public-domain template marks itself in the rendered page.
  return { title, text, wikitext: data.parse.wikitext?.['*'] ?? '', pd: html.includes('licensetpl') };
}

const wikiUrl = (lang, title) => `https://${lang}.wikisource.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}`;

function wikiWork(w, parts, { headings = true } = {}) {
  const body = parts.map(p => (headings ? `${p.title}\n\n${p.text}` : p.text)).join(RULE);
  const pd = parts.filter(p => p.pd).length;
  return save({
    format: w.format,
    ...w,
    source: `${w.lang === 'zh' ? 'Chinese' : w.lang === 'sa' ? 'Sanskrit' : 'Arabic'} Wikisource (${w.lang}.wikisource.org), MediaWiki ${w.api ?? 'parse'} API`,
    sourceUrl: w.sourceUrl ?? wikiUrl(w.lang, w.root),
    license: `${w.ancient}; Wikisource text CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)`
      + (pd ? `; public-domain template on ${pd} of ${parts.length} page(s)` : ''),
  }, body, { pages: String(parts.length) });
}

async function pullWiki(w) {
  let titles = w.pages;
  if (w.linksOf) {
    const index = await wikiPage(w.lang, w.linksOf);
    // regex-ok: MediaWiki subpage link syntax (file format)
    titles = [...index.wikitext.matchAll(/\[\[\/([^|\]]+)\|/g)].map(m => `${w.linksOf}/${m[1]}`);
    if (w.withIndex) titles.unshift(w.linksOf);
    if (titles.length !== w.expect) throw new Error(`index lists ${titles.length} pages, expected ${w.expect}`);
  }
  const parts = [];
  for (const t of titles) parts.push(await wikiPage(w.lang, t));
  for (const p of parts) {
    // one page's broken markup shows its <poem> tags as words
    p.text = p.text.replaceAll('<poem>', '').replaceAll('</poem>', '');
    // cutBefore: the page's own navigation list; cutAt: its further-reading tail
    if (w.cutBefore) p.text = p.text.slice(p.text.indexOf(w.cutBefore) + (p.text.includes(w.cutBefore) ? w.cutBefore.length : 1));
    if (w.cutAt && p.text.includes(w.cutAt)) p.text = p.text.slice(0, p.text.indexOf(w.cutAt));
    p.text = tidy(p.text);
  }
  return [wikiWork(w, parts, { headings: titles.length > 1 })];
}

const DEVA = '०१२३४५६७८९';
const devaNumber = s => Number([...s].map(c => DEVA.indexOf(c)).join(''));

// Mādhyandina Śatapatha: brāhmaṇas in each of the 14 kāṇḍas (438 in all).
const SB_BRAHMANAS = [37, 24, 37, 39, 25, 27, 12, 27, 15, 31, 42, 29, 43, 50];

/** One document per kāṇḍa, brāhmaṇa pages ordered by the kaṇḍikā number
 *  printed in the text itself. A kāṇḍa with a brāhmaṇa missing is rejected. */
async function pullShatapatha(w) {
  const api = wiki('sa');
  const root = 'शतपथब्राह्मणम्';
  const all = [];
  let next = {};
  for (;;) {
    const data = await api({ action: 'query', list: 'allpages', apprefix: `${root}/`, apfilterredir: 'nonredirects', aplimit: '500', ...next });
    all.push(...data.query.allpages.map(p => p.title));
    if (!data.continue) break;
    next = data.continue;
  }
  // 438 pages one parse call each runs into Wikisource's rate limit; these
  // pages are plain wikitext, so their source is read 15 at a time instead (more
  // Devanagari titles than that overrun the URL length).
  const source = new Map();
  for (let i = 0; i < all.length; i += 15) {
    const data = await api({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: all.slice(i, i + 15).join('|') });
    for (const page of Object.values(data.query.pages)) {
      const wikitext = page.revisions?.[0]?.slots?.main?.['*'];
      if (wikitext) source.set(page.title, wikitext);
    }
  }
  const out = [];
  const problems = [];
  for (let k = 1; k <= 14; k++) {
    const kanda = `${root}/काण्डम् ${[...String(k)].map(d => DEVA[d]).join('')}/`;
    const found = new Map();
    const unnumbered = [];
    for (const title of all.filter(t => t.startsWith(kanda) && t.split('/').length === 4)) {
      if (!source.has(title)) throw new Error(`no source returned for ${title}`);
      // An empty heading opens a contributor's modern commentary, not the text;
      // one page also gives an accented copy ahead of the unaccented one.
      let own = source.get(title);
      const bare = own.indexOf('== विस्वरः ==');
      if (bare >= 0) own = own.slice(bare);
      const p = { title, text: wikitextToText(own.split('\n== ==')[0]), pd: false };
      // regex-ok: verse reference kāṇḍa.adhyāya.brāhmaṇa[.kaṇḍikā] in Devanagari digits (id format); a
      // brāhmaṇa of one kaṇḍikā is numbered without the last part
      const ids = [...p.text.matchAll(/([०-९]+)\.([०-९]+)\.([०-९]+)/g)]
        .map(m => m.slice(1).map(devaNumber))
        .filter(n => n[0] === k);
      if (!ids.length) { unnumbered.push(title); continue; }
      const key = ids[0][1] * 100 + ids[0][2];
      if (!found.has(key) || found.get(key).text.length < p.text.length) found.set(key, p);
    }
    if (found.size !== SB_BRAHMANAS[k - 1]) {
      problems.push(`kāṇḍa ${k}: ${found.size} of ${SB_BRAHMANAS[k - 1]} brāhmaṇas numbered; unnumbered: ${unnumbered.join(', ')}`);
      continue;
    }
    const parts = [...found.keys()].sort((a, b) => a - b).map(key => found.get(key));
    const nn = String(k).padStart(2, '0');
    out.push(wikiWork({
      ...w, slug: `${w.slug}-kanda-${nn}`, title: `${w.title}, kāṇḍa ${k}`, root: kanda.slice(0, -1), must: [], api: 'revisions',
    }, parts));
  }
  if (problems.length) throw new Error(problems.join(' | '));
  return out;
}

const GRETIL = 'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/plaintext';

/** GRETIL plaintext transformation: the licence is read out of its header and
 *  the text starts after the `# Text` marker. */
async function pullGretil(w) {
  const url = `${GRETIL}/${w.file}.txt`;
  const raw = await get(url);
  const lines = raw.split('\n');
  const from = lines.findIndex(l => l.trim() === '## Licence:');
  const licence = [];
  for (let i = from + 1; from >= 0 && i < lines.length && !lines[i].startsWith('#'); i++) {
    if (lines[i].includes('Distributed under')) licence.push(lines[i].trim());
  }
  if (!licence.join(' ').includes('Creative Commons Attribution-NonCommercial-ShareAlike 4.0')) {
    throw new Error('the file header does not state the expected open licence');
  }
  const marker = raw.indexOf('\n# Text');
  if (marker < 0) throw new Error('no "# Text" marker');
  const body = tidy(raw.slice(raw.indexOf('\n', marker + 1) + 1));
  return [save({
    ...w,
    source: 'GRETIL (Göttingen Register of Electronic Texts in Indian Languages)',
    sourceUrl: url,
    format: 'IAST transliteration',
    license: `${licence.join(' ')} (header of the source file)`,
  }, body)];
}

const OPENITI = 'https://raw.githubusercontent.com/OpenITI';

/** OpenITI mARkdown: drop the metadata header, page and milestone markers, and
 *  rejoin wrapped lines. */
async function pullOpeniti(w) {
  const url = `${OPENITI}/${w.path}`;
  const raw = await get(url);
  const end = '#META#Header#End#';
  const at = raw.indexOf(end);
  if (at < 0) throw new Error('no OpenITI header end');
  const whole = tidy(raw.slice(at + end.length)
    .replace(/\n~~/g, ' ') // regex-ok: mARkdown continuation line (file format)
    .replace(/PageV\d+P\d+/g, '') // regex-ok: mARkdown page marker (file format)
    .replace(/\bms\d+\b/g, '') // regex-ok: mARkdown milestone marker (file format)
    .replace(/^#+ (\|+ )?/gm, '')); // regex-ok: mARkdown paragraph and heading marks (file format)
  const cut = w.cutAt ? whole.indexOf(w.cutAt) : -1;
  if (w.cutAt && cut < 0) throw new Error(`end marker not found: ${w.cutAt}`);
  const body = cut < 0 ? whole : whole.slice(0, cut).trim();
  return [save({
    ...w,
    source: 'OpenITI corpus (github.com/OpenITI), mARkdown text',
    sourceUrl: url,
    format: 'Arabic',
    license: 'CC BY-NC-SA 4.0 (stated on the OpenITI release record, https://zenodo.org/records/17767721)',
  }, body)];
}

async function pullRashi(w) {
  const version = "Pentateuch with Rashi's commentary by M. Rosenbaum and A.M. Silbermann, 1929-1934";
  const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent('Rashi on Exodus 21')}`
    + `?version=${encodeURIComponent(`hebrew|${version}`)}&version=${encodeURIComponent(`english|${version}`)}`;
  const data = JSON.parse(await get(url));
  const by = Object.fromEntries((data.versions || []).map(v => [v.language, v]));
  for (const lang of ['he', 'en']) {
    if (by[lang]?.license !== 'Public Domain') throw new Error(`${lang} version is missing or not Public Domain`);
  }
  const lines = [];
  by.he.text.forEach((verse, v) => verse.forEach((comment, c) => {
    lines.push(`Rashi on Exodus 21:${v + 1}:${c + 1}`, htmlToText(comment), htmlToText(by.en.text[v]?.[c] ?? ''), '');
  }));
  return [save({
    ...w,
    source: `Sefaria API, version "${version}"`,
    sourceUrl: url,
    license: `Public Domain (Sefaria version licence, Hebrew and English; ${by.he.versionSource})`,
  }, tidy(lines.join('\n')))];
}

const BILARA = 'https://raw.githubusercontent.com/suttacentral/bilara-data/published/root/pli/ms/sutta';

const PALI = [
  ['Dhp 306–319 (Nirayavagga)', 'kn/dhp/dhp306-319'],
  ['AN 3.47', 'an/an3/an3.47'],
  ['AN 4.70', 'an/an4/an4.70'],
  ['AN 8.29', 'an/an8/an8.29'],
  ['AN 10.176', 'an/an10/an10.176'],
  ['SN 1.20', 'sn/sn1/sn1.20'],
  ['SN 15.5', 'sn/sn15/sn15.5'],
  ['SN 35.135', 'sn/sn35/sn35.135'],
  ['Ja 245 (verses)', 'kn/ja/ja245'],
];

/** Root Pali only, segments in the order the file gives them (sorting the keys
 *  as strings would put 1.10 before 1.2). */
async function pullPali(w) {
  const parts = [];
  for (const [name, ref] of PALI) {
    const url = `${BILARA}/${ref}_root-pli-ms.json`;
    const segments = JSON.parse(await get(url));
    const uid = ref.split('/').pop();
    parts.push(`${name}\n${url}\n\n${Object.values(segments).map(s => s.trim()).join('\n')}`);
    // a verse range file keys each segment by its own verse number (dhp306:0.1)
    if (!Object.keys(segments)[0].startsWith(`${uid.split('-')[0]}:`)) throw new Error(`wrong file for ${name}`);
  }
  return [save({
    ...w,
    source: 'SuttaCentral bilara-data, Mahāsaṅgīti root text',
    sourceUrl: 'https://github.com/suttacentral/bilara-data/tree/published/root/pli/ms',
    format: 'Pali (Roman script)',
    license: 'Public Domain Mark 1.0 (bilara-data _publication.json, scpub64: "free of known restrictions under copyright law")',
  }, parts.join(RULE))];
}

async function pullDjvu(w) {
  const url = `https://archive.org/download/${w.item}/${w.item}_djvu.txt`;
  const raw = await get(url);
  const a = raw.indexOf(w.from);
  // `to` is where the next thing starts; `through` is the last words of this one
  const last = w.through ? raw.lastIndexOf(w.through) : -1;
  const b = w.through ? (last < 0 ? -1 : last + w.through.length) : w.to ? raw.indexOf(w.to, a) : raw.length;
  if (a < 0 || b < 0) throw new Error('start or end marker not found in the OCR text');
  return [save({
    ...w,
    source: `Internet Archive item ${w.item} (OCR of the scan, uncorrected)`,
    sourceUrl: url,
    format: 'OCR plain text',
  }, tidy(raw.slice(a, b)))];
}

async function pullVendidad(w) {
  const parts = [];
  for (let n = 1; n <= 22; n++) {
    const url = `https://avesta.org/vendidad/vd${n}sbe.htm`;
    const html = await get(url);
    if (!html.includes('Darmesteter')) throw new Error(`${url} does not name the translator`);
    parts.push(htmlToText(html, { collapse: true }));
  }
  return [save({
    ...w,
    source: 'Avesta -- Zoroastrian Archives (avesta.org), digital edition by Joseph H. Peterson',
    sourceUrl: 'https://avesta.org/vendidad/index.html',
    format: 'English',
    license: 'Public domain translation (J. Darmesteter, Sacred Books of the East, American ed. 1898); the pages state no licence for the digital edition',
  }, parts.join(RULE))];
}

/** Roys 1933 from the Internet Archive's copy of the sacred-texts e-text; the
 *  notice on its title page asks that the attribution stay in the file. */
async function pullChilam(w) {
  const base = 'https://web.archive.org/web/2016id_/http://www.sacred-texts.com/nam/maya/cbc';
  const parts = [];
  for (let n = 0; n <= 39; n++) {
    const url = `${base}/cbc${String(n).padStart(2, '0')}.htm`;
    const html = await get(url, { pauseMs: 5000, retries: 8 }); // the archive drops hurried clients
    // regex-ok: horizontal-rule tags that fence the page chrome (file format)
    const blocks = html.split(/<hr[^>]*>/i);
    if (blocks.length < 2) throw new Error(`${url} is not a chapter page`);
    // the first block is navigation; so is a last block that only links on
    const last = blocks[blocks.length - 1];
    const inner = blocks.slice(1, last.includes('.htm') && last.length < 600 ? -1 : undefined);
    parts.push(htmlToText(inner.join('<hr>'), { collapse: true }));
  }
  return [save({
    ...w,
    source: 'sacred-texts.com e-text (J. B. Hare, redactor, 2003), read from its Internet Archive snapshot',
    sourceUrl: 'https://sacred-texts.com/nam/maya/cbc/index.htm',
    format: 'English',
    license: 'Public domain in the US, copyright not renewed (title page). "These files may be used for any non-commercial purpose provided this notice of attribution is left intact."',
  }, parts.filter(Boolean).join(RULE))];
}

// ----------------------------------------------------------------- the works

const sa = (slug, title, extra) => ({ slug, title, lang: 'sa', dir: SANSKRIT, language: 'Sanskrit', format: 'Devanagari', ancient: 'Ancient text, public domain', pull: pullWiki, ...extra });
const zh = (slug, title, extra) => ({ slug, title, lang: 'zh', dir: CHINESE, language: 'Chinese', format: 'Classical Chinese', ancient: 'Pre-modern text, public domain', pull: pullWiki, ...extra });
const gretil = (slug, title, file, must) => ({ slug, title, file, must, dir: SANSKRIT, language: 'Sanskrit', pull: pullGretil });

const BUDDHA_ZH = { note: 'Chinese translation of an Indian sūtra; punctuation is the Wikisource editors\'' };

const WORKS = [
  sa('maitri', 'मैत्रायण्युपनिषत् (Maitrī / Maitrāyaṇīya Upaniṣad)', {
    dir: '14-holy-texts/upanishads', root: 'मैत्रायण्युपनिषत्', pages: ['मैत्रायण्युपनिषत्'], cutBefore: 'उपनिषद्', cutAt: 'अधिकाध्ययनाय',
    must: ['बृहद्रथो ह वै नाम राजा', 'इति मैत्रायण्युपनिषत्समाप्ता'],
  }),
  sa('shatapatha-brahmana', 'शतपथब्राह्मणम् (Śatapatha Brāhmaṇa, Mādhyandina)', {
    pull: pullShatapatha, note: 'Contributors\' commentary sections and one accented duplicate are left out',
  }),
  sa('aitareya-brahmana-pancika-7', 'ऐतरेय ब्राह्मणम्, पञ्चिका ७ (Aitareya Brāhmaṇa, pañcikā 7)', {
    root: 'ऐतरेय ब्राह्मणम्/पञ्चिका ७ (सप्तम पञ्चिका)', pages: ['ऐतरेय ब्राह्मणम्/पञ्चिका ७ (सप्तम पञ्चिका)'], cutBefore: 'अष्टमी पञ्चिका',
    must: ['कलिः शयानो'], note: 'The Wikisource page sets its own topic headings between the sections',
  }),
  sa('tattvartha-sutra', 'तत्त्वार्थसूत्रम् (Umāsvāti, Tattvārtha Sūtra)', {
    root: 'तत्त्वार्थसूत्रम्',
    pages: ['प्रथमोऽध्यायः', 'द्वितीयोऽध्यायः', 'तृतीयोऽध्यायः', 'चतुर्थोऽध्यायः', 'पञ्चमोऽध्यायः', 'षष्ठोऽध्यायः', 'सप्तमोऽध्यायः', 'अष्टमोऽध्यायः', 'नवमोऽध्यायः', 'दशमोऽध्यायः'].map(c => `तत्त्वार्थसूत्रम्/${c}`),
    must: ['वर्तनापरिणामक्रियाः परत्वापरत्वे च कालस्य'],
    note: 'No GRETIL e-text was found; typed Wikisource text, spelling as found',
  }),
  gretil('manusmrti', 'Manusmṛti', 'sa_manusmRti', ['manum ekāgram āsīnam', 'Manu_12.']),
  gretil('abhidharmakosha-bhasya', 'Vasubandhu, Abhidharmakośabhāṣya', 'sa_vasubandhu-abhidharmakozabhASya', ['prathamaṃ kośasthānam']),
  { ...gretil('pramanavarttika-karika', 'Dharmakīrti, Pramāṇavārttikakārikā (chapters 2–4)', 'sa_dharmakIrti-pramANavArttikakArikA', ['pramāṇam avisaṃvādi']),
    note: 'As entered: words are artificially divided and the verses run on, keyed by number; the inputter\'s remarks head the text' },
  gretil('ratnakirti-nibandhavali', 'Ratnakīrti, Nibandhāvalī', 'sa_ratnakIrti-nibandhAvalI', ['ratnakīrti nibandhāvalī', 'kṣaṇabhaṅga']),

  { slug: 'pali-time-passages', title: 'Pali passages on time and the moment (Dhp, AN, SN, Jātaka)', dir: '14-holy-texts/pali-suttas', language: 'Pali', pull: pullPali,
    must: ['khaṇo ve mā upaccagā', 'Kālo ghasati bhūtāni'],
    note: 'Short passages aggregated to clear the 600-word floor. Root text only' },

  zh('zhouyi-lueli', '周易略例 (王弼, Wang Bi, General Remarks on the Changes)', { root: '周易略例', linksOf: '周易略例', withIndex: true, expect: 8, must: ['明彖', '卦以存時'] }),
  zh('zhouyi-zhengyi', '周易正義 (王弼、韓康伯注, 孔穎達疏)', { root: '周易正義', linksOf: '周易正義', expect: 98, must: ['豫之時義大矣哉', '周易正義/02豫'] }),
  zh('shangshu', '尚書 (Shangshu, Book of Documents, received 58 chapters)', {
    root: '尚書', pages: ['堯典', '舜典', '大禹謨', '皐陶謨', '益稷', '禹貢', '甘誓', '五子之歌', '胤征', '湯誓', '仲虺之誥', '湯誥', '伊訓', '太甲上', '太甲中', '太甲下', '咸有一德', '盤庚上', '盤庚中', '盤庚下', '說命上', '說命中', '說命下', '高宗肜日', '西伯戡黎', '微子', '泰誓上', '泰誓中', '泰誓下', '牧誓', '武成', '洪範', '旅獒', '金縢', '大誥', '微子之命', '康誥', '酒誥', '梓材', '召誥', '洛誥', '多士', '無逸', '君奭', '蔡仲之命', '多方', '立政', '周官', '君陳', '顧命', '康王之誥', '畢命', '君牙', '冏命', '呂刑', '文侯之命', '費誓', '秦誓'].map(c => `尚書/${c}`),
    must: ['稽古', '日中星鳥'],
    note: 'Includes the old-script (古文) chapters; the excavated-manuscript pages filed under the same title are left out',
  }),
  zh('tongshu', '通書 (周敦頤, Zhou Dunyi, Penetrating the Book of Changes)', { root: '通書', pages: ['通書'], must: ['誠上第一', '蒙艮第四十'] }),
  zh('lunyu-jizhu-juan-5', '四書章句集註, 論語集注卷五 (朱熹)', { root: '四書章句集註 (維基文庫點校本)/論語集注卷五', pages: ['四書章句集註 (維基文庫點校本)/論語集注卷五'], must: ['子罕', '時哉'] }),
  zh('lunyu-jizhu-juan-7', '四書章句集註, 論語集注卷七 (朱熹)', { root: '四書章句集註 (維基文庫點校本)/論語集注卷七', pages: ['四書章句集註 (維基文庫點校本)/論語集注卷七'], must: ['子路問政', '憲問'] }),
  zh('da-banniepan-jing-juan-14', '大般涅槃經卷第十四 (曇無讖譯, northern 40-fascicle version)', { root: '大般涅槃經 (四十卷本)/14', pages: ['大般涅槃經 (四十卷本)/14'], must: ['聖行品', '生滅滅已'], ...BUDDHA_ZH }),
  zh('lengyan-jing-juan-4', '大佛頂首楞嚴經卷第四', { root: '大佛頂如來密因修證了義諸菩薩萬行首楞嚴經/卷四', pages: ['大佛頂如來密因修證了義諸菩薩萬行首楞嚴經/卷四'], must: ['富樓那', '山河大地'], ...BUDDHA_ZH }),
  zh('za-ahan-jing-juan-34', '雜阿含經卷第三十四 (求那跋陀羅譯)', { root: '雜阿含經/卷第 34', pages: ['雜阿含經/卷第 34'], must: ['雜阿含經卷第三十四', '無始生死'], ...BUDDHA_ZH }),

  { slug: 'tarafa-muallaqa', title: 'معلقة طرفة بن العبد (Ṭarafa, Muʿallaqa)', lang: 'ar', dir: ARABIC, language: 'Arabic', format: 'Arabic verse, vocalised', ancient: 'Pre-Islamic poem, public domain', pull: pullWiki,
    root: 'لخولة أطلال ببرقة ثهمد (معلقة)', pages: ['لخولة أطلال ببرقة ثهمد (معلقة)'], must: ['ثَهمَدِ', 'ستُبدي لكَ الأيامُ'] },
  { slug: 'al-jurjani-tarifat', title: 'الشريف الجرجاني، كتاب التعريفات (al-Jurjānī, Taʿrīfāt)', dir: ARABIC, language: 'Arabic', pull: pullOpeniti,
    path: '0825AH/master/data/0816IbnMuhammadSharifJurjani/0816IbnMuhammadSharifJurjani.Tacrifat/0816IbnMuhammadSharifJurjani.Tacrifat.Shamela0007312-ara1',
    must: ['الأبد: هو استمرار الوجود', 'تم كتاب التعريفات'], cutAt: 'باب: الفهارس',
    note: 'The printed edition\'s closing index is cut' },
  { slug: 'al-qushayri-risala', title: 'القشيري، الرسالة القشيرية (al-Qushayrī, Risāla)', dir: ARABIC, language: 'Arabic', pull: pullOpeniti,
    path: '0475AH/master/data/0465IbnHawazinQushayri/0465IbnHawazinQushayri.RisalaQushayriyya/0465IbnHawazinQushayri.RisalaQushayriyya.Shamela0009953-ara1',
    must: ['ابن وقته'] },

  { slug: 'rashi-exodus-21', title: 'רש"י על שמות כ"א (Rashi on Exodus 21, Hebrew and English)', dir: '14-holy-texts/sefaria', language: 'Hebrew + English', format: 'Commentary by comment', pull: pullRashi,
    must: ['Rashi on Exodus 21:1:1', 'ואלה המשפטים'] },

  { slug: 'popol-vuh-brasseur-1861', title: 'Popol Vuh (Brasseur de Bourbourg, 1861; K\'iche\' with facing French)', dir: MAYAN, language: 'K\'iche\' + French', pull: pullDjvu,
    item: 'popolvuhlelivres00bras', from: 'NABEBIBAL', to: 'TABLE  ANALYTIQUE', must: ['oher tzih', 'Tohil'],
    license: 'Published 1861, public domain; the item states "The Library of Congress is unaware of any copyright restrictions for this item."',
    note: 'OCR: K\'iche\' pages, French translation and footnotes are interleaved page by page; letters are misread in places' },
  { slug: 'bertonio-1612-vocabulario-parte-1', title: 'Bertonio, Vocabulario de la lengua aymara (1612), primera parte', dir: AYMARA, language: 'Spanish + Aymara', pull: pullDjvu,
    item: 'vocabulariodela04bertgoog', from: 'VOCABULARIO', through: 'M. DC. XII.', must: ['LUDOVICO', 'Pacha'],
    license: 'Public domain (1612 text, Platzmann facsimile, Leipzig 1879); item metadata NOT_IN_COPYRIGHT. The Google Books scan notice requests non-commercial use',
    note: 'OCR, uncorrected; the long s is often read as f or l. Google\'s usage notice at the head of the file was cut' },
  { slug: 'bertonio-1612-vocabulario-parte-2', title: 'Bertonio, Vocabulario de la lengua aymara (1612), segunda parte', dir: AYMARA, language: 'Aymara + Spanish', pull: pullDjvu,
    item: 'vocabulariodela03bertgoog', from: 'VOCABULARIO', through: 'M. DC. Xn.', must: ['SEGVNDA', 'Pacha: Tiempo'],
    license: 'Public domain (1612 text, Platzmann facsimile, Leipzig 1879); item metadata NOT_IN_COPYRIGHT. The Google Books scan notice requests non-commercial use',
    note: 'OCR, uncorrected; the long s is often read as f or l. Google\'s usage notice at the head of the file was cut' },

  { slug: 'darmesteter-1898-vendidad', title: 'The Vendidad (tr. James Darmesteter, 1898)', dir: ENGLISH, language: 'English', pull: pullVendidad,
    must: ['FARGARD 2', 'Yima', 'Zarathushtra'] },
  { slug: 'roys-1933-chilam-balam-of-chumayel', title: 'The Book of Chilam Balam of Chumayel (tr. Ralph L. Roys, 1933)', dir: ENGLISH, language: 'English', pull: pullChilam,
    must: ['CHILAM BALAM OF CHUMAYEL', 'Katun 11 Ahau', 'left intact'] },
];

// ---------------------------------------------------------------------- main

function arg(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
}

async function main() {
  const only = arg('--only') ? new Set(arg('--only').split(',')) : null;
  cacheDir = arg('--cache');
  if (cacheDir) fs.mkdirSync(cacheDir, { recursive: true });

  const previous = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { pulled: [], rejected: [] };
  const pulled = new Map(previous.pulled.map(p => [p.slug, p]));
  const rejected = new Map(previous.rejected.map(p => [p.slug, p]));

  const write = () => fs.writeFileSync(MANIFEST, JSON.stringify({
    source: 'Primary sources behind a study of time-words',
    fetched_at: new Date().toISOString(),
    pulled: [...pulled.values()],
    pointers: POINTERS,
    already_held: ALREADY_HELD,
    rejected: [...rejected.values()],
  }, null, 2) + '\n', 'utf8');

  for (const w of WORKS) {
    if (only && !only.has(w.slug)) continue;
    process.stdout.write(`  ${w.slug}... `);
    try {
      const docs = await w.pull(w);
      for (const d of docs) pulled.set(d.slug, d);
      rejected.delete(w.slug);
      console.log(docs.map(d => `${d.words} words, ${d.bytes} bytes`).join(' | '));
    } catch (e) {
      rejected.set(w.slug, { slug: w.slug, title: w.title, reason: e.message });
      console.log(`REJECTED: ${e.message}`);
    }
    write();
  }
  write();
  console.log(`\n${pulled.size} documents in ${path.relative(ROOT, MANIFEST)}, ${rejected.size} rejected`);
}

main().catch(e => { console.error(e); process.exit(1); });
