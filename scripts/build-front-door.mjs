#!/usr/bin/env node
// build-front-door.mjs: the addresses of open reference works, in every language, for the reader's first look.
//
// Addresses only: nothing is copied here. Two sources, kept apart by `from`:
//   wikimedia  every open project in every language, from the Wikimedia sitematrix API (one request)
//   surveyed   encyclopedias and reference works outside Wikimedia, checked by hand or by agent (front-door/surveyed.json)
// Writes front-door/addresses.json (for the reader) and front-door/README.md (for people).
//
//   node scripts/build-front-door.mjs [--sitematrix saved.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getJson, saveManifest, today } from './lib/gap-pull-common.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'front-door');
const API = 'https://meta.wikimedia.org/w/api.php?action=sitematrix&format=json&formatversion=2';
// The licence is the one named in the Wikimedia Foundation Terms of Use for text; Wikinews has its own.
const KIND = {
  wiki: ['encyclopedia', 'CC BY-SA 4.0'], wiktionary: ['dictionary', 'CC BY-SA 4.0'], wikisource: ['source texts', 'CC BY-SA 4.0; most works public domain'],
  wikibooks: ['textbooks', 'CC BY-SA 4.0'], wikiquote: ['quotations', 'CC BY-SA 4.0'], wikivoyage: ['places', 'CC BY-SA 4.0'],
  wikiversity: ['learning materials', 'CC BY-SA 4.0'], wikinews: ['news', 'CC BY 2.5 or later; varies by language'],
};
const i = process.argv.indexOf('--sitematrix');
const matrix = i > 0 ? JSON.parse(fs.readFileSync(process.argv[i + 1])) : (await getJson(API)).json;
if (!matrix?.sitematrix) throw new Error('no sitematrix: the front door is not rebuilt from a partial list');

const places = [];
let closed = 0;
for (const [k, v] of Object.entries(matrix.sitematrix)) {
  if (k === 'count' || k === 'specials') continue;
  for (const s of v.site) {
    if (s.closed) { closed++; continue; }
    const [kind, licence] = KIND[s.code] ?? ['other', 'unknown'];
    places.push({ lang: [v.code], language: v.name, name: s.sitename, kind, url: s.url, licence, licence_class: 'open', search: `${s.url}/w/index.php?search={q}`,
      api: `${s.url}/w/api.php?action=query&list=search&format=json&srsearch={q}`, run_by: 'volunteers', from: 'wikimedia' });
  }
}
const file = path.join(DIR, 'surveyed.json');
const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : [];
// a work that is closed, or that asks for payment, stays in surveyed.json with the reason but is not an address to go to
const isOpen = (e) => e.free !== 'no';
const surveyed = all.filter(isOpen).map((e) => ({ lang: [].concat(e.lang), name: e.name, name_en: e.name_en, kind: e.kind, scope: e.scope, url: e.url, licence_class: e.license_class,
  search: e.search_pattern?.includes('{q}') ? e.search_pattern : null, search_tested: e.search_tested, run_by: e.run_by, note: e.note, checked: e.checked, verified: e.verified }));
for (const e of surveyed) places.push({ ...e, from: 'surveyed' });

const langs = new Map();
for (const p of places) for (const l of [].concat(p.lang)) langs.set(l, [...(langs.get(l) ?? []), p]);
saveManifest(path.join(DIR, 'addresses.json'), { schema: 'FrontDoor@1', built: today(), sources: { wikimedia: API, surveyed: 'front-door/surveyed.json' },
  counts: { places: places.length, languages: langs.size, wikimedia_closed_left_out: closed, surveyed: surveyed.length, surveyed_not_open: all.length - surveyed.length }, places });

const names = new Map(places.filter((p) => p.from === 'wikimedia').map((p) => [p.lang[0], p.language]));
const cell = (s) => String(s ?? 'unknown').split('|').join('\\|').split('\n').join(' ');
const ency = (l) => langs.get(l).filter((p) => p.from === 'wikimedia').map((p) => `[${p.name}](${p.url})`).join(' · ');
fs.writeFileSync(path.join(DIR, 'README.md'), `# Front door: where to look first

The addresses of ${places.length} reference works, free to read, in ${langs.size} languages. Nothing here is copied into the library; these are places to go and look.
The same list for a program is [\`addresses.json\`](addresses.json). To look a word up from here:

\`\`\`bash
node scripts/look-up.mjs --lang sw "ngoma"            # the addresses to open, in Swahili first
node scripts/look-up.mjs --lang sw --ask "ngoma"      # ask the ones with an open search and list what they answer
\`\`\`

An encyclopedia says what its writers say. Each row names who runs it, so the reader can weigh where it stands. An article is a lead, not a verdict.

## Reference works outside Wikimedia (${surveyed.length})

${surveyed.length ? `Free to read is not free to copy: "Reuse" is what the site itself says, and "unknown" means no terms were found on the pages checked, not that copying is allowed. "About" and "Run by" are a guide to where a work stands, mostly from general knowledge, not read on each site. Notes on single works, including those whose terms bar text mining or AI use, are in \`surveyed.json\`: read the note before a program visits a site.\n\n| Work | Languages | About | Run by | Reuse |\n|---|---|---|---|---|\n${surveyed.map((e) => `| [${cell(e.name)}](${e.url})${e.name_en && e.name_en !== e.name ? ` (${cell(e.name_en)})` : ''} | ${cell([].concat(e.lang).join(', '))} | ${cell(e.scope)}${['read-page', 'http-ok'].includes(e.verified) ? '' : ' (address not opened when checked)'} | ${cell(e.run_by)} | ${cell(e.licence_class)} |`).join('\n')}` : 'Not surveyed yet.'}

## Wikimedia projects, by language (${names.size})

| Language | Code | Projects |
|---|---|---|
${[...names].map(([l, n]) => `| ${cell(n)} | ${l} | ${ency(l)} |`).join('\n')}

Rebuild: \`node scripts/build-front-door.mjs\` (built ${today()}; ${closed} closed projects left out).
`);
console.log(`${places.length} places, ${langs.size} languages, ${closed} closed projects left out, ${surveyed.length} surveyed, ${all.length - surveyed.length} surveyed but not open`);
