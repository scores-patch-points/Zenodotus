#!/usr/bin/env node
// Tao Te Ching editions held here: a public-domain or open-licence basis only.
// Every header carries rights flags so a user can decide what they need.
// In-copyright and unverified versions are pointers (pointers/pointers.json),
// never copies. See 14-holy-texts/tao-te-ching/RIGHTS.md
//
//   node scripts/fetch-tao-te-ching.mjs [slug ...]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wordsIn } from './lib/corpus-util.mjs';
import { mediaWikiApi } from './lib/wikisource.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '14-holy-texts', 'tao-te-ching');
const UA = 'corpus-fetcher/1.0 (generic research client)';

const PD = d => `public domain (${d})`;
const BYSA = 'CC BY-SA (Wikisource contributors); attribution and share-alike required';
const ANCIENT = PD('ancient text; transcription from Wikisource, CC BY-SA');

// pages: omitted = the main page; 'linked' = its subpages in the order it lists
// them; an array = those subpages. {page} names the titles outright.
const WORKS = [
  // Chinese recensions
  { slug: 'zh-mawangdui-a', wiki: 'zh', title: '老子 (帛書甲本)', lang: 'zh', license: ANCIENT, note: 'Mawangdui silk manuscript A' },
  { slug: 'zh-mawangdui-b', wiki: 'zh', title: '老子 (帛書乙本)', lang: 'zh', license: ANCIENT, note: 'Mawangdui silk manuscript B' },
  { slug: 'zh-boshu-collated', wiki: 'zh', title: '老子 (帛書校勘版)', lang: 'zh', license: ANCIENT, note: 'silk manuscripts A and B collated' },
  { slug: 'zh-huijiao', wiki: 'zh', title: '老子 (匯校版)', lang: 'zh', license: ANCIENT, note: 'collated edition with variants' },
  { slug: 'zh-daozang', wiki: 'zh', title: '道德真經', lang: 'zh', license: ANCIENT, note: 'Zhengtong Daozang text' },
  { slug: 'zh-fu-yi', wiki: 'zh', title: '道德經古本篇', lang: 'zh', translator: 'Fu Yi (ed.), Tang', license: ANCIENT, note: 'the "ancient text" recension' },
  { slug: 'zh-wang-bi-commentary', wiki: 'zh', title: '道德經 (王弼本)', lang: 'zh', translator: 'Wang Bi (commentary)', license: ANCIENT, note: 'text with 3rd-century commentary' },
  { slug: 'zh-heshang-gong-commentary', wiki: 'zh', title: '老子河上公章句', lang: 'zh', translator: 'Heshang Gong (commentary)', license: ANCIENT, note: 'text with Han commentary', pages: ['上', '德經'] },
  // translations, public domain
  { slug: 'en-legge-1891', gutenberg: 216, lang: 'en', translator: 'James Legge (1815-1897)', year: 1891, license: PD('translator d. 1897') },
  { slug: 'en-chalmers-1868', wiki: 'en', title: 'The Speculations on Metaphysics, Polity and Morality of "The Old Philosopher," Lau-tsze', lang: 'en', translator: 'John Chalmers (1825-1899)', year: 1868, license: PD('translator d. 1899'), pages: ['Body'] },
  { slug: 'fr-julien-1842', wiki: 'fr', title: 'Tao Te King (Stanislas Julien, sans notes)', lang: 'fr', translator: 'Stanislas Julien (1797-1873)', year: 1842, license: PD('translator d. 1873') },
  { slug: 'fr-pouvourville-1894', wiki: 'fr', title: 'Le Tao de Laotseu (Traduction de Pouvourville)', lang: 'fr', translator: 'Albert de Pouvourville (1861-1939)', year: 1894, license: PD('translator d. 1939') },
  { slug: 'fr-ular-1900', wiki: 'fr', title: 'Le Livre de la Voie et de la Ligne-droite', lang: 'fr', translator: 'Alexandre Ular (1876-1919)', year: 1900, license: PD('translator d. 1919'), pages: ['1', '2'] },
  { slug: 'fr-besse-1909', wiki: 'fr', title: 'Lao-tseu traduit par Jules Besse', lang: 'fr', translator: 'Jules Besse', year: 1909, license: PD("published 1909; translator's death date not established"), pages: 'linked' },
  { slug: 'fr-wieger-1913', wiki: 'fr', title: 'Œuvre de Lao-tseu', lang: 'fr', translator: 'Léon Wieger (1856-1933)', year: 1913, license: PD('translator d. 1933') },
  { slug: 'es-montagne-1916', wiki: 'es', title: 'El libro del sendero y de la línea recta', lang: 'es', translator: 'Eduardo Montagne (1880-1924)', year: 1916, note: 'PARTIAL: chapters 1-35 only; the rest is not yet transcribed at the source', license: PD('published 1916; marked public domain at the source') },
  { slug: 'nl-borel', gutenberg: 65088, lang: 'nl', translator: 'Henri Borel (1869-1933)', license: PD('translator d. 1933'), note: 'study of Lao Tsz’ containing translation' },
  { slug: 'fi-ervast', wiki: 'fi', title: 'Tao-te-king', lang: 'fi', translator: 'Pekka Ervast (1875-1934)', license: PD('translator d. 1934'), pages: 'linked' },
  { slug: 'cs-dvorak-1920', wiki: 'cs', title: 'O Tau a ctnosti', lang: 'cs', translator: 'Rudolf Dvořák (1860-1920)', year: 1920, license: PD('translator d. 1920'), pages: ['Část první', 'Část druhá'] },
  { slug: 'pl-lemanski-1921', wiki: 'pl', title: 'Tao (tłum. Lemański)', lang: 'pl', translator: 'Jan Lemański (1866-1945)', year: 1921, license: PD('translator d. 1945'), pages: 'linked' },
  { slug: 'ru-konissi-1913', wiki: 'ru', title: 'Тао-Те-Кинг (Лао-цзы; Конисси)', lang: 'ru', translator: 'D. P. Konissi (1862-1940)', year: 1913, note: 'SELECTION: the 1913 edition, edited by Leo Tolstoy, prints only some chapters', license: PD('translator d. before 1956; marked PD-RusEmpire'), pages: ['Тао-Те-Кинг'] },
  { slug: 'ja-inoue', wiki: 'ja', title: '老子道徳経', lang: 'ja', translator: 'Inoue Shuten (1880-1945)', license: PD('translator d. 1945'), note: 'Chinese with kundoku and Japanese reading' },
  { slug: 'en-giles-1904', wiki: 'en', title: 'The Sayings of Lao Tzŭ', lang: 'en', translator: 'Lionel Giles (1875-1958)', year: 1904, license: PD('in the US only'), life70: 'protected until 2029-01-01', note: 'selection, rearranged by subject', pages: ['Introduction', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `Chapter ${n}`)] },
  { slug: 'en-heysinger-1903', terebess: 'heysinger', lang: 'en', translator: 'Isaac Winter Heysinger (1842-1917)', year: 1903, license: PD('translator d. 1917'), note: 'The Light of China; verse' },
  { slug: 'en-crowley', terebess: 'crowley', lang: 'en', translator: 'Aleister Crowley (1875-1947)', license: PD('translator d. 1947'), note: 'Liber CLVII' },
  // German
  { slug: 'de-wilhelm-1911', zeno: true, lang: 'de', translator: 'Richard Wilhelm (1873-1930)', year: 1911, license: PD('translator d. 1930'), note: 'with his explanations' },
  { slug: 'de-strauss-1870', archive: 'latsstatekingau00torngoog', from: 'VICTOR', lang: 'de', translator: 'Victor von Strauss (1809-1899)', year: 1870, license: PD('translator d. 1899'), note: 'with commentary; uncorrected OCR, Chinese characters unreliable' },
  { slug: 'de-plaenckner-1870', archive: 'totking00plaegoog', from: 'Lao', lang: 'de', translator: 'Reinhold von Plänckner (1820-1884)', year: 1870, license: PD('translator d. 1884'), note: 'with commentary; uncorrected OCR' },
  { slug: 'de-ular-1903', archive: 'B-001-002-406', file: 'Die_Bahn_und_der_rechte_Weg_des_Lao_tse', from: 'DIE BAHN', lang: 'de', translator: 'Alexander Ular (1876-1919)', year: 1903, license: PD('translator d. 1919'), note: 'uncorrected OCR' },
  { slug: 'de-hahn-1924', archive: 'wollenohnewahldi00laot', from: 'WOLLEN OHNE WAHL', lang: 'de', translator: 'Elisabeth Hahn', year: 1924, license: PD("published 1924; translator's death date not established"), note: 'free verse rendering; uncorrected OCR' },
  { slug: 'de-wikisource-ai', wiki: 'de', title: 'Daodejing (Wang Bi)', lang: 'de', translator: 'Wikisource user Ai', year: 2016, license: 'CC0 (public domain dedication by the translator); page also marked GFDL', note: 'marked uncorrected at the source' },
  // translations, openly licensed
  { slug: 'en-wikisource', wiki: 'en', title: 'Translation:Tao Te Ching', lang: 'en', translator: 'Wikisource contributors', license: BYSA },
  { slug: 'et-sarv', wiki: 'et', title: 'Daodejing', lang: 'et', translator: 'Tõnn Sarv', year: 2011, license: 'CC BY-SA 3.0 (permission on file, ticket 2020110110002473); attribution and share-alike required' },
  { slug: 'pt-wikisource', wiki: 'pt', title: 'Tao Te Ching', lang: 'pt', translator: 'Wikisource contributors', license: BYSA, pages: 'roman' },
  { slug: 'vi-wikisource', wiki: 'vi', title: 'Đạo Đức kinh', lang: 'vi', translator: 'Wikisource contributors (none named)', license: BYSA },
  { slug: 'ko-wikisource', wiki: 'ko', title: '번역:도덕경', lang: 'ko', translator: 'Wikisource contributors', license: BYSA },
];

