#!/usr/bin/env node
// fetch-loc-voices.mjs: spoken field recordings at the Library of Congress, listed for transcription.
//
// Host: www.loc.gov (public JSON API) and tile.loc.gov. No audio is stored here: this writes a queue
// (manifests/voices/<collection>.json) with each recording's address and its own rights statement, and saves
// the Library's human transcript, where there is one, as the yardstick for scripts/voices/transcribe.py.
// The Library asks for at most 10 requests a minute in all, however many machines, so everything here goes
// through lib/gap-pull-common.mjs, 6 s apart, and --audio DIR also fetches the recordings, to be handed to
// whichever machine does the hearing. The audio is never committed.
//
//   node scripts/fetch-loc-voices.mjs [--audio ~/.cache/zenodotus/voices-audio]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { politeGet, cachedGet, cacheDir } from './lib/gap-pull-common.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ai = process.argv.indexOf('--audio');
const AUDIO = ai > 0 ? process.argv[ai + 1] : null;
const ADVISORY = 'No known restrictions on use or reproduction.';
const COLLECTIONS = [
  { id: 'dust-bowl-camps', slug: 'todd-and-sonkin-migrant-workers-from-1940-to-1941', name: 'Voices from the Dust Bowl (AFC 1985/001)',
    spoken_to: 'two folklorists, Charles L. Todd and Robert Sonkin, with neighbours often present, in government-run migrant camps',
    // camp court hearings are left out: accounts given to a court are not what this shelf is for
    leaveOut: (t) => t.toLowerCase().startsWith('court proceedings') && 'account_given_to_a_court' },
  // the songs of the same camps, for an ear and not for the transcriber: scripts/voices/ is not run on this list, because the
  // words and tunes of some songs may still be in copyright although the Library knows of no restriction on the recordings
  { id: 'dust-bowl-songs', music: true, slug: 'todd-and-sonkin-migrant-workers-from-1940-to-1941', name: 'Voices from the Dust Bowl (AFC 1985/001): songs and tunes',
    spoken_to: 'two folklorists, Charles L. Todd and Robert Sonkin, with neighbours often present, in government-run migrant camps',
    leaveOut: (t) => t.toLowerCase().startsWith('court proceedings') && 'account_given_to_a_court' },
  { id: 'voices-remembering-slavery', slug: 'voices-remembering-slavery', name: 'Voices Remembering Slavery (American Folklife Center)',
    spoken_to: 'folklorists and linguists, many of them white, mostly in the Jim Crow South', leaveOut: () => false },
];

const CACHE = cacheDir('loc-voices');
let asked = 0;
async function get(url) {
  const t = Date.now(), r = await cachedGet(CACHE, url, url);
  if (!r.cached && ++asked % 10 === 0) console.log(`${asked} asked, last took ${Math.round((Date.now() - t) / 1000)} s with the wait, HTTP ${r.status}${r.error ? ' ' + r.error : ''}`);
  return r.status === 200 && r.buf ? r.buf.toString('utf8') : null;
}

for (const c of COLLECTIONS) {
  const terms = `https://www.loc.gov/collections/${c.slug}/about-this-collection/rights-and-access/`;
  const q = { collection: c.id, name: c.name, source_url: `https://www.loc.gov/collections/${c.slug}/`, spoken_to: c.spoken_to,
    listed_at: new Date().toISOString(), terms_url: terms, terms: null, items: [], left_out: [] };
  const t = await get(terms + '?fo=json');
  q.terms = t ? JSON.parse(t).content?.markup ?? null : null;
  for (let sp = 1; sp < 20; sp++) {
    const b = await get(`https://www.loc.gov/collections/${c.slug}/?fo=json&c=100&sp=${sp}&at=results,pagination`);
    if (!b) { q.left_out.push({ reason: 'listing_page_failed', page: sp }); break; }
    const d = JSON.parse(b);
    for (const x of d.results) {
      const it = x.item ?? {}, r = x.resources?.[0] ?? {}, id = x.id.split('/').filter(Boolean).pop();
      if (!(x.original_format ?? []).includes('sound recording') || (x.original_format ?? []).includes('collection')) continue;
      const genre = [].concat(it.genre ?? []);
      const why = c.leaveOut(x.title)
        || (c.id === 'dust-bowl-camps' && !genre.includes('Spoken word') && 'music: see dust-bowl-songs')
        || (c.music && genre.includes('Spoken word') && 'speech: see dust-bowl-camps')
        || (![].concat(it.rights_advisory ?? []).includes(ADVISORY) && 'rights_not_stated_on_item');
      if (why) { q.left_out.push({ id, title: x.title, reason: why }); continue; }
      // some listings leave the sound's address out; the item's own record has it
      let audio = r.audio, others = [];
      if (!audio) {
        const rec = await get(`https://www.loc.gov/item/${id}/?fo=json`);
        const all = rec ? (JSON.parse(rec).resources ?? []).map((y) => y.audio).filter(Boolean) : [];
        [audio, ...others] = all;
      }
      if (!audio) { q.left_out.push({ id, title: x.title, reason: 'no_audio_address' }); continue; }
      const row = { id, title: x.title, url: x.id, audio, also_at: others, date: x.date ?? 'unknown', place: (it.location ?? [])[0] ?? 'unknown',
        people: it.contributors ?? [], genre, language: [].concat(it.language ?? []).join(',') || 'unknown', rights: ADVISORY, notes: it.notes ?? [] };
      if (r.fulltext_file) {
        const xml = await get(r.fulltext_file);
        if (xml) {
          const dir = path.join(ROOT, 'manifests', 'voices', 'library-transcripts');
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, `${id}.xml`), xml);
          row.library_transcript = `manifests/voices/library-transcripts/${id}.xml`;
        }
      }
      q.items.push(row);
    }
    if (!d.pagination?.next) break;
  }
  q.items.sort((a, b) => (a.id < b.id ? -1 : 1));
  const out = path.join(ROOT, 'manifests', 'voices', `${c.id}.json`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(q, null, 1) + '\n');
  if (!q.items.length) throw new Error(`${c.id}: nothing to transcribe, which means the listing changed shape`);
  const why = {};
  for (const l of q.left_out) why[l.reason] = (why[l.reason] ?? 0) + 1;
  console.log(c.id, q.items.length, c.music ? 'to listen to,' : 'to transcribe,', q.items.filter((r) => r.library_transcript).length, 'with a human transcript; left out', JSON.stringify(why));

  if (!AUDIO) continue;
  fs.mkdirSync(AUDIO, { recursive: true });
  let got = 0, failed = 0;
  for (const r of q.items) {
    const f = path.join(AUDIO, `${r.id}.src`);
    if (fs.existsSync(f)) continue;
    const a = await politeGet(r.audio);
    if (a.status !== 200 || !a.buf) { failed++; console.log('audio failed', r.id, a.status, a.error ?? ''); continue; }
    fs.writeFileSync(f + '.part', a.buf);
    fs.renameSync(f + '.part', f);
    got++;
  }
  console.log(`${c.id} audio: ${got} fetched, ${failed} failed`);
}
