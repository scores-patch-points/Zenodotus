import test from 'node:test';
import assert from 'node:assert/strict';
const L = await import('./lib/wikisource.mjs');

const head = a => `{{Κεφαλίδα\n|τίτλος = x\n|συγγραφέας = ${a}\n|ενότητα=\n}}`;
function wiki({ pages, redirects = {}, fail = [] }) {
  const seen = [];
  const apiGet = async p => {
    if (p.list === 'allpages') {
      return { query: { allpages: [...Object.keys(pages), ...Object.keys(redirects)].filter(t => t.startsWith(p.apprefix)).sort().map(title => ({ title })) } };
    }
    if (p.action === 'query') {
      const r = p.titles.split('|').filter(t => redirects[t]).map(from => ({ from, to: redirects[from] }));
      return { query: { redirects: r } };
    }
    seen.push(p.page);
    if (fail.includes(p.page)) return null;
    const [author, text] = pages[p.page] ?? [];
    return { parse: { text: { '*': text ?? '' }, wikitext: { '*': author === undefined ? '' : head(author) } } };
  };
  return { apiGet, seen };
}
const clean = s => s.trim();
const rejects = (p, reason) => assert.rejects(p, e => e.reason === reason);

test('the bare title that is another author is rejected', async () => {
  const { apiGet } = wiki({ pages: { "H/α'": ['Πολύβιος', 't'] } });
  await rejects(L.gatherWork(apiGet, { prefix: 'H/', author: 'Ηρόδοτος' }, clean), 'author_mismatch');
});
test('single page by another author is rejected', async () => {
  const { apiGet } = wiki({ pages: { A: ['Λουκιανός', 't'] } });
  await rejects(L.gatherWork(apiGet, { page: 'A', author: 'Πλάτων' }, clean), 'author_mismatch');
});
test('a work nobody vouches for is rejected; anonymous works may not name anyone', async () => {
  const none = wiki({ pages: { A: [undefined, 't'] } });
  await rejects(L.gatherWork(none.apiGet, { page: 'A', author: 'Πλάτων' }, clean), 'author_unverified');
  await rejects(L.gatherWork(none.apiGet, { page: 'A' }, clean), 'author_not_declared');
  assert.equal((await L.gatherWork(none.apiGet, { page: 'A', author: null }, clean)).length, 1);
  const named = wiki({ pages: { A: ['Πλάτων', 't'] } });
  await rejects(L.gatherWork(named.apiGet, { page: 'A', author: null }, clean), 'author_mismatch');
});
test('redirects are fetched once and books order by numeral', async () => {
  const pages = Object.fromEntries(["α'", "ε'", "στ'", "ζ'", "ι'", "ια'", "ις'"].map(n => [`P/${n}`, ['Π', n]]));
  const { apiGet, seen } = wiki({ pages, redirects: { "P/ς'": "P/στ'" } });
  const parts = await L.gatherWork(apiGet, { prefix: 'P/', author: 'Π' }, clean);
  assert.deepEqual(parts.map(p => p.title.slice(2)), ["α'", "ε'", "στ'", "ζ'", "ι'", "ια'", "ις'"]);
  assert.equal(seen.length, 7);
});
test('one failed or empty page rejects the whole work', async () => {
  const pages = { 'P/1': ['Π', 'a'], 'P/2': ['Π', 'b'] };
  await rejects(L.gatherWork(wiki({ pages, fail: ['P/2'] }).apiGet, { prefix: 'P/', author: 'Π' }, clean), 'page_failed');
  await rejects(L.gatherWork(wiki({ pages: { ...pages, 'P/2': ['Π', ' '] } }).apiGet, { prefix: 'P/', author: 'Π' }, clean), 'page_empty');
});
test('declared order is a completeness check', async () => {
  const pages = { 'H/Β': ['Η', 'b'], 'H/Α': ['Η', 'a'] };
  const ok = await L.gatherWork(wiki({ pages }).apiGet, { prefix: 'H/', author: 'Η', order: ['Β', 'Α'] }, clean);
  assert.deepEqual(ok.map(p => p.title), ['H/Β', 'H/Α']);
  await rejects(L.gatherWork(wiki({ pages }).apiGet, { prefix: 'H/', author: 'Η', order: ['Α', 'Β', 'Γ'] }, clean), 'subpages_differ_from_declared');
});
test('prefix ending in a space (Metaphysics)', () => {
  assert.deepEqual(L.orderSubpages(['M/Βιβλίο α', 'M/Βιβλίο Α'], 'M/Βιβλίο ', ['Α', 'α']), ['M/Βιβλίο Α', 'M/Βιβλίο α']);
});
test('numerals: arabic, roman, greek, nested, unnumbered last', () => {
  const o = (xs, p = 'X/') => L.orderSubpages(xs.map(x => p + x), p).map(t => t.slice(p.length));
  assert.deepEqual(o(['1', '10', '2']), ['1', '2', '10']);
  assert.deepEqual(o(['Εις Ξένους', 'XV. Εις α', 'IX. Εις β', 'XIX. Εις γ', 'V. Εις δ']), ['V. Εις δ', 'IX. Εις β', 'XV. Εις α', 'XIX. Εις γ', 'Εις Ξένους']);
  assert.deepEqual(o(['Η', 'ΣΤ', 'Ε', 'Δ']), ['Δ', 'Ε', 'ΣΤ', 'Η']);
  assert.deepEqual(o(['Στ/α', 'Β/στ', 'Β', 'Β/ζ', 'Α/α', 'Στ']), ['Α/α', 'Β', 'Β/στ', 'Β/ζ', 'Στ', 'Στ/α']);
  assert.deepEqual(o(['Θραύσματα', 'Βιβλίον 2', 'Βιβλίον 1']), ['Βιβλίον 1', 'Βιβλίον 2', 'Θραύσματα']);
  assert.deepEqual(o(["λθ'", "λς'", "λε'", "κ'"]), ["κ'", "λε'", "λς'", "λθ'"]);
});
test('the three header shapes', () => {
  assert.deepEqual(L.headerAuthors('{{Κεφαλίδα|\n | τίτλος = a\n | συγγραφέας = Ηρόδοτος\n }}'), ['Ηρόδοτος']);
  assert.deepEqual(L.headerAuthors('{{Τίτλος|Νεφέλαι|Κωμῳδία|[[Αριστοφάνης|Ἀριστοφάνους]]}}'), ['Αριστοφάνης']);
  assert.deepEqual(L.headerAuthors('{{Τίτλος2|Πυθιόνικοι|[[Πίνδαρος]]}} [[Κατηγορία:x|y]]'), ['Πίνδαρος']);
  assert.deepEqual(L.headerAuthors('|παράκαμψη_συγγραφέα = στον [[Συγγραφέας:Επίκτητος|Επίκτητο]], από [[Συγγραφέας:Αρριανός|Α]]'), ['Επίκτητος', 'Αρριανός']);
  assert.deepEqual(L.headerAuthors('|συγγραφέας = άγνωστος\n'), []);
  assert.deepEqual(L.headerAuthors('|συγγραφέας = \n|ενότητα = y'), []);
});
test('api: 429 waits as asked, total failure is null, listing failure rejects', async () => {
  const waits = []; let n = 0;
  const api = L.mediaWikiApi('http://x', { pauseMs: 0, wait: async ms => waits.push(ms), fetchImpl: async () => (n++ ? { ok: true, status: 200, json: async () => ({ k: 1 }) } : { ok: false, status: 429, headers: { get: () => '42' } }) });
  assert.deepEqual(await api({}), { k: 1 });
  assert.ok(waits.includes(42000));
  const dead = L.mediaWikiApi('http://x', { wait: async () => {}, fetchImpl: async () => { throw new Error(); } });
  assert.equal(await dead({}), null);
  await rejects(L.listAll(dead, { list: 'allpages' }), 'listing_failed');
});
test('a redirect out of the prefix keeps its listed place; skipped pages stay out', async () => {
  const pages = { 'S/α': ['Ε', 'a'], 'S/ζ': ['Ε', 'z'], 'Other/6': ['Ε', 'six'], 'S/1': ['Ε', 'modern'] };
  const w = wiki({ pages, redirects: { 'S/ϛ': 'Other/6', 'S/α΄': 'S/α' } });
  const parts = await L.gatherWork(w.apiGet, { prefix: 'S/', author: 'Ε', order: ['α', 'ϛ', 'ζ'], skip: ['S/1'] }, clean);
  assert.deepEqual(parts.map(p => p.title), ['S/α', 'Other/6', 'S/ζ']);
  assert.ok(!w.seen.includes('S/1'));
});
test('a redirect out of the prefix to another author is still rejected', async () => {
  const w = wiki({ pages: { 'P/1': ['Π', 'a'], 'Q/x': ['Λ', 'b'] }, redirects: { 'P/2': 'Q/x' } });
  await rejects(L.gatherWork(w.apiGet, { prefix: 'P/', author: 'Π' }, clean), 'author_mismatch');
});
test('only the author slot of a title template names the author', () => {
  const lxx = "{{Τίτλος|Αβδίας\n|κατά τη [[w:Μετάφραση των Εβδομήκοντα|Μετάφραση Ο']]<br>(Έκδοση Rahlfs)\n|''[[Παλαιά Διαθήκη (Rahlfs)]]''}}";
  assert.deepEqual(L.headerAuthors(lxx), ['Παλαιά Διαθήκη (Rahlfs)']);
  assert.deepEqual(L.headerAuthors('{{Τίτλος|a {{x|y}}|[[Z]]|[[Πλάτων]]}}'), ['Πλάτων']);
  assert.deepEqual(L.headerAuthors('{{Τίτλος|Βάκχαι| |[[Ευριπίδης]]}}'), ['Ευριπίδης']);
  assert.deepEqual(L.headerAuthors('{{Τίτλος|Βάκχαι|x| }}'), []);
});