const VOID = new Set(['br', 'img', 'hr', 'meta', 'link', 'input', 'wbr', 'area', 'col', 'source']);
const DROP_CLASS = /(^|\s)(ws-noexport|noexport|wst-header|ws-header|header_notes|headertemplate|licenseContainer|licensetpl|licence|mw-editsection|pagenum|ws-pagenum|reference|references|mw-references-wrap|catlinks|navigation-not-searchable|navbox|metadata|sisterproject|toc|ws-summary|ambox|wst-license|mw-empty-elt)(\s|$)/;
const DROP_ID = /^(toc|catlinks|headerContainer|header_notes|navigation\w*|ws-data|bandeau\w*)$/i;
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', thinsp: ' ', emsp: ' ', ensp: ' ', shy: '' };
const decode = s => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === '#'
  ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
  : ENT[e] ?? m); // regex-ok: HTML entity syntax

/** Rendered page HTML to plain text, leaving out the wiki's own furniture. */
export function textOf(html) {
  let out = '', skip = null;
  const open = [];
  for (const tok of html.split(/(<!--[\s\S]*?-->|<[^>]+>)/)) { // regex-ok: HTML tokens
    if (tok.startsWith('<!--')) continue;
    const tag = /^<(\/?)([a-zA-Z0-9]+)([^>]*?)(\/?)>$/s.exec(tok); // regex-ok: HTML tag
    if (!tag) { if (!skip) out += decode(tok); continue; }
    const [, close, rawName, attrs, self] = tag, name = rawName.toLowerCase();
    if (close) {
      const at = open.lastIndexOf(name);
      if (at >= 0) open.length = at;
      if (skip !== null && open.length < skip) skip = null;
      else if (!skip && /^(p|div|li|tr|h[1-6]|dd|dt|table|blockquote)$/.test(name)) out += '\n';
      continue;
    }
    if (name === 'br') { if (!skip) out += '\n'; continue; }
    if (VOID.has(name) || self) continue;
    open.push(name);
    const cls = /\bclass="([^"]*)"/.exec(attrs)?.[1] ?? '', id = /\bid="([^"]*)"/.exec(attrs)?.[1] ?? ''; // regex-ok: HTML attributes
    if (skip === null && (name === 'style' || name === 'script' || DROP_CLASS.test(cls) || DROP_ID.test(id))) skip = open.length;
    else if (!skip && (name === 'td' || name === 'th')) out += ' ';
  }
  return out.replace(/[ \t\u00a0\u200b]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); // regex-ok: whitespace
}

