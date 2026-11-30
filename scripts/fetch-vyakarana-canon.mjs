#!/usr/bin/env node
// Fetch the Sanskrit grammatical (vyākaraṇa) canon as primary sources.
//
// Two hosts, both already used by this corpus:
//   - GRETIL (Göttingen Register of Electronic Texts in Indian Languages)
//     serves IAST transliterations (Latn). Public-domain editions; each file
//     carries GRETIL's own header.  https://gretil.sub.uni-goettingen.de
//   - Sanskrit Wikisource (sa.wikisource.org) serves the Devanagari originals.
//     The underlying texts are public domain; Wikisource contributions are
//     CC BY-SA 4.0.  Accessed through the MediaWiki API, one request at a time.
//
// Terms read (before bulk requests, per GAP-INGEST-SPEC.md):
//   - sa.wikisource.org/robots.txt — Wikimedia robots policy; the API is the
//     sanctioned machine interface. We send a named User-Agent, pace at >=1.2 s
//     and honour Retry-After on 429.
//   - GRETIL has no robots.txt; its texts are distributed for scholarly use and
//     the existing corpus already treats them as public-domain editions. We
//     keep the same convention and record the licence statement verbatim.
//
// Output: 11-multi-language/sanskrit-originals/*.txt, one manifest at
// manifests/vyakarana-canon-manifest.json. Resumable (skips an existing file
// unless --force).  --only=<slug> pulls one work.
//
//   node scripts/fetch-vyakarana-canon.mjs
//   node scripts/fetch-vyakarana-canon.mjs --only=patanjali-vyakarana-mahabhashya-devanagari
//   node scripts/fetch-vyakarana-canon.mjs --force

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { wordsIn, sleep } from './lib/corpus-util.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '11-multi-language', 'sanskrit-originals');
const MANIFEST = path.join(ROOT, 'manifests', 'vyakarana-canon-manifest.json');

const UA = 'Zenodotus live_priors corpus builder (non-commercial research)';
const API = 'https://sa.wikisource.org/w/api.php';
const WIKI = 'https://sa.wikisource.org/wiki/';
const GRETIL = 'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/plaintext';

const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

// ── HTTP with pacing + 429/5xx backoff ─────────────────────────────────────
async function jget(url, tries = 5) {
  for (let i = 0; i < tries; i++) {
    let res;
    try {
      res = await fetch(url, { headers: { 'User-Agent': UA } });
    } catch {
      await sleep(1500 * (i + 1));
      continue;
    }
    if (res.status === 429) {
      const ra = Number(res.headers.get('retry-after') || 5);
      process.stdout.write(`\n  (429; waiting ${Math.max(ra, 3)}s) `);
      await sleep(Math.max(ra, 3) * 1000);
      continue;
    }
    if (!res.ok) {
      if (i === tries - 1) throw new Error(`HTTP ${res.status} ${url}`);
      await sleep(1500 * (i + 1));
      continue;
    }
    return res;
  }
  throw new Error(`gave up: ${url}`);
}

async function api(params) {
  const q = new URLSearchParams({ ...params, format: 'json' });
  const res = await jget(`${API}?${q}`);
  const data = await res.json();
  await sleep(1200);
  return data;
}

async function allSubpages(prefix) {
  const out = [];
  let cont = null;
  do {
    const p = { action: 'query', list: 'allpages', apprefix: prefix, aplimit: '100' };
    if (cont) p.apcontinue = cont;
    const d = await api(p);
    for (const x of d.query?.allpages || []) out.push(x.title);
    cont = d.continue?.apcontinue || null;
  } while (cont);
  return out;
}

// ── HTML → plain text, preserving line breaks and non-tag <…> (sūtra refs) ──
const TAGS = /<\/?(script|style|p|div|span|br|hr|li|ul|ol|dl|dt|dd|h[1-6]|table|thead|tbody|tr|td|th|blockquote|poem|center|small|big|sup|sub|i|b|u|a|img|figure|figcaption|abbr|cite|q|s|del|ins|code|pre|nowiki)(\s[^>]*)?\/?>/gi;

