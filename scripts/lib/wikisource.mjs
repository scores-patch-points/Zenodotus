// Shared page-gathering for the Wikisource fetchers.
//
// A page name is a label, not a source: `Ιστορίαι` on el.wikisource is
// Polybius, not Herodotus. So a work is gathered whole or not at all:
//   - every fetched page's own header must not name a different author, and at
//     least one must name the declared one;
//   - redirect titles are resolved first, so each target is fetched once, in
//     the place of the name it is listed under (a target may live elsewhere);
//   - any page that cannot be listed, fetched, or read as non-empty text
//     rejects the work (a partial file looks exactly like a whole one);
//   - subpages are ordered by a declared list or by their numerals, never by
//     string collation.

import { sleep } from './corpus-util.mjs';

export class WorkRejected extends Error {
  constructor(reason, detail = {}) {
    super(reason);
    this.reason = reason;
    this.detail = detail;
  }
}

const nfc = s => s.normalize('NFC').trim();

/** An `apiGet(params)` for one MediaWiki endpoint. Returns null when every
 *  attempt fails; waits as long as a 429 asks. */
export function mediaWikiApi(api, { userAgent, retries = 6, pauseMs = 1500, backoffMs = 2000, fetchImpl = fetch, wait = sleep } = {}) {
  return async function apiGet(params) {
    const url = `${api}?${new URLSearchParams({ format: 'json', ...params })}`;
    await wait(pauseMs);
    for (let attempt = 0; attempt < retries; attempt++) {
      let delay = backoffMs * (attempt + 1);
      try {
        const res = await fetchImpl(url, { headers: { 'User-Agent': userAgent }, signal: AbortSignal.timeout(60000) });
        if (res.status === 429) {
          const asked = Number(res.headers?.get?.('retry-after')) * 1000;
          delay = Math.max(asked || 0, backoffMs * 3 * (attempt + 1));
        } else if (res.ok) {
          return await res.json();
        }
      } catch { /* retry */ }
      if (attempt < retries - 1) await wait(delay);
    }
    return null;
  };
}

/** Every item of a `list=` query, following continuation. A failed request
 *  rejects: a truncated listing is a truncated work. */
export async function listAll(apiGet, params) {
  const out = [];
  let next = {};
  for (;;) {
    const data = await apiGet({ action: 'query', ...params, ...next });
    const rows = data?.query?.[params.list];
    if (!rows) throw new WorkRejected('listing_failed', { params });
    out.push(...rows);
    if (!data.continue) return out;
    next = data.continue;
  }
}

/** The distinct pages behind `titles`, so a redirect and its target are one
 *  page. `name` is the listed title a page takes its place under: the page's own
 *  if listed, else the first redirect to it. */
export async function resolveTitles(apiGet, titles) {
  const names = new Map();
  // 25 per request keeps percent-encoded Greek titles within URL limits.
  for (let i = 0; i < titles.length; i += 25) {
    const batch = titles.slice(i, i + 25);
    const data = await apiGet({ action: 'query', titles: batch.join('|'), redirects: '1' });
    if (!data?.query) throw new WorkRejected('redirects_unresolved', { titles: batch });
    const step = new Map();
    for (const key of ['normalized', 'redirects']) {
      step.set(key, new Map((data.query[key] || []).map(m => [m.from, m.to])));
    }
    for (const title of batch) {
      let t = step.get('normalized').get(title) ?? title;
      const seen = new Set();
      while (step.get('redirects').has(t) && !seen.has(t)) {
        seen.add(t);
        t = step.get('redirects').get(t);
      }
      if (t === title || !names.has(t)) names.set(t, title);
    }
  }
  return [...names].map(([page, name]) => ({ name, page }));
}

// regex-ok: MediaWiki link syntax (file format)
const LINK = /\[\[\s*([^\]|]+?)\s*(?:\|[^\]]*)?\]\]/g;
const linkTargets = s => [...s.matchAll(LINK)]
  .map(m => m[1])
  // regex-ok: namespace prefix on a page id (file format)
  .filter(t => !/^(Κατηγορία|Category|Αρχείο|File):/.test(t))
  // regex-ok: author-namespace prefix on a page id (file format)
  .map(t => t.replace(/^Συγγραφέας:/, ''));

