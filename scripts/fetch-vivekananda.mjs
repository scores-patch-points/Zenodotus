#!/usr/bin/env node
// fetch-vivekananda.mjs — Swami Vivekananda (1863-1902): the Complete Works in English, what he wrote in
// Bengali, and the early translations into Bengali and Hindi, from Wikisource.
//
//   en  The Complete Works of Swami Vivekananda, 9 volumes, 1,370 pages of wikitext (en.wikisource.org).
//       Vended page by page, only where manifests/vivekananda-rights.json says the page was in print before
//       1931 and names the scan or the newspaper that shows it (made by scripts/date-vivekananda.mjs).
//       -> 20-first-person-voices/vivekananda/, one file per section of a volume
//   bn  -> 11-multi-language/wikisource/bn/     hi  -> 11-multi-language/wikisource/hi/
//       Proofread editions transcluded from scans. A work is held only if every scan page of its edition is
//       blank or proofread and every one with text is in the work.
//
// Terms (read 2026-12-23): Wikisource text is offered under CC BY-SA 4.0 where it is not public domain; its
// API etiquette asks for one request at a time and a User-Agent. Pace: 6.5 s between requests; a 429's
// Retry-After is honoured. Cache: $ZENODOTUS_CACHE/vivekananda (default ~/.cache/zenodotus-fetch/vivekananda).
//
//   node scripts/fetch-vivekananda.mjs                     (resumable; cached answers are not asked again)
//   node scripts/fetch-vivekananda.mjs --lang bn,hi
//   node scripts/fetch-vivekananda.mjs --seed pages.jsonl  (English wikitext already held, {title, raw}: each
//                                                           page is used only if its sha1 is the site's)

import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { countWords, MIN_WORDS } from './lib/corpus-util.mjs';
import { mediaWikiApi, listAll, gatherWork, checkAuthor, WorkRejected } from './lib/wikisource.mjs';
import { wikitextToText, htmlToText, headerOf, resolveLineHyphens, MarkupUnknown } from './lib/wiki-plain.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(process.env.ZENODOTUS_CACHE || path.join(os.homedir(), '.cache', 'zenodotus-fetch'), 'vivekananda');
const RIGHTS = path.join(ROOT, 'manifests', 'vivekananda-rights.json');
const MANIFEST = path.join(ROOT, 'manifests', 'vivekananda-manifest.json');
const arg = name => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const LANGS = new Set((arg('--lang') ?? 'en,bn,hi').split(','));
const sha = (algo, s) => crypto.createHash(algo).update(s, 'utf8').digest('hex');
const UA = 'Zenodotus live_priors corpus builder (non-commercial research)';
const TODAY = new Date().toISOString().slice(0, 10);
const TRANSCRIPTION = 'transcription by Wikisource contributors, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)';

fs.mkdirSync(CACHE, { recursive: true });

/** The API of one Wikisource, answers kept on disk so a stopped run resumes. */
function site(lang) {
  const ask = mediaWikiApi(`https://${lang}.wikisource.org/w/api.php`, { userAgent: UA, pauseMs: 6500, backoffMs: 20000 });
  return async params => {
    const file = path.join(CACHE, `${lang}-${sha('sha1', JSON.stringify(params))}.json`);
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
    const data = await ask(params);
    if (data && !data.error) fs.writeFileSync(file, JSON.stringify(data));
    return data;
  };
}

const pageUrl = (lang, title) => `https://${lang}.wikisource.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_')).replaceAll('%2F', '/').replaceAll('%3A', ':')}`;
const yaml = v => (typeof v === 'number' || typeof v === 'boolean' ? String(v) : JSON.stringify(v));

function write(collection, name, claims, body) {
  const words = countWords(body);
  const row = { ...claims, collection, words };
  const file = path.join(collection, `${name}.txt`);
  fs.mkdirSync(path.join(ROOT, collection), { recursive: true });
  fs.writeFileSync(path.join(ROOT, file), `---\n${Object.entries(row).map(([k, v]) => `${k}: ${yaml(v)}`).join('\n')}\n---\n\n${body}\n`);
  return { file, ...row, text_sha256: sha('sha256', body) };
}

// ── English ────────────────────────────────────────────────────────────────

const CW = 'The Complete Works of Swami Vivekananda/';
const RULE = `\n\n${'─'.repeat(60)}\n\n`;

