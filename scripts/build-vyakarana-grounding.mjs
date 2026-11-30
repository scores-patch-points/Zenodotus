#!/usr/bin/env node
// Build the two grounded artifacts the EO cube still lacks for vyākaraṇa:
//
//   NUL·Ground  — the 14 Śivasūtras (pratyāhāra-sūtras), extracted verbatim
//                 from the Devanagari Aṣṭādhyāyī, with byte addresses, plus an
//                 IAST transliteration. NOT the Kashmir Śaiva Śivasūtra.
//   INS·Figure  — one worked derivation (√bhū + tip → bhavati), every step
//                 cited to the Siddhāntakaumudī and the Aṣṭādhyāyī sūtras with
//                 byte addresses, in both Devanagari and IAST.
//
// The INS·Ground pieces (Dhātupāṭha, Gaṇapāṭha) are fetched by
// scripts/fetch-vyakarana-canon.mjs; this script only records the cell map.
//
// Everything is read from the real corpus files in
// 11-multi-language/sanskrit-originals/.  A claim no file makes is not written.
//
//   node scripts/build-vyakarana-grounding.mjs

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, '11-multi-language', 'sanskrit-originals');
const read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const byteAt = (s, i) => Buffer.byteLength(s.slice(0, i), 'utf8');
const sha = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');

const DA = read('panini-ashtadhyayi-devanagari.txt'); // Devanagari Aṣṭādhyāyī (Wikisource)
const IA = read('panini-ashtadhyayi.txt');            // IAST Aṣṭādhyāyī (GRETIL)
const SK = read('bhattoji-siddhantakaumudi-devanagari.txt');
const DH = read('panini-dhatupatha-devanagari.txt');

// ── Deva → IAST (deterministic; only the characters these texts use) ────────
const VOWELS = { 'अ':'a','आ':'ā','इ':'i','ई':'ī','उ':'u','ऊ':'ū','ऋ':'ṛ','ॠ':'ṝ','ऌ':'ḷ','ॡ':'ḹ','ए':'e','ऐ':'ai','ओ':'o','औ':'au' };
const MATRAS = { 'ा':'ā','ि':'i','ी':'ī','ु':'u','ू':'ū','ृ':'ṛ','ॄ':'ṝ','ॢ':'ḷ','ॣ':'ḹ','े':'e','ै':'ai','ो':'o','ौ':'au' };
const CONS = { 'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'ṅ','च':'c','छ':'ch','ज':'j','झ':'jh','ञ':'ñ','ट':'ṭ','ठ':'ṭh','ड':'ḍ','ढ':'ḍh','ण':'ṇ','त':'t','थ':'th','द':'d','ध':'dh','न':'n','प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'ś','ष':'ṣ','स':'s','ह':'h' };
const MARKS = { 'ं':'ṃ','ः':'ḥ','ँ':'m̐','ऽ':"'" };
const VIRAMA = '्';

function devaToIast(s, spaced = false) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (CONS[ch]) {
      let a = CONS[ch];
      i++;
      if (s[i] === VIRAMA) { i++; }
      else if (MATRAS[s[i]]) { a += MATRAS[s[i]]; i++; }
      else { a += 'a'; }
      // attach following anusvāra / visarga
      while (MARKS[s[i]]) { a += MARKS[s[i]]; i++; }
      out.push(a);
    } else if (VOWELS[ch]) { out.push(VOWELS[ch]); i++; }
    else if (MARKS[ch]) { out.push(MARKS[ch]); i++; }
    else if (ch === '।' || ch === '॥' || ch === '|' || ch === '\n') { i++; }
    else { if (ch.trim()) out.push(ch); i++; }
  }
  return out.join(spaced ? ' ' : '');
}

// ── Aṣṭādhyāyī IAST: parse sūtras (text || ps_X,Y.Z ||) ────────────────────
const IAST_SUTRAS = new Map();
for (const m of IA.matchAll(/([^|]+?)\s*\|\|\s*(ps_\d+,\d+\.\d+)\s*\|\|/g)) {
  const id = m[2].replace('ps_', '');
  IAST_SUTRAS.set(id, { text: m[1].trim(), offset: m.index });
}

// ── Aṣṭādhyāyī Devanagari: find a sūtra by its number ─────────────────────
const DEV_DIGITS = '०१२३४५६७८९';
const toDevNum = (n) => n.replace(/,/g, '.').replace(/\d/g, (d) => DEV_DIGITS[+d]);
function devaSutra(num) {
  const dn = toDevNum(num);
  const i = DA.indexOf(dn + ' ');
  if (i < 0) return null;
  const end = DA.indexOf('।', i);
  return { num, offset: byteAt(DA, i), text: DA.slice(i + dn.length, end).trim(), raw: DA.slice(i, end + 1).trim() };
}

