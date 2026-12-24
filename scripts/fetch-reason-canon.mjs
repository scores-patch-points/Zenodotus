#!/usr/bin/env node
// Fetch the reason-and-synthesis shelf: Hegel's Phänomenologie des Geistes (the
// whole German, and Baillie's whole 1910 English), and Euclid's Elements (the
// whole Greek of Heiberg's edition, and Heath's whole English).
//
// Each work is counted against what it must contain (chapters, printed pages,
// propositions) before anything is written: whole, or not at all.
//
// Editions, established from the texts themselves and not from catalogue tags:
//   - Baillie: scans of the two-volume first edition, 1910. The copies on
//     archive.org tagged "1910" with 813-814 pages in one volume, and the web
//     text at marxists.org (from the 1967 Harper reprint), are the revised
//     edition of 1931 and are not used; see pointers/ for the latter.
//   - Heath: the TEI header says 1908, but the note to Book XII cites books of
//     1912 and 1913, so the text is the second edition, 1926.
//
//   node scripts/fetch-reason-canon.mjs
//   node scripts/fetch-reason-canon.mjs --only euclid-grc,hegel-de
//   node scripts/fetch-reason-canon.mjs --cache /some/dir   # reuse responses

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { wordsIn, sleep, MIN_WORDS } from './lib/corpus-util.mjs';
import { parseXml, nodes, find, textOf, oneLine } from './lib/tei-text.mjs';
import { isDagger, djvuPages, layout, paragraphs, joiner, differences, likeness, proposals, bare } from './lib/scan-book.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'manifests', 'reason-canon-manifest.json');
const CORRECTIONS = path.join(ROOT, 'manifests', 'reason-canon-baillie-corrections.tsv');
const UA = 'corpus-fetch/1.0';
const PAUSE_MS = 7000;

const arg = name => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; };
const only = arg('--only')?.split(',');
const cache = arg('--cache');
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

class Rejected extends Error {}
const must = (ok, why) => { if (!ok) throw new Rejected(why); };

/** One request at a time, spaced, waiting as long as the server asks. */
async function get(url, name) {
  const file = cache && path.join(cache, name);
  if (file && fs.existsSync(file)) return fs.readFileSync(file);
  for (let attempt = 0; attempt < 4; attempt++) {
    await sleep(PAUSE_MS * (attempt + 1));
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(300000) }).catch(() => null);
    if (res?.ok) {
      const body = Buffer.from(await res.arrayBuffer());
      if (file) { fs.mkdirSync(cache, { recursive: true }); fs.writeFileSync(file, body); }
      return body;
    }
    const asked = Number(res?.headers.get('retry-after')) * 1000;
    if (asked) await sleep(asked);
  }
  throw new Rejected(`not fetched: ${url}`);
}

// ─── Euclid ──────────────────────────────────────────────────────────────────

const PERSEUS_COMMIT = 'abf9c22e02b442ce99b4b037685700e69a2a34b8';
const perseus = f => `https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/${PERSEUS_COMMIT}/data/tlg1799/tlg001/${f}`;
const PROPOSITIONS = [48, 14, 37, 16, 25, 33, 39, 27, 36, 115, 39, 18, 18];
const DEFINITIONS = [23, 2, 11, 7, 18, 5, 22, 0, 0, 16, 28, 0, 0];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII'];
const PERSEUS_TERMS = 'Digital text: Perseus Digital Library, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), which asks for credit to https://www.perseus.tufts.edu/ and that corrections be offered to it';

