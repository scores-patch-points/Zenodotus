#!/usr/bin/env node
// Fetch the pre-CE (BCE) Ancient Greek original texts missing from the Greek
// holdings: Hesiod, the Homeric Hymns, Xenophon, Euclid's Elements, and the
// Septuagint (Rahlfs) — the Greek Old Testament of the 3rd–1st c. BCE — from
// Greek Wikisource (el.wikisource.org) through the MediaWiki parse API. The
// pre-0 Greek territory on Wikisource (the corpus already held Homer, the
// tragedians, Herodotus, Thucydides, Plato, Aristotle) was the surface; this
// fills the canonical holes inside it.
//
// Each work declares the `author` its Wikisource page headers must name (null:
// anonymous, so no page may name one). The Rahlfs pages put the collection in
// the header's author slot, so that is what they declare. A work with a wrong author, or with any
// page missing, is rejected and nothing is written (see lib/wikisource.mjs).
//
//   node scripts/fetch-greek-bce.mjs
//   node scripts/fetch-greek-bce.mjs --only hesiod-theogony,lxx-genesis

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { wordsIn } from './lib/corpus-util.mjs';
import { mediaWikiApi, listAll, gatherWork, WorkRejected } from './lib/wikisource.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '11-multi-language', 'greek-originals');
const API = 'https://el.wikisource.org/w/api.php';

const EUCLID_BOOKS = ['α', 'β', 'γ', 'δ', 'ε', 'ϛ', 'ζ', 'η', 'θ', 'ι', 'ια', 'ιβ', 'ιγ'];
const RAHLFS = 'Παλαιά Διαθήκη (Rahlfs)';

const WORKS = [
  // Hesiod — Theogony and Works and Days (c. 700 BCE)
  { slug: 'hesiod-theogony', title: 'Ἡσίοδος, Θεογονία (Theogony, Ancient Greek)', page: 'Θεογονία', author: 'Ησίοδος' },
  { slug: 'hesiod-works-and-days', title: 'Ἡσίοδος, Ἔργα καὶ Ἡμέραι (Works and Days, Ancient Greek)', page: 'Έργα και ημέραι', author: 'Ησίοδος' },

  // Homeric Hymns — one short hymn per page; aggregated into the corpus the
  // way Sappho's fragments are, so the collection clears the 600-word floor
  // while every hymn is preserved whole.
  { slug: 'homeric-hymns', title: 'Ὁμηρικοὶ Ὕμνοι (Homeric Hymns, Ancient Greek)', prefix: 'Ομηρικοί Ύμνοι/', author: null },

  // Xenophon — Anabasis, 7 books (c. 370 BCE)
  { slug: 'xenophon-anabasis', title: 'Ξενοφῶν, Κύρου Ἀνάβασις (Anabasis, Ancient Greek)', prefix: 'Κύρου Ανάβασις/', author: 'Ξενοφών' },

  // Euclid — Elements, the 13-book pre-0 math canon (c. 300 BCE)
  { slug: 'euclid-elements', title: 'Εὐκλείδης, Στοιχεῖα (Elements, Ancient Greek)', prefix: 'Στοιχεία/', order: EUCLID_BOOKS, author: 'Ευκλείδης',
    // "Στοιχεία/1" is a Modern Greek translation of book α. The file held was
    // made before it was skipped and says so in its label; the whole Greek is
    // euclid-elements-heiberg-grc.txt (fetch-reason-canon.mjs).
    skip: ['Στοιχεία/1'] },

  // Septuagint (Rahlfs) — the Greek Old Testament, 3rd–1st c. BCE. Slugs are
  // derived BY LIVE ENUMERATION of Wikisource's own category
  // "Παλαιά Διαθήκη (Rahlfs)" at fetch time (see main()), never typed from
  // memory — the first version of this list typed book names by hand and got
  // matches wrong (LP1: a label is not a source). The Psalms are per-psalm
  // subpages and aggregate into one document.
];

