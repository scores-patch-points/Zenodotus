#!/usr/bin/env node
// fold-corpus.mjs — THE FOLD OVER THE MARKS (2026-11-28): who is named where, for documents already encoded (scripts/encode-corpus.mjs).
// It reads NO document through a reader: for each `text-marks` entry it takes the pack from the pharos, opens the document's bytes only AT
// the marks' addresses (a name's lemma is the form standing there), and folds the named beings from the rows (khora
// the-fold/fold-coref.mjs beingsFromRows). What it writes is the same activation index the day wrote, so the night and recall read it
// unchanged, with the marks it rests on cited:
//   activation  CON·Figure  addr activation:doc:<sha256>  body { source, beings: [[ref, [[byteStart, byteLength]...]]...] }  of [the text-marks entry]
// A being's ref is ref:name:<sha256[0:16] of its lemmas>: the same name in two documents has the same ref without a spelling being compared
// here or kept. A name that fits two beings in its document is held open as its own being and counted; identity is penelope's to declare.
// Pronouns and descriptions are NOT bound here: that is done for the passages a question touches (janus organs/binding-evidence.mjs lists
// every candidate, penelope organs/anaphor-commit.mjs commits or holds), because janus's listing is not yet linear in a document's length.
// Re-runnable whenever the fold improves: the encoding is not redone. A new fold writes a new entry after the old one; the later is live.
//
// The fold is appended to the SAME log as the marks it cites (its own writer file, zenodotus-fold.phb, in each marks directory): an entry's
// `of` names entries of its own log.
//
//   node scripts/fold-corpus.mjs <marks dir>... [--limit N]
//   env: KHORA_HOME (../khora), PHAROS_HOME (../pharos)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..");
const args = process.argv.slice(2), flag = (k, d = null) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dirs = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--"))).map((d) => path.resolve(d)); const LIMIT = Number(flag("--limit", 0)) || Infinity;
if (!dirs.length) { console.error("usage: fold-corpus.mjs <marks dir>... [--limit N]"); process.exit(2); }
const KHORA = process.env.KHORA_HOME ? path.resolve(process.env.KHORA_HOME) : path.join(ROOT, "..", "khora"), PHAROS = process.env.PHAROS_HOME ? path.resolve(process.env.PHAROS_HOME) : path.join(ROOT, "..", "pharos");
const { unpackRows } = await import(path.join(KHORA, "native/the-fold/reading-pack.mjs")); const { beingsFromRows } = await import(path.join(KHORA, "native/the-fold/fold-coref.mjs"));
const P = await import(path.join(PHAROS, "lib", "pharos.mjs")); const { bodyOf } = await import("./encode-corpus.mjs");
const paths = new Map(fs.readFileSync(path.join(ROOT, "..", "zenodotus-pharos", "ingest-checkpoint.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => { const d = JSON.parse(l); return [d.sha256, d.path]; }));
const t0 = Date.now(), st = { documents: 0, rows: 0, beings: 0, mentions: 0, ambiguous: 0, unaddressed: 0, foldMs: 0, gaps: { source_missing: 0, blob_missing: 0 } };
for (const dir of dirs) {
  const h = P.open("marks", { dir, writer: "zenodotus-marks", format: "phb" }), out = P.open("marks", { dir, writer: "zenodotus-fold", format: "phb" });
  P.weave(out, { cell: "DEF·Figure", kind: "kind", addr: "kind:activation", body: { name: "activation", cell: "CON·Figure" } });
  for (const e of P.fold(h, { kind: "text-marks" }).entries ?? []) {
    if (st.documents >= LIMIT) break;
    const sha = String(e.body.source).slice(4), rel = paths.get(sha); if (!rel || !fs.existsSync(path.join(ROOT, rel))) { st.gaps.source_missing++; continue; }
    const pack = P.getBlob(h, e.body.blob); if (!pack) { st.gaps.blob_missing++; continue; }
    const text = fs.readFileSync(path.join(ROOT, rel), "utf8"), { extent, body } = bodyOf(text);
    const m0 = performance.now(), B = beingsFromRows(unpackRows(pack, body)); st.foldMs += performance.now() - m0;
    // character offsets in the body (\r dropped) -> byte offsets in the file: one walk over the file's own text, counting, comparing nothing
    const raw = text.slice(extent[0], extent[1]), byteAt = new Uint32Array(body.length + 1); let acc = Buffer.byteLength(text.slice(0, extent[0])), k = 0;
    for (let i = 0; i < raw.length; i++) { const c = raw.charCodeAt(i), n = c < 0x80 ? 1 : c < 0x800 ? 2 : (c >= 0xd800 && c <= 0xdbff) ? 4 : (c >= 0xdc00 && c <= 0xdfff) ? 0 : 3; if (c !== 13) byteAt[k++] = acc; acc += n; } byteAt[k] = acc;
    const idx = B.beings.map((b) => [b.ref, b.spans.map(([a, z]) => [byteAt[a], byteAt[z] - byteAt[a]])]);
    P.weave(out, { cell: "CON·Figure", kind: "activation", addr: `activation:${e.body.source}`, body: { source: e.body.source, beings: idx }, of: [e.id], basis: { fold: "khora native/the-fold/fold-coref.mjs#beingsFromRows over the text-marks entry cited", parser: e.body.parser, names_held_open: B.counts.ambiguous, pronouns: "not bound here (on ask: janus candidates, penelope commits)" } });
    st.documents++; st.rows += e.body.rows; st.beings += B.counts.beings; st.mentions += B.counts.mentions; st.ambiguous += B.counts.ambiguous; st.unaddressed += B.counts.unaddressed;
  }
}
const summary = { schema: "CorpusFoldRun@1", marks: dirs.map((d) => path.basename(d)), ...st, rows_per_ms: st.foldMs ? Math.round(st.rows / st.foldMs) : null, fold_bytes: dirs.reduce((n, d) => n + (fs.existsSync(path.join(d, "zenodotus-fold.phb")) ? fs.statSync(path.join(d, "zenodotus-fold.phb")).size : 0), 0), seconds: Math.round((Date.now() - t0) / 1000) };
fs.writeFileSync(path.join(dirs[0], "fold-summary.json"), JSON.stringify(summary, null, 1)); console.log(JSON.stringify(summary));