function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function htmlToText(html) {
  let t = html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  t = t.replace(/<br\s*\/?>/gi, '\n');
  t = t.replace(/<\/(p|div|li|tr|h[1-6]|blockquote|poem|dd|dt)>/gi, '\n');
  t = t.replace(TAGS, ' ');
  t = decodeEntities(t);
  t = t.replace(/[ \t\u00a0]+/g, ' ');
  t = t.replace(/\n[ \t]+/g, '\n');
  t = t.replace(/\n{3,}/g, '\n\n');
  return t.trim();
}

async function pageText(title) {
  const d = await api({ action: 'parse', page: title, prop: 'text', redirects: '1' });
  const html = d.parse?.text?.['*'];
  if (!html) throw new Error(`no text for ${title}`);
  return htmlToText(html);
}

// ── Wikitext → plain text (drops {{header}}/nav templates, keeps <poem>
//     line breaks and non-tag <…> such as Pāṇini sūtra refs) ────────────────
function removeTemplates(s) {
  let prev;
  do { prev = s; s = s.replace(/\{\{[^{}]*\}\}/g, ' '); } while (s !== prev);
  return s;
}

const KEEP_TAGS = /<\/?(poem|div|p|span|center|small|big|blockquote|sup|sub|i|b|u|table|tr|td|th|ul|ol|li|dl|dt|dd|h[1-6]|nowiki|noinclude|includeonly|font|input|label)(\s[^>]*)?\/?>/gi;

function wikitextToText(w) {
  let t = w.replace(/<!--[\s\S]*?-->/g, ' ');
  t = t.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, ' ').replace(/<ref[^>]*\/>/gi, ' ');
  t = removeTemplates(t);
  t = t.replace(/\[\[(?:वर्गः|Category):[^\]]*\]\]/g, ' ');
  t = t.replace(/\[\[File:|\[\[चित्रम्?:/g, ' ');
  t = t.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  t = t.replace(/\[https?:\/\/[^\s\]]+\s*([^\]]*)\]/g, '$1');
  // wiki table markup: keep the cell text, drop the syntax
  t = t.replace(/^\{\|[^\n]*$/gm, '');
  t = t.replace(/^\|\}/gm, '');
  t = t.replace(/^\|-.*$/gm, '\n');
  t = t.replace(/^[!|]\s?/gm, '');
  t = t.replace(/!!|\|\|/g, ' ');
  t = t.replace(/\|/g, ' ');
  t = t.replace(/^=+\s*(.*?)\s*=+\s*$/gm, '$1');
  t = t.replace(/'{2,}/g, '');
  t = t.replace(/<br\s*\/?>/gi, '\n');
  t = t.replace(KEEP_TAGS, '');
  t = t.replace(/__[A-Z]+__/g, ' ');
  t = decodeEntities(t);
  return t
    .split('\n')
    .map((l) => l.replace(/[ \t\u00a0]+/g, ' ').trim())
    .filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== ''))
    .join('\n')
    .trim();
}

async function pageWikitextText(title) {
  const d = await api({ action: 'parse', page: title, prop: 'wikitext', redirects: '1' });
  const wt = d.parse?.wikitext?.['*'];
  if (wt == null) throw new Error(`no wikitext for ${title}`);
  return { text: wikitextToText(wt), raw: wt };
}