// Sections whose words are not simply his own writing or a verbatim lecture: who set them down.
const REPORTED = [
  ['Volume 7/Inspired Talks', "talks of 1895 as taken down by Miss S. E. Waldo, a disciple"],
  ["Volume 9/Excerpts from Sister Nivedita's Book", 'Sister Nivedita (1867-1911), Notes of Some Wanderings with the Swami Vivekananda'],
  ['Conversations', 'conversations set down by disciples; the longest from the Bengali diary of Sarat Chandra Chakravarty'],
  ['Interviews', 'newspaper and magazine interviewers'],
  ['Reports in American Newspapers', 'newspaper reporters'],
  ['Newspaper Reports', 'newspaper reporters'],
  ['Sayings and Utterances', 'sayings as others recalled them'],
  ['Notes', 'notes taken by listeners'],
];

async function englishPages(api) {
  const titles = (await listAll(api, { list: 'allpages', apprefix: CW, aplimit: '500', apfilterredir: 'nonredirects' })).map(p => p.title);
  const pages = new Map();
  const seed = new Map();
  if (arg('--seed')) {
    for (const line of fs.readFileSync(arg('--seed'), 'utf8').split('\n')) if (line) { const r = JSON.parse(line); seed.set(r.title, r.raw); }
    for (let i = 0; i < titles.length; i += 50) {
      const data = await api({ action: 'query', titles: titles.slice(i, i + 50).join('|'), prop: 'revisions', rvprop: 'ids|timestamp|sha1' });
      for (const p of Object.values(data?.query?.pages ?? {})) {
        const rev = p.revisions?.[0];
        const raw = seed.get(p.title);
        if (rev && raw !== undefined && sha('sha1', raw) === rev.sha1) pages.set(p.title, { raw, revid: rev.revid, timestamp: rev.timestamp });
      }
    }
    console.log(`  seed: ${pages.size} of ${titles.length} pages match the site's sha1`);
  }
  const want = titles.filter(t => !pages.has(t));
  for (let i = 0; i < want.length; i += 20) {
    const data = await api({ action: 'query', titles: want.slice(i, i + 20).join('|'), prop: 'revisions', rvprop: 'ids|timestamp|content', rvslots: 'main' });
    for (const p of Object.values(data?.query?.pages ?? {})) {
      const rev = p.revisions?.[0];
      if (rev) pages.set(p.title, { raw: rev.slots.main['*'], revid: rev.revid, timestamp: rev.timestamp });
    }
  }
  const missing = titles.filter(t => !pages.has(t));
  if (missing.length) throw new WorkRejected('pages_failed', { missing });
  return { titles, pages };
}

const LEFT_OUT = '[an editor\'s words, left out: not shown to be in print before 1931]';

/** The text without the editors' notes and bracketed remarks the rights file lists by number. */
function withoutEditors(text, { notes_left_out: notes = [], brackets_left_out: brackets = [] }) {
  const [body, list] = text.split('\n\nNotes\n\n');
  let k = 0;
  const main = body.replace(/\[[^\]]+\]/g, m => (brackets.includes(++k) ? LEFT_OUT : m)); // regex-ok: square brackets (file format)
  if (!list) return main;
  return `${main}\n\nNotes\n\n${list.split('\n').map((n, i) => (notes.includes(i + 1) ? `[${i + 1}] ${LEFT_OUT}` : n)).join('\n')}`;
}

/** The subpages a contents page lists, in its order. */
function contents(title, raw) {
  const out = [];
  // regex-ok: MediaWiki links (file format)
  for (const m of headerOf(raw).rest.matchAll(/\[\[\s*(\.\.\/|\/)?([^\]|]+?)\s*(?:\|[^\]]*)?\]\]/g)) {
    // regex-ok: spaces and slashes in a page id (id format)
    const name = m[2].replace(/_/g, ' ').replace(/\/$/, '').replace(/\s+/g, ' ').trim();
    out.push(m[1] === '/' ? `${title}/${name}` : m[1] ? `${title.split('/').slice(0, -1).join('/')}/${name}` : name);
  }
  return out;
}

