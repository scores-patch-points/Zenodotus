#!/usr/bin/env node
// date-vivekananda.mjs — which pages of the English Complete Works were in print before 1931?
//
// Wikisource's text follows a modern printing, and that printing holds matter first published decades after
// his death in 1902 (volume 8 is of 1951, volume 9 of 1997, and early volumes were added to). "Volume 5 is
// old" therefore proves nothing about a page of it. So each page is looked for in books and magazines that
// were themselves printed before 1931, scanned at archive.org: 5-word runs of the page against 5-word runs of
// the scan's machine-read text. The verdict per page, with the scan that shows it, goes to
// manifests/vivekananda-rights.json, which scripts/fetch-vivekananda.mjs obeys.
//
// Verdicts: pd-us     in print before 1931, by a scan or because it is itself a dated newspaper report
//           pointer   not shown to have been in print before 1931 (not: shown to be later)
//           contents  a contents page of the site, no text of his
//
// The line. A page counts as shown when the share of its 5-word runs found in the early scans is above what
// machine-reading errors leave of pages known to be there, and no stretch of it is missing that is longer than
// such errors make. Both limits are read off the material on every run (see `limits`), not typed in.
//
//   node scripts/date-vivekananda.mjs --pages pages.jsonl --scans <folder>
//
// The folder is filled from archive.org when a scan is not there yet (one request at a time, 2 s apart).

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sleep } from './lib/corpus-util.mjs';
import { wikitextToText } from './lib/wiki-plain.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = name => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const PAGES = arg('--pages');
const DIR = arg('--scans');
if (!PAGES || !DIR) { console.error('needs --pages <jsonl of {title, raw}> and --scans <folder>'); process.exit(2); }
const UA = 'Zenodotus live_priors corpus builder (non-commercial research)';
const CW = 'The Complete Works of Swami Vivekananda/';
const N = 5;

