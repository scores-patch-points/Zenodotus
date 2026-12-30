#!/usr/bin/env node
// sync.mjs — THE DICTIONARY AS ONE BINARY PACK, WITH EVERYTHING WIKTIONARY CHANGED SINCE (owner, 2026-12-22). The pages were fetched and checked by fetch-pages.mjs, and read by whoever here reads pages; what that wrote
// is taken as it stands: entries in lines, the language by its name (raw/read/, by raw/read/by.json { reader }). Here the languages get their codes, the newest revision of a page wins, and all is sorted, cut and packed.
// Additions and edits only: a page deleted since stays until the next full copy (owner: less worried about deletions).
// NOTHING HERE READS A PAGE. Where pages were fetched and no part read them (a part put back to an older version), the dictionary that stands goes on standing and it is said; with none yet, it is refused.
//   node sync.mjs            node sync.mjs --adopt 2026-12-01   (a pack already made here)
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { spawnSync } from "node:child_process";
const HERE = import.meta.dirname, DIR = JSON.parse(process.env.INSTANCE_CONFIG_JSON).wiktionary.home, RAW = path.join(DIR, "raw"), READ = path.join(RAW, "read"), BASE = path.join(DIR, "base.json"), lib = (f) => import(new URL(`../scripts/wiktionary/${f}`, import.meta.url).href), { tagOf } = await lib("project.mjs");
const json = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null), iso = (d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`, sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex"), put = (o) => { fs.writeFileSync(BASE + ".tmp", JSON.stringify(o, null, 1)); fs.renameSync(BASE + ".tmp", BASE); };
let base = json(BASE); const adopt = (date, reader) => { const pack = `wiktionary-slim-${date}.pack`; base = { schema: "WiktionaryBase@2", reader, date, through: null, pack, codes: `codes-${date}.json`, sha256: sha(path.join(DIR, pack)) }; put(base); };
if (process.argv[2] === "--adopt") { adopt(process.argv[3], json(path.join(DIR, "page-reader.json"))?.reader ?? 1); process.exit(0); }
const plan = json(path.join(RAW, "plan.json")), by = json(path.join(READ, "by.json")); if (!plan) throw new Error("refused: no pages were fetched (instance/fetch-pages.mjs)"); fs.rmSync(path.join(DIR, "days"), { recursive: true, force: true }); // where the days were kept before 2026-12-30
if (!plan.full && !plan.days.length) { console.log(`nothing newer than ${base.through ?? base.date}`); process.exit(base.through ? 0 : 1); }
if (!by) { if (!base?.through) { console.error("refused: pages were fetched and no part here read them (a part that makes \"page-entries\" is needed)"); process.exit(1); } console.log(`pages were fetched and no part here read them: the dictionary stays as it was made, through ${base.through}`); process.exit(0); }
if (plan.full) { const date = iso(plan.full.date), old = base, pack = path.join(DIR, `wiktionary-slim-${date}.pack`);
  const r = spawnSync("bash", [path.join(HERE, "make-base.sh"), path.join(READ, `full-${plan.full.date}`), date, pack], { stdio: "inherit", env: { ...process.env, ZENODOTUS: path.dirname(HERE) } }); if (r.status !== 0) throw new Error(`make-base.sh: exit ${r.status}`);
  adopt(date, by.reader); if (old && old.pack !== base.pack) for (const f of [old.pack, old.codes]) fs.rmSync(path.join(DIR, f), { force: true }); }
const codes = json(path.join(DIR, base.codes)), through = plan.days.at(-1); if (!through) throw new Error("no day since the full copy is out yet");
const last = new Map(), names = {}; for (const d of plan.days) { const [head, ...rows] = fs.readFileSync(path.join(READ, `${d}.jsonl`), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)); Object.assign(names, head.names); for (const r of rows) if (!(last.get(r.w)?.rev > r.rev)) last.set(r.w, r); }
// a language named only since the checkout gets its code; the same record build-slim.mjs makes: the language by code and suite tag, or a typed gap where no table names it
for (const [n, c] of Object.entries(names)) codes[n] ??= c;
const slim = (s) => { const code = codes[s.n]; return code ? { w: s.w, c: code, tag: tagOf(code).tag, st: tagOf(code).inSuite, n: s.n, p: s.p, s: s.s, ...(s.t ? { t: s.t } : {}), ...(s.rel ? { rel: s.rel } : {}) } : { ...s, c: null, tag: null, st: 0 }; };
// a revision whose text the daily file withholds changes nothing here: the checkout goes on answering for that word
let withheld = 0; for (const [w, r] of last) if (r.e == null) { last.delete(w); withheld++; }
const { Dictionary } = await lib("lookup.mjs"), { fold } = await import("./fold.mjs"), none = path.join(DIR, "none"), dict = new Dictionary({ pack: path.join(DIR, base.pack), learned: none, changed: none, delta: none, cacheChunks: 1 });
const before = base, pack = `wiktionary-slim-${iso(through)}.pack`, made = await fold({ dict, changes: new Map([...last.values()].map((r) => [r.w, r.e.map(slim)])), out: path.join(DIR, pack), through: iso(through) }); dict.close();
// the codes the newly named languages got are kept with it; the old pack goes only when the new one stands. Of two readers that both had a hand in it the older is named, so the newer knows to read it again
fs.writeFileSync(path.join(DIR, `codes-${iso(through)}.json`), JSON.stringify(codes)); base = { schema: "WiktionaryBase@2", reader: Math.min(before.reader ?? 1, by.reader), date: before.date, through: iso(through), pack, codes: `codes-${iso(through)}.json`, sha256: sha(path.join(DIR, pack)), words: made.words, blocks: made.blocks, bytes: made.bytes, changed: last.size, withheld };
fs.writeFileSync(path.join(DIR, "changed.json"), JSON.stringify({ from: before.sha256, to: base.sha256, words: [...last.keys()] })); // what the next step need look at
put(base); for (const f of [before.pack, before.codes]) if (f !== base.pack && f !== base.codes) fs.rmSync(path.join(DIR, f), { force: true }); fs.rmSync(RAW, { recursive: true });
console.log(`one pack through ${base.through}: ${made.words} words, ${(made.bytes / 1e6).toFixed(0)} MB, ${last.size} words changed since ${before.through ?? before.date}`);
