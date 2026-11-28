#!/usr/bin/env node
// fold-corpus.mjs — THE FOLD OVER THE MARKS (rewritten 2026-11-28 onto khora's door): who is mentioned where, for documents already encoded
// (scripts/encode-corpus.mjs). It reads NO document through a reader and holds no fold of its own: for each `text-marks` entry khora's
// the-fold/pharos-fold.mjs writeFoldReferents asks the pharos for the LATEST marks at that address (the kind's declared rule), opens the
// pack against the work's text at its source, and writes one compact `text-referents` entry citing the marks:
//   text-referents  INS·Figure  addr referents:<sha16 of the work's text>  body { blob (Referents@1), referents, mentions, scope, same, fold }  of [the text-marks entry]
// English is folded under khora's CANONICAL_FOLD (round 35: names, he/she by the presence rung, I/we/you, common-noun referents, it/they,
// appositions). Another language is folded with names and its measured pronoun register only: the other kinds are unmeasured there, and
// the summary says so. Every referent id is scoped to its text: the same name in two documents is NOT the same referent here; sameness
// across documents is a corpus-level judgement, written as its own entry by whoever judges it (the night nominates, penelope declares).
// Re-runnable whenever the fold improves: the encoding is not redone; an unchanged fold writes nothing.
//
//   node scripts/fold-corpus.mjs <marks dir>...
//   env: KHORA_HOME (../khora), PHAROS_HOME (../pharos), KHORA_PRIORS_DIR
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..");
const dirs = process.argv.slice(2).filter((a) => !a.startsWith("--")).map((d) => path.resolve(d));
if (!dirs.length) { console.error("usage: fold-corpus.mjs <marks dir>..."); process.exit(2); }
const KHORA = process.env.KHORA_HOME ? path.resolve(process.env.KHORA_HOME) : path.join(ROOT, "..", "khora"), PHAROS = process.env.PHAROS_HOME ? path.resolve(process.env.PHAROS_HOME) : path.join(ROOT, "..", "pharos");
process.env.PHAROS_HOME = PHAROS; process.env.PHAROS_FORMAT ??= "phb";
const { writeFoldReferents, CANONICAL_FOLD } = await import(path.join(KHORA, "native/the-fold/pharos-fold.mjs")); const P = await import(path.join(PHAROS, "lib", "pharos.mjs")); const { bodyOf } = await import("./encode-corpus.mjs");
const paths = new Map(fs.readFileSync(path.join(ROOT, "..", "zenodotus-pharos", "ingest-checkpoint.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => { const d = JSON.parse(l); return [d.sha256, d.path]; }));
const textOf = (sha, marks) => { const rel = paths.get(String(marks.body.source).slice(4)); return rel && fs.existsSync(path.join(ROOT, rel)) ? bodyOf(fs.readFileSync(path.join(ROOT, rel), "utf8")).body : null; };
const t0 = Date.now(), st = { texts: 0, written: 0, reused: 0, gaps: {}, byFold: { canonical_eng: 0, names_and_register_only: 0 } };
for (const dir of dirs) {
  const h = P.open("marks", { dir, writer: "zenodotus-fold" }), eng = [], other = [];
  for (const e of P.fold(h, { kind: "text-marks" }).entries ?? []) (e.body.language === "eng" ? eng : other).push(e.addr.slice("marks:".length));
  for (const [only, kinds, tag] of [[[...new Set(eng)], CANONICAL_FOLD.kinds, "canonical_eng"], [[...new Set(other)], null, "names_and_register_only"]]) {
    if (!only.length) continue;
    const r = await writeFoldReferents({ log: "marks", dir, writer: "zenodotus-fold", only, kinds, textOf, compact: true }); if (r.gap) { st.gaps[r.gap] = (st.gaps[r.gap] ?? 0) + only.length; continue; }
    st.texts += r.texts; st.written += r.written; st.reused += r.reused; st.byFold[tag] += r.written + r.reused; for (const g of r.gaps) st.gaps[g.gap] = (st.gaps[g.gap] ?? 0) + 1;
  }
}
const summary = { schema: "CorpusFoldRun@2", door: `khora the-fold/pharos-fold.mjs writeFoldReferents (CANONICAL_FOLD round ${CANONICAL_FOLD.round} for eng)`, marks: dirs.map((d) => path.basename(d)), ...st, pharos_bytes: dirs.reduce((n, d) => n + fs.readdirSync(d).filter((f) => f.endsWith(".phb") || f.startsWith("blob") ).reduce((m, f) => m + (fs.statSync(path.join(d, f)).isFile() ? fs.statSync(path.join(d, f)).size : 0), 0), 0), seconds: Math.round((Date.now() - t0) / 1000) };
fs.writeFileSync(path.join(dirs[0], "fold-summary.json"), JSON.stringify(summary, null, 1)); console.log(JSON.stringify(summary));
