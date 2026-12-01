#!/usr/bin/env node
// Fetch the Ancient Greek originals of the St. John's Western canon (the
// freshman/sophomore Greek core, plus the lyric poets) from Greek Wikisource
// (el.wikisource.org), read through the MediaWiki parse API so only the page's
// own text is stored — no navigation chrome.
//
// Wikisource splits the epics, histories and long prose works into one subpage
// per book; those are enumerated live with list=allpages and concatenated in
// book order. A work that is a single page is fetched directly.
//
// Each work declares the `author` its Wikisource page headers must name. A work
// with a wrong author, or with any page missing, is rejected and its file left
// as it was (see lib/wikisource.mjs).
//
//   node scripts/fetch-greek-originals.mjs

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { wordsIn } from './lib/corpus-util.mjs';
import { mediaWikiApi, gatherWork, WorkRejected } from './lib/wikisource.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '11-multi-language', 'greek-originals');
const API = 'https://el.wikisource.org/w/api.php';

// Books Wikisource names by letter or by title, listed in reading order. The
// list is also the completeness check.
const GREEK_UPPER = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'.split('');
const GREEK_LOWER = 'αβγδεζηθικλμνξοπρστυφχψω'.split('');
const HERODOTUS_BOOKS = ['Κλειώ', 'Ευτέρπη', 'Θάλεια', 'Μελπομένη', 'Τερψιχόρη', 'Ερατώ', 'Πολύμνια', 'Ουρανία', 'Καλλιόπη'];
const METAPHYSICS_BOOKS = ['Α', 'α', 'Β', 'Γ', 'Δ', 'Ε', 'Ζ', 'Η', 'Θ', 'Ι', 'ΙΑ', 'ΙΒ', 'ΙΓ', 'ΙΔ'];