// ── Devanagari-ordinal helpers (order subpages the way the source lists them) ─
const ORD_WORDS = [
  ['प्रथम', 1], ['द्वितीय', 2], ['तृतीय', 3], ['चतुर्थ', 4],
  ['पञ्चम', 5], ['षष्ठ', 6], ['षष्ट', 6], ['सप्तम', 7], ['अष्टम', 8],
  ['नवम', 9], ['दशम', 10], ['एकादश', 11], ['द्वादश', 12], ['त्रयोदश', 13], ['चतुर्दश', 14],
];
const ordinalOf = (s) => {
  for (const [w, n] of ORD_WORDS) if (s.includes(w)) return n;
  return 99;
};
const DEV_DIGITS = { '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9 };
function devNumber(s) {
  const m = s.match(/[०-९]+/);
  if (!m) return 99;
  return parseInt([...m[0]].map((c) => DEV_DIGITS[c]).join(''), 10);
}
function devRuns(s) {
  return (s.match(/[०-९]+/g) || []).map((run) => parseInt([...run].map((c) => DEV_DIGITS[c]).join(''), 10));
}

// Order a root's subpages by the order its main page links them.
async function tocOrder(root) {
  const d = await api({ action: 'parse', page: root, prop: 'text', redirects: '1' });
  const html = d.parse?.text?.['*'] || '';
  const seen = new Set();
  const titles = [];
  for (const m of html.matchAll(/href="\/wiki\/([^"#?]+)"/g)) {
    let t;
    try { t = decodeURIComponent(m[1]).replace(/_/g, ' '); } catch { continue; }
    if (t.startsWith(root + '/') && !seen.has(t)) { seen.add(t); titles.push(t); }
  }
  return titles;
}

function orderedByToc(subpages, toc) {
  const set = new Set(subpages);
  const first = toc.filter((t) => set.has(t));
  const rest = subpages.filter((t) => !first.includes(t)).sort();
  return [...first, ...rest];
}

// ── Work definitions ───────────────────────────────────────────────────────
// Each work: slug, title, author, kind (deva|iast), and either a GRETIL url or
// a `pages()` resolver returning the ordered Wikisource subpage titles.

const WORKS = [
  // ── Devanagari originals (Sanskrit Wikisource) ──────────────────────────
  {
    slug: 'panini-ashtadhyayi-devanagari',
    title: 'पाणिनि, अष्टाध्यायी (Devanagari)',
    author: 'Pāṇini',
    kind: 'deva',
    root: 'अष्टाध्यायी',
    note: 'The eight adhyāyas, sūtras numbered in Devanagari (१.१.१ …).',
    async pages() {
      const p = await allSubpages('अष्टाध्यायी/');
      return p.filter((t) => t.endsWith('अध्यायः')).sort((a, b) => ordinalOf(a) - ordinalOf(b));
    },
  },
  {
    slug: 'patanjali-vyakarana-mahabhashya-devanagari',
    title: 'पतञ्जलि, व्याकरणमहाभाष्य (Devanagari)',
    author: 'Patañjali',
    kind: 'deva',
    root: 'महाभाष्यम्',
    note: 'The Vyākaraṇa-Mahābhāṣya (not the Yoga Sūtras): the two āhnikas plus 8 adhyāyas × 4 pādas.',
    async pages() {
      const all = await allSubpages('महाभाष्यम्/');
      const isPada = (t) => /\/(प्रथम|द्वितीय|तृतीय|चतुर्थ|पञ्चम|षष्ठ|षष्ट|सप्तम|अष्टम)ः पादः$/.test(t);
      const isAhnika = (t) => /(पस्पशाह्निकम्|प्रत्याहाराह्निकम्)$/.test(t);
      const key = (t) => {
        if (/पस्पशाह्निकम्$/.test(t)) return [0, 0];
        if (/प्रत्याहाराह्निकम्$/.test(t)) return [0, 1];
        const parts = t.split('/');
        return [ordinalOf(parts[1] || ''), ordinalOf(parts[2] || '')];
      };
      return all.filter((t) => isPada(t) || isAhnika(t)).sort((a, b) => {
        const ka = key(a), kb = key(b);
        return ka[0] - kb[0] || ka[1] - kb[1];
      });
    },
  },
  {
    slug: 'bhartrhari-vakyapadiya-devanagari',
    title: 'भर्तृहरि, वाक्यपदीय (Devanagari)',
    author: 'Bhartṛhari',
    kind: 'deva',
    root: 'वाक्यपदीयम्',
    note: 'The three kāṇḍas (brahma-, vākya-, pada-kāṇḍa).',
    async pages() {
      let p = await allSubpages('वाक्यपदीयम्/');
      if (!p.length) p = await allSubpages('वाक्यपदीयं/');
      return p.filter((t) => /खण्डः$/.test(t)).sort((a, b) => ordinalOf(a) - ordinalOf(b));
    },
  },
  {
    slug: 'yaska-nirukta-devanagari',
    title: 'यास्क, निरुक्त (Devanagari)',
    author: 'Yāska',
    kind: 'deva',
    root: 'निरुक्तम्',
    note: 'Etymology (Vedāṅga); adhyāyas 1–12.',
    async pages() {
      let p = await allSubpages('निरुक्तम्/');
      if (!p.length) p = await allSubpages('निरुक्तशास्त्रम्/');
      const map = new Map();
      for (const t of p) {
        const last = t.split('/').pop();
        const n = devNumber(last) !== 99 ? devNumber(last) : ordinalOf(last);
        if (n === 99) continue;
        if (!map.has(n) || t.length < map.get(n).length) map.set(n, t); // prefer clean spelling
      }
      return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([, t]) => t);
    },
  },
  {
    slug: 'nagesha-paribhashendushekhara-devanagari',
    title: 'नागेश, परिभाषेन्दुशेखर (Devanagari)',
    author: 'Nāgeśa Bhaṭṭa',
    kind: 'deva',
    root: 'परिभाषेन्दुशेखरः',
    note: 'The Paribhāṣenduśekhara on the Aṣṭādhyāyī metarules.',
    async pages() {
      const p = await allSubpages('परिभाषेन्दुशेखरः/');
      return p.length ? p : ['परिभाषेन्दुशेखरः'];
    },
  },
  {
    slug: 'bhattoji-siddhantakaumudi-devanagari',
    title: 'भट्टोजिदीक्षित, सिद्धान्तकौमुदी (Devanagari)',
    author: 'Bhaṭṭoji Dīkṣita',
    kind: 'deva',
    root: 'सिद्धान्तकौमुदी',
    note: 'The Siddhāntakaumudī, in prakaranas.',
    async pages() {
      const p = await allSubpages('सिद्धान्तकौमुदी/');
      return p.filter((t) => t.includes('प्रकरण')).sort((a, b) => devNumber(a) - devNumber(b));
    },
  },
  {
    slug: 'varadaraja-laghusiddhantakaumudi-devanagari',
    title: 'वरदराज, लघुसिद्धान्तकौमुदी (Devanagari)',
    author: 'Varadarāja',
    kind: 'deva',
    root: 'लघुसिद्धान्तकौमुदी',
    note: 'The Laghusiddhāntakaumudī, in prakaranas.',
    async pages() {
      const p = await allSubpages('लघुसिद्धान्तकौमुदी/');
      const toc = await tocOrder('लघुसिद्धान्तकौमुदी');
      return orderedByToc(p, toc);
    },
  },
  {
    slug: 'kaunda-vaiyakaranabhushanasara-devanagari',
    title: 'कौण्डभट्ट, वैयाकरणभूषणसार (Devanagari)',
    author: 'Kaunda Bhaṭṭa',
    kind: 'deva',
    root: 'वैयाकरणभूषणसारः',
    note: 'The Vaiyākaraṇabhūṣaṇasāra (grammar-philosophy).',
    async pages() {
      const p = await allSubpages('वैयाकरणभूषणसारः/');
      const toc = await tocOrder('वैयाकरणभूषणसारः');
      return orderedByToc(p, toc);
    },
  },
  {
    slug: 'sarvavarman-katantra-devanagari',
    title: 'शर्ववर्मन्, कातन्त्रव्याकरण (Devanagari)',
    author: 'Śarvavarman',
    kind: 'deva',
    root: 'कातन्त्रव्याकरणम्',
    note: 'The Kātantra (Kālāpa) grammar.',
    async pages() {
      const p = await allSubpages('कातन्त्रव्याकरणम्/');
      return p.length ? p : ['कातन्त्रव्याकरणम्'];
    },
  },

  // ── Commentaries and later grammar (Sanskrit Wikisource) ────────────────
  {
    slug: 'vamana-jayaditya-kashika-devanagari',
    title: 'वामन-जयादित्य, काशिका (Devanagari)',
    author: 'Vāmana & Jayāditya',
    kind: 'deva',
    root: 'काशिका',
    note: 'The Kāśikāvṛtti, the classical running commentary on the Aṣṭādhyāyī (8 adhyāyas × 4 pādas).',
    async pages() {
      const all = await allSubpages('काशिका/');
      return all.filter((t) => /पादः$/.test(t)).sort((a, b) => {
        const ka = [ordinalOf(a.split('/')[1] || ''), ordinalOf(a.split('/').pop())];
        const kb = [ordinalOf(b.split('/')[1] || ''), ordinalOf(b.split('/').pop())];
        return ka[0] - kb[0] || ka[1] - kb[1];
      });
    },
  },
  {
    slug: 'bhattoji-shabdakaustubha-devanagari',
    title: 'भट्टोजिदीक्षित, शब्दकौस्तुभ (Devanagari)',
    author: 'Bhaṭṭoji Dīkṣita',
    kind: 'deva',
    root: 'शब्दकौस्तुभः',
    note: 'The Śabdakaustubha, the grammar-philosophical commentary on the Aṣṭādhyāyī (leaf āhnikas).',
    async pages() {
      const all = await allSubpages('शब्दकौस्तुभः/');
      const leaves = all.filter((t) => /\/आह्निकम् [०-९]+$/.test(t));
      const key = (t) => {
        const parts = t.split('/');
        const [adhyaya = 99, pada = 99] = devRuns(parts[1] || '');
        return [adhyaya, pada, devNumber(parts[2] || '')];
      };
      return leaves.sort((a, b) => {
        const ka = key(a), kb = key(b);
        return ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2];
      });
    },
  },
  {
    slug: 'nagesha-vaiyakaranasiddhanta-manjusha-devanagari',
    title: 'नागेश, वैयाकरणसिद्धान्तमञ्जूषा (Devanagari)',
    author: 'Nāgeśa Bhaṭṭa',
    kind: 'deva',
    root: 'वैयाकरणसिद्धान्तमञ्जूषा',
    note: 'The Vaiyākaraṇa-siddhānta-mañjūṣā, in 31 sections.',
    async pages() {
      const all = await allSubpages('वैयाकरणसिद्धान्तमञ्जूषा/');
      return all.filter((t) => /-[०-९]+$/.test(t)).sort((a, b) => devNumber(a.split('-').pop()) - devNumber(b.split('-').pop()));
    },
  },
  {
    slug: 'nagesha-paramalaghumanjusha-devanagari',
    title: 'नागेश, परमलघुमञ्जूषा (Devanagari)',
    author: 'Nāgeśa Bhaṭṭa',
    kind: 'deva',
    root: 'परमलघुमञ्जूषा',
    note: 'The Paramalaghumañjūṣā, Nāgeśa\'s concise grammar-philosophy.',
    async pages() { return ['परमलघुमञ्जूषा']; },
  },
  {
    slug: 'nagesha-laghusabdendushekhara-devanagari',
    title: 'नागेश, लघुशब्देन्दुशेखर (Devanagari)',
    author: 'Nāgeśa Bhaṭṭa',
    kind: 'deva',
    root: 'लघुशब्देन्दुशेखरः',
    note: 'The Laghuśabdenduśekhara, Nāgeśa\'s commentary on the Siddhāntakaumudī.',
    async pages() { return ['लघुशब्देन्दुशेखरः']; },
  },
  {
    slug: 'samaveda-pratishakhya-devanagari',
    title: 'सामवेदप्रातिशाख्य (Devanagari)',
    author: 'unknown',
    kind: 'deva',
    root: 'सामवेदप्रातिशाख्यम्',
    note: 'The Sāmaveda Prātiśākhya (Vedic phonetics).',
    async pages() { return ['सामवेदप्रातिशाख्यम्']; },
  },
  {
    slug: 'shaishiriiya-shiksha-devanagari',
    title: 'शैशिरीयशिक्षा (Devanagari)',
    author: 'unknown',
    kind: 'deva',
    root: 'शैशिरीयशिक्षा',
    note: 'A Śikṣā (Vedic phonetics) text.',
    async pages() { return ['शैशिरीयशिक्षा']; },
  },
  {
    slug: 'rigvarnakramalakshana-devanagari',
    title: 'ऋग्वर्णक्रमलक्षण (Devanagari)',
    author: 'unknown',
    kind: 'deva',
    root: 'ऋग्वर्णक्रमलक्षणम्',
    note: 'Ṛgvarṇakramalakṣaṇa — Vedic recitation/phonetics (Prātiśākhya-adjacent).',
    async pages() { return ['ऋग्वर्णक्रमलक्षणम्']; },
  },

  {
    slug: 'panini-dhatupatha-devanagari',
    title: 'पाणिनि, धातुपाठ (Devanagari)',
    author: 'Pāṇini (traditional)',
    kind: 'deva',
    root: 'पाणिनीयधातुपाठः',
    note: 'The Dhātupāṭha: the roots (dhātus) listed under the ten gaṇas.',
    async pages() { return ['पाणिनीयधातुपाठः']; },
  },
  {
    slug: 'panini-ganapatha-devanagari',
    title: 'पाणिनि, अष्टाध्यायी-गणपाठ (Devanagari)',
    author: 'Pāṇini (traditional)',
    kind: 'deva',
    root: 'अष्टाध्यायी-गणपाठः',
    note: 'The Gaṇapāṭha: the word-lists defining each gaṇa cited by the Aṣṭādhyāyī.',
    async pages() { return ['अष्टाध्यायी-गणपाठः']; },
  },

  // ── IAST editions (GRETIL) ──────────────────────────────────────────────
  {
    slug: 'patanjali-vyakarana-mahabhashya',
    title: 'Patañjali, Vyākaraṇa-Mahābhāṣya (IAST)',
    author: 'Patañjali',
    kind: 'iast',
    url: `${GRETIL}/sa_pataJjali-vyAkaraNamahAbhASya.txt`,
    note: 'GRETIL IAST edition; the searchable counterpart to the Devanagari text.',
  },
  {
    slug: 'bhartrhari-vakyapadiya',
    title: 'Bhartṛhari, Vākyapadīya (IAST)',
    author: 'Bhartṛhari',
    kind: 'iast',
    url: `${GRETIL}/sa_bhartRhari-vAkyapadIya.txt`,
    note: 'Complete Vākyapadīya (Yves Ramseier input).',
  },
  {
    slug: 'yaska-nirukta',
    title: 'Yāska, Nirukta (IAST)',
    author: 'Yāska',
    kind: 'iast',
    url: `${GRETIL}/sa_yAska-nirukta.txt`,
    note: 'Nirukta (Muneo Tokunaga input).',
  },
  {
    slug: 'nagesha-paribhashendushekhara',
    title: 'Nāgeśa, Paribhāṣenduśekhara (IAST)',
    author: 'Nāgeśa Bhaṭṭa',
    kind: 'iast',
    url: `${GRETIL}/sa_nAgeza-paribhASenduzekhara.txt`,
    note: 'GRETIL IAST edition.',
  },
  {
    slug: 'kudaka-samanvayadi',
    title: 'Kuḍaka, Samanvayādi (IAST)',
    author: 'Kuḍaka',
    kind: 'iast',
    url: `${GRETIL}/sa_kuDaka-samanvayadiz.txt`,
    note: 'A grammar work listed under GRETIL\'s Grammar section.',
  },
];

