// Wikisource markup to plain text, for texts the page itself holds (wikitext)
// and for texts it transcludes from page scans (the parse API's HTML).
//
// What is the author's stays: every word, footnotes marked [1] in place and
// given under "Notes" at the end, verse line for line. What is the site's goes:
// navigation header, quality marks, rules, images, categories. Markup neither
// list knows is not guessed at: it throws MarkupUnknown and the caller holds
// nothing of that page.

export class MarkupUnknown extends Error {
  constructor(what) {
    super(`markup_unknown: ${what}`);
    this.what = what;
  }
}

// Private-use characters that stand for structure while the text is joined.
const BR = '\uE000';    // a line break inside a paragraph
const PARA = '\uE001';  // a paragraph break
export const LINE_HYPHEN = '\uE003'; // a hyphen at the end of a printed line

const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', mdash: '—', ndash: '–', emsp: ' ', ensp: ' ', thinsp: ' ', zwj: '\u200d', zwnj: '\u200c' };
// regex-ok: character entities (file format)
const entities = s => s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (all, name) => {
  if (name[0] === '#') return String.fromCodePoint(name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
  if (!(name in ENTITIES)) throw new MarkupUnknown(all);
  return ENTITIES[name];
});

/** The text with its joins resolved: paragraphs apart by a blank line, breaks
 *  kept, runs of spaces closed up, NFC. */