/** The top-level arguments of the template whose first argument starts at
 *  `from`; pipes inside links and nested templates do not split. */
function templateArgs(wikitext, from) {
  const args = [''];
  let depth = 0;
  for (let i = from; i < wikitext.length; i++) {
    const two = wikitext.slice(i, i + 2);
    if (two === '[[' || two === '{{') depth++;
    else if ((two === ']]' || two === '}}') && depth) depth--;
    else if (two === '}}') return args;
    else {
      if (wikitext[i] === '|' && !depth) args.push('');
      else args[args.length - 1] += wikitext[i];
      continue;
    }
    args[args.length - 1] += two;
    i++;
  }
  return args;
}

/** What an author slot names: its links, else its plain text. */
function slotNames(value) {
  const links = linkTargets(value);
  // regex-ok: quote marks and tags in MediaWiki source (file format)
  return links.length ? links : [value.replace(/''|<[^>]*>/g, '')];
}

// The author's positional slot in each title template, per its definition:
// {{Τίτλος|title|subtitle|author}}, {{Τίτλος2|title|author}}.
const AUTHOR_SLOT = { '': 2, 2: 1 };

/** The author names an el.wikisource page declares in its own header. Handles
 *  the three header shapes in use: `συγγραφέας =` in Κεφαλίδα,
 *  `παράκαμψη_συγγραφέα =` (attributions, as links) and the author slot of the
 *  Τίτλος templates. An empty or "unknown" field declares nobody. */