function cleanHtml(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<div[^>]*class="[^"]*(headertemplate|ws-noexport|noprint|catlinks|printfooter|mw-editsection)[^"]*"[^>]*>[\s\S]*?<\/div>/gi, ' ')
    .replace(/<sup[^>]*class="[^"]*reference[^"]*"[^>]*>[\s\S]*?<\/sup>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[a-zA-Z#0-9]+;/g, ' ')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const apiGet = mediaWikiApi(API, { userAgent: 'live_priors corpus builder (educational corpus)', pauseMs: 2500 });

async function pull(work, manifest) {
  const existing = path.join(OUT, `${work.slug}.txt`);
  if (fs.existsSync(existing)) {
    const held = fs.readFileSync(existing, 'utf8');
    // A file already held may be labelled more exactly than this list; its own title stands.
    const title = held.match(/^---\ntitle: (.+)\n/)?.[1] ?? work.title; // regex-ok: frontmatter (file format)
    const words = wordsIn(`---\ntitle: ${title}\n---\n\n` + held);
    manifest.pulled.push({ slug: work.slug, title, words, reused: true, file: path.relative(ROOT, existing) });
    console.log(`  ${work.slug}... reused (${words} words)`);
    return;
  }
  process.stdout.write(`  ${work.slug}... `);
  let parts;
  try {
    parts = await gatherWork(apiGet, work, cleanHtml);
  } catch (e) {
    if (!(e instanceof WorkRejected)) throw e;
    console.log(`REJECTED: ${e.reason} ${JSON.stringify(e.detail)}`);
    manifest.rejected.push({ slug: work.slug, title: work.title, reason: e.reason, ...e.detail });
    return;
  }

  const body = parts.map(p => `${p.title}\n\n${p.text}`).join('\n\n' + '─'.repeat(60) + '\n\n');
  const words = wordsIn(body);
  if (words < 600) {
    console.log(`too short (${words} words)`);
    manifest.rejected.push({ slug: work.slug, title: work.title, reason: 'under_600_words', words });
    return;
  }

  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `${work.slug}.txt`);
  const sourceRef = (work.page ? [work.page] : [work.prefix])
    .map(p => `https://el.wikisource.org/wiki/${encodeURIComponent(p)}`).join(' ');
  const header = [
    '---',
    `title: ${work.title}`,
    'collection: 11-multi-language/greek-originals',
    'era: pre-0 (BCE, Septuagint 3rd–1st c. BCE)',
    `source: Greek Wikisource (el.wikisource.org)`,
    `source_url: ${sourceRef}`,
    'format: Ancient Greek (polytonic)',
    'license: public domain',
    '---',
    '',
  ].join('\n');
  fs.writeFileSync(file, header + body + '\n', 'utf8');
  manifest.pulled.push({ slug: work.slug, title: work.title, words, parts: parts.length, file: path.relative(ROOT, file) });
  console.log(`ok (${words} words, ${parts.length} parts)`);
}

/** The Septuagint books, enumerated LIVE from Wikisource's own Rahlfs
 *  category — never typed from memory. Books whose page name is the whole
 *  book (e.g. "Γένεσις (Rahlfs)") become page-fetches; "Ψαλμοί του Δαβίδ
 *  (Rahlfs)" aggregates its per-psalm subpages. */
async function enumerateSeptuagint() {
  const pages = (await listAll(apiGet, {
    list: 'categorymembers',
    cmtitle: `Category:${RAHLFS}`,
    cmtype: 'page',
    cmlimit: '500',
  })).map(m => m.title);
  const slugMap = {
    'Γένεσις (Rahlfs)': 'genesis',
    'Έξοδος (Rahlfs)': 'exodus',
    'Λευιτικόν (Rahlfs)': 'leviticus',
    'Αριθμοί (Rahlfs)': 'numbers',
    'Δευτερονόμιον (Rahlfs)': 'deuteronomy',
    'Ιησούς του Ναυή (Αλεξανδρινός Κώδικας) (Rahlfs)': 'joshua-alexandrinus',
    'Ιησούς του Ναυή (Βατικανός Κώδικας) (Rahlfs)': 'joshua-vaticanus',
    'Κριταί (Αλεξανδρινός Κώδικας) (Rahlfs)': 'judges-alexandrinus',
    'Κριταί (Βατικανός Κώδικας) (Rahlfs)': 'judges-vaticanus',
    'Ρουθ (Rahlfs)': 'ruth',
    'Βασιλειών Α\' (Rahlfs)': '1basileion',
    'Βασιλειών Β\' (Rahlfs)': '2basileion',
    'Βασιλειών Γ\' (Rahlfs)': '3basileion',
    'Βασιλειών Δ\' (Rahlfs)': '4basileion',
    'Παραλειπομένων Α\' (Rahlfs)': '1paraleipomena',
    'Παραλειπομένων Β\' (Rahlfs)': '2paraleipomena',
    'Έσδρας Α\' (Rahlfs)': '1esdras',
    'Έσδρας Β\' (Rahlfs)': '2esdras',
    'Εσθήρ (Rahlfs)': 'esther',
    'Ιουδίθ (Rahlfs)': 'judith',
    'Τωβίας (Βατικανός και Αλεξανδρινός Κώδικες) (Rahlfs)': 'tobit',
    'Τωβίας (Σιναΐτικος Κώδικας) (Rahlfs)': 'tobit-sinaiticus',
    'Μακκαβαίων Α\' (Rahlfs)': '1maccabees',
    'Μακκαβαίων Β\' (Rahlfs)': '2maccabees',
    'Μακκαβαίων Γ\' (Rahlfs)': '3maccabees',
    'Μακκαβαίων Δ\' (Rahlfs)': '4maccabees',
    'Ψαλμοί του Δαβίδ (Rahlfs)': 'psalms',
    'Ψαλμοί του Δαυίδ (Rahlfs)': 'psalms-tav',
    'Ψαλμοί τω Δαυίδ (Rahlfs)': 'psalms-b',
    'Ψαλμοί Σαλωμώντος (Rahlfs)': 'psalms-solomon',
    'Ωδαί (Rahlfs)': 'odae',
    'Παροιμίαι (Rahlfs)': 'proverbs',
    'Εκκλησιαστής (Rahlfs)': 'ecclesiastes',
    'Άσμα Ασμάτων (Rahlfs)': 'song-of-songs',
    'Ιώβ (Rahlfs)': 'job',
    'Σοφία Σαλωμώντος (Rahlfs)': 'wisdom',
    'Σοφία Σιράχ (Rahlfs)': 'sirach',
    'Ωσηέ (Rahlfs)': 'hosea',
    'Αμώς (Rahlfs)': 'amos',
    'Μιχαίας (Rahlfs)': 'micah',
    'Ιωήλ (Rahlfs)': 'joel',
    'Αβδίας (Rahlfs)': 'obadiah',
    'Ιωνάς (Rahlfs)': 'jonah',
    'Ναούμ (Rahlfs)': 'nahum',
    'Αμβακούμ (Rahlfs)': 'habakkuk',
    'Σοφονίας (Rahlfs)': 'zephaniah',
    'Αγγαίος (Rahlfs)': 'haggai',
    'Ζαχαρίας (Rahlfs)': 'zechariah',
    'Μαλαχίας (Rahlfs)': 'malachi',
    'Ησαΐας (Rahlfs)': 'isaiah',
    'Ιερεμίας (Rahlfs)': 'jeremiah',
    'Θρήνοι Ιερεμίου (Rahlfs)': 'lamentations',
    'Επιστολή Ιερεμίου (Rahlfs)': 'epistle-jeremiah',
    'Ιεζεκιήλ (Rahlfs)': 'ezekiel',
    'Δανιήλ (Ο\') (Rahlfs)': 'daniel-o',
    'Δανιήλ (Θεοδοτίων) (Rahlfs)': 'daniel-theodotion',
    'Σουσάννα (Ο\') (Rahlfs)': 'susanna-o',
    'Σουσάννα (Θεοδοτίων) (Rahlfs)': 'susanna-theodotion',
    'Βηλ και Δράκων (Ο\') (Rahlfs)': 'bel-o',
    'Βηλ και Δράκων (Θεοδοτίων) (Rahlfs)': 'bel-theodotion',
    'Βαρούχ (Rahlfs)': 'baruch',
  };
  const works = [];
  for (const title of pages) {
    const slug = slugMap[title];
    if (!slug) continue;
    if (title === 'Ψαλμοί του Δαβίδ (Rahlfs)') {
      works.push({ slug: 'lxx-psalms', title: 'Ψαλμοὶ (Septuagint, Rahlfs)', prefix: `${title}/`, author: null, era: 'pre-0 (BCE, Septuagint 3rd–1st c. BCE)' });
    } else {
      works.push({ slug: `lxx-${slug}`, title: `${title} (Septuagint, Rahlfs)`, page: title, author: RAHLFS, era: 'pre-0 (BCE, Septuagint 3rd–1st c. BCE)' });
    }
  }
  return works;
}

async function main() {
  const only = (process.argv[2] === '--only')
    ? new Set((process.argv[3] || '').split(',').filter(Boolean))
    : null;

  console.log('=== Greek BCE Fetcher (el.wikisource.org) ===\n');
  const manifest = {
    source: 'Greek Wikisource (el.wikisource.org) via the MediaWiki parse API',
    era: 'pre-0 (BCE, incl. Septuagint Rahlfs 3rd–1st c. BCE)',
    license: 'Public domain',
    format: 'Ancient Greek, polytonic',
    fetched_at: new Date().toISOString(),
    pulled: [],
    rejected: [],
  };

  let septuagint = [];
  try {
    septuagint = await enumerateSeptuagint();
  } catch (e) {
    if (!(e instanceof WorkRejected)) throw e;
    console.log(`  Septuagint... REJECTED: ${e.reason}`);
    manifest.rejected.push({ slug: 'lxx', reason: e.reason, ...e.detail });
  }
  const works = [...WORKS, ...septuagint];

  for (const w of works) {
    if (only && !only.has(w.slug)) continue;
    await pull(w, manifest);
  }

  const manifestFile = path.join(ROOT, 'manifests', 'greek-bce-manifest.json');
  fs.mkdirSync(path.dirname(manifestFile), { recursive: true });
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2), 'utf8');

  console.log(`\n=== Done: ${manifest.pulled.length} pulled, ${manifest.rejected.length} rejected ===`);
  console.log(`Manifest: ${manifestFile}`);
}

main().catch(console.error);