// Site furniture that the class filter does not catch, per edition. These match
// the layout of one page, not language.
const fromMark = (t, m) => t.includes(m) ? t.slice(t.indexOf(m)) : t;
const toMark = (t, m) => t.includes(m) ? t.slice(0, t.lastIndexOf(m)) : t;
const dropLines = (t, test) => t.split('\n').filter(l => !test(l)).join('\n');
const chapterMenu = l => /^(\d+ —?|—|Livre \d, chapitre —)$/.test(l.trim()); // regex-ok: navigation rows
const TIDY = {
  'de-wikisource-ai': t => toMark(fromMark(t, 'Editionsrichtlinien:'), '\nLiteratur\n'),
  'es-montagne-1916': t => fromMark(t, 'LAO-TSÉ').replace(/ ?Página:El libro del sendero y de la línea recta\.pdf\/\d+/g, ''), // regex-ok: page-link text
  'et-sarv': t => fromMark(t, 'Artikkel Vikipeedias').slice('Artikkel Vikipeedias'.length),
  'ja-inoue': t => toMark(t, 'この文書は翻訳文であり'),
  'ko-wikisource': t => dropLines(toMark(t, '\n주석\n'), l => l === '번역' || l === '원문'),
  'fr-julien-1842': t => dropLines(t, chapterMenu),
  'fr-wieger-1913': t => dropLines(t, chapterMenu),
  'zh-wang-bi-commentary': t => toMark(fromMark(t, '老子《道德經》上篇'), '\n注釋'),
  'pl-lemanski-1921': t => dropLines(t, l => l.startsWith('Tekst jest własnością publiczną')),
  'cs-dvorak-1920': t => toMark(dropLines(t, l => l.startsWith('Tato stránka potřebuje') || l.startsWith('Můžete Wikizdrojům')), '\nPoznámky'),
};
export const tidy = (slug, t) => (TIDY[slug]?.(t) ?? t).replace(/\n{3,}/g, '\n\n').trim(); // regex-ok: whitespace

