#!/usr/bin/env node
// Open-licensed textbooks from the eCampusOntario Open Library, into 03-textbooks/ecampusontario/.
// The PDF is the source and is kept as received (POLICIES.md LP1); the .txt files beside it are its
// pdftotext extraction, one per chapter, so the shelf can be searched.
// Each batch needs the owner's yes (names and sizes): this script holds only the approved books.
// Approved 2026-12-07: the two below. Their terms of use neither allow nor forbid automated download;
// ask eCampusOntario before any bulk pull.
// Needs pdftotext (poppler). Usage: node scripts/fetch-ecampus-books.mjs [--from <dir of already downloaded PDFs>]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MIN_WORDS, countWords, getBounded } from './lib/corpus-util.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '03-textbooks', 'ecampusontario');
const API = 'https://platform.ecampusontario.ca/search-service/ItemSearch/DownloadItem';
const PAGE = 'https://openlibrary.ecampusontario.ca/item-details/?id=';

// Parts are [file name, first PDF page (1-based)]; each runs up to the next one's first page.
const BOOKS = [
  {
    slug: 'essentials-of-linguistics', title: 'Essentials of Linguistics', author: 'Catherine Anderson',
    rights: 'CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/), except where otherwise noted',
    item: '890fb2bb-f721-422e-88a8-121e045a19c3', file: '7d8e76fb-8aa6-4374-aa73-7bebf7b0bcc6',
    sha256: '00389ff98ff1519d24c93cd431c38a9e42a88e0c192a1424690b6a4c7c7d3d96',
    parts: [
      ['00-front-matter', 1], ['01-thinking-like-a-linguist', 17], ['02-producing-speech-sounds', 35],
      ['03-transcribing-speech-sounds', 71], ['04-speech-sounds-in-the-mind', 95], ['05-learning-sounds', 117],
      ['06-word-forms', 129], ['07-combining-words', 147], ['08-forming-sentences', 165],
      ['09-sentence-structure-and-meaning', 211], ['10-more-about-meaning', 233], ['11-indigenous-languages', 247],
      ['90-keys-and-references', 269],
    ],
  },
  {
    slug: 'analyzing-meaning', title: 'Analyzing Meaning: An Introduction to Semantics and Pragmatics', author: 'Paul R. Kroeger',
    rights: 'CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)',
    item: 'f0794769-b6f0-4218-8781-fd002e6aa038', file: 'e0d9ccd3-0bc6-4d3d-a327-26a26e874f81',
    sha256: '8e4626bd736e35c5ceb37685b02907aee94b2487378fccf3022688c1636253e5',
    // printed page + 15 = PDF page - 1
    parts: [
      ['00-front-matter', 1], ...[
        ['01-the-meaning-of-meaning', 3], ['02-referring-denoting-and-expressing', 15], ['03-truth-and-inference', 35],
        ['04-the-logic-of-truth', 53], ['05-word-senses', 79], ['06-lexical-sense-relations', 107],
        ['07-components-of-lexical-meaning', 119], ['08-grices-theory-of-implicature', 139],
        ['09-pragmatic-inference-after-grice', 161], ['10-indirect-speech-acts', 179],
        ['11-conventional-implicature', 197], ['12-how-meanings-are-composed', 217], ['13-modeling-compositionality', 229],
        ['14-quantifiers', 253], ['15-intensional-contexts', 273], ['16-modality', 293], ['17-evidentiality', 317],
        ['18-because', 329], ['19-conditionals', 347], ['20-aspect-and-aktionsart', 379], ['21-tense', 405],
        ['22-varieties-of-the-perfect', 427],
      ].map(([name, printed]) => [name, printed + 16]),
      ['90-references-and-indexes', 469],
    ],
  },
];

const fromAt = process.argv.indexOf('--from');
const from = fromAt > -1 ? process.argv[fromAt + 1] : null;
const sha = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const manifest = [];

for (const book of BOOKS) {
  const url = `${API}?itemIdentifier=${book.item}&downloadItemUUId=${book.file}`;
  const bytes = from
    ? fs.readFileSync(path.join(from, `${book.slug}.pdf`))
    : await getBytes(url);
  if (sha(bytes) !== book.sha256) throw new Error(`${book.slug}: the file is not the one approved (sha256 differs); nothing written for it`);
  const dir = path.join(OUT, book.slug);
  fs.mkdirSync(dir, { recursive: true });
  const pdf = path.join(dir, `${book.slug}.pdf`);
  fs.writeFileSync(pdf, bytes);
  // pdftotext ends every page with a form feed
  const pages = execFileSync('pdftotext', ['-enc', 'UTF-8', pdf, '-'], { maxBuffer: 1 << 26 }).toString('utf8').split('\f');
  const parts = book.parts.map(([name, first], i) => {
    const next = book.parts[i + 1]?.[1] ?? pages.length + 1;
    const body = pages.slice(first - 1, next - 1).join('\n');
    const words = countWords(body);
    if (words < MIN_WORDS) throw new Error(`${book.slug}/${name}: ${words} words, under the floor`);
    const head = `${book.title} — ${name}\nAuthor: ${book.author}\nSource: eCampusOntario Open Library, ${PAGE}${book.item}\nRights: ${book.rights}\n\n`;
    fs.writeFileSync(path.join(dir, `${name}.txt`), head + body);
    return { file: `${name}.txt`, pdfPages: [first, next - 1], words };
  });
  manifest.push({ slug: book.slug, title: book.title, author: book.author, rights: book.rights, page: PAGE + book.item, url, sha256: book.sha256, bytes: bytes.length, parts });
  console.log(`${book.slug}: ${parts.length} parts, ${parts.reduce((n, p) => n + p.words, 0)} words`);
}

fs.writeFileSync(path.join(ROOT, 'manifests', 'ecampus-books-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

async function getBytes(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(180000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}