function quoteSk(anchor) {
  const i = SK.indexOf(anchor);
  if (i < 0) return null;
  const start = SK.lastIndexOf('* (', i);
  const next = SK.indexOf('\n* (', i);
  const seg = SK.slice(start, next > 0 ? next : start + 900);
  return { offset: byteAt(SK, start), text: seg.trim() };
}

// ── 1. NUL·Ground — the 14 Śivasūtras ──────────────────────────────────────
const head = 'प्रत्याहार सूत्र';
let cursor = DA.indexOf(head) + head.length;
const stop = DA.indexOf('भाग १.१', cursor);
const block = DA.slice(cursor, stop);
const lines = block.split('\n').map((l) => l.trim()).filter((l) => l && l.includes('।'));
const shiva = [];
cursor = DA.indexOf(head) + head.length;
for (const line of lines) {
  const at = DA.indexOf(line, cursor);
  cursor = at + line.length;
  const clean = line.replace(/\s*।\s*$/, '');
  shiva.push({ deva: clean, iast: devaToIast(clean, true), offset: byteAt(DA, at) });
}

const shivaFm = [
  '---',
  'title: पाणिनि, शिवसूत्राणि / प्रत्याहारसूत्राणि — the 14 Śivasūtras (Deva + IAST)',
  'collection: 11-multi-language/sanskrit-originals',
  'kind: grounding-extract',
  'cube_cell: NUL·Ground',
  'source: extracted verbatim from panini-ashtadhyayi-devanagari.txt (Sanskrit Wikisource)',
  `source_sha256: ${sha(DA)}`,
  'language: sa',
  'script: Deva (IAST transliteration supplied; computed, not a received text)',
  'note: This is Pāṇini\'s pratyāhāra inventory, NOT the Kashmir Śaiva Śivasūtra of Vasugupta.',
  'phonetic_grounding: shaishiriiya-shiksha-devanagari.txt; samaveda-pratishakhya-devanagari.txt; rigvarnakramalakshana-devanagari.txt',
  '---',
  '',
].join('\n');

const shivaBody = shiva
  .map((s, n) => `${String(n + 1).padStart(2, ' ')}. ${s.deva}\n    IAST: ${s.iast}\n    byte: ${s.offset}`)
  .join('\n\n');

fs.writeFileSync(path.join(DIR, 'panini-shivasutras-grounding.txt'), shivaFm + shivaBody + '\n', 'utf8');

// ── 2. INS·Figure — the worked derivation of bhavati ───────────────────────
const steps = [
  { n: '0', label: 'The root (Dhātupāṭha, bhvādi gaṇa)', deva: 'भू सत्तायाम्', iast: 'bhū (sattāyām)', dst: 'the root √bhū, "to be"', cite: `panini-dhatupatha-devanagari.txt byte ${byteAt(DH, DH.indexOf('भू सत्तायाम्'))}` },
  { n: '1', label: '3.4.78 — the tiṅ ending tip (ति)', sutraId: '3,4.78' },
  { n: '2', label: '3.4.113 — tiṅ is sārvadhātuka', sutraId: '3,4.113' },
  { n: '3', label: '3.1.68 — śap (अ) is added after the root', sutraId: '3,1.68' },
  { n: '4', label: '7.3.84 — guṇa of the ik-ending aṅga before a sārvadhātuka', sutraId: '7,3.84' },
  { n: '5', label: '6.1.78 — eco \'y-av-āy-āvaḥ: o + a → ava', sutraId: '6,1.78' },
];

const derivFm = [
  '---',
  'title: Worked derivation — √bhū + tip → bhavati (Deva + IAST)',
  'collection: 11-multi-language/sanskrit-originals',
  'kind: worked-derivation',
  'cube_cell: INS·Figure',
  'source: Siddhāntakaumudī (bhattoji-siddhantakaumudi-devanagari.txt) + Aṣṭādhyāyī (panini-ashtadhyayi.txt, panini-ashtadhyayi-devanagari.txt) + Dhātupāṭha',
  `source_sha256: SK ${sha(SK)}; IAST ${sha(IA)}; Deva ${sha(DA)}; DH ${sha(DH)}`,
  'language: sa',
  'script: Deva + IAST',
  'note: The step sequence and the result (भवति / bhavati) are stated by the Siddhāntakaumudī at entries 2165–2168; every sūtra is quoted from the files with a byte address. Devanagari Wikisource readings are given verbatim where they differ typographically from the IAST.',
  '---',
  '',
].join('\n');