const WORKS = [
  // Epics — one file per work, 24 books each
  { slug: 'homer-iliad', title: 'Ὅμηρος, Ἰλιάς (Iliad, Ancient Greek)', prefix: 'Ιλιάς/', order: GREEK_UPPER, author: 'Όμηρος' },
  { slug: 'homer-odyssey', title: 'Ὅμηρος, Ὀδύσσεια (Odyssey, Ancient Greek)', prefix: 'Οδύσσεια/', order: GREEK_LOWER, author: 'Όμηρος' },

  // Tragedy — single pages
  { slug: 'aeschylus-agamemnon', title: 'Αἰσχύλος, Ἀγαμέμνων', page: 'Αγαμέμνων', author: 'Αισχύλος' },
  { slug: 'aeschylus-choephori', title: 'Αἰσχύλος, Χοηφόροι', page: 'Χοηφόροι', author: 'Αισχύλος' },
  { slug: 'aeschylus-eumenides', title: 'Αἰσχύλος, Εὐμενίδες', page: 'Ευμενίδες', author: 'Αισχύλος' },
  { slug: 'aeschylus-prometheus-bound', title: 'Αἰσχύλος, Προμηθεὺς Δεσμώτης', page: 'Προμηθεύς_Δεσμώτης', author: 'Αισχύλος' },
  { slug: 'sophocles-oedipus-rex', title: 'Σοφοκλῆς, Οἰδίπους Τύραννος', page: 'Οιδίπους_Τύραννος', author: 'Σοφοκλής' },
  { slug: 'sophocles-oedipus-colonus', title: 'Σοφοκλῆς, Οἰδίπους ἐπὶ Κολωνῷ', page: 'Οιδίπους_επί_Κολωνώ', author: 'Σοφοκλής' },
  { slug: 'sophocles-antigone', title: 'Σοφοκλῆς, Ἀντιγόνη', page: 'Αντιγόνη', author: 'Σοφοκλής' },
  { slug: 'sophocles-philoctetes', title: 'Σοφοκλῆς, Φιλοκτήτης', page: 'Φιλοκτήτης', author: 'Σοφοκλής' },
  { slug: 'sophocles-ajax', title: 'Σοφοκλῆς, Αἴας', page: 'Αίας', author: 'Σοφοκλής' },
  { slug: 'euripides-hippolytus', title: 'Εὐριπίδης, Ἱππόλυτος', page: 'Ιππόλυτος', author: 'Ευριπίδης' },
  { slug: 'euripides-bacchae', title: 'Εὐριπίδης, Βάκχαι', page: 'Βάκχαι', author: 'Ευριπίδης' },
  { slug: 'euripides-medea', title: 'Εὐριπίδης, Μήδεια', page: 'Μήδεια', author: 'Ευριπίδης' },
  { slug: 'aristophanes-clouds', title: 'Ἀριστοφάνης, Νεφέλαι', page: 'Νεφέλαι', author: 'Αριστοφάνης' },
  { slug: 'aristophanes-birds', title: 'Ἀριστοφάνης, Ὄρνιθες', page: 'Όρνιθες', author: 'Αριστοφάνης' },
  { slug: 'aristophanes-frogs', title: 'Ἀριστοφάνης, Βάτραχοι', page: 'Βάτραχοι', author: 'Αριστοφάνης' },

  // History — subpages
  { slug: 'herodotus-histories', title: 'Ἡρόδοτος, Ἱστορίαι', prefix: 'Ιστορίαι (Ηροδότου)/', order: HERODOTUS_BOOKS, author: 'Ηρόδοτος' },
  // The bare title "Ιστορίαι" is Polybius.
  { slug: 'polybius-histories', title: 'Πολύβιος, Ἱστορίαι', prefix: 'Ιστορίαι/', author: 'Πολύβιος' },
  { slug: 'thucydides-history', title: 'Θουκυδίδης, Ἱστορία τοῦ Πελοποννησιακοῦ Πολέμου', prefix: 'Ιστορία του Πελοποννησιακού Πολέμου/', author: 'Θουκυδίδης' },

  // Plato — Republic as subpages, dialogues as single pages
  { slug: 'plato-republic', title: 'Πλάτων, Πολιτεία', prefix: 'Πολιτεία/', author: 'Πλάτων' },
  { slug: 'plato-meno', title: 'Πλάτων, Μένων', page: 'Μένων', author: 'Πλάτων' },
  { slug: 'plato-apology', title: 'Πλάτων, Ἀπολογία Σωκράτους', page: 'Απολογία_Σωκράτους_(Πλάτων)', author: 'Πλάτων' },
  { slug: 'plato-crito', title: 'Πλάτων, Κρίτων', page: 'Κρίτων', author: 'Πλάτων' },
  { slug: 'plato-phaedo', title: 'Πλάτων, Φαίδων', page: 'Φαίδων', author: 'Πλάτων' },
  { slug: 'plato-phaedrus', title: 'Πλάτων, Φαῖδρος', page: 'Φαίδρος', author: 'Πλάτων' },
  { slug: 'plato-theaetetus', title: 'Πλάτων, Θεαίτητος', page: 'Θεαίτητος', author: 'Πλάτων' },
  { slug: 'plato-sophist', title: 'Πλάτων, Σοφιστής', page: 'Σοφιστής', author: 'Πλάτων' },
  { slug: 'plato-timaeus', title: 'Πλάτων, Τίμαιος', page: 'Τίμαιος', author: 'Πλάτων' },
  { slug: 'plato-gorgias', title: 'Πλάτων, Γοργίας', page: 'Γοργίας_(Πλάτων)', author: 'Πλάτων' },
  { slug: 'plato-symposium', title: 'Πλάτων, Συμπόσιον', page: 'Συμπόσιον_(Πλάτων)', author: 'Πλάτων' },
  { slug: 'plato-parmenides', title: 'Πλάτων, Παρμενίδης', page: 'Παρμενίδης_(Πλάτων)', author: 'Πλάτων' },

  // Aristotle — what Greek Wikisource carries
  { slug: 'aristotle-categories', title: 'Ἀριστοτέλης, Κατηγορίαι', page: 'Κατηγορίαι', author: 'Αριστοτέλης' },
  { slug: 'aristotle-poetics', title: 'Ἀριστοτέλης, Περὶ Ποιητικῆς', page: 'Περί_Ποιητικής', author: 'Αριστοτέλης' },
  { slug: 'aristotle-metaphysics', title: 'Ἀριστοτέλης, Μεταφυσικά', prefix: 'Μεταφυσικά/Βιβλίο ', order: METAPHYSICS_BOOKS, author: 'Αριστοτέλης' },
  { slug: 'aristotle-nicomachean-ethics', title: 'Ἀριστοτέλης, Ἠθικὰ Νικομάχεια', prefix: 'Ηθικά_Νικομάχεια/', author: 'Αριστοτέλης' },
  { slug: 'aristotle-politics', title: 'Ἀριστοτέλης, Πολιτικά', prefix: 'Πολιτικά/', author: 'Αριστοτέλης' },
  { slug: 'aristotle-de-anima', title: 'Ἀριστοτέλης, Περὶ Ψυχῆς', prefix: 'Περί_ψυχής/', author: 'Αριστοτέλης' },

  // Lyric poetry — the Greek poetry the seminar reads. Sappho's poems are
  // short individual lyrics; they are combined into one document (the way a
  // fragmentary corpus is read) so the collection clears the 600-word floor
  // while every poem is preserved whole.
  { slug: 'sappho-poems', title: 'Σαπφώ, ποιήματα καὶ ἀποσπάσματα (Sappho, poems and fragments)', pages: ['Ύμνος_προς_την_Αφροδίτη', 'Ύμνοι_και_Επιθαλάμια', 'Επιγράμματα_Σαπφούς', 'Άλλος_θεός_μου_φαίνεται_εκείνος'], author: 'Σαπφώ' },
  { slug: 'pindar-olympian-odes', title: 'Πίνδαρος, Ὀλυμπιόνικοι', page: 'Ολυμπιόνικοι', author: 'Πίνδαρος' },
  { slug: 'pindar-pythian-odes', title: 'Πίνδαρος, Πυθιόνικαι', page: 'Πυθιόνικοι', author: 'Πίνδαρος' },
  { slug: 'pindar-nemean-odes', title: 'Πίνδαρος, Νεμεόνικοι', page: 'Νεμεόνικοι', author: 'Πίνδαρος' },
  { slug: 'pindar-isthmian-odes', title: 'Πίνδαρος, Ἰσθμιόνικοι', page: 'Ισθμιόνικοι', author: 'Πίνδαρος' },

  // Hellenistic / Roman-era Greek. Arrian wrote the Discourses down, and the
  // page headers name him.
  { slug: 'epictetus-enchiridion', title: 'Ἐπίκτητος, Ἐγχειρίδιον', page: 'Εγχειρίδιον', author: 'Επίκτητος' },
  { slug: 'epictetus-discourses', title: 'Ἐπίκτητος, Διατριβαί', prefix: 'Διατριβαί/', author: 'Αρριανός' },
  { slug: 'plotinus-enneads', title: 'Πλωτῖνος, Ἐννεάδες', prefix: 'Εννεάδες/', author: 'Πλωτίνος' },
];