// [archive.org item, year on its title page, what it is]. Items whose catalogue date is wrong were opened and
// left out: 2015.112619 (catalogued 1927, printed 1946), 2015.69177 (1910 / 1946), 2015.22325 and dli.ernet.2371
// (later editions), 2015.94806 (preface of 1907, but printed at Calcutta 13 by a "Private Ltd", so after 1956),
// dli.ernet.102996 (1900 / undated, later), 2015.22996 (1924 / 1955), 2015.40624 (another book).
const SCANS = [
  ['in.ernet.dli.2015.94807', 1919, 'Complete Works, part 1, 3rd edition'],
  ['dli.bengal.10689.23028', 1919, 'Complete Works, part 1, 3rd edition'], ['in.ernet.dli.2015.204949', 1915, 'Complete Works, part 1, 2nd edition'],
  ['dli.ministry.28347', 1908, 'Complete Works, part 2/3'], ['in.ernet.dli.2015.195981', 1922, 'Complete Works, part 3'],
  ['dli.ministry.25523', 1909, 'Complete Works, part 4'], ['in.ernet.dli.2015.204948', 1919, 'Complete Works, part 4, 2nd edition'],
  ['in.ernet.dli.2015.94803', 1919, 'Complete Works, part 4, 2nd edition'], ['in.ernet.dli.2015.195982', 1923, 'Complete Works, part 4, 3rd edition'],
  ['dli.ernet.8088', 1923, 'Complete Works, part 4, 3rd edition'],
  ['in.ernet.dli.2015.214798', 1919, 'Complete Works, part 5, 2nd edition'], ['completeworksoft029662mbp', 1919, 'Complete Works, part 5, 2nd edition'],
  ['dli.csl.3640', 1919, 'Complete Works, part 5, 2nd edition'], ['in.ernet.dli.2015.22152', 1924, 'Complete Works, part 5, 3rd edition'],
  ['dli.ministry.25521', 1921, 'Complete Works, part 6'], ['in.ernet.dli.2015.23339', 1921, 'Complete Works, part 6'],
  ['dli.ministry.25522', 1922, 'Complete Works, part 7'], ['in.ernet.dli.2015.42463', 1922, 'Complete Works, part 7'],
  ['in.ernet.dli.2015.22151', 1927, 'Complete Works, part 7, 2nd edition'],
  ['yogaphilosophyle00viverich', 1896, 'Yoga Philosophy (Raja-Yoga)'], ['vedantaphilosoph0005vive', 1896, 'The Vedanta Philosophy (Harvard address)'],
  ['addressonvedanta00vive', 1896, 'The Ideal of a Universal Religion'], ['in.ernet.dli.2015.195770', 1897, 'From Colombo to Almora'],
  ['vedantaphilosoph00vive', 1899, 'Vedanta Philosophy (Raja-Yoga)'], ['mymasterwithappe00vive', 1901, 'My Master'],
  ['vedaantaphilosop00viveuoft', 1902, 'Vedanta Philosophy: Jnana Yoga'], ['india.history.resource.110387', 1908, 'Jnana Yoga, part 1'],
  ['india.history.resource.110525', 1907, 'Jnana Yoga, part 2'], ['in.ernet.dli.2015.529042', 1907, 'Lectures on Jnana Yoga'],
  ['inspiredtalks00viverich', 1910, 'Inspired Talks, 2nd edition'], ['in.ernet.dli.2015.502586', 1913, 'Nivedita, Notes of Some Wanderings'],
  ['religionoflove0000swam', 1914, 'Religion of Love, 2nd edition'], ['in.ernet.dli.2015.31649', 1918, 'Lectures from Colombo to Almora, 2nd edition'],
  ['in.ernet.dli.2015.195666', 1918, 'Epistles, 5th series'], ['in.ernet.dli.2015.195667', 1929, 'Epistles, 6th series'],
  ['in.ernet.dli.2015.14005', 1913, 'Life by his Disciples, vol. 2'], ['in.ernet.dli.2015.14003', 1915, 'Life by his Disciples, vol. 3'],
  ['in.ernet.dli.2015.14004', 1918, 'Life by his Disciples, vol. 4'], ['in.ernet.dli.2015.96535', 1922, 'The Indian Lectures'],
  ['in.ernet.dli.2015.115178', 1927, 'Speeches and Writings, 7th edition'], ['in.ernet.dli.2015.42344', 1923, 'Raja Yoga, 6th edition'],
  ['in.ernet.dli.2015.40622', 1915, 'Vedanta Kesari, vol. 1'], ['in.ernet.dli.2015.40623', 1916, 'Vedanta Kesari, vol. 3'],
  ['in.ernet.dli.2015.40625', 1923, 'Vedanta Kesari 1923'], ['in.ernet.dli.2015.40626', 1925, 'Vedanta Kesari, vol. 11'],
  ['in.ernet.dli.2015.40627', 1926, 'Vedanta Kesari, vol. 12'], ['in.ernet.dli.2015.40628', 1927, 'Vedanta Kesari, vol. 13'],
  ['in.ernet.dli.2015.40629', 1928, 'Vedanta Kesari, vol. 14'], ['in.ernet.dli.2015.40630', 1929, 'Vedanta Kesari, vol. 15'],
  ['in.ernet.dli.2015.40631', 1930, 'Vedanta Kesari, vol. 16'],
  ['swamivivekanand00vivegoog', 1897, 'Swami Vivekananda and his Guru'], ['dli.ministry.25518', 1897, 'From Colombo to Almora'],
  ['fromcolombotoal01vivegoog', 1897, 'From Colombo to Almora'], ['jnnayogapartiis00vivegoog', 1907, 'Jnana Yoga, part 2'],
  ['dli.ministry.26787', 1907, 'Religion of Love'], ['dli.ministry.26988', 1908, 'The Science and Philosophy of Religion'],
  ['raajayogabeingle00viveuoft', 1920, 'Raja Yoga'], ['missionofourmast00madrrich', 1921, 'The Mission of our Master'],
  ['IsbG_the-complete-works-of-the-swami-vivekananda-part-4-1924-almora-advaita-ashrama', 1924, 'Complete Works, part 5, 3rd edition (catalogued as part 4)'],
  ['dnzr_swami-vivekananda-on-india-and-her-problems-compiled-by-swami-nirvedananda-1926-', 1926, 'On India and her Problems'],
  ['acc.-no.-39713-bhakti-yoga-1927', 1927, 'Bhakti-Yoga'], ['liqp_lectures-on-jnana-yoga-by-swami-vivekananda-1930-almora-advaita-ashram', 1930, 'Lectures on Jnana Yoga'],
  ['voice-of-freedom-1915', 1915, 'Voice of Freedom 1915'], ['in.ernet.dli.2015.195882', 1902, 'Prabuddha Bharata, vol. 7'],
  ['in.ernet.dli.2015.40219', 1915, 'Prabuddha Bharata, vol. 20'],
  ['in.ernet.dli.2015.40220', 1918, 'Prabuddha Bharata, vol. 23'],
  ['in.ernet.dli.2015.40221', 1921, 'Prabuddha Bharata, vol. 26'],
  ['in.ernet.dli.2015.40222', 1923, 'Prabuddha Bharata, vol. 28'],
  ['in.ernet.dli.2015.40223', 1924, 'Prabuddha Bharata, vol. 29'],
  ['in.ernet.dli.2015.40224', 1925, 'Prabuddha Bharata, vol. 30'],
  ['in.ernet.dli.2015.40226', 1926, 'Prabuddha Bharata, vol. 31'],
  ['in.ernet.dli.2015.40227', 1927, 'Prabuddha Bharata, vol. 32'],
  ['in.ernet.dli.2015.40228', 1928, 'Prabuddha Bharata, vol. 33'],
  ['in.ernet.dli.2015.40229', 1929, 'Prabuddha Bharata, vol. 34'],
  ['in.ernet.dli.2015.40230', 1930, 'Prabuddha Bharata, vol. 35'],
];
// Prabuddha Bharata, the order's English monthly, issue by issue 1896-1930.
const JOURNAL = 'PrabuddhaBharata-July1896-Dec2001';
const LAST_YEAR = 1930;