let deriv = derivFm + '# Worked derivation: bhavati (भवति)\n\n';
deriv += 'The Siddhāntakaumudī states the whole derivation at entries 2165–2168:\n\n';
for (const a of ['(2165) शेषे प्रथमः', '(2166) तिङ्शित्सार्वधातुकम्', '(2167) कर्तरि शप्', '(2168) सार्वधातुकार्धातुकयोः']) {
  const q = quoteSk(a);
  if (q) deriv += `> ${q.text.replace(/\n/g, ' ')}\n> — SK byte ${q.offset}\n\n`;
}

deriv += '## Steps\n\n';
for (const st of steps) {
  deriv += `### ${st.n}. ${st.label}\n`;
  if (st.sutraId) {
    const ia = IAST_SUTRAS.get(st.sutraId);
    const dv = devaSutra(st.sutraId);
    if (ia) deriv += `- IAST (GRETIL): “${ia.text}”  [byte ${ia.offset}]\n`;
    if (dv) deriv += `- Deva (Wikisource): “${dv.text}”  [byte ${dv.offset}]${dv.text.includes('-') || dv.text.includes('अयः') ? '  ← Wikisource reading (typographic variant)' : ''}\n`;
  } else {
    deriv += `- Deva: “${st.deva}”  [${st.cite}]\n- IAST: ${st.iast} — ${st.dst}\n`;
  }
  deriv += '\n';
}

deriv += '## The derivation, step by step\n\n';
deriv += `1. √bhū “भू” (bhvādi gaṇa, parasmaipada) + tip “ति” → भू + ति.\n`;
deriv += `2. 3.1.68 kartari śap adds -a: भू + अ + ति.\n`;
deriv += `3. 7.3.84 guṇa of ū → o: भो + अ + ति.\n`;
deriv += `4. 6.1.78 eco 'y-av-āy-āvaḥ: o + a → ava: भव + ति.\n`;
deriv += `5. Result: **भवति / bhavati** (SK: “अवादेशः । भवति । भवतः ॥”, byte ${byteAt(SK, SK.indexOf('भवति । भवतः'))}).\n\n`;
deriv += `Deva → IAST: भू → ${devaToIast('भू')} · भो → ${devaToIast('भो')} · भवति → ${devaToIast('भवति')}\n`;

fs.writeFileSync(path.join(DIR, 'worked-derivation-bhavati.txt'), deriv, 'utf8');

// ── 3. Cell map ────────────────────────────────────────────────────────────
const map = {
  schema: 'VykaranaGrounding@1',
  built_at: new Date().toISOString(),
  cells: {
    'NUL·Ground': {
      status: 'present',
      artifacts: ['panini-shivasutras-grounding.txt'],
      phonetic_grounding: ['shaishiriiya-shiksha-devanagari.txt', 'samaveda-pratishakhya-devanagari.txt', 'rigvarnakramalakshana-devanagari.txt'],
      note: 'The 14 pratyāhāra sūtras extracted with byte addresses; the śikṣā/prātiśākhya texts supply the sound-inventory grounding.',
    },
    'INS·Ground': {
      status: 'present',
      artifacts: ['panini-dhatupatha-devanagari.txt', 'panini-ganapatha-devanagari.txt'],
      note: 'Dhātupāṭha (roots by gaṇa) and the Aṣṭādhyāyī Gaṇapāṭha (the word-lists per gaṇa).',
    },
    'INS·Figure': {
      status: 'present',
      artifacts: ['worked-derivation-bhavati.txt'],
      note: 'One worked derivation (√bhū + tip → bhavati) cited to the SK 2165–2168 and the sūtras, with Deva→IAST.',
    },
  },
};
fs.writeFileSync(path.join(ROOT, 'manifests', 'vyakarana-grounding-manifest.json'), JSON.stringify(map, null, 2) + '\n', 'utf8');

console.log(`Śivasūtras: ${shiva.length} extracted`);
for (const s of shiva) console.log(`  ${s.deva}  →  ${s.iast}`);
console.log(`\nWrote panini-shivasutras-grounding.txt, worked-derivation-bhavati.txt, manifests/vyakarana-grounding-manifest.json`);