async function english(manifest) {
  const rights = JSON.parse(fs.readFileSync(RIGHTS, 'utf8'));
  const { titles, pages } = await englishPages(site('en'));
  const sections = new Map();
  for (const t of titles) {
    const key = t.slice(CW.length).split('/').slice(0, 2).join('/');
    if (key.startsWith('Volume')) (sections.get(key) ?? sections.set(key, []).get(key)).push(t);
  }
  const held = { expected: titles.length, contents: 0, vended: 0, pointer: 0 };
  const pageRows = [];
  for (const [key, members] of [...sections].sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true }))) {
    const top = CW + key;
    const all = new Set(members);
    const order = [];
    const visit = t => {
      if (!all.delete(t)) return;
      order.push(t);
      for (const c of contents(t, pages.get(t).raw)) visit(c);
    };
    visit(top);
    const unlisted = [...all];
    for (const t of unlisted) visit(t);
    // One page of volume 3 names no author; its section does.
    checkAuthor(order.map(t => ({ title: t, authors: [headerOf(pages.get(t).raw).fields.author].filter(Boolean) })), 'Swami Vivekananda');
    const parts = [];
    const left = [];
    const quality = [];
    let editors = 0;
    for (const t of order) {
      const p = pages.get(t);
      const id = t.slice(CW.length);
      const { text } = wikitextToText(p.raw);
      const verdict = rights.pages[id];
      if (!verdict) throw new WorkRejected('rights_not_judged', { page: id });
      const row = { page: id, revid: p.revid, sha1: sha('sha1', p.raw), verdict: verdict.verdict };
      const q = p.raw.match(/\{\{TextQuality\|(\d+%)\}\}/)?.[1]; // regex-ok: quality mark (file format)
      if (q) { row.text_quality = q; quality.push(`${id.split('/').at(-1)} ${q}`); }
      pageRows.push(row);
      if (verdict.verdict === 'contents') { held.contents++; continue; }
      if (verdict.verdict === 'empty') { held.empty = (held.empty ?? 0) + 1; continue; }
      if (verdict.verdict !== 'pd-us') { held.pointer++; left.push(id.slice(key.length + 1) || key); continue; }
      held.vended++;
      editors += (verdict.notes_left_out?.length ?? 0) + (verdict.brackets_left_out?.length ?? 0);
      parts.push([id.split('/').slice(2).join(' / ') || key.split('/')[1], withoutEditors(text, verdict)].filter(Boolean).join('\n\n'));
    }
    const body = parts.join(RULE);
    const [volume, section] = key.split('/');
    if (countWords(body) < MIN_WORDS) {
      if (parts.length) { held.vended -= parts.length; held.under_floor = (held.under_floor ?? 0) + parts.length; }
      manifest.rejected.push({ language: 'en', section: key, reason: parts.length ? 'under_600_words_after_rights' : 'no_page_shown_public_domain', pages: parts.length, left_out: left.length });
      continue;
    }
    const by = REPORTED.find(([k]) => key.includes(k))?.[1];
    // regex-ok: section name to file name (id format)
    const slug = `${volume.replace('Volume ', 'vol-')}-${section.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`;
    manifest.pulled.push({ ...write('20-first-person-voices/vivekananda', slug, {
      title: `The Complete Works of Swami Vivekananda, ${volume}: ${section}`,
      author: key.includes('Nivedita') ? 'Sister Nivedita (Margaret Noble, 1867-1911), who quotes and reports Swami Vivekananda' : 'Swami Vivekananda (1863-1902)',
      source: 'English Wikisource (en.wikisource.org), wikitext of the main-space pages',
      source_url: pageUrl('en', top),
      retrieved: TODAY,
      received_format: 'wikitext',
      sha256: sha('sha256', order.map(t => pages.get(t).raw).join('\n')),
      license: `Public domain in the USA: every page here was in print before 1931 (evidence per page in manifests/vivekananda-rights.json); ${TRANSCRIPTION}`,
      license_url: 'https://en.wikisource.org/wiki/Wikisource:Copyright_policy',
      license_tier: 'pd',
      attribution: 'English Wikisource contributors',
      language: 'en',
      language_basis: 'declared-by-source',
      voice: by ? 'reported' : 'first-person',
      voice_basis: by ?? 'his own writings, letters and lectures as the section heading names them; some are translated from Bengali, and say so in place',
      fidelity: `Wikisource does not name the edition this text was typed from. ${quality.length ? `Its own quality marks here: ${quality.join('; ')}` : 'It marks no quality grade on these pages'}`,
      ...(editors ? { editors_words_left_out: editors } : {}),
      pages_held: parts.length,
      pages_expected: parts.length + left.length,
      complete: left.length === 0,
    }, body), left_out: left });
    console.log(`  ${key}: ${parts.length} of ${parts.length + left.length}`);
  }
  for (const t of titles.filter(x => x.slice(CW.length).startsWith('Unpublished'))) {
    held.pointer++;
    pageRows.push({ page: t.slice(CW.length), revid: pages.get(t).revid, sha1: sha('sha1', pages.get(t).raw), verdict: rights.pages[t.slice(CW.length)].verdict });
  }
  manifest.english_pages = { ...held, rows: pageRows };
}