function cleanHtml(html) {
  // NOTE: tables are deliberately NOT stripped — Wikisource lays most drama
  // and several dialogues out in tables, so removing them deletes the text
  // (this was caught live: stripping tables reduced Sophocles' Antigone to
  // 1,247 chars of navigation chrome). Only script/style and the marked
  // chrome blocks are removed; everything else is flattened by tag-stripping.
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<div[^>]*class="[^"]*(headertemplate|ws-noexport|noprint|catlinks|printfooter|mw-editsection)[^"]*"[^>]*>[\s\S]*?<\/div>/gi, ' ')
    .replace(/<span[^>]*class="[^"]*(mw-editsection)[^"]*"[^>]*>[\s\S]*?<\/span>/gi, ' ')
    .replace(/<sup[^>]*class="[^"]*reference[^"]*"[^>]*>[\s\S]*?<\/sup>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[a-zA-Z#0-9]+;/g, ' ')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const apiGet = mediaWikiApi(API, { userAgent: 'live_priors corpus builder (educational corpus)' });

async function pull(work, manifest) {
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
  const sourceRef = work.pages
    ? work.pages.map(p => `https://el.wikisource.org/wiki/${encodeURIComponent(p)}`).join(' ')
    : `https://el.wikisource.org/wiki/${encodeURIComponent(work.page || work.prefix)}`;
  const header = [
    '---',
    `title: ${work.title}`,
    `collection: 11-multi-language/greek-originals`,
    `source: Greek Wikisource (el.wikisource.org)`,
    `source_url: ${sourceRef}`,
    `format: Ancient Greek (polytonic)`,
    `license: public domain`,
    '---',
    '',
  ].join('\n');
  fs.writeFileSync(file, header + body + '\n', 'utf8');
  manifest.pulled.push({ slug: work.slug, title: work.title, words, parts: parts.length, file: path.relative(ROOT, file) });
  console.log(`ok (${words} words, ${parts.length} part${parts.length > 1 ? 's' : ''})`);
}

async function main() {
  const only = (process.argv[2] === '--only')
    ? new Set((process.argv[3] || '').split(',').filter(Boolean))
    : null;

  console.log('=== Greek Originals Fetcher (el.wikisource.org) ===\n');
  const manifest = {
    source: 'Greek Wikisource (el.wikisource.org) via the MediaWiki parse API',
    license: 'Public domain',
    format: 'Ancient Greek, polytonic',
    fetched_at: new Date().toISOString(),
    pulled: [],
    rejected: [],
  };

  for (const w of WORKS) {
    if (only && !only.has(w.slug)) continue;
    await pull(w, manifest);
  }

  const manifestFile = path.join(ROOT, 'manifests', 'greek-originals-manifest.json');
  fs.mkdirSync(path.dirname(manifestFile), { recursive: true });
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2), 'utf8');

  console.log(`\n=== Done: ${manifest.pulled.length} pulled, ${manifest.rejected.length} rejected ===`);
  console.log(`Manifest: ${manifestFile}`);
}

main().catch(console.error);