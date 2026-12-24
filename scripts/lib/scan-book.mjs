// Turn a scanned book's DjVu XML (Internet Archive `*_djvu.xml`: every word with
// its box) into running text: paragraphs and footnotes, without running heads.
//
// Layout decides, not the words: a running head is the line at the top of the
// page, a paragraph starts with an indent, a footnote is set in closer lines at
// the foot. Every word changed from the scan's own reading is logged, with the
// witness it was changed on, so a correction can be checked and undone.

// regex-ok: XML entities (file format)
const unescape = s => s.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); // regex-ok: XML entities

/** Pages of a DjVu XML file: [{ W, H, lines: [{ words, x0, top, bottom }] }]. */
export function djvuPages(xml) {
  const pages = [];
  for (const [o] of xml.matchAll(/<OBJECT[\s\S]*?<\/OBJECT>/g)) { // regex-ok: DjVu XML elements
    const W = +o.match(/width="(\d+)"/)[1]; // regex-ok: XML attribute
    const H = +o.match(/height="(\d+)"/)[1]; // regex-ok: XML attribute
    const lines = [];
    for (const [l] of o.matchAll(/<LINE[\s\S]*?<\/LINE>/g)) { // regex-ok: DjVu XML elements
      const words = [];
      const box = { x0: Infinity, top: Infinity, bottom: 0 };
      for (const [, c, w] of l.matchAll(/<WORD coords="([\d,]+)"[^>]*>([\s\S]*?)<\/WORD>/g)) { // regex-ok: DjVu XML elements
        const [left, bottom, , top] = c.split(',').map(Number);
        box.x0 = Math.min(box.x0, left);
        box.top = Math.min(box.top, top);
        box.bottom = Math.max(box.bottom, bottom);
        const t = unescape(w).trim().replace(/\{/g, '(').replace(/\}/g, ')'); // regex-ok: braces the scan reads for italic round brackets
        if (t) words.push(t);
      }
      if (words.length) lines.push({ words, ...box });
    }
    pages.push({ W, H, lines });
  }
  return pages;
}

const MARK = /^[*†‡§^♦•■]/; // regex-ok: a footnote's typographic mark
export const isDagger = w => w === 't' || w === 'f' || w === '+' || w === '†';
const marked = l => MARK.test(l.words[0]) || (isDagger(l.words[0]) && l.words.length > 1);
const bare = w => w.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '').replace(/^-+|-+$/g, ''); // regex-ok: strips punctuation to compare two scans of one word

/** One page's lines split into body and notes. `pitch` is the book's body line
 *  distance; `drop` is the number of heading lines on a section's first page. */
export function layout(page, pitch, { drop = null, log = () => {} } = {}) {
  const heading = drop === null ? [] : page.lines.slice(0, drop);
  let L = page.lines.slice(heading.length).filter(l => {
    const t = l.words.join('');
    const speck = !/[\p{L}\p{N}]{2}/u.test(t) && t.length < 4; // regex-ok: a speck on the scan, not two letters or digits
    if (speck) log('speck', t);
    return !speck;
  });
  if (!L.length) return { body: [], notes: [] };
  if (drop === null) {
    const y = L[0].top;
    const kept = L.filter(l => l.top >= y + 0.02 * page.H);
    log('head', L.filter(l => l.top < y + 0.02 * page.H).map(l => l.words.join(' ')).join(' | '), y / page.H);
    L = kept;
  } else {
    log('heading', heading.map(l => l.words.join(' ')).join(' | '));
  }
  while (L.length) {
    const t = L.at(-1).words.join(' ');
    // regex-ok: a page number or printer's signature alone on the last line
    if (/^\d{1,3}$/.test(t) || /^VOL[.,]? ?[IH]/.test(t) || /^(PRINTERS|WILLIAM)\b.*(PLYMOUTH|LTD)/.test(t)) { log('foot', t); L.pop(); } else break;
  }
  // The note region: the closing run of closely set lines that begins, after a
  // gap, with a note mark.
  const gap = i => (i > 0 && i < L.length ? L[i].top - L[i - 1].top : Infinity);
  const step = i => (i > 0 && i < L.length ? Math.min(gap(i), L[i].bottom - L[i - 1].bottom) : Infinity); // a line without tall letters starts late
  let start = L.length;
  for (let i = L.length - 1; i > 0; i--) {
    const close = i === L.length - 1 ? true : step(i + 1) < 0.87 * pitch || marked(L[i + 1]);
    if (!close) break;
    // A note stands off from the body; a body line can also open with a stray mark.
    if (marked(L[i]) && (gap(i) > 1.04 * pitch || gap(i) > 1.1 * gap(i - 1) || step(i + 1) < 0.87 * pitch || (i === L.length - 1 && L[i].words[0] === '*'))) start = i;
    else if (marked(L[i]) && start < L.length) continue;
  }
  return { body: L.slice(0, start), notes: L.slice(start) };
}

/** Lines to paragraphs of tokens. A line opens a paragraph when it is indented;
 *  the box of a line that finishes a hyphenated word starts late, so it cannot. */
