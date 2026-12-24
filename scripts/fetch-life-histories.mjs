#!/usr/bin/env node
// fetch-life-histories.mjs: American Life Histories (Federal Writers' Project, 1936-40), Library of Congress.
//
// Host: www.loc.gov (public JSON API, fo=json) and tile.loc.gov (the PDFs its records point to).
// Terms read 2026-12-23: "The Library of Congress is not aware of any copyright in the documents in this
// collection. As far as is known, the documents were written by U.S. Government employees." Privacy and
// publicity rights may apply. The Library asks for at most 10 requests a minute in all, "regardless of the
// number of machines" (https://www.loc.gov/legal/), so requests go through lib/gap-pull-common.mjs, 6 s apart.
//
// The text is the Library's own machine reading (OCR) of typescripts, taken from each PDF unedited, so it
// has misread words. An item is kept only when its own record carries the no-known-restrictions advisory.
//
//   node scripts/fetch-life-histories.mjs [--cap 3000]      (resumable: kept items are skipped)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { wordsIn, MIN_WORDS } from './lib/corpus-util.mjs';
import { MIXED, shelfPath } from './lib/mixed-shelf.mjs';
import { politeGet, cachedGet, cacheDir, sha256, today, frontmatter } from './lib/gap-pull-common.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAN = path.join(ROOT, 'manifests', 'federal-writers-life-histories-manifest.json');
const CACHE = cacheDir('life-histories');
const RIGHTS = 'https://www.loc.gov/collections/federal-writers-project/about-this-collection/rights-and-access/';
const ADVISORY = 'No known restrictions on use or reproduction.';
const i = process.argv.indexOf('--cap');
const CAP = i > 0 ? Number(process.argv[i + 1]) : 3000;
const items = [];
for (let sp = 1; sp < 60; sp++) {
  const { json: d, status } = await cachedGet(CACHE, `list-${sp}`, `https://www.loc.gov/collections/federal-writers-project/?fo=json&c=100&sp=${sp}&at=results,pagination`, { json: true });
  if (!d) throw new Error(`listing page ${sp} failed: HTTP ${status}`); // a short list must not pass for a whole one
  items.push(...d.results);
  if (!d.pagination?.next) break;
}
console.log(`${items.length} records listed`);
const man = {
  source: "Library of Congress, Manuscript Division, WPA Federal Writers' Project Collection",
  license: ADVISORY, fetched_at: new Date().toISOString(),
  terms_read: [{ url: RIGHTS, read: '2026-12-23', says: 'The Library knows of no copyright in these documents, written as far as is known by US government employees; the people interviewed were generally not employees; privacy and publicity rights may apply.' }],
  pulled: [], rejected: [], gaps: [],
};
const save = () => fs.writeFileSync(MAN, JSON.stringify(man, null, 1) + '\n');
let n = 0;
for (const x of items) {
  const id = x.id.split('/').filter(Boolean).pop();
  const it = x.item ?? {}, pdf = x.resources?.[0]?.pdf;
  const no = (reason, more) => man.rejected.push({ id, title: x.title, reason, ...more });
  if (it.rights_advisory !== ADVISORY && ![].concat(it.rights_advisory ?? []).includes(ADVISORY)) { no('rights_not_stated_on_item', { rights_advisory: it.rights_advisory ?? null }); continue; }
  if (!pdf) { no('no_pdf'); continue; }
  if (n >= CAP) { man.gaps.push({ gap: 'capped', id }); continue; }
  const file = path.join(ROOT, shelfPath(id)), meta = path.join(CACHE, `${id}.json`);
  let m = fs.existsSync(meta) ? JSON.parse(fs.readFileSync(meta)) : null;
  if (!m || (m.words >= MIN_WORDS && !fs.existsSync(file))) {
    const { buf: b, status } = await politeGet(pdf);
    if (status !== 200 || !b) { no('fetch_failed', { pdf, status }); continue; }
    const tmp = path.join(CACHE, `${id}.pdf`);
    fs.writeFileSync(tmp, b);
    let body = '';
    try { body = execFileSync('pdftotext', ['-q', tmp, '-'], { maxBuffer: 1 << 28 }).toString().split('\f').join('\n').trim(); } catch { /* unreadable: zero words below */ }
    fs.unlinkSync(tmp);
    const people = it.contributors ?? [];
    m = { id, title: x.title, words: wordsIn(body), sha256: sha256(b), url: x.id, pdf,
      date: x.date ?? 'unknown', place: (it.location ?? [])[0] ?? 'unknown',
      speaker: people.filter((p) => p.endsWith('(Interviewee)')).join('; ') || 'unknown',
      written_down_by: people.filter((p) => !p.endsWith('(Interviewee)')).join('; ') || 'unknown', subjects: it.subjects ?? [] };
    if (m.words >= MIN_WORDS) {
      const lang = (it.language ?? []).join(', ') === 'eng' ? 'en' : ((it.language ?? []).join(', ') || 'unknown');
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, frontmatter({
        title: m.title, speaker: m.speaker, written_down_by: m.written_down_by,
        spoken_to: "a Federal Writers' Project worker collecting folklore and life stories; the writer may have reshaped the words",
        collection: MIXED, source: man.source, source_url: m.url, original: { item: m.url, page_scans: m.pdf, held_by: 'Library of Congress' }, retrieved: today(), sha256: m.sha256, received_format: 'pdf',
        license: ADVISORY, license_url: RIGHTS, license_tier: 'pd', language: lang, language_basis: 'declared-by-source',
        date: m.date, date_basis: 'source-metadata', place_about: m.place, voice: 'reported',
        voice_basis: 'the collection is interviews written up by a worker; many quote the speaker at length',
        text_basis: 'machine-read (OCR) by the Library of Congress, not corrected; expect misread words',
        privacy_note: 'privacy and publicity rights may apply', words: m.words }) + body + '\n');
    }
    fs.writeFileSync(meta, JSON.stringify(m));
  }
  if (m.words < MIN_WORDS) { no(m.words ? 'under_600_words' : 'no_text', { words: m.words }); continue; }
  man.pulled.push({ file: shelfPath(id), ...m });
  if (++n % 50 === 0) { save(); console.log(`${n} kept, ${man.rejected.length} rejected`); }
}
save();
console.log(`done: ${man.pulled.length} kept, ${man.rejected.length} rejected, ${man.pulled.reduce((a, r) => a + r.words, 0)} words`);