const GAPS = [
  'Kātyāyana, Vārttikas — no independent transmission survives; they are quoted inside the Mahābhāṣya. Covered indirectly by the Mahābhāṣya files here; no standalone text exists to fetch.',
  'Kaiyaṭa, Mahābhāṣya-Pradīpa; Nāgeśa, Uddyota — not on GRETIL, Sanskrit Wikisource, or the SARIT corpus (wujastyk/SARIT-corpus).',
  'Cāndra (Candragomin), Jainendra (Pūjyapāda), Hemacandra (Siddhahema-śabdānuśāsana), Bopadeva (Mugdhabodha), Śākaṭāyana — not on the reachable clean-text hosts.',
  'Helārāja, Prakīrṇaprakāśa; the Vākyapadīya-vṛtti — not on the reachable clean-text hosts.',
  'Bālamanoramā (Vāsudevadīkṣita, on the Siddhāntakaumudī) — Sanskrit Wikisource carries the ten volumes only as ProofreadPage transclusions of DjVu scans (<pages index=…>); the HTML render is obtainable but heavy and OCR-quality, so not pulled this pass.',
  'Nāgeśa: Bṛhacchabdenduśekhara and Vaiyākaraṇa-siddhānta-laghumañjūṣā — not located on the reachable hosts.',
  'sanskritdocuments.org is behind a Cloudflare challenge (not worked around); archive.org holds public-domain scans of several of the above, but only as OCR — a separate decision, not a clean text.',
];

