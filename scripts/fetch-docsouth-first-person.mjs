#!/usr/bin/env node
// fetch-docsouth-first-person.mjs: "First-Person Narratives of the American South", DocSouth, UNC-Chapel Hill.
//
// Diaries, autobiographies, memoirs and travel accounts, transcribed and corrected by people. One bulk file:
// https://docsouth.unc.edu/full-text/first-person-narratives-american-south.zip
// Terms read 2026-12-23 (the package's readme.txt): texts, encoding and metadata are CC BY 4.0, crediting the
// University Library at UNC-Chapel Hill. The readme excepts "Fields's Observation"; it is refused if present.
// Skipped as already held: any DocSouth id in the slave-narratives folder or its recorded duplicates, and any
// title that begins with the full title of a work in 20- or 21- by an author of the same surname.
//
//   node scripts/fetch-docsouth-first-person.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { wordsIn } from './lib/corpus-util.mjs';
import { politeGet, cacheDir, sha256, today, frontmatter, saveManifest } from './lib/gap-pull-common.mjs';
import { csvRows, ent, teiHeader, voiceOf, norm } from './fetch-docsouth-slave-narratives.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAME = 'first-person-narratives-american-south';
const COLL = '20-first-person-voices/docsouth-first-person';
const OUT = path.join(ROOT, COLL);
const ZIP = `https://docsouth.unc.edu/full-text/${NAME}.zip`;
const LICENSE = 'CC BY 4.0';
const CREDIT = 'Documenting the American South, University Library, The University of North Carolina at Chapel Hill';

const cache = cacheDir('docsouth-fpn'), zip = path.join(cache, `${NAME}.zip`), unz = path.join(cache, 'unzipped');
if (!fs.existsSync(zip)) {
  const r = await politeGet(ZIP);
  if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
  fs.writeFileSync(zip, r.buf);
}
if (!fs.existsSync(path.join(unz, NAME, 'data', 'toc.csv'))) execFileSync('unzip', ['-q', '-o', zip, '-d', unz]);
const DATA = path.join(unz, NAME, 'data');

const prior = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifests', 'docsouth-slave-narratives-manifest.json')));
const byId = new Map([...prior.pulled.map((p) => [p.docsouth_id, p.file]), ...prior.rejected.filter((r) => r.held_file).map((r) => [r.docsouth_id, r.held_file])]);
const held = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (path.relative(ROOT, p) !== COLL) walk(p); continue; }
    if (!e.name.endsWith('.txt')) continue;
    const lines = fs.readFileSync(p, 'utf8').slice(0, 6000).split('\n');
    const field = (k) => norm((lines.find((l) => l.startsWith(k + ':')) ?? '').slice(k.length + 1));
    held.push({ file: path.relative(ROOT, p), title: field('title'), author: field('author') });
  }
})(path.join(ROOT, '20-first-person-voices'));
const catalogued = path.join(ROOT, '21-anti-colonial');
if (!fs.existsSync(catalogued)) throw new Error('21-anti-colonial is not checked out, so duplicates cannot be seen: git sparse-checkout add 21-anti-colonial');
for (const p of fs.readdirSync(catalogued, { recursive: true })) {
  if (!p.endsWith('.txt')) continue;
  const lines = fs.readFileSync(path.join(catalogued, p), 'utf8').slice(0, 6000).split('\n');
  const field = (k) => norm((lines.find((l) => l.startsWith(k + ':')) ?? '').slice(k.length + 1));
  held.push({ file: `21-anti-colonial/${p}`, title: field('title'), author: field('author') });
}
const duplicate = (title, author) => {
  const t = norm(title), a = new Set(norm(author).split(' ').filter((w) => w.length > 2));
  return held.find((h) => h.title.length > 12 && (t.startsWith(h.title) || h.title.startsWith(t)) && h.author.split(' ').some((w) => a.has(w)));
};

const [hdr, ...rows] = csvRows(fs.readFileSync(path.join(DATA, 'toc.csv'), 'utf8'));
const man = { source: `${CREDIT}: First-Person Narratives of the American South`, license: LICENSE, fetched_at: new Date().toISOString(),
  terms_read: [{ url: `${ZIP} (data/readme.txt)`, date: '2026-12-23', summary: "Texts, encoding and metadata are CC BY 4.0, crediting the University Library at UNC-Chapel Hill; Fields's Observation is excepted. Transcribed and corrected by people." }],
  package_sha256: sha256(fs.readFileSync(zip)), pulled: [], rejected: [], gaps: [] };
fs.mkdirSync(OUT, { recursive: true });
for (const r of rows.filter((x) => x.length >= 5).map((x) => Object.fromEntries(hdr.map((h, i) => [h, x[i] || ''])))) {
  const id = r.Filename.replace('.xml', ''), title = ent(r.Title), author = ent(r.Author) || 'unknown';
  const dup = byId.get(id) ?? duplicate(title, author)?.file;
  if (dup) { man.rejected.push({ docsouth_id: id, title, reason: 'duplicate: already held', held_file: dup }); continue; }
  if (id.includes('fields')) { man.rejected.push({ docsouth_id: id, title, reason: "rights: excepted from the holder's licence" }); continue; }
  const src = path.join(DATA, 'texts', `${id}.txt`);
  if (!fs.existsSync(src)) { man.rejected.push({ docsouth_id: id, title, reason: 'no plain text in the package' }); continue; }
  const buf = fs.readFileSync(src), text = buf.toString('utf8'), words = wordsIn(text);
  if (words < 600) { man.rejected.push({ docsouth_id: id, title, words, reason: 'under_600_words' }); continue; }
  const xml = path.join(DATA, 'xml', `${id}.xml`);
  const tei = fs.existsSync(xml) ? teiHeader(fs.readFileSync(xml, 'utf8')) : { author: '', lang: '', subjects: [] };
  const [voice, voice_basis] = voiceOf(tei.author || author, tei.subjects);
  const head = { title, author, collection: COLL, source: man.source, source_url: r.URL || 'unknown', docsouth_id: id, retrieved: today(), sha256: sha256(buf),
    received_format: 'txt', license: LICENSE, license_url: 'https://docsouth.unc.edu/docsouthdata/', license_tier: 'open', attribution: CREDIT,
    language: !tei.lang || tei.lang === 'eng' ? 'en' : tei.lang, language_basis: tei.lang ? 'declared-by-source' : 'catalog',
    date: r.Date.trim() || 'unknown', date_basis: 'source-metadata (date of publication; a diary was written earlier)',
    spoken_to: 'unknown', written_down_by: 'unknown', voice, voice_basis, subjects_lcsh: tei.subjects, translation_of: 'none stated', words };
  const file = `${COLL}/${id}.txt`;
  fs.writeFileSync(path.join(ROOT, file), frontmatter(head) + text);
  man.pulled.push({ file, ...head });
}
saveManifest(path.join(ROOT, 'manifests', 'docsouth-first-person-manifest.json'), man);
fs.writeFileSync(path.join(OUT, 'ATTRIBUTION.md'), `# Attribution: First-Person Narratives of the American South

Texts and metadata: ${CREDIT}, from its DocSouth Data package (<${ZIP}>), under the Creative Commons
Attribution 4.0 licence (<http://creativecommons.org/licenses/by/4.0/>). Each file here has a header added by this library; the text below it is unchanged.
`);
console.log(`${man.pulled.length} kept, ${man.rejected.length} left out, ${man.pulled.reduce((a, p) => a + p.words, 0)} words`);
for (const r of man.rejected) console.log(' -', r.docsouth_id, '|', r.title.slice(0, 60), '|', r.reason, r.held_file ?? '');
