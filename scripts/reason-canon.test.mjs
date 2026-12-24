// The held Hegel and Euclid are whole and are the bytes their manifest names;
// and the scan and TEI helpers do what the fetcher relies on.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { wordsIn } from './lib/corpus-util.mjs';
import { djvuPages, layout, paragraphs, differences, proposals } from './lib/scan-book.mjs';
import { parseXml, find, textOf, oneLine } from './lib/tei-text.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifests/reason-canon-manifest.json'), 'utf8'));
const read = key => fs.readFileSync(path.join(ROOT, manifest.works.find(w => w.key === key).file), 'utf8');

test('every work is the bytes the manifest names, in NFC, over the floor', () => {
  assert.equal(manifest.works.length, 4);
  for (const w of manifest.works) {
    const text = read(w.key);
    assert.equal(crypto.createHash('sha256').update(text).digest('hex'), w.sha256, w.key);
    assert.equal(text, text.normalize('NFC'), w.key);
    assert.ok(!text.includes('\uFFFD'), w.key);
    assert.equal(wordsIn(text), w.words, w.key);
  }
});

test('Euclid: every proposition of the thirteen books, in both languages, in order', () => {
  const books = [48, 14, 37, 16, 25, 33, 39, 27, 36, 115, 39, 18, 18];
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII'];
  const expected = books.flatMap((n, b) => Array.from({ length: n }, (_, i) => `${roman[b]}.${i + 1}`));
  const held = (text, word) => text.split('\n').filter(l => l.startsWith(word) || l.startsWith(`[${word}`)).map(l => l.slice(l.lastIndexOf('(') + 1, l.lastIndexOf(')')));
  assert.deepEqual(held(read('euclid-grc'), 'Πρότασις '), expected);
  assert.deepEqual(held(read('euclid-en'), 'Proposition ').filter(x => x.includes('.')), expected);
});

test('Hegel: the Vorrede reaches its end, and both texts reach the last page', () => {
  const de = read('hegel-de');
  assert.ok(de.indexOf('von sich erwarten und für sich fordern darf.') < de.indexOf('Es ist eine natürliche Vorstellung'));
  assert.ok(de.includes('von sich erwarten und für sich fordern darf.'));
  assert.ok(oneLine(de).endsWith('schäumt ihm seine Unendlichkeit.'));
  const pages = manifest.works.find(w => w.key === 'hegel-en').checks.printedPages;
  assert.equal(pages.text, 822);
  assert.ok(read('hegel-en').includes('Yields foaming His Infinitude'));
});

test('a scanned page: running head dropped, note set apart, indent opens a paragraph', () => {
  const word = (x, y, w) => `<WORD coords="${x},${y + 40},${x + 60},${y}" x-confidence="9">${w}</WORD>`;
  const line = (x, y, t) => `<LINE>${t.split(' ').map((w, i) => word(x + i * 70, y, w)).join('')}</LINE>`;
  const body = Array.from({ length: 8 }, (_, i) => line(i === 4 ? 160 : 100, 300 + i * 55, `word${i} goes on here`));
  const xml = `<OBJECT width="1500" height="2200">${line(400, 150, 'Running Head 7')}${body.join('')}${line(130, 800, '* a note here')}</OBJECT>`;
  const [page] = djvuPages(xml);
  const { body: b, notes } = layout(page, 55);
  assert.equal(b.length, 8);
  assert.equal(notes.length, 1);
  assert.equal(paragraphs(b, page.W).length, 2);
});

test('differences finds the changed run; proposals reach the printed word', () => {
  assert.deepEqual(differences(['a', 'x', 'c'], ['a', 'b', 'c']).spans, [[1, 2, 1, 2]]);
  assert.ok(proposals('reahty').has('reality'));
});

test('TEI: text is read with its own rendering', () => {
  const t = parseXml('<body><p>one <del>two</del> &amp; three</p></body>');
  assert.equal(oneLine(textOf(find(t, 'p'), (n, inner) => (n.name === 'del' ? `[${inner()}]` : undefined))), 'one [two] & three');
});