// ── Writers ────────────────────────────────────────────────────────────────
function frontmatter(w, words, extra) {
  const url = w.kind === 'iast' ? w.url : WIKI + w.root;
  const rows = {
    title: w.title,
    author: w.author,
    collection: '11-multi-language/sanskrit-originals',
    source: w.kind === 'iast' ? 'GRETIL (Göttingen Register of Electronic Texts in Indian Languages)' : 'Sanskrit Wikisource (sa.wikisource.org)',
    source_url: url,
    retrieved: new Date().toISOString().slice(0, 10),
    sha256: extra.sha256,
    sha256_basis: extra.sha256_basis,
    received_format: w.kind === 'iast' ? 'txt' : 'html',
    license: w.kind === 'iast'
      ? 'public domain (original); electronic text under GRETIL\'s own terms'
      : 'text public domain; Wikisource contributions CC BY-SA 4.0',
    license_url: w.kind === 'iast' ? 'https://gretil.sub.uni-goettingen.de/' : 'https://sa.wikisource.org/',
    license_tier: w.kind === 'iast' ? 'pd' : 'open',
    attribution: w.kind === 'iast' ? 'GRETIL' : 'Wikisource contributors, CC BY-SA 4.0',
    language: 'sa',
    language_basis: 'declared-by-source',
    script: w.kind === 'iast' ? 'Latn' : 'Deva',
    words,
    translation_of: 'none',
    pages: extra.pages ?? 1,
    note: w.note || '',
  };
  const body = Object.entries(rows).map(([k, v]) => `${k}: ${String(v).replace(/\n/g, ' ')}`).join('\n');
  return `---\n${body}\n---\n\n`;
}