async function get(url) {
  for (let a = 0; a < 4; a++) {
    await sleep(a ? 15000 * a : 2000);
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(240000) });
      if (r.ok) return await r.text();
    } catch { /* again */ }
  }
  return null;
}
async function scanText(item, file, name) {
  const at = path.join(DIR, name);
  if (fs.existsSync(at)) return fs.readFileSync(at, 'utf8');
  const text = await get(`https://archive.org/download/${item}/${file.split('/').map(encodeURIComponent).join('/')}`);
  if (text) { fs.mkdirSync(path.dirname(at), { recursive: true }); fs.writeFileSync(at, text); }
  return text;
}
async function files(item) {
  const at = path.join(DIR, `${item}.meta.json`);
  if (!fs.existsSync(at)) { const t = await get(`https://archive.org/metadata/${item}`); if (!t) return []; fs.writeFileSync(at, t); }
  return (JSON.parse(fs.readFileSync(at, 'utf8')).files ?? []).map(f => f.name).filter(n => n.endsWith('_djvu.txt'));
}

// Comparison form only: machine-read English has no reliable case, accents or line ends. Never a reading.
const norm = s => s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[¬-]\s*\n\s*/g, '').replace(/['’]/g, '').toLowerCase().match(/[a-z]+/g) ?? []; // regex-ok: comparison key against OCR, not a reading
const runs = w => { const out = []; for (let i = 0; i + N <= w.length; i++) out.push(w.slice(i, i + N).join(' ')); return out; };

/** Share of runs found, and the longest stretch of words with none. */
function measure(g, has) {
  let hit = 0; let gap = 0; let longest = 0;
  for (const x of g) if (has(x)) { hit++; gap = 0; } else longest = Math.max(longest, ++gap);
  return { share: g.length ? hit / g.length : 0, gap: longest };
}
const quantile = (a, q) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(q * a.length))];