export function paragraphs(lines, W, isNote = false) {
  const xs = lines.filter((l, i) => !i || !lines[i - 1].words.at(-1).endsWith('-')).map(l => l.x0).sort((a, b) => a - b);
  const margin = xs[Math.floor(xs.length * 0.4)] ?? 0;
  const out = [];
  lines.forEach((l, i) => {
    const prev = lines[i - 1];
    const afterDropCap = prev && prev.bottom - prev.top > 1.5 * (l.bottom - l.top);
    const opens = isNote
      ? marked(l) || (l.words[0] === 'J' && l.words.length > 1) // a double dagger read as J
      : l.x0 > margin + 0.018 * W && !prev?.words.at(-1).endsWith('-') && !afterDropCap;
    if (!out.length) out.push({ opens, tokens: [] });
    else if (opens) out.push({ opens: true, tokens: [] });
    const p = out.at(-1).tokens;
    const last = p.at(-1);
    if (last && last.length > 1 && last.endsWith('-')) p[p.length - 1] = { join: [last, l.words[0]] };
    else p.push(l.words[0]);
    p.push(...l.words.slice(1));
  });
  // A stop the old printers set off by a space belongs to the word before it.
  for (const p of out) {
    p.tokens = p.tokens.reduce((acc, t) => {
      const last = acc.at(-1);
      if (typeof t === 'string' && /^[;:?!,.)\]]+$/.test(t) && typeof last === 'string') acc[acc.length - 1] = last + t; // regex-ok: a token of stops only
      else acc.push(t);
      return acc;
    }, []);
  }
  return out;
}

/** Settle a word broken at a line end: keep the hyphen when the book prints the
 *  word with one inside a line more often than without. */
export function joiner(counts) {
  return (a, b) => {
    const whole = a.slice(0, -1) + b;
    const hyph = a + b;
    const w = counts.get(bare(whole)) ?? 0;
    const h = counts.get(bare(hyph)) ?? 0;
    if (h !== w) return h > w ? hyph : whole;
    return bare(a) === 'self' || bare(a) === 'non' ? hyph : whole;
  };
}

/** Longest-common-subsequence alignment of two token lists on their bare form:
 *  the stretches where they differ, as [i0, i1, j0, j1]. */
export function differences(a, b) {
  const A = a.map(bare); const B = b.map(bare);
  const n = A.length; const m = B.length;
  const T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  }
  const out = [];
  let i = 0; let j = 0; let i0 = 0; let j0 = 0;
  const close = () => { if (i > i0 || j > j0) out.push([i0, i, j0, j]); };
  while (i < n && j < m) {
    if (A[i] === B[j]) { close(); i++; j++; i0 = i; j0 = j; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++;
  }
  i = n; j = m; close();
  return { spans: out, same: T[0][0] };
}

/** Share of characters two strings have in common, in order (0..1). */
export function likeness(a, b) {
  let row = new Uint16Array(b.length + 1);
  for (const c of a) {
    const next = new Uint16Array(b.length + 1);
    for (let j = 0; j < b.length; j++) next[j + 1] = c === b[j] ? row[j] + 1 : Math.max(row[j + 1], next[j]);
    row = next;
  }
  return (2 * row[b.length]) / Math.max(1, a.length + b.length);
}

/** Letter confusions seen in this scan, as [read, printed]. Used only to
 *  propose; a proposal must be a word the book itself attests elsewhere. */
const CONFUSED = [['h', 'li'], ['H', 'li'], ['H', 'll'], ['K', 'lf'], ['U', 'll'], ['U', 'li'], ['mn', 'um'], ['E', 'R'], ['i', 't'], ['tl', 'th'], ['ii', 'n'], ['ii', 'u'], ['m', 'in'], ['im', 'un'], ['c', 'e'], ['ni', 'm'],
  ['e', 'c'], ['j^', 'y'], ['j\'', 'y'], ['rn', 'm'], ['m', 'rn'], ['o', 'c'], ['c', 'o'], ['fi', 'h'], ['li', 'h'], ['vi^', 'w'], ['w', 'vv'], ['q', 'g'], ['oe', 'of'], ['op', 'of'], ['l', 'i'], ['I', 'l'], ['1', 'l'], ['T', 'I'], ['n', 'u'], ['u', 'n'], ['n', 'ri'], ['ti', 'n'], ['tm', 'un'], ['s', 'a'], ['a', 's'], ['b', 'h'], ['h', 'b'], ['f', 't'], ['k', 'h'], ['K', 'li'], ['K', 'll'], ['h', 'l'], ['k', 'lr'], ['h', 'll'], ['ta', 'in'], ['ia', 'in'], ['a', 'in'], ['mi', 'un'], ['tJ', 'th'], ['b', 'li'], ['ifi', 'iff'], ['e', 'o'], ['o', 'e'], ['f', 'r'], ['J', 'h'], ['X', 'l']];

export function proposals(word) {
  const out = new Set();
  const step = w => {
    for (const [r, p] of CONFUSED) for (let k = w.indexOf(r); k >= 0; k = w.indexOf(r, k + 1)) out.add(w.slice(0, k) + p + w.slice(k + r.length));
  };
  step(word);
  if (out.size) for (const w of [...out]) for (const r of ['h', 'H']) { const k = w.indexOf(r); if (k >= 0) out.add(w.slice(0, k) + 'li' + w.slice(k + 1)); }
  return out;
}

export { bare };
