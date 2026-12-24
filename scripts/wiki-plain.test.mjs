import test from 'node:test';
import assert from 'node:assert/strict';
import { wikitextToText, htmlToText, resolveLineHyphens, MarkupUnknown } from './lib/wiki-plain.mjs';
import { gatherWork } from './lib/wikisource.mjs';

const wiki = s => wikitextToText(s).text;

test('wikitext: header goes, words stay, a note is marked in place and given at the end', () => {
  const { text, header } = wikitextToText('{{header\n | title = [[X]]\n | author = Swami Vivekananda\n | notes = \n}}\nOne line\nof prose<ref>A [[w:Veda|Veda]].</ref> goes on.\n\nA new paragraph.');
  assert.equal(header.author, 'Swami Vivekananda');
  assert.equal(text, 'One line of prose [1] goes on.\n\nA new paragraph.\n\nNotes\n\n[1] A Veda.');
});
test('wikitext: verse keeps its lines', () => {
  assert.equal(wiki('<poem>The stars are blotted out,\nThe clouds are covering clouds.</poem>'), 'The stars are blotted out,\nThe clouds are covering clouds.');
});
test('markup nobody has judged is refused, not dropped', () => {
  assert.throws(() => wiki('A {{some new template|word}} here.'), MarkupUnknown);
  assert.throws(() => wiki('A &unheardof; here.'), MarkupUnknown);
});

const page = '<div class="prp-pages-output"><span class="pagenum" data-page-name="P/1" data-page-quality="3">1</span>'
  + '<p>ধর্ম্ম<sup id="cite_ref-1" class="reference"><a href="#cite_note-1">&#91;১&#93;</a></sup> কথা।<br />\nদ্বিতীয়</p><!-- x --></div>'
  + '<div class="mw-references-wrap"><ol class="references"><li id="cite_note-1"><span class="mw-cite-backlink">↑</span> <span class="reference-text">টীকা</span></li></ol></div>';
test('html: native digits and escaped brackets give the note its place in the list', () => {
  const { text, pages } = htmlToText(page);
  assert.equal(text, 'ধর্ম্ম [1] কথা।\nদ্বিতীয়\n\nNotes\n\n[1] টীকা'.normalize('NFC'));
  assert.deepEqual(pages, [{ page: 'P/1', quality: 3 }]);
});
test('html: a mark whose note is not given is refused', () => {
  assert.throws(() => htmlToText(page.replace('id="cite_note-1"', 'id="cite_note-9"')), MarkupUnknown);
});
test('a word broken at a line end is joined only if the work writes it whole elsewhere', () => {
  const broken = htmlToText('<p>यह अनु-\nकरण है। वह गुरु-\nदेव है। अनुकरण करो।</p>').text;
  const r = resolveLineHyphens(broken);
  assert.equal(r.joined, 1);
  assert.equal(r.kept, 1);
  assert.match(r.text, /यह अनुकरण है/);
});
test('gatherWork takes the author reader a caller gives, and still rejects another author', async () => {
  const api = async p => (p.list ? { query: { allpages: [] } } : p.action === 'query' ? { query: {} } : { parse: { text: { '*': '<i id="ws-author">কবি</i>' }, wikitext: { '*': '' }, revid: 7 } });
  const authorsOf = (_, html) => [html.match(/ws-author">([^<]+)/)[1]];
  const parts = await gatherWork(api, { pages: ['A'], author: 'কবি', authorsOf }, s => s);
  assert.equal(parts[0].revid, 7);
  await assert.rejects(gatherWork(api, { pages: ['A'], author: 'অন্য', authorsOf }, s => s), e => e.reason === 'author_mismatch');
});