const pages = new Map();
for (const line of fs.readFileSync(PAGES, 'utf8').split('\n')) {
  if (!line) continue;
  const { title, raw } = JSON.parse(line);
  const { text } = wikitextToText(raw);
  const [body, notes = ''] = text.split('\n\nNotes\n\n');
  // regex-ok: note marks this repo's converter wrote (file format)
  const clean = body.replace(/\[\d+\]/g, ' ');
  const noteList = notes.split('\n').filter(Boolean).map(n => n.replace(/^\[\d+\]\s*/, '')); // regex-ok: as above
  pages.set(title.slice(CW.length), { raw, body, g: runs(norm(clean)), words: norm(clean).length, notes: noteList.map(n => ({ n, g: runs(norm(n)) })) });
}

// Only the runs the pages have are kept from the scans.
const id = new Map();
for (const p of pages.values()) for (const x of [...p.g, ...p.notes.flatMap(n => n.g)]) if (!id.has(x)) id.set(x, id.size);
const found = new Map(); // run -> scan numbers, earliest first
const scans = [];
async function add(item, file, name, year, what) {
  const text = await scanText(item, file, name);
  if (!text) { console.error(`  not fetched: ${item} ${file}`); return; }
  const seen = new Set();
  for (const x of runs(norm(text))) if (id.has(x)) seen.add(x);
  const k = scans.push({ item, file, year, what, runs: seen.size }) - 1;
  for (const x of seen) (found.get(x) ?? found.set(x, []).get(x)).push(k);
}
for (const [item, year, what] of SCANS) {
  const list = fs.existsSync(path.join(DIR, `${item}.txt`)) ? [`${item}_djvu.txt`] : await files(item);
  if (!list.length) { console.error(`  no text at ${item}`); continue; }
  await add(item, list[0], `${item}.txt`, year, what);
}
for (const f of (await files(JOURNAL)).sort()) {
  const year = Number(f.match(/Year (\d{4})\//)?.[1]); // regex-ok: file path (id format)
  if (year && year <= LAST_YEAR) await add(JOURNAL, f, path.join('pb', `${year}-${path.basename(f)}`), year, `Prabuddha Bharata ${path.basename(f, '_djvu.txt').slice(4)}`);
}
console.log(`${pages.size} pages, ${id.size} different runs, ${scans.length} dated scans`);

for (const p of pages.values()) {
  Object.assign(p, measure(p.g, x => found.has(x)));
  const per = new Map();
  for (const x of p.g) for (const k of found.get(x) ?? []) per.set(k, (per.get(k) ?? 0) + 1);
  const ranked = [...per].map(([k, n]) => ({ k, share: n / p.g.length })).sort((a, b) => b.share - a.share);
  p.best = ranked[0];
  p.first = p.best && ranked.filter(r => r.share >= 0.9 * p.best.share).sort((a, b) => scans[a.k].year - scans[b.k].year)[0];
}

// ── the two limits, read off pages whose answer is known ───────────────────
// In print: the books of volumes 1-4 whose early editions are among the scans. Later: the letters volume 9
// added in 1997 (a few of them had been printed before; the 99th percentile leaves those out).
const PRINTED = ['Volume 1/Karma-Yoga/', 'Volume 1/Raja-Yoga/', 'Volume 2/Jnana-Yoga/', 'Volume 3/Bhakti-Yoga/', 'Volume 3/Para-Bhakti or Supreme Devotion/', 'Volume 3/Lectures from Colombo to Almora/', 'Volume 4/Addresses on Bhakti-Yoga/'];
const known = [...pages].filter(([t]) => PRINTED.some(p => t.startsWith(p))).map(([, p]) => p);
const later = [...pages].filter(([t]) => t.startsWith('Volume 9/Letters - Fifth Series/')).map(([, p]) => p);
const limits = {
  printed_pages: known.length,
  printed_share_1st_percentile: quantile(known.map(p => p.share), 0.01),
  later_pages: later.length,
  later_share_99th_percentile: quantile(later.map(p => p.share), 0.99),
  longest_gap_in_printed_pages: Math.max(...known.map(p => p.gap)),
};
limits.share_needed = (limits.printed_share_1st_percentile + limits.later_share_99th_percentile) / 2;
const shown = m => m.share >= limits.share_needed && m.gap <= limits.longest_gap_in_printed_pages;

// ── verdicts ───────────────────────────────────────────────────────────────
const titles = [...pages.keys()];
const hasPages = t => titles.some(o => o.startsWith(`${t}/`));
const round = x => Math.round(x * 1000) / 1000;
// Heading-only pages of the site; the texts stand under these numbers of the same section.
const EMPTY = {
  'Volume 7/Conversations And Dialogues/Vengeance Of History (Mrs. Wright )': 'XXXII',
  'Volume 7/Conversations And Dialogues/Religious Harmony (The Detroit Free Press, February 14, 1894)': 'XXXIV',
  'Volume 7/Conversations And Dialogues/Fallen Women (The Detroit Tribune, March 17, 1894)': 'XXXV',
};
// The newspaper and day a report gives under its heading, e.g. "(Ada Record, February 28, 1894)".
const cited = body => body.slice(0, 200).match(/\(([^()]+, [A-Z][a-z]+ \d{1,2}, 1[89]\d\d)\)/)?.[1]; // regex-ok: citation line (file format)

const out = {};
for (const [t, p] of pages) {
  const row = { verdict: 'pointer' };
  const paper = t.includes('Reports in American Newspapers/') ? cited(p.body) : null;
  if (EMPTY[t]) Object.assign(row, { verdict: 'empty', text_at: EMPTY[t] });
  else if (hasPages(t)) row.verdict = 'contents';
  else {
    Object.assign(row, { share: round(p.share), longest_gap: p.gap });
    if (shown(p)) Object.assign(row, { verdict: 'pd-us', basis: 'scan', scan: scans[p.first.k].what, scan_item: scans[p.first.k].item, scan_year: scans[p.first.k].year, scan_share: round(p.first.share) });
    else if (paper) Object.assign(row, { verdict: 'pd-us', basis: 'newspaper', newspaper: paper });
    // Notes early print does not show may be a later editor's: left out by number.
    if (row.verdict === 'pd-us') {
      const later = p.notes.map((n, i) => (n.g.length && measure(n.g, x => found.has(x)).share < limits.share_needed ? i + 1 : 0)).filter(Boolean);
      if (later.length) row.notes_left_out = later;
      // The same for an editor's bracketed remarks inside a newspaper report.
      // regex-ok: square brackets (file format)
      const remarks = row.basis === 'newspaper' ? [...p.body.matchAll(/\[[^\]]+\]/g)].map((m, i) => (runs(norm(m[0])).length ? i + 1 : 0)).filter(Boolean) : [];
      if (remarks.length) row.brackets_left_out = remarks;
    }
  }
  out[t] = row;
}
const count = {};
for (const r of Object.values(out)) count[r.basis ? `${r.verdict} (${r.basis})` : r.verdict] = (count[r.basis ? `${r.verdict} (${r.basis})` : r.verdict] ?? 0) + 1;
fs.writeFileSync(path.join(ROOT, 'manifests', 'vivekananda-rights.json'), `${JSON.stringify({
  what: 'For each page of the English Complete Works on Wikisource: was it in print before 1931? Made by scripts/date-vivekananda.mjs.',
  method: `Share of the page's ${N}-word runs found in ${scans.length} scans printed 1896-${LAST_YEAR}, and the longest stretch of runs with none. pd-us needs both limits, or a newspaper and day before 1931 on the page itself. scan names the earliest scan with at least 0.9 of the best single share.`,
  limits: Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, round(v)])),
  not_shown: 'pointer means not shown to be in print before 1931, not shown to be later. A later insertion of about 25 words or fewer inside a printed page would not be noticed.',
  counts: count,
  scans: scans.filter(s => s.item !== JOURNAL).map(({ item, year, what }) => ({ item, year, what })),
  journal: { item: JOURNAL, what: 'Prabuddha Bharata 1896-1930, issue by issue', issues: scans.filter(s => s.item === JOURNAL).length },
  pages: out,
}, null, 1)}\n`);
console.log(limits, count);