function settle(s) {
  return entities(s)
    .replaceAll(PARA, '\n\n')
    .replaceAll(BR, '\n')
    // regex-ok: white space (file format)
    .replaceAll('\uFEFF', '').replace(/[ \t\u00a0\u2003]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n')
    .replaceAll('\uE002', '  ')
    .normalize('NFC')
    .trim();
}

const withNotes = (body, notes) => (notes.length ? `${body}\n\nNotes\n\n${notes.map((n, i) => `[${i + 1}] ${n}`).join('\n')}` : body);

/** The end of the `{{…}}` that opens at `i`, or -1. */
function templateEnd(s, i) {
  let depth = 0;
  for (let k = i; k < s.length; k++) {
    const two = s.slice(k, k + 2);
    if (two === '{{') { depth++; k++; } else if (two === '}}') { depth--; k++; if (!depth) return k + 1; }
  }
  return -1;
}

/** Split template innards at top-level pipes. */
function splitArgs(inner) {
  const out = [''];
  let braces = 0;
  let brackets = 0;
  for (let k = 0; k < inner.length; k++) {
    const two = inner.slice(k, k + 2);
    if (two === '{{' || two === '}}') { braces += two === '{{' ? 1 : -1; out[out.length - 1] += two; k++; continue; }
    if (two === '[[' || two === ']]') { brackets += two === '[[' ? 1 : -1; out[out.length - 1] += two; k++; continue; }
    if (inner[k] === '|' && !braces && !brackets) out.push('');
    else out[out.length - 1] += inner[k];
  }
  return out;
}

// Templates that carry nothing of the text, by what they are.
const SITE = new Set(['rule', 'textquality', 'similar', 'other versions', 'media', 'listen', 'reflist', 'smallrefs', 'default layout', 'incomplete', 'no source', 'pd-us', 'c/s', 'c/e', 'bold block/s', 'bold block/e', 'multicol', 'multicol-break', 'multicol-end', 'dhr']);
// Templates that only dress their text.
const DRESS = new Set(['c', 'center', 'smaller', 'smallcaps', 'small-caps', 'sc', 'right', 'smaller block', 'cquote', 'larger', 'placedate']);

const named = a => /^\s*[a-z-]+\s*=/i.test(a); // regex-ok: named template argument (file format)

/** The parameters of a page's `{{header}}`. */
export function headerOf(wikitext) {
  const at = wikitext.search(/\{\{\s*header\b/i); // regex-ok: template name (file format)
  if (at < 0) return { fields: {}, rest: wikitext };
  const end = templateEnd(wikitext, at);
  if (end < 0) throw new MarkupUnknown('unclosed header');
  const fields = {};
  for (const arg of splitArgs(wikitext.slice(at + 2, end - 2)).slice(1)) {
    const eq = arg.indexOf('=');
    if (eq > 0) fields[arg.slice(0, eq).trim()] = arg.slice(eq + 1).trim();
  }
  return { fields, rest: wikitext.slice(0, at) + wikitext.slice(end) };
}

function expand(s, notes, refNames) {
  let out = '';
  for (let i = 0; i < s.length;) {
    if (s.startsWith('{{', i)) {
      const end = templateEnd(s, i);
      // An unclosed dressing template: the site prints its braces; drop those only.
      if (end < 0) {
        const open = s.slice(i).match(/^\{\{\s*(smaller block)\s*\|?/i); // regex-ok: template name (file format)
        if (!open) throw new MarkupUnknown(s.slice(i, i + 40));
        i += open[0].length;
        continue;
      }
      const args = splitArgs(s.slice(i + 2, end - 2));
      const name = args[0].trim().toLowerCase();
      if (SITE.has(name) || name.startsWith('defaultsort:')) out += name.startsWith('multicol') || name.startsWith('c/') ? PARA : ' ';
      else if (DRESS.has(name.split('\n')[0].trim())) {
        // `{{Smaller block` + newline + text, with the pipe forgotten.
        const words = args.length > 1 ? args.slice(1).filter(a => !named(a)) : [args[0].slice(args[0].indexOf('\n'))];
        const inner = expand(words.join(name === 'placedate' ? ' ' : '|'), notes, refNames);
        out += ['c', 'center', 'right', 'cquote', 'placedate', 'smaller block'].includes(name.split('\n')[0].trim()) ? PARA + inner + PARA : inner;
      } else throw new MarkupUnknown(`{{${args[0].trim()}}}`);
      i = end;
    } else if (/^<ref[\s>/]/i.test(s.slice(i, i + 5))) { // regex-ok: tag (file format)
      const close = s.indexOf('>', i);
      const name = s.slice(i, close).match(/name\s*=\s*"?([^"/>]+)"?/i)?.[1]?.trim(); // regex-ok: tag attribute (file format)
      let n = name && refNames.get(name);
      if (s[close - 1] === '/') {
        if (!n) throw new MarkupUnknown(`note "${name}" has no text`);
        i = close + 1;
      } else {
        const end = s.toLowerCase().indexOf('</ref>', close);
        if (end < 0) throw new MarkupUnknown('unclosed ref');
        if (!n) {
          const text = plain(s.slice(close + 1, end), notes, refNames).replace(/\n+/g, ' '); // regex-ok: line breaks (file format)
          notes.push(text);
          n = notes.length;
          if (name) refNames.set(name, n);
        }
        i = end + 6;
      }
      out = `${out.trimEnd()} [${n}]`;
    } else out += s[i++];
  }
  return out;
}

/** Verse and preformatted lines: every newline is a line. */
const poems = s => s.replace(/<(poem|pre)[^>]*>([\s\S]*?)<\/\1>/gi, // regex-ok: tag (file format)
  (_, tag, body) => PARA + body.trim().replace(/\n[ \t]*\n+/g, PARA).replace(/\n/g, BR) + PARA); // regex-ok: line breaks (file format)

/** Wikitext joins the lines of a paragraph; lists, headings, table rows and
 *  indented lines stand alone. */
function lines(s) {
  let out = '';
  let number = 0;
  let open = false; // a paragraph is open and may be continued
  for (const raw of s.split('\n')) {
    const line = raw.trimEnd();
    const mark = line.match(/^([*#:;]+)\s*(.*)$/); // regex-ok: list marks (file format)
    const head = line.match(/^(=+)\s*(.*?)\s*\1$/); // regex-ok: heading marks (file format)
    if (!line.trim()) { out += PARA; open = false; } else if (/^(\{\||\|\}|\|-|-{4,}$)/.test(line)) { open = false; } // regex-ok: table and rule marks (file format)
    else if (head) { out += PARA + head[2] + PARA; open = false; } else if (mark) {
      const last = mark[1].at(-1);
      number = mark[1].includes('#') ? number + (last === '#' ? 1 : 0) : 0;
      out += BR + '\uE002'.repeat(mark[1].length - (last === ':' ? 0 : 1)) + (last === '#' ? `${number}. ` : last === '*' ? '* ' : '') + mark[2] + BR;
      open = false;
      continue;
    } else {
      const cell = line.replace(/^\|\s*/, ''); // regex-ok: table cell mark (file format)
      out += (open ? ' ' : '') + cell + (cell === line ? '' : BR);
      open = cell === line;
    }
    number = 0;
  }
  return out;
}

const KNOWN_TAG = /<\/?(div|span|b|i|u|em|strong|small|big|dl|dd|dt|blockquote|references|poem|center|p|nowiki)(\s[^>]*)?\/?>/gi; // regex-ok: tags (file format)

function plain(wikitext, notes, refNames) {
  let s = wikitext
    // regex-ok: comments, magic words, breaks, sound files (file format)
    .replace(/<!--[\s\S]*?-->/g, '').replace(/__[A-Z]+__/g, '').replace(/<\/?br\s*\/?>[ \t]*\n?/gi, BR)
    // regex-ok: images and categories hold no text of the work (file format)
    .replace(/\[\[(?:Image|File|Category):[^\]]*\]\]/gi, '');
  s = expand(poems(s), notes, refNames);
  s = s
    // regex-ok: links give their label, else their target (file format)
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+\s*([^\]]*)\]/g, '$1')
    // regex-ok: tags (file format)
    .replace(/<dl>\s*<dd>/gi, '\uE002').replace(/<\/dd>\s*<\/dl>/gi, '')
    .replace(/<\/?(?:div|blockquote|dl|p)[^>]*>/gi, PARA).replace(KNOWN_TAG, '')
    .replace(/'''''|'''|''/g, ''); // regex-ok: bold and italic marks (file format)
  // regex-ok: a listed colon inside verse is an indent (file format)
  s = s.replace(/(^|[\uE000\uE001])(:+)[ \t]*/g, (_, b, c) => b + '\uE002'.repeat(c.length));
  return settle(lines(s));
}

/** { text, header, notes } of one wikitext page. */
export function wikitextToText(wikitext) {
  const { fields, rest } = headerOf(wikitext);
  const notes = [];
  // A heading or footnote-list label the site needs only to show the notes.
  // regex-ok: section label over a references tag (file format)
  const body = rest.replace(/(?:^|\n)[ \t]*(?:;|=+)\s*(?:Notes|References|Footnotes)\s*=*[ \t]*(?=\n\s*(?:<references|\{\{(?:reflist|smallrefs)))/gi, '\n');
  const text = plain(body, notes, new Map());
  const left = text.match(/\{\{|\}\}|\[\[|(?<!\[\d+)\]\]|\{\||<\/?[a-z]+[^<>]*>|[\uE000-\uE00F]/i); // regex-ok: markup that survived (file format)
  if (left) throw new MarkupUnknown(text.slice(Math.max(0, left.index - 30), left.index + 40));
  return { text: withNotes(text, notes), header: fields };
}

const VOID = new Set(['br', 'img', 'hr', 'wbr', 'link', 'meta', 'input', 'col', 'area', 'source']);
const BLOCK = new Set(['p', 'div', 'table', 'tr', 'ul', 'ol', 'dl', 'dd', 'dt', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'center', 'pre', 'hr', 'section']);
// regex-ok: class and id names the site gives its own furniture (file format)
const FURNITURE = /headertemplate|ws-noexport|noprint|catlinks|printfooter|mw-editsection|pagenum|ws-pagenum|licen[cs]e|navbox|mw-references-wrap|\breferences\b|\breflist\b|mw-cite-backlink|toc\b|ws-header|metadata/i;

/** Resolve line-end hyphens by the work's own usage: joined when the whole word
 *  is written unbroken elsewhere in it and never with a hyphen, else the hyphen
 *  stays. { text, joined, kept }. */
export function resolveLineHyphens(text) {
  // regex-ok: runs of letters either side of a mark (file format)
  const words = new Set(text.match(/[\p{L}\p{M}\u200c\u200d]+(?:-[\p{L}\p{M}\u200c\u200d]+)*/gu) ?? []);
  let joined = 0;
  let kept = 0;
  // regex-ok: runs of letters either side of a mark (file format)
  const out = text.replace(new RegExp(`([\\p{L}\\p{M}\\u200c\\u200d]+)${LINE_HYPHEN}([\\p{L}\\p{M}\\u200c\\u200d]+)`, 'gu'), (_, a, b) => {
    if (words.has(a + b) && !words.has(`${a}-${b}`)) { joined++; return a + b; }
    kept++;
    return `${a}-${b}`;
  }).replaceAll(LINE_HYPHEN, '-');
  return { text: out, joined, kept };
}

/** { text } of a rendered page: `<ol class="references">` becomes the notes. */
export function htmlToText(html) {
  // regex-ok: comments, styles and scripts (file format)
  const src = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(style|script)[\s\S]*?<\/\1>/gi, '');
  const root = { tag: '', cls: '', id: '', kids: [] };
  const stack = [root];
  // regex-ok: tags (file format)
  for (const m of src.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+)|</g)) {
    if (m[4] !== undefined || !m[2]) { stack.at(-1).kids.push(m[4] ?? '<'); continue; }
    const tag = m[2].toLowerCase();
    if (m[1]) {
      const at = stack.findLastIndex(n => n.tag === tag);
      if (at > 0) stack.length = at;
      continue;
    }
    // regex-ok: tag attributes (file format)
    const attr = a => entities(m[3].match(new RegExp(`\\s${a}\\s*=\\s*"([^"]*)"`, 'i'))?.[1] ?? '');
    const node = { tag, cls: `${attr('class')} ${attr('style').includes('display:none') ? 'noprint' : ''}`, id: attr('id'), href: attr('href'), kids: [] };
    stack.at(-1).kids.push(node);
    if (!VOID.has(tag)) stack.push(node);
  }
  const notes = [];
  const find = (n, want) => (typeof n === 'string' ? [] : want(n) ? [n] : n.kids.flatMap(k => find(k, want)));
  const listed = find(root, n => n.tag === 'li' && /^cite_note/.test(n.id)); // regex-ok: ids the site gives footnotes (file format)
  const text = (n, inPre) => {
    // regex-ok: a source newline is a space (file format)
    if (typeof n === 'string') return inPre ? n.replace(/\n/g, BR) : n.replace(/(\p{L}\p{M}*)-\s*\n\s*(?=\p{L})/gu, `$1${LINE_HYPHEN}`).replace(/\s*\n\s*/g, ' ');
    if (n.tag === 'br') return BR;
    if (n.tag === 'sup' && n.cls.includes('reference')) {
      // The number is the note's place in the list, whatever digits the site prints.
      const href = find(n, k => k.tag === 'a')[0]?.href.replace(/^.*#/, '') ?? ''; // regex-ok: link target (file format)
      const mark = listed.findIndex(li => li.id === href || li.id === decodeURIComponent(href)) + 1;
      if (!mark) throw new MarkupUnknown(`note mark without a note: ${href}`);
      notes.push(n.id);
      return ` [${mark}]`;
    }
    if (FURNITURE.test(n.cls)) return '';
    const inner = n.kids.map(k => text(k, inPre || n.tag === 'pre')).join('');
    if (n.tag === 'td' || n.tag === 'th') return `${inner} `;
    return BLOCK.has(n.tag) ? PARA + inner + PARA : inner;
  };
  // The scan pages the text was transcluded from, each with its proofreading
  // grade (0 blank, 1 not proofread, 3 proofread, 4 validated).
  // regex-ok: attributes of the site's page marks (file format)
  const pages = [...src.matchAll(/data-page-name="([^"]*)"[^>]*?data-page-quality="(\d)"/g)].map(m => ({ page: entities(m[1]), quality: Number(m[2]) }));
  const body = settle(text(root));
  const list = listed.map(li => settle(
    find(li, k => k.cls.includes('reference-text')).map(k => k.kids.map(x => text(x)).join('')).join(' ')).replace(/\n+/g, ' ')); // regex-ok: line breaks (file format)
  if (notes.length && !list.length) throw new MarkupUnknown('notes marked but not given');
  return { pages, text: list.length ? `${body}\n\nNotes\n\n${list.map((t, i) => `[${i + 1}] ${t}`).join('\n')}` : body };
}
