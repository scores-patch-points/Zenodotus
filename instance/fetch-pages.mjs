#!/usr/bin/env node
// fetch-pages.mjs — WIKTIONARY'S PAGES, FETCHED AND CHECKED, NOT READ (owner, 2026-12-30: reading a page is reading language, and is not the library's). What is wanted: every day changed since the dated checkout,
// and before that the newest full copy where there is no checkout, where Wikimedia no longer keeps the days after it, or where an older reader made it (a mend of the reader would else reach only pages edited since).
//   out  <wiktionary.home>/raw/plan.json   { full: { date, files } | null, days: [YYYYMMDD], waiting: [...] }, written last; the files beside it: full-<date>/, days/<day>.xml.bz2, each as its published sum says
// Which reader there is, is on page-reader.json if a part here says so. A day that is not there is NAMED and nothing is folded over the hole; what was fetched is kept for the next time.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { holes } from "./holes.mjs"; import { serves } from "./published.mjs";
const HERE = import.meta.dirname, D = JSON.parse(process.env.INSTANCE_CONFIG_JSON).wiktionary.home, RAW = path.join(D, "raw"), DAYS = path.join(RAW, "days"), UA = { "user-agent": "wiktionary-sync/0.1" }, SITE = "https://dumps.wikimedia.org", INCR = `${SITE}/other/incr/enwiktionary`;
const json = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null), plain = (d) => d.replaceAll("-", ""), iso = (d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(u, as = "text", tries = 5) { for (let i = 1; ; i++) { const r = await fetch(u, { headers: UA }).catch((e) => ({ ok: false, status: String(e.cause?.code ?? e.message) })); if (r.ok) return as === "raw" ? r : r[as](); if (r.status === 404) return null; if (i >= tries) throw new Error(`${u}: ${r.status}`); await sleep(2000 * i); } }
const sumOf = async (p, how) => { const h = crypto.createHash(how); for await (const c of fs.createReadStream(p)) h.update(c); return h.digest("hex"); };
/** a file as its published sum says, taken again where the line broke off in the middle of it; one that is here already is not fetched */
async function take(url, to, how, want, tries = 4) { if (fs.existsSync(to) && (await sumOf(to, how)) === want) return;
  for (let i = 1; ; i++) try { const r = await get(url, "raw"); if (!r) throw new Error("it is not there"); const o = fs.createWriteStream(to + ".part"); for await (const c of r.body) if (!o.write(c)) await new Promise((k) => o.once("drain", k)); await new Promise((k) => o.end(k)); const got = await sumOf(to + ".part", how); if (got !== want) throw new Error(`sum ${got}, published ${want}`); fs.renameSync(to + ".part", to); return; }
  catch (e) { fs.rmSync(to + ".part", { force: true }); if (i >= tries) throw new Error(`${path.basename(to)}: ${e.message}`); await sleep(3000 * i); } }
/** two at a time: what Wikimedia asks of anyone taking its files */
const two = (list, each) => { const queue = [...list]; return Promise.all([0, 1].map(async () => { for (let x; (x = queue.shift()); ) await each(x); })); };
fs.mkdirSync(DAYS, { recursive: true }); for (const f of ["plan.json", "read/by.json"]) fs.rmSync(path.join(RAW, f), { force: true }); // what was read before says nothing of what is fetched now
let base = json(path.join(D, "base.json")); const reader = json(path.join(D, "page-reader.json"))?.reader ?? null, lags = () => !!base && reader !== null && (base.reader ?? 1) < reader;
const listed = [...(await get(`${INCR}/`)).matchAll(/href="(\d{8})\/"/g)].map((m) => m[1]).sort(); // regex-ok: the site's own list of days
// the dated pack this library publishes, where a machine has none, or one it would have to make again: the days since are folded in here, as for any other
const m = json(path.join(HERE, "../11-multi-language/wiktionary/manifest.json"));
if ((!base || lags() || listed[0] > plain(base.through ?? base.date)) && serves(m, { base, reader, first: listed[0] })) { console.log(`taking the dictionary published for ${m.base.through}: ${(m.bytes / 1e6).toFixed(0)} MB`); const old = base;
  await take(m.url, path.join(D, m.base.pack), "sha256", m.base.sha256); await take(m.codes.url, path.join(D, m.base.codes), "sha256", m.codes.sha256); base = m.base;
  const layer = JSON.parse(process.env.INSTANCE_CONFIG_JSON).wiktionary.layer; if (m.layer && layer) { await take(m.layer.url, layer, "sha256", m.layer.sha256); fs.writeFileSync(path.join(D, "layer.json"), JSON.stringify(m.layer.record)); } // made from this pack for the one store there is; whoever keeps the layer checks both
  const f = path.join(D, "base.json"); fs.writeFileSync(f + ".tmp", JSON.stringify(base, null, 1)); fs.renameSync(f + ".tmp", f); if (old) for (const n of [old.pack, old.codes]) if (n !== base.pack && n !== base.codes) fs.rmSync(path.join(D, n), { force: true }); }
const older = lags();
let start = !base ? null : base.through ? new Date(Date.parse(base.through) + 864e5).toISOString().slice(0, 10) : base.date, full = null; // a fresh full copy begins with its own day, a folded one with the day after
if (!base || older || listed[0] > plain(start)) {
  console.log(older ? `the checkout was read by reader ${base.reader ?? 1}, this is reader ${reader}: the full copy is taken to be read again` : base ? `the checkout of ${base.through ?? base.date} is older than the daily files (from ${iso(listed[0])})` : "no checkout yet");
  let files; for (const d of [...(await get(`${SITE}/enwiktionary/`)).matchAll(/href="(\d{8})\/"/g)].map((m) => m[1]).sort().reverse()) { const j = JSON.parse((await get(`${SITE}/enwiktionary/${d}/dumpstatus.json`)) ?? "{}").jobs?.articlesdump; if (j?.status === "done") { full = { date: d }; files = Object.entries(j.files); break; } } // regex-ok: the site's own list of copies
  if (!full || full.date < listed[0]) throw new Error(`no finished full copy reaches the daily files (they begin ${listed[0]})`);
  const to = path.join(RAW, `full-${full.date}`); fs.mkdirSync(to, { recursive: true }); console.log(`taking the full copy of ${iso(full.date)}: ${files.length} files, ${(files.reduce((n, [, f]) => n + f.size, 0) / 1e9).toFixed(1)} GB`);
  await two(files, ([name, f]) => take(SITE + f.url, path.join(to, path.basename(name)), "sha1", f.sha1)); full.files = files.map(([name]) => path.basename(name)).sort(); start = iso(full.date);
}
for (const f of fs.readdirSync(RAW)) if (f.startsWith("full-") && f !== `full-${full?.date}`) fs.rmSync(path.join(RAW, f), { recursive: true });
const today = plain(new Date().toISOString().slice(0, 10)), days = []; for (let t = Date.parse(start + "T00:00:00Z"); ; t += 864e5) { const d = plain(new Date(t).toISOString().slice(0, 10)); if (d > today) break; days.push(d); }
const at = (d) => path.join(DAYS, `${d}.xml.bz2`), ready = [], failed = {}; for (const f of fs.readdirSync(DAYS)) if (f.slice(0, 8) < plain(start) || f.endsWith(".part")) fs.rmSync(path.join(DAYS, f)); // already in the pack
for (const d of days) if (fs.existsSync(at(d)) || (listed.includes(d) && ((await get(`${INCR}/${d}/status.txt`)) ?? "").includes("done:all"))) ready.push(d);
console.log(`${days.length} days from ${start}: ${ready.length} published`);
await two(ready, async (d) => { const name = `enwiktionary-${d}-pages-meta-hist-incr.xml.bz2`; try { const want = (await get(`${INCR}/${d}/enwiktionary-${d}-md5sums.txt`))?.split("\n").find((l) => l.includes(name))?.split(/\s+/)[0]; if (!want) throw new Error("no published sum"); await take(`${INCR}/${d}/${name}`, at(d), "md5", want); } catch (e) { failed[d] = String(e.message); } }); // regex-ok: the columns of the sums
const have = (d) => fs.existsSync(at(d)) && !failed[d], missing = holes(days, have, failed); if (missing.length) { console.error(`refused: ${missing.map(iso).join(", ")} could not be fetched; nothing is folded over a hole`, failed); process.exit(1); }
const f = path.join(RAW, "plan.json"); fs.writeFileSync(f + ".tmp", JSON.stringify({ full, days: days.filter(have), waiting: days.filter((d) => !have(d)) }, null, 1)); fs.renameSync(f + ".tmp", f);