const roman = s => [...s].map(c => ({ I: 1, V: 5, X: 10, L: 50, C: 100 })[c] ?? NaN)
  .reduce((n, v, i, a) => n + (v < (a[i + 1] ?? 0) ? -v : v), 0);

const clients = {};
const client = w => clients[w] ??= mediaWikiApi(`https://${w}.wikisource.org/w/api.php`, { userAgent: UA, pauseMs: 1500, backoffMs: 8000 });

async function render(w, page) {
  const d = await client(w)({ action: 'parse', page, prop: 'text|links|revid', redirects: '1' });
  if (!d?.parse) throw new Error(`no page ${w}:${page}`);
  return d.parse;
}

// The rights flags every held file carries. They describe; they are not advice.
export function flags(w) {
  const open = w.license.startsWith('CC ');
  if (w.license.startsWith('CC0')) return { rights_status: 'open-licence', rights_us: 'dedicated to the public domain', rights_life70: 'dedicated to the public domain', conditions: 'none known' };
  const ancient = w.license.includes('ancient text');
  return {
    rights_status: open ? 'open-licence' : 'public-domain',
    rights_us: open ? 'licensed' : 'public domain',
    rights_life70: w.life70 ?? (open ? 'licensed' : w.license.includes('death date not established') ? 'unknown' : 'public domain'),
    conditions: open || ancient ? 'attribution; share-alike' + (ancient ? ' (for the transcription)' : '') : 'none known',
  };
}