async function pullIast(w, manifest) {
  process.stdout.write(`  ${w.slug}... `);
  const res = await jget(w.url);
  const raw = await res.text();
  let text = raw;
  const marker = text.indexOf('# Text');
  if (marker >= 0) text = text.slice(marker + 6);
  text = text.replace(/\r\n/g, '\n').replace(/^\s*[-=]{4,}\s*$/gm, '').trim();
  const words = wordsIn(text);
  if (words < 600) throw new Error(`under_600_words (${words})`);
  const fm = frontmatter(w, words, { sha256: sha(text), sha256_basis: 'converted-body', pages: 1 });
  const file = path.join(OUT, `${w.slug}.txt`);
  fs.writeFileSync(file, fm + text + '\n', 'utf8');
  manifest.pulled.push({
    slug: w.slug, title: w.title, author: w.author, script: 'Latn', language: 'sa',
    file: path.relative(ROOT, file), url: w.url, sha256_received: sha(raw), sha256: sha(text),
    words, pages: 1,
  });
  console.log(`ok (${words} words)`);
}

async function pullDeva(w, manifest) {
  process.stdout.write(`  ${w.slug}... `);
  const titles = await w.pages();
  if (!titles.length) throw new Error('no subpages found');
  console.log(`${titles.length} page${titles.length > 1 ? 's' : ''}`);
  const parts = [];
  let rawAll = '';
  for (const t of titles) {
    process.stdout.write(`    · ${t}\n`);
    const { text, raw } = await pageWikitextText(t);
    rawAll += raw + '\n';
    if (text) parts.push(`— ${t.replace(w.root + '/', '')} —\n${text}`);
  }
  const body = parts.join('\n\n');
  const words = wordsIn(body);
  if (words < 600) throw new Error(`under_600_words (${words})`);
  const fm = frontmatter(w, words, { sha256: sha(body), sha256_basis: 'converted-body', pages: titles.length });
  const file = path.join(OUT, `${w.slug}.txt`);
  fs.writeFileSync(file, fm + body + '\n', 'utf8');
  manifest.pulled.push({
    slug: w.slug, title: w.title, author: w.author, script: 'Deva', language: 'sa',
    file: path.relative(ROOT, file), url: WIKI + w.root,
    sha256: sha(body), sha256_wikitext_all: sha(rawAll), words, pages: titles.length,
    page_titles: titles,
  });
  console.log(`    ok (${words} words, ${titles.length} pages)`);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  const only = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1] || null;
  const force = process.argv.includes('--force');

  let prior = { pulled: [], rejected: [] };
  try { prior = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')); } catch { /* first run */ }
  const manifest = {
    source: 'Sanskrit Wikisource (Devanagari) + GRETIL (IAST)',
    license: 'texts public domain; Wikisource contributions CC BY-SA 4.0; GRETIL electronic texts under its own terms',
    fetched_at: new Date().toISOString(),
    terms_read: [
      {
        url: 'https://sa.wikisource.org/robots.txt',
        date_read: new Date().toISOString().slice(0, 10),
        summary: 'Wikimedia robots policy; the MediaWiki API is the sanctioned machine interface. Named User-Agent, >=1.2 s between requests, honour Retry-After on 429.',
      },
      {
        url: 'https://gretil.sub.uni-goettingen.de/',
        date_read: new Date().toISOString().slice(0, 10),
        summary: 'No robots.txt. GRETIL distributes IAST e-texts for scholarly use; this corpus already treats them as public-domain editions and records each source URL.',
      },
    ],
    pulled: [],
    rejected: [],
    gaps: GAPS,
  };

  const wanted = WORKS.filter((w) => !only || w.slug === only);
  for (const w of wanted) {
    const file = path.join(OUT, `${w.slug}.txt`);
    if (fs.existsSync(file) && !force) {
      process.stdout.write(`  ${w.slug}... exists (skip; --force to refetch)\n`);
      const prev = prior.pulled?.find((p) => p.slug === w.slug);
      if (prev) manifest.pulled.push(prev);
      continue;
    }
    try {
      if (w.kind === 'iast') await pullIast(w, manifest);
      else await pullDeva(w, manifest);
    } catch (e) {
      console.log(`    ERROR ${e.message}`);
      manifest.rejected.push({ slug: w.slug, title: w.title, reason: e.message });
    }
  }

  // merge with any prior pulled rows not re-run
  const bySlug = new Map((prior.pulled || []).map((e) => [e.slug, e]));
  for (const e of manifest.pulled) bySlug.set(e.slug, e);
  manifest.pulled = [...bySlug.values()];

  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1), 'utf8');
  console.log(`\nManifest: ${path.relative(ROOT, MANIFEST)} (${manifest.pulled.length} pulled, ${manifest.rejected.length} rejected)`);
  for (const r of manifest.rejected) console.log(`  REJECTED ${r.slug}: ${r.reason}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