/** 1 → α΄, 6 → ϛ΄, 48 → μη΄, 115 → ριε΄ */
function greekNumeral(n) {
  const units = ['', 'α', 'β', 'γ', 'δ', 'ε', 'ϛ', 'ζ', 'η', 'θ'];
  const tens = ['', 'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'ο', 'π', 'ϟ'];
  return (n >= 100 ? 'ρ' : '') + tens[Math.floor(n / 10) % 10] + units[n % 10] + 'ʹ';
}

const booksOf = xml => nodes(nodes(find(parseXml(xml), 'body'), 'div')[0], 'div');

// Betacode the Perseus file left unconverted: letters after Ω in the diagrams
// of XI.31 and XI.34 and the primed letters of XIII.16. The readings are those
// of the el.wikisource text and fit Heath's a, b, c, d, e at the same places.
const BETACODE = [['#22α', 'α'], ['#5', 'Ϡ'], ['#4', 'Ϛ'], ['#2', 'ϛ'], ['Σο͂', 'Σδ'], ['#', 'ʹ'], ['῎ἔ', 'ἔ'], ['ʽὁ', 'ὁ'], ['¯', '— ']];

// Four propositions run on inside the one before them in the file (their own
// numbers are missing). Each opens at the paragraph beginning with these words.
const RUN_ON = {
  '1.29': 'αἱ τῇ αὐτῇ εὐθείᾳ παράλληλοι',
  '2.6': 'ἐὰν εὐθεῖα γραμμὴ τμηθῇ, ὡς ἔτυχεν, τὸ ἀπὸ τῆς ὅλης',
  '10.5': 'ἐὰν δύο μεγέθη πρὸς ἄλληλα λόγον ἔχῃ',
  '12.6': 'πᾶν πρίσμα τρίγωνον ἔχον βάσιν',
};

async function euclidGreek() {
  const src = await get(perseus('tlg1799.tlg001.perseus-grc2.xml'), 'euclid-grc2.xml');
  const books = booksOf(src.toString('utf8'));
  let figures = 0; let betacode = 0;
  const render = (n, inner) => {
    if (n.name === 'del') return `[${inner().trim()}]`;
    if (n.name === 'add') return `⟨${inner()}⟩`;
    if (n.name === 'figure') { figures++; return ' '; }
    if (n.name === 'lb') return ' ';
    return undefined;
  };
  const clean = p => {
    let t = textOf(p, render);
    for (const [from, to] of BETACODE) { const cut = t.split(from); betacode += cut.length - 1; t = cut.join(to); }
    return oneLine(t).replace(/ ([,.·;\]])/g, '$1').normalize('NFC'); // regex-ok: space before a stop
  };
  const HEAD = { def: 'Ὅροι', post: 'Αἰτήματα', comm: 'Κοιναὶ ἔννοιαι' };
  // The file sets the setting-out and proof of XIII.4 under XIII.5.
  const DISPLACED = { from: '13.5', to: '13.4', until: 'ἐὰν εὐθεῖα γραμμὴ ἄκρον καὶ μέσον λόγον τμηθῇ, καὶ προστεθῇ' };
  const out = []; const counts = [];
  books.forEach((book, b) => {
    out.push(`ΣΤΟΙΧΕΙΩΝ ${greekNumeral(b + 1)}`);
    const props = []; let defs = 0;
    const proposition = (n, paras) => { props.push(n); out.push(`Πρότασις ${greekNumeral(n)} (${ROMAN[b]}.${n})`, ...paras); };
    for (const type of nodes(book, 'div')) {
      const kind = type.attrs.n;
      if (!kind.startsWith('prop')) {
        const group = kind.startsWith('def') ? 'def' : kind.startsWith('comm') ? 'comm' : 'post';
        out.push(HEAD[group]);
        for (const d of nodes(type, 'div')) {
          if (group === 'def') defs++;
          out.push(`${greekNumeral(+d.attrs.n)}. ${nodes(d, 'p').map(clean).filter(Boolean).join(' ')}`);
        }
        continue;
      }
      for (const d of nodes(type, 'div')) {
        const n = +d.attrs.n;
        const paras = nodes(d, 'p').map(clean).filter(Boolean);
        if (`${b + 1}.${n}` === DISPLACED.from) {
          const at = paras.findIndex(p => p.startsWith(DISPLACED.until));
          must(at > 0 && `${b + 1}.${props.at(-1)}` === DISPLACED.to, 'the displaced proof of XIII.4 is not where it was');
          out.push(...paras.splice(0, at));
        }
        const opening = RUN_ON[`${b + 1}.${n}`];
        if (!opening) { proposition(n, paras); continue; }
        const at = paras.findIndex((p, i) => i > 0 && p.startsWith(opening));
        must(at > 0, `Greek ${ROMAN[b]}.${n + 1} not found inside ${ROMAN[b]}.${n}`);
        proposition(n, paras.slice(0, at));
        proposition(n + 1, paras.slice(at));
      }
    }
    counts.push({ book: ROMAN[b], definitions: defs, propositions: props.length });
    must(props.length === PROPOSITIONS[b] && props.every((n, i) => n === i + 1), `Greek book ${ROMAN[b]}: propositions ${props.join(',')}`);
    must(defs === DEFINITIONS[b], `Greek book ${ROMAN[b]}: ${defs} definitions`);
  });
  must(books.length === 13, `${books.length} Greek books`);
  must(!out.some(t => /[#¯]/.test(t)), 'betacode left in the Greek'); // regex-ok: leftover encoding marks
  return {
    body: out.join('\n\n'), sources: [{ url: perseus('tlg1799.tlg001.perseus-grc2.xml'), sha256: sha256(src) }],
    checks: { books: 13, propositions: 465, perBook: counts, diagramsMissing: figures, betacodeResolved: betacode, runOnPropositionsSeparated: Object.keys(RUN_ON).length, displacedProofsRestored: ['XIII.4'] },
  };
}

// The Perseus English lacks the two recapitulations of Book X, after X.72 and
// after X.111, which the Greek has. They are taken from the scan of the first
// edition, vol. III, Cambridge, 1908: [page, first line, last line] by leaf.
const HEATH3 = { id: 'thirteenbookseu03heibgoog', leaves: 570 };
const RECAPITULATIONS = {
  'X.72': { lines: [[168, 28, 37], [169, 1, 15]], pages: '157–158', opens: 'The binomial straight line and the irrational straight lines after it', closes: 'themselves also differ from one another.' },
  'X.111': { lines: [[255, 9, 39], [256, 1, 20]], pages: '242–243', opens: 'The apotome and the irrational straight lines following it', closes: 'Producing with a medial area a medial whole.' },
};
const HEATH3_READINGS = [[' a*tnedial', ' a medial'], ['[x. loi]', '[x. 101]'], ['[x. m]', '[x. 111]'], ['[x- 63]', '[x. 63]'], ["'* Side \"of", '“Side” of'], ['** Side " of', '“Side” of']];

async function recapitulations() {
  const url = `https://archive.org/download/${HEATH3.id}/${HEATH3.id}_djvu.xml`;
  const src = await get(url, `${HEATH3.id}.djvu.xml`);
  const pages = djvuPages(src.toString('utf8'));
  must(pages.length === HEATH3.leaves, `Heath III: ${pages.length} leaves`);
  const used = new Set(); const out = {};
  for (const [key, r] of Object.entries(RECAPITULATIONS)) {
    let t = '';
    for (const [leaf, a, b] of r.lines) for (const l of pages[leaf].lines.slice(a, b + 1)) {
      const line = l.words.join(' ');
      t = t.endsWith('-') ? t.slice(0, -1) + line : `${t} ${line}`;
    }
    for (const [x, y] of HEATH3_READINGS) if (t.includes(x)) { t = t.replace(x, y); used.add(x); }
    t = t.trim().replace(/ ([:;])/g, '$1').replace(/, \[x\./g, ', [x.').replace(/\[x\. /g, '[X. '); // regex-ok: the print's small-capital book number
    must(t.startsWith(r.opens) && t.endsWith(r.closes), `Heath III: ${key} reads “${t.slice(0, 60)} … ${t.slice(-60)}”`);
    out[key] = `[Not in the Perseus text; from the first edition, vol. III, 1908, pp. ${r.pages}:] ${t}`;
  }
  must(used.size === HEATH3_READINGS.length, 'Heath III: a correction no longer applies');
  return { out, url, sha: sha256(src) };
}

async function euclidEnglish() {
  const recap = await recapitulations();
  const src = await get(perseus('tlg1799.tlg001.perseus-eng2.xml'), 'euclid-eng2.xml');
  const xml = src.toString('utf8');
  must(xml.includes('1913') && xml.includes('The Method of Archimedes'), 'the edition evidence (citations of 1912 and 1913) is gone');
  const books = booksOf(xml);
  let figures = 0; let notes = 0;
  const render = (n, inner) => {
    if (n.name === 'label') return ''; // "Enunciation", "Proof." are added by Perseus
    if (n.name === 'figure') { figures++; return ' '; }
    if (n.name === 'lb' || n.name === 'pb') return ' ';
    if (n.name === 'hi' && n.attrs.rend === 'align(center)') return ` ${inner()} `;
    if (n.name === 'note') { notes++; return ` [Heath’s note: ${inner().trim()}] `; }
    if (n.name === 'quote') return `“${inner().trim()}”`;
    return undefined;
  };
  // regex-ok: space before a stop, and a Greek word run together with the English after it
  const clean = p => oneLine(textOf(p, render)).replace(/ ([,.;:)\]])/g, '$1').replace(/(\p{Script=Greek})(?=[a-z])/gu, '$1 ').normalize('NFC');
  const out = []; const counts = []; const omitted = [];
  books.forEach((book, b) => {
    const count = { definitions: 0, propositions: 0 };
    const walk = (node, kind, number = null) => {
      for (const k of nodes(node)) {
        // The scan misreads some numbers ("PROPOSITION II." for 11): the number is the element's own.
        if (k.name === 'head' && number) out.push(`${clean(k).startsWith('[') ? '[' : ''}Proposition ${number}. (${ROMAN[b]}.${number})`), number = null;
        else if (k.name === 'head') out.push(clean(k));
        else if (k.name === 'p') { const t = clean(k); if (t) out.push(t); }
        else if (k.name === 'note') { notes++; out.push(`[Heath’s note on “${oneLine(k.attrs.n ?? '')}”: ${(nodes(k, 'p').length ? nodes(k, 'p') : [k]).map(clean).join(' ')}]`); }
        else if (k.name === 'div' && k.attrs.subtype === 'number') {
          if (kind.startsWith('prop')) {
            count.propositions++;
            must(+k.attrs.n === count.propositions, `English ${ROMAN[b]}: proposition ${k.attrs.n} out of order`);
            must(wordsIn(textOf(k)) > 20, `English ${ROMAN[b]}.${k.attrs.n} is empty`);
            walk(k, kind, count.propositions);
            const more = recap.out[`${ROMAN[b]}.${k.attrs.n}`];
            if (more) out.push(more);
            continue;
          }
          const t = nodes(k, 'p').map(clean).filter(Boolean).join(' ');
          if (!t) { omitted.push(`${ROMAN[b]} def. ${k.attrs.n}`); continue; }
          if (kind.startsWith('def')) count.definitions++;
          out.push(`${clean(nodes(k, 'head')[0])}. ${t}`.replace('..', '.'));
          for (const note of nodes(k, 'note')) walk({ kids: [note] }, kind);
        } else if (k.name === 'div') walk(k, k.attrs.n);
        else if (k.name !== 'pb' && k.name !== 'milestone') throw new Rejected(`unknown element <${k.name}> in the English`);
      }
    };
    walk(book, '');
    counts.push({ book: ROMAN[b], ...count });
    must(count.propositions === PROPOSITIONS[b], `English book ${ROMAN[b]}: ${count.propositions} propositions`);
  });
  must(books.length === 13, `${books.length} English books`);
  must(omitted.join() === 'VI def. 5', `empty in the English: ${omitted}`);
  return {
    body: out.join('\n\n'), sources: [{ url: perseus('tlg1799.tlg001.perseus-eng2.xml'), sha256: sha256(src) }, { url: recap.url, sha256: recap.sha }],
    checks: { books: 13, propositions: 465, perBook: counts, diagramsMissing: figures, translatorNotes: notes, emptyInSource: omitted, suppliedFromHeath1908: Object.keys(recap.out), notTranslatedByHeath: ['II.4 porism', 'III.31 porism', 'VI.20 second porism', 'VI.22 lemma'] },
  };
}

// ─── Hegel, German ───────────────────────────────────────────────────────────

// Headings as the file prints them (a lost line break ran words together) and
// as its own table of contents spells them. Every one must be found, in order.
const HEGEL_DE = [
  ['Vorrede'], ['Einleitung'],
  ['I. Die sinnliche Gewißheit;oder das Diese und das Meinen', 'I. Die sinnliche Gewißheit; oder das Diese und das Meinen'],
  ['II. Die Wahrnehmung;oder das Ding, und die Täuschung', 'II. Die Wahrnehmung; oder das Ding, und die Täuschung'],
  ['III. Kraft und Verstand,Erscheinung und übersinnliche Welt', 'III. Kraft und Verstand, Erscheinung und übersinnliche Welt'],
  ['IV. Die Wahrheitder Gewißheit seiner selbst', 'IV. Die Wahrheit der Gewißheit seiner selbst'],
  ['A. Selbstständigkeit und Unselbstständigkeitdes Selbstbewußtseins;', 'A. Selbstständigkeit und Unselbstständigkeit des Selbstbewußtseins;'],
  ['B. Freiheit des Selbstbewußtseins;Stoizismus, Skeptizismusund das', 'B. Freiheit des Selbstbewußtseins; Stoizismus, Skeptizismus und das'],
  ['V. Gewißheit und Wahrheit der Vernunft'], ['A. Beobachtende Vernunft'], ['a.  Beobachtung der Natur'],
  ['b.  Die Beobachtung des Selbstbewußtseinsin seiner Reinheit und', 'b.  Die Beobachtung des Selbstbewußtseins in seiner Reinheit und'],
  ['c.  Beobachtungder Beziehung des Selbstbewußtseinsauf seine', 'c.  Beobachtung der Beziehung des Selbstbewußtseins auf seine'],
  ['B. Die Verwirklichungdes vernünftigen Selbstbewußtseinsdurch sich', 'B. Die Verwirklichung des vernünftigen Selbstbewußtseins durch sich'],
  ['a.  Die Lust und die Notwendigkeit'], ['b.  Das Gesetz des Herzens und der Wahnsinn des Eigendünkels'], ['c.  Die Tugend und der Weltlauf'],
  ['C. Die Individualität, welche sich an und für sich selbst reell ist'],
  ['a.  Das geistige Tierreich und der Betrug,oder die Sache selbst', 'a.  Das geistige Tierreich und der Betrug, oder die Sache selbst'],
  ['b.  Die gesetzgebende Vernunft'], ['c.  Gesetzprüfende Vernunft'],
  ['VI. Der Geist'], ['A. Der wahre Geist,die Sittlichkeit', 'A. Der wahre Geist, die Sittlichkeit'],
  ['a.  Die sittliche Welt,das menschliche und göttliche Gesetz,der Mann', 'a.  Die sittliche Welt, das menschliche und göttliche Gesetz, der Mann'],
  ['b.  Die sittliche Handlung,das menschliche und göttliche Wissen,die', 'b.  Die sittliche Handlung, das menschliche und göttliche Wissen, die'],
  ['c.  Rechtszustand'], ['B. Der sich entfremdete Geist; die Bildung'], ['I. Die Welt des sich entfremdeten Geistes'],
  ['a.  Die Bildungund ihr Reich der Wirklichkeit', 'a.  Die Bildung und ihr Reich der Wirklichkeit'], ['b.  Der Glauben und die reine Einsicht'],
  ['II. Die Aufklärung'], ['a.  Der Kampfder Aufklärung mit dem Aberglauben', 'a.  Der Kampf der Aufklärung mit dem Aberglauben'], ['b.  Die Wahrheit der Aufklärung'],
  ['III. Die absolute Freiheitund der Schrecken', 'III. Die absolute Freiheit und der Schrecken'],
  ['C. Der seiner selbst gewisse Geist.Die Moralität', 'C. Der seiner selbst gewisse Geist. Die Moralität'],
  ['a.  Die moralische Weltanschauung'], ['b.  Die Verstellung'], ['c.  Das Gewissen,die schöne Seele,das Böse und seine Verzeihung', 'c.  Das Gewissen, die schöne Seele, das Böse und seine Verzeihung'],
  ['VII. Die Religion'], ['A. Natürliche Religion'], ['a.  Das Lichtwesen'], ['b.  Die Pflanze und das Tier'], ['c.  Der Werkmeister'],
  ['B. Die Kunst-Religion'], ['a.  Das abstrakte Kunstwerk'], ['b.  Das lebendige Kunstwerk'], ['c.  Das geistige Kunstwerk'],
  ['C. Die offenbare Religion'], ['VIII. Das absolute Wissen'],
];
// Capitals the file sets inside a word, all in its first lines.
const DE_CASE = [['PhÄnomenologie', 'Phänomenologie'], ['ErÖrterungen Über', 'Erörterungen über'], ['ErklÄrung', 'Erklärung'], ['wird--Über den Zweck', 'wird--über den Zweck']];

// The Gutenberg file breaks off in the Vorrede, at "in das Subjekt des Inhalts
// zurückgeht", and goes straight on to the Einleitung: some 2,200 words are not
// in it. They are taken here from the scan of Georg Lasson's edition, Leipzig:
// Dürr, 1907 (public domain: published 1907, editor died 1932), pages 43 to 49.
const LASSON = { id: 'phnomenologied00hege', first: 166, last: 172 };
const DE_BREAK = 'sondern in das Subjekt des Inhalts\nzurückgeht.\n';
// Misreadings of the scan on those seven pages, each expected exactly once.
const LASSON_READINGS = [['des gewöhnten Verhaltens', 'des gewohnten Verhaltens'], ['sein Eecht', 'sein Recht'], ['dar durch die Darstellung', 'dadurch die Darstellung'], ['Bew^egung', 'Bewegung'],
  ['jeder Augen lind Finger', 'jeder Augen und Finger'], ['Philosophie Piatos', 'Philosophie Platos'], ['solcheTiefe', 'solche Tiefe'], ['hohenpriesterlichen Gewände', 'hohenpriesterlichen Gewande'],
  ['2. So sehr als', 'So sehr als'], ['3. Indem ich', 'Indem ich'], // numbers of the editor
  ['Wege^)', 'Wege'], ['jenem^)', 'jenem'], ['begraben.^)', 'begraben.'], ['stehen^)', 'stehen'], ['jene*)', 'jene']];

async function endOfVorrede() {
  const url = `https://archive.org/download/${LASSON.id}/${LASSON.id}_djvu.xml`;
  const src = await get(url, `${LASSON.id}.djvu.xml`);
  const lines = djvuPages(src.toString('utf8')).slice(LASSON.first, LASSON.last + 1).flatMap(({ lines: page }) => {
    const L = page.slice(1); // the running head
    const note = L.findIndex(l => /^(1\)|»\))$/.test(l.words[0])); // regex-ok: the mark that opens the editor's notes at the foot
    const kept = note < 0 ? L : L.slice(0, note);
    const x = kept.map(l => l.x0).sort((a, b) => a - b)[Math.floor(kept.length / 2)];
    return kept.map(l => ({ text: l.words.join(' '), opens: l.x0 - x > 115 && l.x0 - x < 150 }));
  });
  const from = lines.findIndex(l => l.text.startsWith('Auf diesem ungewohnten Hemmen'));
  must(from > 0, 'Lasson: the place where the Gutenberg text breaks off was not found');
  const paras = [];
  for (const l of lines.slice(from)) {
    if (!paras.length || (l.opens && !paras.at(-1).endsWith('-'))) { // a line after a broken word never opens a paragraph
      paras.push(l.text); continue; }
    const last = paras.at(-1);
    // regex-ok: a word broken at the line end (a capital after the hyphen keeps it)
    paras[paras.length - 1] = /\p{L}-$/u.test(last) ? (/^\p{Ll}/u.test(l.text) ? last.slice(0, -1) + l.text : last + l.text) : `${last} ${l.text}`;
  }
  let text = paras.join('\n\n');
  for (const [a, b] of LASSON_READINGS) { must(text.split(a).length === 2, `Lasson, expected once: ${a}`); text = text.replace(a, b); }
  must(text.endsWith('von sich erwarten und für sich fordern darf.'), 'Lasson: the Vorrede does not reach its end');
  return { text: text.replaceAll(' — ', '--').normalize('NFC'), url, sha: sha256(src) };
}

async function hegelGerman() {
  const url = 'https://www.gutenberg.org/cache/epub/6698/pg6698.txt';
  const src = await get(url, 'pg6698.txt');
  const raw = src.toString('utf8').replace(/\r\n/g, '\n'); // regex-ok: line ends
  must(raw.includes('Title: Phänomenologie des Geistes') && raw.includes('Language: German'), 'not the German Phänomenologie');
  const from = raw.indexOf('\nPhänomenologie des Geistes\n\nGeorg Wilhelm Friedrich Hegel');
  const to = raw.indexOf('Ende dieses Projekt Gutenberg Etextes');
  must(from > 0 && to > from, 'the text’s own bounds were not found');
  let text = raw.slice(from, to).trim().normalize('NFC');
  let mended = 0;
  for (const [a, b] of DE_CASE) { must(text.split(a).length === 2, `expected once: ${a}`); text = text.replace(a, b); mended++; }
  const end = await endOfVorrede();
  must(text.split(DE_BREAK).length === 2, 'the break in the Vorrede is not where it was');
  text = text.replace(DE_BREAK, () => `${DE_BREAK}\n[From here to the end of the Vorrede: ed. Lasson, Leipzig 1907, pp. 43–49]\n\n${end.text}\n\n[End of the passage from ed. Lasson]\n`);
  const lines = text.split('\n');
  let at = lines.findIndex(l => l.trim() === 'VIII.  Das absolute Wissen'); // the end of the contents list
  const chapters = [];
  for (const [printed, right = printed] of HEGEL_DE) {
    const k = lines.findIndex((l, i) => i > at && l.trim() === printed);
    must(k > 0, `German heading missing: ${printed}`);
    if (right !== printed) { lines[k] = right; mended++; }
    chapters.push([right, k]); at = k;
  }
  const size = chapters.map(([h, k], i) => ({ heading: h, words: lines.slice(k + 1, chapters[i + 1]?.[1]).join(' ').split(/\s+/).filter(Boolean).length })); // regex-ok: whitespace
  must(oneLine(text).endsWith('schäumt ihm seine Unendlichkeit.'), 'the German does not reach the last page');
  return { body: lines.join('\n'), sources: [{ url, sha256: sha256(src) }, { url: end.url, sha256: end.sha }], checks: { suppliedFromLasson1907: { words: wordsIn(end.text), why: 'the Gutenberg file breaks off before the end of the Vorrede' }, headings: size.length, headingsExpected: HEGEL_DE.length, headingsAndCapitalsMended: mended, sections: size } };
}

// ─── Hegel, Baillie 1910 ─────────────────────────────────────────────────────

const ia = id => `https://archive.org/download/${id}/${id}_djvu.xml`;
// Leaf of printed page p is p + offset. The translator's introduction (v to
// xxxiv) is leaves 16 to 47; its page xxxiii was scanned three times.
const VOL1 = { id: 'cu31924097557171', leaf: p => p + 57, pitch: 55.3 };
const VOL2 = { id: 'phenomenologyofm02hege', leaf: p => p - 415, pitch: 74.6 };
const VOL2_WITNESSES = [{ id: 'phenomenologyof02hege', leaf: p => p - 417 }, { id: 'cu31924091023832', leaf: p => p - 413 }];
const LAST = { vol1: 427, vol2: 823 };

// First pages of sections: [page, heading lines on the page, heading]. A
// heading repeated after the translator's prefatory note is given once.
const STARTS = [
  [1, 2, 'PREFACE'], [73, 1, 'INTRODUCTION'],
  [90, 4, 'A. CONSCIOUSNESS\n\nI. CERTAINTY OF KNOWLEDGE AT THE LEVEL OF SENSE—THE “THIS,” AND “MEANING.”'],
  [104, 3, 'II. PERCEPTION: OR THINGS AND THEIR DECEPTIVENESS*'],
  [124, 4, 'III. FORCE AND UNDERSTANDING—THE WORLD OF APPEARANCE AND THE SUPERSENSIBLE WORLD*'],
  [163, 5, 'B. SELF-CONSCIOUSNESS*\n\nIV. THE TRUTH WHICH CONSCIOUS CERTAINTY OF SELF REALISES'],
  [175, 4, 'A. INDEPENDENCE AND DEPENDENCE OF SELF-CONSCIOUSNESS: LORDSHIP AND BONDAGE'],
  [189, 4, 'B. FREEDOM OF SELF-CONSCIOUSNESS: STOICISM: SCEPTICISM: THE UNHAPPY CONSCIOUSNESS'],
  [220, 3, 'C. [FREE CONCRETE MIND*]\n\n(AA) REASON†'],
  [222, 2, 'V. REASON’S CERTAINTY AND REASON’S TRUTH'],
  [233, 2, 'A. OBSERVATION AS A PROCESS OF REASON'],
  [286, 4, 'b. OBSERVATION OF SELF-CONSCIOUSNESS IN ITS PURE FORM AND IN ITS RELATION TO EXTERNAL REALITY—LOGICAL AND PSYCHOLOGICAL LAWS'], [287, 3, null],
  [296, 3, 'c. OBSERVATION OF THE RELATION OF SELF-CONSCIOUSNESS TO ITS IMMEDIATE ACTUALITY—PHYSIOGNOMY AND PHRENOLOGY*'], [298, 3, null],
  [338, 3, 'B. THE REALISATION OF RATIONAL SELF-CONSCIOUSNESS THROUGH ITS OWN ACTIVITY'], [339, 2, null],
  [349, 2, 'a. PLEASURE AND NECESSITY'], [350, 1, null],
  [356, 2, 'b. THE LAW OF THE HEART, AND THE FRENZY OF SELF-CONCEIT'], [357, 2, null],
  [368, 1, 'c. VIRTUE AND THE COURSE OF THE WORLD'], [369, 1, null],
  [381, 3, 'C. INDIVIDUALITY, WHICH TAKES ITSELF TO BE REAL IN AND FOR ITSELF'], [382, 2, null],
  [385, 2, 'a. SOCIETY AS A HERD OF INDIVIDUALS: DECEIT: “ACTUAL FACT”'], [387, 2, null],
  [410, 1, 'b. REASON AS LAWGIVER'], [411, 1, null], [418, 1, 'c. REASON AS TESTING LAWS'],
  [429, 3, '(BB) SPIRIT*'], [430, 2, 'VI. SPIRIT'], [436, 2, 'A. OBJECTIVE SPIRIT,*—THE ETHICAL ORDER†'],
  [438, 3, 'a. THE ETHICAL WORLD: LAW HUMAN AND DIVINE: MAN AND WOMAN'], [440, 2, null],
  [459, 2, 'b. ETHICAL ACTION. KNOWLEDGE, HUMAN AND DIVINE. GUILT AND DESTINY'], [460, 2, null],
  [478, 1, 'c. THE CONDITION OF RIGHT OR LEGAL STATUS'], [479, 1, null],
  [486, 3, 'B. SPIRIT IN SELF-ESTRANGEMENT—THE DISCIPLINE OF CULTURE'], [488, 2, null],
  [493, 1, 'I. THE WORLD OF SPIRIT IN SELF-ESTRANGEMENT'], [494, 1, 'a. CULTURE AND ITS SPHERE OF OBJECTIVE REALITY*'],
  [534, 1, 'b. BELIEF AND PURE INSIGHT*'], [546, 2, 'II. ENLIGHTENMENT*'], [549, 3, 'a. THE STRUGGLE OF ENLIGHTENMENT WITH SUPERSTITION*'],
  [582, 1, 'b. THE TRUE RESULT OF ENLIGHTENMENT*'], [592, 2, 'III. ABSOLUTE FREEDOM AND TERROR*'],
  [606, 3, 'C. SPIRIT IN THE CONDITION OF BEING CERTAIN OF ITSELF: MORALITY'], [608, 2, null], [610, 2, 'a. THE MORAL VIEW OF THE WORLD'],
  [624, 1, 'b. DISSEMBLANCE*'], [625, 1, null], [640, 2, 'c. CONSCIENCE: THE “BEAUTIFUL SOUL”: EVIL AND THE FORGIVENESS OF IT'], [642, 2, null],
  [683, 2, '(CC) RELIGION'], [685, 2, 'VII. RELIGION IN GENERAL'], [697, 1, 'A. NATURAL RELIGION*'], [698, 1, null],
  [701, 2, 'a. GOD AS LIGHT*'], [704, 1, 'b. PLANTS AND ANIMALS AS OBJECTS OF RELIGION*'], [707, 2, 'c. THE ARTIFICER*'],
  [712, 2, 'B. RELIGION IN THE FORM OF ART*'], [717, 2, 'a. THE ABSTRACT WORK OF ART'], [731, 1, 'b. THE LIVING WORK OF ART'], [738, 1, 'c. THE SPIRITUAL WORK OF ART'],
  [759, 2, 'C. REVEALED RELIGION*'], [800, 3, '(DD)\n\nVIII. ABSOLUTE KNOWLEDGE*'],
];

// Words the book uses once, which the confusion table would turn into another
// word of the book: read on the page and kept.
const KEEP = new Set(['bold', 'defects', 'shew', 'ment', 'auch', 'pretentions', 'fellow', 'roof', 'soft', 'oats', 'hay', 'load', 'yes', 'limita', 'elementa', 'cest', 'ethers']);
// Misreadings whose right word the table cannot reach, read on the page.
const READ = { fer: 'per', fow: 'νοῦς', fiir: 'für', Fiir: 'Für', filr: 'für', "m'nd": 'mind' };

const DROP_CAPS = [[430, 'JL\\ has', 'has'], [800, 'JL yet', 'yet'], [690, '* The course', 'The course']];

const LOWER_ROMAN = Array.from({ length: 35 }, (_, n) => 'x'.repeat(Math.floor(n / 10)) + ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix'][n % 10]);

/** The plain words of a Wikisource page, notes last. */
function wikiWords(t) {
  const notes = [];
  // regex-ok: MediaWiki source (file format), here and in the lines below
  t = t.replace(/<noinclude>[\s\S]*?<\/noinclude>/g, ' ').replace(/<ref[^>/]*>([\s\S]*?)<\/ref>/g, (_, n) => { notes.push(n); return ' '; });
  t = `${t} ${notes.join(' ')}`.replace(/&mdash;/g, '—').replace(/&nbsp;/g, ' ');
  for (let k = 0; k < 6; k++) t = t.replace(/\{\{([^{}]*)\}\}/g, (_, x) => { const a = x.split('|'); return a.length > 1 ? a.at(-1) : ' '; }); // regex-ok: templates
  return t.replace(/<[^>]+>/g, ' ').replace(/'{2,}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').split(/\s+/).filter(Boolean); // regex-ok: markup
}

async function wikisourcePages() {
  const out = new Map(); const shas = [];
  let cont = {};
  for (let i = 0; i < 20; i++) {
    const q = new URLSearchParams({ action: 'query', generator: 'allpages', gapnamespace: 104, gapprefix: 'Phenomenology of Mind vol 1.djvu/', gaplimit: 50, prop: 'revisions|proofread', rvprop: 'content', rvslots: 'main', format: 'json', ...cont });
    const buf = await get(`https://en.wikisource.org/w/api.php?${q}`, `wsv1-${i}.json`);
    shas.push(sha256(buf));
    const d = JSON.parse(buf);
    for (const p of Object.values(d.query.pages)) {
      const e = out.get(p.title) ?? out.set(p.title, {}).get(p.title);
      if (p.revisions) e.text = p.revisions[0].slots.main['*'];
      if (p.proofread) e.quality = p.proofread.quality;
    }
    if (!d.continue) break;
    cont = d.continue;
  }
  const byPage = new Map();
  for (const [title, e] of out) if (e.quality >= 3 && e.text) byPage.set(+title.split('/').pop() - 50, wikiWords(e.text)); // file page = printed page + 50
  return { byPage, shas };
}

async function hegelBaillie() {
  const sources = [];
  const scan = async id => { const b = await get(ia(id), `${id}.djvu.xml`); sources.push({ url: ia(id), sha256: sha256(b) }); return djvuPages(b.toString('utf8')); };
  const v1 = await scan(VOL1.id); const v2 = await scan(VOL2.id);
  const w2 = []; for (const w of VOL2_WITNESSES) w2.push(await scan(w.id));
  const wiki = await wikisourcePages();
  sources.push({ url: 'https://en.wikisource.org/wiki/Index:Phenomenology_of_Mind_vol_1.djvu (pages proofread or validated)', sha256: wiki.shas.join(' ') });
  must(v1.length === 490 && v2.length === 416, `leaves ${v1.length}, ${v2.length}`);

  const starts = new Map(STARTS.map(s => [s[0], s]));
  const notesLog = [];
  // The book in printed order.
  const book = [];
  for (let i = 5; i <= 34; i++) book.push({ label: `${LOWER_ROMAN[i]} (introduction)`, page: null, raw: v1[i === 33 ? 46 : i === 34 ? 47 : i + 11], pitch: VOL1.pitch, drop: i === 5 ? 1 : null });
  for (let p = 1; p <= LAST.vol1; p++) book.push({ label: p, page: p, raw: v1[VOL1.leaf(p)], pitch: VOL1.pitch, drop: starts.get(p)?.[1] ?? null });
  must(!v1[VOL1.leaf(428)].lines.some(l => l.words.length > 6), 'volume I goes on after p. 427');
  for (let p = LAST.vol1 + 2; p <= LAST.vol2; p++) book.push({ label: p, page: p, raw: v2[VOL2.leaf(p)], pitch: VOL2.pitch, drop: starts.get(p)?.[1] ?? null });
  for (const b of book) {
    must(b.raw?.lines.length > 3, `page ${b.label} is blank`);
    const log = (kind, text, y) => notesLog.push([b.label, kind, text, y]);
    const { body, notes } = layout(b.raw, b.pitch, { drop: b.drop, log });
    b.body = paragraphs(body, b.raw.W); b.notes = paragraphs(notes, b.raw.W, true);
    // The scan reads the dagger as a lone t, f or +, the double dagger as J.
    for (const n of b.notes) if (n.tokens[0] === 'J') n.tokens[0] = '‡';
    if (b.notes.some(n => n.tokens.some(isDagger))) {
      // regex-ok: a dagger after a stop, read as a letter
      for (const q of [...b.body, ...b.notes]) q.tokens = q.tokens.map(t => (typeof t !== 'string' ? t : isDagger(t) ? '†' : t.replace(/([.,;:])[tf]$/, '$1†')));
    }
  }

  // What the witnesses agree on is the book's own word list.
  const flat = (pages, leaf, p) => layout(pages[leaf(p)], 74.6, { drop: starts.get(p)?.[1] ?? null });
  const inLine = new Map(); // words seen inside a line, to settle broken words
  const count = (m, w) => { const k = bare(w); if (k) m.set(k, (m.get(k) ?? 0) + 1); };
  for (const b of book) for (const para of [...b.body, ...b.notes]) for (const t of para.tokens) if (typeof t === 'string') count(inLine, t);
  for (const ws of wiki.byPage.values()) for (const w of ws) count(inLine, w);
  const join = joiner(inLine);
  const settle = tokens => tokens.flatMap(t => (typeof t === 'string' ? t : join(...t.join)).split(' '));
  for (const b of book) for (const para of [...b.body, ...b.notes]) para.tokens = settle(para.tokens);
  const witness = p => w2.map((pages, i) => {
    const { body, notes } = flat(pages, VOL2_WITNESSES[i].leaf, p);
    return [...paragraphs(body, pages[0].W), ...paragraphs(notes, pages[0].W, true)].flatMap(q => settle(q.tokens));
  });
  const known = new Map();
  for (const ws of wiki.byPage.values()) for (const w of ws) count(known, w);

  const corrections = [];
  /** Apply `f(tokens)` to a page as one list, then deal the words back out. */
  const onPage = (b, f) => {
    const slots = [...b.body, ...b.notes].flatMap(p => p.tokens.map((t, i) => ({ p, i, t })));
    f(slots, (slot, to, basis) => { if (to !== slot.t) { corrections.push([b.label, slot.t, to, basis]); slot.t = to; } });
    for (const p of [...b.body, ...b.notes]) p.tokens = [];
    for (const s of slots) if (s.t) s.p.tokens.push(...s.t.split(' '));
  };
  const alike = {};
  // Volume I, where Wikisource readers have proofread the same scan.
  const agree1 = [];
  for (const b of book) {
    const ws = wiki.byPage.get(b.page);
    if (!ws) continue;
    onPage(b, (slots, set) => {
      const { spans, same } = differences(slots.map(s => s.t), ws);
      agree1.push(same / Math.max(slots.length, ws.length));
      if (same < 0.5 * ws.length) { (alike.wikisourcePagesNotUsed ??= []).push(b.page); return; }
      for (const [i0, i1, j0, j1] of spans) {
        if (i1 === slots.length || j1 === ws.length) continue; // a word broken over the page end
        if (i1 - i0 > 6 || j1 - j0 > 6) continue;
        const read = slots.slice(i0, i1).map(s => s.t).join(' '); const right = ws.slice(j0, j1).join(' ');
        if (/\p{Lu}{4,}\P{L}+\p{Lu}{4,}/u.test(right)) continue; // regex-ok: a heading in capitals, set apart here
        if (i1 === i0) { if (i0 && /\p{L}/u.test(right)) set(slots[i0 - 1], `${slots[i0 - 1].t} ${right}`, 'wikisource'); continue; }
        if (j1 === j0) { if (!slots.slice(i0, i1).some(s => !bare(s.t) || known.has(bare(s.t)))) for (const s of slots.slice(i0, i1)) set(s, '', 'wikisource'); continue; }
        if (likeness(read, right) < 0.5 || !bare(right)) continue;
        set(slots[i0], right, 'wikisource'); for (const s of slots.slice(i0 + 1, i1)) set(s, '', 'wikisource');
      }
    });
  }
  // Volume II, read by three scans of three copies: first the words all agree on.
  const readings = new Map();
  const agree2 = [];
  for (const b of book.filter(x => x.page > LAST.vol1)) {
    const own = [...b.body, ...b.notes].flatMap(p => p.tokens);
    const others = witness(b.page);
    const diffs = others.map(o => differences(own, o));
    readings.set(b.page, { others, diffs });
    agree2.push(...diffs.map((d, i) => d.same / Math.max(own.length, others[i].length)));
    const odd = new Set(diffs.flatMap(d => d.spans.flatMap(([i0, i1]) => Array.from({ length: i1 - i0 }, (_, k) => i0 + k))));
    own.forEach((t, i) => { if (!odd.has(i)) count(known, t); });
  }
  for (const b of book.filter(x => x.page > LAST.vol1)) {
    const { others, diffs } = readings.get(b.page);
    onPage(b, (slots, set) => {
      const vote = i => diffs.map((d, k) => { const s = d.spans.find(([i0, i1, j0, j1]) => i >= i0 && i < i1 && i1 - i0 === j1 - j0); return s ? others[k][s[2] + i - s[0]] : null; });
      slots.forEach((s, i) => {
        if (!bare(s.t)) return;
        const [x, y] = vote(i).map(w => (w && /^[\p{L}\p{M}'’"“”()[\].,;:?!*†—-]+$/u.test(w) ? w : null)); // regex-ok: letters and ordinary stops only
        const agreed = x && y && bare(x) === bare(y) && bare(x) && known.has(bare(x)) && likeness(x, s.t) >= 0.4;
        const lone = !known.has(bare(s.t)) && [x, y].find(w => w && known.has(bare(w)) && likeness(w, s.t) >= 0.5);
        if (agreed) set(s, x, 'two other scans'); else if (lone) set(s, lone, 'another scan');
      });
      // Where this copy is marked over, its run of words is not even the same length.
      diffs.forEach((d, k) => {
        for (const [i0, i1, j0, j1] of d.spans) {
          const mine = slots.slice(i0, i1); const theirs = others[k].slice(j0, j1);
          if (!mine.length || !theirs.length || mine.length === theirs.length || mine.length > 6 || theirs.length > 6) continue;
          if (mine.every(s => !bare(s.t) || known.has(bare(s.t))) || !theirs.every(w => known.has(bare(w)))) continue;
          if (likeness(mine.map(s => s.t).join(''), theirs.join('')) < 0.4) continue;
          set(mine[0], theirs.join(' '), 'another scan'); for (const s of mine.slice(1)) set(s, '', 'another scan');
        }
      });
    });
  }
  // Ornamental first letters over two lines, and a speck read as a note mark.
  for (const [page, scan, right] of DROP_CAPS) {
    onPage(book.find(b => b.page === page), (slots, set) => {
      const words = scan.split(' ');
      const i = slots.findIndex((_, k) => words.every((w, n) => slots[k + n]?.t === w));
      must(i >= 0, `p. ${page}: “${scan}” not found in “${slots.slice(0, 20).map(s => s.t).join(' ')}”`);
      set(slots[i], right, 'read from the page'); for (const s of slots.slice(i + 1, i + words.length)) set(s, '', 'read from the page');
    });
  }
  // What is left: a word the book attests nowhere, one known misreading away
  // from exactly one word it does.
  let unattested = 0; let total = 0;
  for (const b of book) {
    onPage(b, (slots, set) => {
      for (const s of slots) {
        total++;
        const k = bare(s.t);
        if (!k || known.has(k) || !/\p{L}/u.test(k)) continue; // regex-ok: has a letter
        if (KEEP.has(k)) { unattested++; continue; }
        const core = s.t.match(/^(\P{L}*)([\s\S]*?)(\P{L}*)$/u); // regex-ok: punctuation around a word
        if (READ[core[2]]) { set(s, core[1] + READ[core[2]] + core[3], 'read from the page'); continue; }
        const hits = [...proposals(core[2])].filter(w => known.has(bare(w)) && bare(w).length > 2);
        const best = hits.map(w => [known.get(bare(w)), w]).sort((p, q) => q[0] - p[0]);
        if (best.length && (best.length === 1 || best[0][0] >= 5 * best[1][0] || bare(best[0][1]) === bare(best[1][1]))) set(s, core[1] + best[0][1] + core[3], 'letter confusion, attested elsewhere in the book');
        else unattested++;
      }
    });
  }

  // Assemble.
  const out = [];
  const tidy = tokens => {
    let t = tokens.join(' ').replace('opo<;', 'ὅρος').replace(/[■•♦|\\^<>~_]+/g, '').replace(/ {2,}/g, ' '); // regex-ok: specks the scan reads as symbols
    t = t.replace(/(\p{L}) -(?=\p{L})/gu, '$1-').replace(/ ([;:?!,.)\]])/g, '$1').replace(/([([]) /g, '$1'); // regex-ok: spacing of stops
    let open = false;
    if (t.split('"').length % 2) t = t.replace(/ ?" ?/g, m => { open = !open; return open ? `${m.startsWith(' ') ? ' ' : ''}“` : `”${m.endsWith(' ') ? ' ' : ''}`; }); // regex-ok: quotation marks in pairs
    return t.trim().normalize('NFC');
  };
  let running = null; let waiting = []; const footnotes = { n: 0 };
  const flush = () => { if (running) out.push(tidy(running)); running = null; out.push(...waiting); waiting = []; };
  out.push('TRANSLATOR’S INTRODUCTION');
  for (const b of book) {
    const start = starts.get(b.page);
    if (start) flush();
    if (b.page === 1) out.push('PHENOMENOLOGY OF MIND');
    if (start?.[2]) out.push(start[2]);
    b.body.forEach((p, i) => {
      if (running && i === 0 && !p.opens) {
        const last = running.at(-1);
        if (last?.length > 1 && last.endsWith('-') && p.tokens.length) { running[running.length - 1] = join(last, p.tokens[0]); running.push(...p.tokens.slice(1)); } else running.push(...p.tokens);
      } else { flush(); running = [...p.tokens]; }
    });
    for (const n of b.notes) { footnotes.n++; waiting.push(`[Footnote, p. ${b.page ?? b.label}: ${tidy(n.tokens)}]`); }
  }
  flush();
  fs.mkdirSync(path.dirname(CORRECTIONS), { recursive: true });
  fs.writeFileSync(CORRECTIONS, `# Every word of the scan changed in 11-multi-language/translations-en/baillie-1910-hegel-phenomenology-of-mind.txt, page by page, and on what witness.\npage\tscan\tcorrected\twitness\n${corrections.map(c => c.join('\t')).join('\n')}\n`);
  if (process.env.SCAN_LOG) fs.writeFileSync(process.env.SCAN_LOG, notesLog.map(r => r.join('\t')).join('\n'));
  const mean = a => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(4);
  const by = {}; for (const c of corrections) by[c[3]] = (by[c[3]] ?? 0) + 1;
  const body = out.filter(Boolean).join('\n\n');
  must(body.includes('chalice of God') && body.includes('Die Freundschaft'), 'the English does not reach the last page');
  return {
    body, sources,
    checks: {
      printedPages: { introduction: 30, text: LAST.vol2 - 1, blank: [428] }, sections: STARTS.filter(s => s[2]).map(s => ({ page: s[0], heading: s[2].replace(/\n+/g, ' ') })), // regex-ok: line ends
      footnotes: footnotes.n, words: total, corrections: by, wordsNotAttestedElsewhereInTheBook: unattested,
      scanAgreementVolume1WithProofreadPages: mean(agree1), proofreadPages: agree1.length, scanAgreementVolume2: mean(agree2), ...alike,
    },
  };
}

// ─── The shelf ───────────────────────────────────────────────────────────────

const WORKS = [
  { key: 'hegel-de', build: hegelGerman, file: '11-multi-language/german-originals/hegel-phaenomenologie-des-geistes.txt',
    meta: { title: 'G. W. F. Hegel, Phänomenologie des Geistes (1807)', author: 'Georg Wilhelm Friedrich Hegel (1770–1831)', language: 'German',
      edition: 'Project Gutenberg eBook 6698, contributed by Projekt Gutenberg-DE; it names no printed edition. Modernised spelling. Opens with Hegel’s own notice of the book. _Underscores_ mark emphasis. That file breaks off before the end of the Vorrede; the missing end (about 2,200 words) is supplied, between marks, from ed. Georg Lasson, Leipzig: Dürr, 1907, pp. 43–49',
      source: 'Project Gutenberg; Internet Archive scan phnomenologied00hege', source_url: 'https://www.gutenberg.org/ebooks/6698 https://archive.org/details/phnomenologied00hege', format: 'German',
      license: 'public domain: first published 1807, the author died in 1831; Project Gutenberg lists it as public domain in the USA. The supplied pages: published 1907, editor died 1932' } },
  { key: 'hegel-en', build: hegelBaillie, file: '11-multi-language/translations-en/baillie-1910-hegel-phenomenology-of-mind.txt',
    meta: { title: 'G. W. F. Hegel, The Phenomenology of Mind (tr. J. B. Baillie, first edition, 1910)', author: 'Georg Wilhelm Friedrich Hegel (1770–1831)', translator: 'James Black Baillie (1872–1940)', language: 'English',
      edition: 'First edition, two volumes, London: Swan Sonnenschein; New York: Macmillan, 1910. Not the revised edition of 1931. Passages in [square brackets] are the translator’s',
      source: 'Internet Archive scans cu31924097557171 (vol. I) and phenomenologyofm02hege (vol. II), corrected against phenomenologyof02hege, cu31924091023832 and English Wikisource',
      source_url: 'https://archive.org/details/cu31924097557171 https://archive.org/details/phenomenologyofm02hege https://en.wikisource.org/wiki/Index:Phenomenology_of_Mind_vol_1.djvu', format: 'English, machine-read from scans; some misreadings remain, above all in German words and in pp. 191–427. Each change is listed in manifests/reason-canon-baillie-corrections.tsv',
      omitted: 'publisher’s advertisements, tables of contents, running heads, page numbers',
      license: 'public domain: published 1910 (US term ended 1986), translator died 1940. Corrections on the proofread pages follow English Wikisource, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)' } },
  { key: 'euclid-grc', build: euclidGreek, file: '11-multi-language/greek-originals/euclid-elements-heiberg-grc.txt',
    meta: { title: 'Εὐκλείδης, Στοιχεῖα (Elements, thirteen books, Ancient Greek)', author: 'Euclid (fl. c. 300 BCE)', editor: 'Johan Ludvig Heiberg (1854–1928)', language: 'Ancient Greek (grc)',
      edition: 'Euclidis Elementa, ed. J. L. Heiberg, Leipzig: Teubner, 1883–1888. [Square brackets]: words Heiberg brackets as not genuine. ⟨Angle brackets⟩: added in the digital text. Headings and numbers of the parts are added here',
      figures: 'MISSING: the diagrams of the printed edition are not in this text, though the proofs refer to their letters',
      source: 'Perseus Digital Library, PerseusDL/canonical-greekLit, tlg1799.tlg001.perseus-grc2', source_url: perseus('tlg1799.tlg001.perseus-grc2.xml'), format: 'Ancient Greek (polytonic)',
      license: `Greek text public domain (edition of 1883–1888, editor died 1928). ${PERSEUS_TERMS}` } },
  { key: 'euclid-en', build: euclidEnglish, file: '11-multi-language/translations-en/heath-1926-euclid-elements.txt',
    meta: { title: 'Euclid, The Thirteen Books of the Elements (tr. T. L. Heath)', author: 'Euclid (fl. c. 300 BCE)', translator: 'Thomas Little Heath (1861–1940)', language: 'English',
      edition: 'Second edition, Cambridge, 1926: the digital text’s header says 1908, but its note to Book XII cites books of 1912 and 1913. The translation is whole; of Heath’s commentary only the part Perseus transcribed is here. The recapitulations after X.72 and X.111, missing there, are supplied and marked from the first edition, 1908. VI def. 5 is empty in the source, and four passages Heiberg brackets as not genuine (porisms to II.4, III.31 and VI.20, lemma to VI.22) are not in the translation',
      figures: 'MISSING: the diagrams of the printed edition are not in this text, though the proofs refer to their letters',
      source: 'Perseus Digital Library, PerseusDL/canonical-greekLit, tlg1799.tlg001.perseus-eng2', source_url: `${perseus('tlg1799.tlg001.perseus-eng2.xml')} https://archive.org/details/${HEATH3.id}`, format: 'English',
      license: `Translation public domain in the USA whether of 1908 or 1926 (95 years from publication ended by 1 January 2022); the translator died in 1940. ${PERSEUS_TERMS}` } },
];

const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { schema: 'ReasonCanonManifest@1', works: [] };
let failed = 0;
for (const w of WORKS) {
  if (only && !only.includes(w.key)) continue;
  process.stdout.write(`${w.key}... `);
  try {
    const { body, sources, checks } = await w.build();
    const text = `---\n${Object.entries({ ...w.meta, collection: path.dirname(w.file) }).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n${body.normalize('NFC')}\n`;
    const words = wordsIn(text);
    must(words >= MIN_WORDS, `${words} words`);
    fs.mkdirSync(path.dirname(path.join(ROOT, w.file)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, w.file), text);
    const entry = { key: w.key, ...w.meta, file: w.file, words, bytes: Buffer.byteLength(text), sha256: sha256(text), fetched_at: new Date().toISOString().slice(0, 10), sources, checks };
    manifest.works = [...manifest.works.filter(x => x.key !== w.key), entry].sort((a, b) => WORKS.findIndex(x => x.key === a.key) - WORKS.findIndex(x => x.key === b.key));
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`ok, ${words} words`);
  } catch (e) {
    if (!(e instanceof Rejected)) throw e;
    failed++;
    console.log(`REJECTED: ${e.message}`);
  }
}
process.exitCode = failed ? 1 : 0;