async function terebess(page) {
  const url = `https://terebess.hu/english/tao/${page}.html`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  const bytes = await res.arrayBuffer();
  const charset = /charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(bytes))?.[1] ?? 'windows-1250'; // regex-ok: HTML meta
  const all = textOf(new TextDecoder(charset).decode(bytes));
  // after the site's list of other versions comes a menu of chapter numbers
  const rest = all.slice(all.indexOf('More English versions') + 'More English versions'.length).split('\n');
  const start = rest.findIndex(l => l.trim() && !/^[\d ]+$/.test(l.trim())); // regex-ok: menu numbers
  if (!all.includes('More English versions') || start < 0) throw new Error(`${page}: layout not recognised`);
  return { url, source: 'Terebess Asia Online', text: rest.slice(start).join('\n').trim(), pages: 1 };
}

const pause = ms => new Promise(r => setTimeout(r, ms));
async function page(url, charset = 'utf-8') {
  await pause(1000);
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return new TextDecoder(charset).decode(await res.arrayBuffer());
}

// Internet Archive OCR text, from the book's own title on, leaving the scanner's notice behind.
async function archive(work) {
  const all = await page(`https://archive.org/download/${work.archive}/${work.file ?? work.archive}_djvu.txt`);
  const notice = all.startsWith('Google') || all.slice(0, 200).includes('digital copy of a book') || all.slice(0, 200).includes('digital  copy');
  const after = notice ? Math.max(all.indexOf('books.google'), 0) : 0;
  const at = all.indexOf(work.from, after);
  if (at < 0) throw new Error(`${work.slug}: title not found`);
  const text = all.slice(at).split('\n').filter(l => !l.includes('Digitized by')).join('\n').replace(/\n{3,}/g, '\n\n').trim(); // regex-ok: whitespace
  return { url: `https://archive.org/details/${work.archive}`, source: 'Internet Archive (OCR)', text, pages: 1 };
}