// ── Bengali and Hindi ──────────────────────────────────────────────────────

const BN = 'স্বামী বিবেকানন্দ';
const HI = 'स्वामी विवेकानंद';
const at = (base, names) => [base, ...names.map(n => `${base}/${n}`)];

const WORKS = [
  { lang: 'bn', slug: 'vivekananda-bartaman-bharat-1905', title: 'বর্ত্তমান ভারত (Bartaman Bharat, Modern India)', index: 'নির্ঘণ্ট:বর্ত্তমান ভারত.djvu', pages: ['বর্ত্তমান ভারত'],
    date: '1905', edition: 'Udbodhan, Calcutta, published by Swami Shuddhananda; preface by Swami Saradananda dated 1 Jyaistha 1312 BS (1905)', translation_of: 'none', translator: 'none: he wrote it in Bengali, first for the fortnightly Udbodhan' },
  { lang: 'bn', slug: 'vivekananda-birbani-1905', title: 'বীরবাণী (Birbani): poems and hymns', index: 'নির্ঘণ্ট:বীরবাণী - স্বামী বিবেকানন্দ.pdf',
    pages: at('বীরবাণী (১৯০৫)', ['শ্রীরামকৃষ্ণস্তোত্রাণি', 'শিবস্তোত্রম্', 'অম্বা-স্তোত্রম্', 'শ্রীরামকৃষ্ণ আরাত্রিক', 'শিব সঙ্গীত', 'শ্রীকৃষ্ণ সঙ্গীত', 'প্রলয় বা গভীর সমাধি', 'সখার প্রতি', '“নাচুক তাহাতে শ্যামা”', '‘গাই গীত শুনাতে তোমায়’', 'To H. H. THE MAHARAJAH OF KHETRI', 'REQUIESCAT IN PEACE', 'Song of the Sannyasin', 'KALI THE MOTHER', 'Peace', 'Angels Unawares', 'To The Awakened India']),
    date: '1905', edition: 'Vivekananda Society, Calcutta, 1905', translation_of: 'none', translator: 'none: his own poems, in Bengali, Sanskrit and English as he wrote them' },
  { lang: 'bn', slug: 'vivekananda-bhabbar-katha-1919', title: 'ভাব্‌বার কথা (Bhabbar Katha, Matters for Thought)', index: 'নির্ঘণ্ট:ভাববার কথা - চতুর্থ সংস্করণ.pdf',
    pages: at('ভাব্‌বার কথা (১৯১৯)', ['হিন্দুধর্ম্ম ও শ্রীরামকৃষ্ণ', 'বাঙ্গালা ভাষা', 'বর্ত্তমান সমস্যা', 'জ্ঞানার্জ্জন', 'পারি-প্রদর্শনী', 'ভাব্‌বার কথা', 'রামকৃষ্ণ ও তাঁহার উক্তি', 'শিবের ভূত', 'ঈশা অনুসরণ']),
    date: '1919', edition: 'Udbodhan, Calcutta, 4th edition, Asharh 1326 BS (1919)', translation_of: 'none', translator: 'none: his Bengali essays (the last holds his own Bengali rendering of part of the Imitation of Christ)' },
  { lang: 'bn', slug: 'vivekananda-pavhari-baba-1909-bengali-translation', title: 'পওহারী বাবা (Pavhari Baba)', index: 'নির্ঘণ্ট:পওহারী বাবা.djvu',
    pages: at('পওহারী বাবা (১৯০৯)', ['প্রথম অধ্যায়', 'দ্বিতীয় অধ্যায়', 'তৃতীয় অধ্যায়']),
    date: '1909', edition: 'Udbodhan, Calcutta, published by Swami Satyakam, Bhadra 1316 BS (1909)', translation_of: 'en: his essay Pavhari Baba', translator: 'not named in the edition' },
  { lang: 'bn', slug: 'vivekananda-madiya-acharyadeb-1913-bengali-translation', title: 'মদীয় আচার্য্যদেব (Madiya Acharyadeb, My Master)', index: 'নির্ঘণ্ট:মদীয় আচার্য্যদেব - স্বামী বিবেকানন্দ.pdf', pages: ['মদীয় আচার্য্যদেব (১৯১৩)'],
    date: '1913', edition: 'Udbodhan, Calcutta, 2nd edition, Baishakh 1320 BS (1913)', translation_of: 'en: his lecture My Master', translator: 'not named in the edition' },
  { lang: 'hi', slug: 'vivekananda-granthavali-jnana-yoga-2-1923-hindi-translation', title: 'विवेकानंद ग्रंथावली: ज्ञान-योग, दूसरा खंड (Jnana-Yoga, second part)', index: 'विषयसूची:विवेकानंद ग्रंथावली.djvu',
    pages: at('विवेकानंद ग्रंथावली:ज्ञान-योग', ['१७ कर्म-वेदांत', '१८ कर्म-वेदांत', '१९ कर्म-वेदांत', '२० कर्म-वेदांत', '२१ विश्वव्यापी धर्म की प्राप्ति का मार्ग', '२२ विश्वव्यापी धर्म का आदर्श', '२३ प्रकट-रहस्य', '२४ सुख का मार्ग', '२५ याज्ञवल्क्य और मैत्रेयी', '२६ आत्मा और परमात्मा', '२७ जीवात्मा, प्रकृति और परमात्मा', '२८ विश्व-विधान', '२९ सांख्य-दर्शन', '३० सांख्य और वेदांत', '३१ धर्म का लक्ष एकता वा अभेद है', '३२ मुक्त आत्मा', '३३ एक ही अनेक भासमान है']),
    date: '1923', edition: 'Kashi Nagari Pracharini Sabha, Suryakumari Pustakmala, Samvat 1980 (1923); lectures 17-33. Lectures 1-16 are the first part, which Wikisource does not have', translation_of: 'en: his lectures on Jnana-Yoga, Practical Vedanta and others', translator: 'Jaganmohan Varma (जगन्मोहन वर्म्मा); death date not found' },
];

