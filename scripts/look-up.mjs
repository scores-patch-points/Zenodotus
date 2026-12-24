#!/usr/bin/env node
// look-up.mjs: from the front door, where to look a thing up, in the asked language first.
//
//   node scripts/look-up.mjs --lang sw "ngoma"          print addresses; no request is made
//   node scripts/look-up.mjs --lang sw --ask "ngoma"    ask the open search of the encyclopedias, dictionary and source texts
//
// A language with no place on the list is said to have none. It is never answered from English instead.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getJson } from './lib/gap-pull-common.mjs';

const LIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'front-door', 'addresses.json');
const ORDER = ['encyclopedia', 'dictionary', 'source texts'];

export function placesFor(lang, list = JSON.parse(fs.readFileSync(LIST))) {
  const rank = (p) => { const r = ORDER.indexOf(p.kind); return r < 0 ? ORDER.length : r; };
  return list.places.filter((p) => [].concat(p.lang).includes(lang)).sort((a, b) => rank(a) - rank(b));
}
export const address = (pattern, q) => (pattern ? pattern.split('{q}').join(encodeURIComponent(q)) : null);

async function main() {
  const args = process.argv.slice(2), ask = args.includes('--ask');
  const i = args.indexOf('--lang'), lang = i >= 0 ? args[i + 1] : null;
  const q = args.filter((a, n) => !a.startsWith('--') && n !== i + 1 || (i < 0 && !a.startsWith('--'))).join(' ');
  if (!lang || !q) { console.error('usage: look-up.mjs --lang <code> [--ask] <what to look up>'); process.exit(2); }
  const places = placesFor(lang);
  if (!places.length) { console.log(`GAP no reference work is listed for "${lang}"`); process.exit(1); }
  for (const p of places) {
    console.log(`${p.name} (${p.kind ?? p.scope}, run by ${p.run_by ?? 'unknown'}): ${address(p.search, q) ?? p.url}`);
    if (!ask || p.from !== 'wikimedia' || !ORDER.includes(p.kind)) continue;
    const { json, status } = await getJson(address(p.api, q));
    if (!json?.query) { console.log(`   GAP no answer (HTTP ${status}${json?.error ? `, ${json.error.code}` : ''})`); continue; }
    for (const h of json.query.search.slice(0, 5)) console.log(`   ${h.title}  ${p.url}/wiki/${encodeURIComponent(h.title.split(' ').join('_'))}`);
    if (!json.query.search.length) console.log('   nothing found');
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await main();