// Zeno.org, one page per chapter, in the order the contents page lists them.
async function zeno() {
  const root = 'http://www.zeno.org';
  const base = '/Philosophie/M/Laozi+(Laotse)/Tao+Te+King+-+Das+Buch+des+Alten+vom+Sinn+und+Leben';
  const contents = await page(root + base, 'windows-1252');
  const chapters = [...new Set([...contents.matchAll(/href="([^"#]*\/(?:Der\+Sinn|Das\+Leben)\/\d+\.[^"#]*)"/g)].map(m => m[1]))]; // regex-ok: link paths
  if (chapters.length !== 81) throw new Error(`zeno: ${chapters.length} chapter links, expected 81`);
  const parts = [];
  for (const href of chapters) {
    const html = await page(root + href, 'windows-1252');
    const from = html.indexOf('<div class="zenoCOMain">'), to = html.indexOf('<div class="zenoCOFooter">', from);
    if (from < 0 || to < 0) throw new Error(`zeno: layout ${href}`);
    const body = textOf(html.slice(from, to).replace(/<sup>[\s\S]*?<\/sup>|<a [^>]*zenoTXKonk[\s\S]*?<\/a>/g, '')); // regex-ok: footnote markers
    if (!body) throw new Error(`zeno: empty ${href}`);
    parts.push(body);
  }
  return { url: root + base, source: 'Zeno.org', text: parts.join('\n\n'), pages: chapters.length };
}

async function gather(work) {
  if (work.archive) return archive(work);
  if (work.zeno) return zeno();
  if (work.terebess) return terebess(work.terebess);
  if (work.gutenberg) {
    const url = `https://www.gutenberg.org/cache/epub/${work.gutenberg}/pg${work.gutenberg}.txt`;
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
    const all = (await res.text()).replace(/\r\n/g, '\n');
    const start = all.indexOf('\n', all.indexOf('*** START OF THE PROJECT GUTENBERG')) + 1;
    const end = all.indexOf('*** END OF THE PROJECT GUTENBERG');
    if (start < 1 || end < 0) throw new Error('Gutenberg markers not found');
    return { url: `https://www.gutenberg.org/ebooks/${work.gutenberg}`, source: 'Project Gutenberg', text: all.slice(start, end).trim(), pages: 1 };
  }
  const main = await render(work.wiki, work.title);
  let titles = [work.title];
  if (Array.isArray(work.pages)) titles = work.pages.map(p => `${work.title}/${p}`);
  else if (work.pages === 'linked') {
    // order as the contents page lists them; Finnish chapters are "Title: n. name"
    const own = main.links.map(l => l['*']).filter(t => (t.startsWith(`${work.title}/`) || t.startsWith(`${work.title}: `)) && !t.endsWith('/całość'));
    const inOrder = [...main.text['*'].matchAll(/href="\/wiki\/([^"#?]+)"/g)].map(m => decodeURIComponent(m[1]).replaceAll('_', ' ')); // regex-ok: link paths
    titles = [...new Set(inOrder.filter(t => own.includes(t)))];
    if (titles.length !== own.filter((t, i) => own.indexOf(t) === i && main.links.find(l => l['*'] === t).exists !== undefined).length) throw new Error(`${work.slug}: listed ${titles.length} of ${own.length} subpages`);
  } else if (work.pages === 'roman') {
    const d = await client(work.wiki)({ action: 'query', list: 'allpages', apprefix: `${work.title}/`, aplimit: '500' });
    titles = d.query.allpages.map(p => p.title).filter(t => roman(t.split('/').pop()) > 0)
      .sort((a, b) => roman(a.split('/').pop()) - roman(b.split('/').pop()));
  }
  if (!titles.length) throw new Error('no pages');
  const parts = [];
  for (const t of titles) {
    const body = textOf((t === work.title ? main : await render(work.wiki, t)).text['*']);
    if (!body) throw new Error(`empty page ${t}`);
    parts.push(titles.length > 1 ? `== ${t.slice(work.title.length + 1).replace(/^ /, '')} ==\n${body}` : body);
  }
  return { url: `https://${work.wiki}.wikisource.org/wiki/${encodeURIComponent(work.title.replaceAll(' ', '_'))}`, source: `Wikisource (${work.wiki}), revision ${main.revid}`, text: parts.join('\n\n'), pages: titles.length };
}

export { WORKS };

async function main(only) {
  fs.mkdirSync(OUT, { recursive: true });
  let failed = 0;
  for (const work of WORKS.filter(w => !only.length || only.includes(w.slug))) {
    try {
      const got = await gather(work);
      const front = [
        `title: ${work.title ?? 'Tao Te Ching'}`,
        'collection: 14-holy-texts/tao-te-ching',
        `language: ${work.lang}`,
        work.translator && `translator: ${work.translator}`,
        work.year && `year: ${work.year}`,
        work.note && `note: ${work.note}`,
        `source: ${got.source}`,
        `source_url: ${got.url}`,
        `license: ${work.license}`,
        ...Object.entries(flags(work)).map(([k, v]) => `${k}: ${v}`),
      ].filter(Boolean).join('\n');
      fs.writeFileSync(path.join(OUT, `tao-te-ching-${work.slug}.txt`), `---\n${front}\n---\n\n${tidy(work.slug, got.text)}\n`);
      console.log('ok  ', work.slug, got.pages, 'pages', got.text.length, 'chars', wordsIn(got.text), 'words');
    } catch (e) {
      failed++;
      console.log('FAIL', work.slug, e.message);
    }
  }
  process.exitCode = failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