const DEFINED = { bn: BN, hi: HI };
/** The author the site's page header names. */
const authorsOf = (_, html) => {
  // regex-ok: class and id names in the site's header (file format)
  const m = html.match(/id="ws-author">([^<]+)</) ?? html.match(/headertemplate-author">[\s\S]*?itemprop="name">([^<]+)</);
  return m ? [m[1].normalize('NFC').trim()] : [];
};

async function indexPages(api, index) {
  const grade = new Map();
  let next = {};
  for (;;) {
    const data = await api({ action: 'query', generator: 'proofreadpagesinindex', gprppiititle: index, prop: 'proofread', ...next });
    if (!data?.query?.pages) throw new WorkRejected('index_failed', { index });
    for (const p of Object.values(data.query.pages)) {
      if (p.missing !== undefined) grade.set(p.title, 'missing');
      else if (p.proofread) grade.set(p.title, p.proofread.quality);
      else if (!grade.has(p.title)) grade.set(p.title, null);
    }
    if (!data.continue) return grade;
    next = data.continue;
  }
}

async function transcluded(work, manifest) {
  const api = site(work.lang);
  try {
    const grades = await indexPages(api, work.index);
    const poor = [...grades].filter(([, q]) => ![0, 3, 4].includes(q)).map(([p]) => p);
    if (poor.length) throw new WorkRejected('scan_pages_not_proofread', { pages: poor });
    const scans = [];
    const parts = await gatherWork(api, { pages: work.pages, author: DEFINED[work.lang], authorsOf }, html => {
      const { text, pages } = htmlToText(html);
      scans.push(...pages);
      return text;
    });
    const withText = [...grades].filter(([, q]) => q !== 0).map(([p]) => p);
    const used = new Set(scans.map(s => s.page));
    const absent = withText.filter(p => !used.has(p));
    if (absent.length) throw new WorkRejected('scan_pages_not_transcluded', { pages: absent });
    const { text, joined, kept } = resolveLineHyphens(parts.map(p => `${p.title}\n\n${p.text}`).join(RULE));
    manifest.pulled.push({ ...write(`11-multi-language/wikisource/${work.lang}`, work.slug, {
      title: work.title,
      author: 'Swami Vivekananda (1863-1902)',
      source: `${work.lang === 'bn' ? 'Bengali' : 'Hindi'} Wikisource (${work.lang}.wikisource.org), proofread against the scan ${work.index}`,
      source_url: pageUrl(work.lang, work.pages[0]),
      retrieved: TODAY,
      received_format: 'html',
      sha256: sha('sha256', parts.map(p => p.text).join('\n')),
      sha256_of: 'the converted page texts in order; the received HTML carries a render time that changes',
      edition: work.edition,
      date: work.date,
      date_basis: 'title page of the scan',
      license: `Public domain in the USA: published ${work.date}, before 1931; ${TRANSCRIPTION}`,
      license_url: pageUrl(work.lang, work.pages[0]),
      license_tier: 'pd',
      attribution: `${work.lang === 'bn' ? 'Bengali' : 'Hindi'} Wikisource contributors`,
      language: work.lang,
      language_basis: 'declared-by-source',
      script: work.lang === 'bn' ? 'Beng' : 'Deva',
      translation_of: work.translation_of,
      translator: work.translator,
      voice: 'first-person',
      voice_basis: 'his own essays, poems and lectures',
      scan_pages_with_text: withText.length,
      scan_pages_blank: grades.size - withText.length,
      complete: true,
      line_end_hyphens: `${joined} joined because the work writes the word unbroken elsewhere, ${kept} left as printed`,
    }, text), pages: parts.map(p => ({ page: p.title, revid: p.revid })) });
    console.log(`  ${work.slug}: ${parts.length} pages, ${withText.length} scan pages`);
  } catch (e) {
    if (!(e instanceof WorkRejected || e instanceof MarkupUnknown)) throw e;
    console.log(`  ${work.slug}: REJECTED ${e.message} ${JSON.stringify(e.detail ?? {}).slice(0, 300)}`);
    manifest.rejected.push({ language: work.lang, slug: work.slug, reason: e.message, ...e.detail });
  }
}

const GAPS = [
  'en: pages whose verdict in vivekananda-rights.json is "pointer" are not here; see pointers/pointers.json. Not shown to be in print before 1931 is not the same as later.',
  'en: Wikisource does not say which printing its English text follows, and marks only 144 of the 1,370 pages with a quality grade.',
  'en: Volume 1, Raja-Yoga, Concentration: Its Spiritual Uses, aphorism 3 holds a sentence that is not his: "(After all waves have finished. This is nothing to take with concentration)". It is left as the site has it.',
  'en: Volume 9, letter LXIII is an address with no letter on the site. Three headings of volume 7 (Vengeance of History, Religious Harmony, Fallen Women) hold no text; the texts stand as conversations XXXII, XXXIV and XXXV.',
  'en: "reported" marks sections set down by others; within the epistles many letters are translated from Bengali and the site rarely names the translator.',
  'bn: বর্ত্তমান ভারত, note 3 breaks off at "নরপতি চন্দ্র" on the site itself (scan page 19).',
  'bn: পরিব্রাজক, প্রাচ্য ও পাশ্চাত্য, জ্ঞানযোগ, দেববাণী and others have scans on Wikisource but no proofread text. His letters in Bengali (পত্রাবলী) are only page images at archive.org. The পত্রাবলী on Bengali Wikisource is by Subhas Chandra Bose.',
  'bn: the two translations name a publisher and no translator, so the Indian term for them (from publication if anonymous) is stated on that footing only.',
  'hi: the Granthavali has only its second part (lectures 17-33) on Wikisource. The death date of its translator, Jaganmohan Varma, was not found, so its status in India is open.',
];

// ── all ────────────────────────────────────────────────────────────────────

async function main() {
  const before = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { pulled: [], rejected: [] };
  const manifest = {
    source: 'English, Bengali and Hindi Wikisource',
    license: `Public domain in the USA; ${TRANSCRIPTION}`,
    fetched_at: new Date().toISOString(),
    terms_read: [{ url: 'https://en.wikisource.org/wiki/Wikisource:Copyright_policy', date: '2026-12-23', summary: 'Wikisource takes works in the public domain in the USA or freely licensed; text contributed by its users is under CC BY-SA 4.0.' }],
    pulled: before.pulled.filter(r => !LANGS.has(r.language)),
    rejected: before.rejected.filter(r => !LANGS.has(r.language)),
    gaps: GAPS,
    ...(before.english_pages && !LANGS.has('en') ? { english_pages: before.english_pages } : {}),
  };
  if (LANGS.has('en')) await english(manifest);
  for (const w of WORKS) if (LANGS.has(w.lang)) await transcluded(w, manifest);
  fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 1)}\n`);
  console.log(`${manifest.pulled.length} files, ${manifest.rejected.length} rejected`);
}

await main();
