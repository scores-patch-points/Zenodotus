#!/usr/bin/env node
// compare.mjs — the words of the pack whose listing is to be compared with a layer kept over it, written as plain records (wiktionary/compare.jsonl) for whoever keeps that layer.
// All of them when there is no layer to build on; only the changed ones when the layer is of the pack before this one; none when it is of this pack.
import fs from "node:fs"; import path from "node:path"; import { Dictionary } from "../scripts/wiktionary/lookup.mjs";
const W = JSON.parse(process.env.INSTANCE_CONFIG_JSON).wiktionary, D = W.home, read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(D, f), "utf8")); } catch { return null; } };
const base = read("base.json"), was = read("layer.json"), ch = read("changed.json"), to = path.join(D, "compare.jsonl"), layer = fs.existsSync(W.layer);
fs.rmSync(to, { force: true });
if (was?.of === base.sha256 && layer) { console.log("the layer is of this pack: nothing to compare"); process.exit(0); }
const part = Boolean(layer && was && ch && was.of === ch.from && ch.to === base.sha256), none = path.join(D, "none"), d = new Dictionary({ pack: path.join(D, base.pack), learned: none, changed: none, delta: none, cacheChunks: 64 });
function* rows() { if (part) for (const w of [...ch.words].sort()) yield { w, e: d.fromChunk(w) ?? [] }; else for (const c of d.manifest.chunks) for (const l of d.loadChunk(c)) yield JSON.parse(l); }
const out = fs.openSync(`${to}.tmp`, "w"); let n = 0, buf = [JSON.stringify({ of: base.sha256, through: base.through, part })]; const flush = () => { fs.writeSync(out, buf.join("\n") + "\n"); buf = []; };
// of each listing only what tells it apart is written: the language, the part of speech, and which word a sense is a form of
const bare = (x) => ({ c: x.c, p: x.p, s: (x.s ?? []).map((s) => (s.of ? { of: s.of } : {})) });
for (const { w, e } of rows()) { buf.push(JSON.stringify({ w, e: (e ?? []).map(bare) })); n++; if (buf.length > 5000) flush(); }
if (buf.length) flush(); fs.closeSync(out); fs.renameSync(`${to}.tmp`, to); console.log(`${n} words to compare${part ? " (the changed ones)" : ""}`);