export function headerAuthors(wikitext) {
  const names = [];
  // regex-ok: template parameter in MediaWiki source (file format)
  for (const m of wikitext.matchAll(/\|[ \t]*συγγραφέας[ \t]*=[ \t]*((?:\[\[[^\]]*\]\]|[^|\n}])*)/g)) {
    names.push(...slotNames(m[1]));
  }
  // regex-ok: template parameter in MediaWiki source (file format)
  for (const m of wikitext.matchAll(/\|[ \t]*παράκαμψη_συγγραφέα[ \t]*=([^\n]*)/g)) {
    names.push(...linkTargets(m[1]));
  }
  // regex-ok: title template in MediaWiki source (file format)
  for (const m of wikitext.matchAll(/\{\{\s*[Ττ]ίτλος(2?)\s*\|/g)) {
    const slot = templateArgs(wikitext, m.index + m[0].length)[AUTHOR_SLOT[m[1]]];
    if (slot) names.push(...slotNames(slot));
  }
  return [...new Set(names.map(nfc).filter(n => n && n !== 'άγνωστος'))];
}

const GREEK_VALUE = { α: 1, β: 2, γ: 3, δ: 4, ε: 5, ϛ: 6, ζ: 7, η: 8, θ: 9, ι: 10, κ: 20, λ: 30, μ: 40, ν: 50 };
const ROMAN_VALUE = { I: 1, V: 5, X: 10, L: 50 };

/** The number one path segment of a subpage title stands for: "10",
 *  "Βιβλίον 2", "IX. Εις Άρτεμιν", "ις'", "ΣΤ". Unnumbered segments
 *  ("Θραύσματα") sort after the numbered ones. */
export function segmentNumber(segment) {
  // regex-ok: Roman section number in a page title (id format)
  const roman = segment.match(/^([IVXL]+)\./)?.[1];
  if (roman) {
    return [...roman].reduce((sum, c, i) =>
      sum + (ROMAN_VALUE[c] < (ROMAN_VALUE[roman[i + 1]] ?? 0) ? -ROMAN_VALUE[c] : ROMAN_VALUE[c]), 0);
  }
  // regex-ok: whitespace split of a page title (id format)
  const last = segment.trim().split(/\s+/).pop() ?? '';
  // regex-ok: digits in a page title (id format)
  if (/^\d+$/.test(last)) return Number(last);
  const letters = last.toLowerCase()
    // regex-ok: numeral marks on a page title (id format)
    .replace(/['’ʹ΄´]/g, '')
    .replace('στ', 'ϛ')
    .replace('ς', 'ϛ');
  // regex-ok: Greek numeral shape, tens then units (id format)
  if (letters && /^[ικλμν]?[αβγδεϛζηθ]?$/.test(letters)) {
    return [...letters].reduce((sum, c) => sum + GREEK_VALUE[c], 0);
  }
  return Infinity;
}

/** Order subpage titles under `prefix`. `order` is either the complete list of
 *  names expected after the prefix (any difference rejects the work) or absent,
 *  meaning by numeral, segment by segment. */
export function orderSubpages(titles, prefix, order) {
  const head = nfc(prefix.replaceAll('_', ' '));
  const rest = t => nfc(nfc(t).slice(head.length));
  if (order) {
    const byName = new Map(titles.map(t => [rest(t), t]));
    const expected = order.map(nfc);
    const missing = expected.filter(n => !byName.has(n));
    const unexpected = [...byName.keys()].filter(n => !expected.includes(n));
    if (missing.length || unexpected.length) {
      throw new WorkRejected('subpages_differ_from_declared', { missing, unexpected });
    }
    return expected.map(n => byName.get(n));
  }
  const key = t => rest(t).split('/').map(segmentNumber);
  return titles.slice().sort((a, b) => {
    const x = key(a);
    const y = key(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const p = x[i] ?? -1; // an index page precedes its own subpages
      const q = y[i] ?? -1;
      if (p !== q) return p < q ? -1 : 1;
    }
    return a.localeCompare(b, 'el');
  });
}

async function readPage(apiGet, title, clean, authorsOf) {
  const data = await apiGet({ action: 'parse', page: title, prop: 'text|wikitext|revid', redirects: '1' });
  const html = data?.parse?.text?.['*'];
  if (!html) throw new WorkRejected('page_failed', { page: title, error: data?.error?.code ?? 'no_response' });
  const text = clean(html);
  if (!text) throw new WorkRejected('page_empty', { page: title });
  return { title, text, authors: authorsOf(data.parse.wikitext?.['*'] ?? '', html), revid: data.parse.revid };
}

/** `author` is the name exactly as the page headers write it, or null for a
 *  work declared anonymous (then no page may name anyone). */
export function checkAuthor(parts, author) {
  if (author === undefined) throw new WorkRejected('author_not_declared');
  const want = author === null ? null : nfc(author);
  let confirmed = false;
  for (const p of parts) {
    if (!p.authors.length) continue;
    if (want === null || !p.authors.includes(want)) {
      throw new WorkRejected('author_mismatch', { page: p.title, declared: author, found: p.authors });
    }
    confirmed = true;
  }
  if (want !== null && !confirmed) throw new WorkRejected('author_unverified', { declared: author });
}

/** All the parts of a work ({ page } | { pages } | { prefix, order?, skip? },
 *  plus `author`), in reading order, or a WorkRejected. `skip` names listed
 *  pages that are not part of the work (a translation filed beside it).
 *  `authorsOf(wikitext, html)` reads the header of a site whose templates are
 *  not el.wikisource's (the default, headerAuthors). */
export async function gatherWork(apiGet, work, clean) {
  let titles;
  if (work.page) titles = [work.page];
  else if (work.pages) titles = work.pages;
  else {
    const skip = new Set((work.skip ?? []).map(nfc));
    const listed = (await listAll(apiGet, { list: 'allpages', apprefix: work.prefix, aplimit: '500' }))
      .map(p => p.title)
      .filter(t => !skip.has(nfc(t)));
    if (!listed.length) throw new WorkRejected('no_subpages', { prefix: work.prefix });
    const pages = new Map((await resolveTitles(apiGet, listed))
      .filter(r => !skip.has(nfc(r.page)))
      .map(r => [r.name, r.page]));
    titles = orderSubpages([...pages.keys()], work.prefix, work.order).map(n => pages.get(n));
  }
  const parts = [];
  for (const title of titles) parts.push(await readPage(apiGet, title, clean, work.authorsOf ?? headerAuthors));
  checkAuthor(parts, work.author);
  return parts;
}
