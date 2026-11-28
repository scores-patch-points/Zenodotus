#!/usr/bin/env node
// encode-corpus.mjs — THE DAY AS ENCODING (2026-11-28). A document is passed ONCE through its language's codec (khora
// the-fold/pharos-reading.mjs readingRows: the one sentence cut, the tokenizer prior, the UD parser prior) and the pharos keeps the
// MARKS: every row's labels, head and address, packed (khora the-fold/reading-pack.mjs), as a blob. Not the text: a form is what the
// document holds at the mark's address. Nothing is decided here: no cast, no mention search, no pronoun binding, no identity. Those are
// folds over the marks (scripts/fold-corpus.mjs; janus lists candidates; penelope commits), run later, as often as the judges improve,
// without reading a document again.
//
//   text-marks  INS·Figure  addr marks:doc:<sha256>  body { source, language, parser, rows, sentences, extent: [from, to), blob, bytes }
//               `extent` is the work's characters inside the file's text (after the header, inside the Gutenberg markers); the marks'
//               addresses count UTF-16 units into that extent with \r dropped. `blob` is the pack's sha256 in this pharos.
//
// ANY language whose codec is filed (not only English): the document's own label -> khora's stemOf -> that stem's parser prior. No label,
// no stem, or no parser prior is a typed gap, counted, never another language's codec. This is NOT the canonical read and does not claim
// to be: the gate's read act is not written; the entry's basis says what ran. WHOLE DOCUMENTS ONLY. Resumable, sharded, bounded.
//
//   node scripts/encode-corpus.mjs --shard 0/4 [--only <collection>] [--stride N] [--budget-sec S] [--max-bytes B] [--dir <out>]
//   env: KHORA_HOME (../khora), PHAROS_HOME (../pharos), KHORA_PRIORS_DIR (the priors: janus/priors)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..");
const arg = (k, d = null) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const [SI, SN] = arg("--shard", "0/1").split("/").map(Number);
const BUDGET = Number(arg("--budget-sec", 0)) || Infinity, MAX_BYTES = Number(arg("--max-bytes", 0)) || Infinity, STRIDE = Number(arg("--stride", 1)), LIMIT = Number(arg("--limit", 0)) || Infinity, ONLY = arg("--only");
const OUT = path.resolve(arg("--dir", path.join(ROOT, "..", "zenodotus-pharos", `marks-${SI}of${SN}`))); fs.mkdirSync(OUT, { recursive: true });
const KHORA = process.env.KHORA_HOME ? path.resolve(process.env.KHORA_HOME) : path.join(ROOT, "..", "khora");
const PHAROS = process.env.PHAROS_HOME ? path.resolve(process.env.PHAROS_HOME) : path.join(ROOT, "..", "pharos");
const { grammarFor, readingRows } = await import(path.join(KHORA, "native/the-fold/pharos-reading.mjs"));
const { packRows, PACK_SCHEMA } = await import(path.join(KHORA, "native/the-fold/reading-pack.mjs"));
const { stemOf } = await import(path.join(KHORA, "native/the-fold/language-grammar.js"));
const { open, weave, putBlob } = await import(path.join(PHAROS, "lib", "pharos.mjs"));
export const header = (text) => {   // a leading `---` block of `key: value` lines, read by line (a file format)
  const claims = {}; if (!text.startsWith("---\n")) return { claims, bodyStart: 0 };
  let pos = 4;
  while (pos < text.length) { const nl = text.indexOf("\n", pos); const line = nl < 0 ? text.slice(pos) : text.slice(pos, nl); pos = nl < 0 ? text.length : nl + 1; if (line === "---") return { claims, bodyStart: pos }; const c = line.indexOf(":"); if (c > 0) claims[line.slice(0, c).trim()] = line.slice(c + 1).trim(); }
  return { claims: {}, bodyStart: 0 };
};
export const workExtent = (text, from) => {   // the work inside a Project Gutenberg file (format markers, not language)
  const s = text.indexOf("*** START OF", from), e = text.indexOf("*** END OF", from); let a = from, b = text.length;
  if (s >= 0) { const nl = text.indexOf("\n", s); a = nl < 0 ? from : nl + 1; } if (e >= 0 && e > a) b = e; return [a, b];
};
export const bodyOf = (text) => { const h = header(text), [a, b] = workExtent(text, h.bodyStart); return { claims: h.claims, extent: [a, b], body: text.slice(a, b).split("\r").join("") }; };

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const all = fs.readFileSync(path.join(ROOT, "..", "zenodotus-pharos", "ingest-checkpoint.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  all.sort((a, b) => (a.sha256 < b.sha256 ? -1 : 1));   // a stable, content-addressed order: shards and strides are reproducible
  const mine = all.filter((d) => !ONLY || d.path.startsWith(ONLY)).filter((_, i) => i % STRIDE === 0).filter((_, i) => i % SN === SI);
  const done = new Set(), dcp = path.join(OUT, "encode-checkpoint.jsonl"); if (fs.existsSync(dcp)) for (const l of fs.readFileSync(dcp, "utf8").split("\n")) if (l) done.add(JSON.parse(l).sha256);
  const h = open("marks", { dir: OUT, writer: "zenodotus-marks", format: "phb" });
  weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:text-marks", body: { name: "text-marks", cell: "INS·Figure", why: "the codec's rows for a document, packed with their addresses and without the text: nominations by the UD parser prior, not definitions" } });
  const t0 = Date.now(), st = { documents: 0, chars: 0, rows: 0, packBytes: 0, encodeMs: 0, byLanguage: {}, gaps: { no_label: 0, no_stem: 0, no_parser_prior: {}, too_large: 0 }, failed: [] };
  for (const d of mine) {
    if ((Date.now() - t0) / 1000 > BUDGET || st.documents >= LIMIT) break;
    if (done.has(d.sha256)) continue;
    const file = path.join(ROOT, d.path); if (fs.statSync(file).size > MAX_BYTES) { st.gaps.too_large++; continue; }
    const text = fs.readFileSync(file, "utf8"), { claims, extent, body } = bodyOf(text);
    if (!claims.language) { st.gaps.no_label++; continue; }
    const stem = stemOf(claims.language); if (!stem) { st.gaps.no_stem++; continue; }
    const g = await grammarFor(stem); if (g.gap) { st.gaps.no_parser_prior[stem] = (st.gaps.no_parser_prior[stem] ?? 0) + 1; continue; }
    try {
      const m0 = performance.now(), rows = readingRows(g, body), pack = packRows(rows), ms = performance.now() - m0;
      const sentences = rows.length ? rows.at(-1).s + 1 : 0, blob = putBlob(h, pack), docAddr = `doc:${d.sha256}`;
      weave(h, { cell: "INS·Figure", kind: "text-marks", addr: `marks:${docAddr}`, body: { source: docAddr, language: stem, parser: g.prior, rows: rows.length, sentences, unaddressed: rows.filter((r) => r.at == null).length, extent, blob, bytes: pack.length, pack: PACK_SCHEMA },
        basis: { door: "khora native/the-fold/pharos-reading.mjs#readingRows (the encoding only: no cast, no binding, no gate act)", nominated: g.prior, tokenizer: g.tokenizer ? "prior" : "none (whitespace and punctuation)", note: "labels and the sentence index are nominations by the UD parser prior, not definitions" } });
      st.documents++; st.chars += body.length; st.rows += rows.length; st.packBytes += pack.length; st.encodeMs += ms; const L = (st.byLanguage[stem] ??= { documents: 0, chars: 0 }); L.documents++; L.chars += body.length;
      fs.appendFileSync(dcp, JSON.stringify({ sha256: d.sha256, path: d.path, language: stem, chars: body.length, rows: rows.length, bytes: pack.length, ms: Math.round(ms) }) + "\n");
    } catch (e) { st.failed.push({ path: d.path, why: String(e.message).split("\n")[0].slice(0, 160) }); }
    if (st.documents % 20 === 0) process.stdout.write(`\r  shard ${SI}: ${st.documents} docs, ${(st.chars / 1e6).toFixed(1)}M chars, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  const bytes = fs.readdirSync(OUT).reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0);
  const summary = { schema: "CorpusEncodeRun@1", shard: `${SI}/${SN}`, door: "khora pharos-reading.mjs readingRows + reading-pack.mjs packRows", dials: { only: ONLY, stride: STRIDE, max_bytes: MAX_BYTES === Infinity ? null : MAX_BYTES, budget_sec: BUDGET === Infinity ? null : BUDGET }, assigned: mine.length, ...st, failed_count: st.failed.length,
    chars_per_ms: st.encodeMs ? +(st.chars / st.encodeMs).toFixed(1) : null, pack_bytes_per_row: st.rows ? +(st.packBytes / st.rows).toFixed(2) : null, pack_share_of_text: st.chars ? +(st.packBytes / st.chars).toFixed(4) : null, pharos_bytes: bytes, seconds: Math.round((Date.now() - t0) / 1000) };
  fs.writeFileSync(path.join(OUT, "encode-summary.json"), JSON.stringify(summary, null, 1));
  console.log(`\n${JSON.stringify({ ...summary, failed: undefined })}`);
}
