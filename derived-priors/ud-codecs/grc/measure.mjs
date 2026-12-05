#!/usr/bin/env node
// measure.mjs — score every registered Greek codec on held-out Greek, and surf between them by surprise minimisation; every act is written to pharos.
// The owner, 2026-11-30: "attic greek is not 'one thing', we need to surf to our codecs by surprise minimization".
// SURFING: a passage is read by the codec LEAST SURPRISED by it: bits per character of the passage's words under a character model of the text
// that codec learned from (Witten-Bell backoff, so there is no smoothing number to choose). No gold is used to choose.
// THE BAR, written before any run: the surfed reading beats "always the combined codec" on subject/object right, pooled over every test sentence,
// with a 95% range (2000 resamples of sentences) wholly above zero. Beside it: the best choice per sentence (uses gold: a ceiling), a random
// choice (a floor) and every codec alone. Surfing is wired in only if the bar is met.
//   node derived-priors/ud-codecs/grc/measure.mjs --data=<dir build.mjs filled> --cache=<codec cache>
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { openCodecPharos, ROOT } from "../pharos.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), SELF = fileURLToPath(import.meta.url);
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const DATA = path.resolve(arg("data", "")), CACHE = path.resolve(arg("cache", process.env.FOLD_UD_CODECS || path.join(os.homedir(), ".fold", "ud-codecs")));
if (!arg("data", null)) { console.error("--data=<the folder build.mjs filled> is required"); process.exit(2); }
const DOOR = "derived-priors/ud-codecs/grc/measure.mjs";
const { parseConllu } = await import(path.join(ROOT, "native", "kernel", "eot-rich.js"));
const SOURCES = JSON.parse(fs.readFileSync(path.join(HERE, "..", "codec-sources.json"), "utf8")).sources.filter((s) => s.language === "grc");
const parserFile = (s) => { const dir = s.grammar.cacheDir ? path.join(CACHE, s.grammar.cacheDir) : CACHE; const f = fs.readdirSync(dir).find((x) => x.startsWith("ud-parser-grc-") && x.endsWith(".json.gz")); if (!f) throw new Error(`${s.id}: no parser in ${dir}: build it with build.mjs`); return path.join(dir, f); };
const read = (f) => parseConllu(fs.readFileSync(f, "utf8")).filter((s) => s.tokens.length && s.tokens.every((t) => t.head !== null));
function wordsOnly(s) { const T = s.tokens, isP = (t) => t.upos === "PUNCT"; const up = (h) => { while (h > 0 && isP(T[h - 1])) h = T[h - 1].head; return h; }; const keep = T.map((t, i) => ({ t, old: i + 1 })).filter((x) => !isP(x.t)), neu = new Map(keep.map((x, i) => [x.old, i + 1])); return { tokens: keep.map((x) => { const h = up(x.t.head); return { ...x.t, head: h === 0 ? 0 : neu.get(h) }; }) }; }
const UD = (c, s) => path.join(DATA, "ud", c === "proiel" ? "UD_Ancient_Greek-PROIEL" : "UD_Ancient_Greek-Perseus", `grc_${c}-ud-${s}.conllu`);
const TESTS = () => ({
  "Euthyphro (converted; used for error analysis)": read(path.join(DATA, "converted", "euthyphro-test.conllu")).map(wordsOnly),
  "UD Perseus dev (reused)": read(UD("perseus", "dev")).map(wordsOnly), "UD Perseus test": read(UD("perseus", "test")).map(wordsOnly),
  "UD PROIEL dev, first 1000 (reused)": read(UD("proiel", "dev")).slice(0, 1000), "UD PROIEL test": read(UD("proiel", "test")),
});
const WORK = path.join(DATA, "measure"); fs.mkdirSync(WORK, { recursive: true });

if (arg("parse", null)) {   // one codec per process, so only one model is in memory at a time
  const s = SOURCES.find((x) => x.id === arg("parse", null));
  const { loadModel, analyse } = await import(path.join(ROOT, "native", "adapters", "text", "ud-parser.js"));
  const model = loadModel(JSON.parse(zlib.gunzipSync(fs.readFileSync(parserFile(s))).toString("utf8")), { lex: null });
  const out = {};
  for (const [set, sents] of Object.entries(TESTS())) out[set] = sents.map((x) => { const rows = analyse(model, x.tokens.map((t) => t.form)); const r = { n: 0, las: 0, core: 0, cr: 0 }; x.tokens.forEach((g, k) => { const y = rows[k]; if (g.upos === "PUNCT") return; r.n++; if (y.head === g.head && y.deprel === g.deprel) r.las++; if (/^(nsubj|obj|iobj|csubj)/.test(g.deprel)) { r.core++; if (y.head === g.head && y.deprel.split(":")[0] === g.deprel.split(":")[0]) r.cr++; } /* regex-ok: UD relation labels, a file format */ }); return r; });
  fs.writeFileSync(path.join(WORK, `${s.id}.json`), JSON.stringify(out));
  process.exit(0);
}

const PHAROS = await openCodecPharos();
const pc = (a, b) => (b ? +(100 * a / b).toFixed(2) : null);
const res = {};
for (const s of SOURCES) {
  const r = spawnSync(process.execPath, ["--max-old-space-size=4096", SELF, `--data=${DATA}`, `--cache=${CACHE}`, `--parse=${s.id}`], { stdio: "inherit" });
  if (r.status !== 0) process.exit(1);
  res[s.id] = JSON.parse(fs.readFileSync(path.join(WORK, `${s.id}.json`), "utf8"));
  const scores = Object.fromEntries(Object.entries(res[s.id]).map(([set, L]) => { const t = L.reduce((a, x) => ({ n: a.n + x.n, las: a.las + x.las, core: a.core + x.core, cr: a.cr + x.cr }), { n: 0, las: 0, core: 0, cr: 0 }); return [set, { sentences: L.length, words: t.n, headAndLabel: pc(t.las, t.n), subjectObject: pc(t.cr, t.core), subjectObjectN: t.core }]; }));
  console.log(s.id, JSON.stringify(scores));
  PHAROS.act({ door: DOOR, addr: `codec:grc:score:${s.id}`, body: { codec: parserFile(s).split("/").pop(), input: "words only", scores }, capacities: ["parse", "held-out-score"] });
}
// ---- surfing
const charModel = (files, order) => {
  const next = new Map(), alpha = new Set(), norm = (w) => w.normalize("NFC").toLowerCase();
  for (const f of files) for (const s of read(path.join(DATA, f))) for (const t of s.tokens) { if (t.upos === "PUNCT") continue; const w = "^".repeat(order - 1) + norm(t.form) + "$"; for (let i = order - 1; i < w.length; i++) { alpha.add(w[i]); for (let k = 0; k < order; k++) { const h = w.slice(i - k, i); let m = next.get(h); if (!m) next.set(h, (m = { n: 0, c: new Map() })); m.n++; m.c.set(w[i], (m.c.get(w[i]) ?? 0) + 1); } } }
  const V = alpha.size + 1;
  return (words) => { let bits = 0, chars = 0; for (const t of words) { const w = "^".repeat(order - 1) + norm(t) + "$"; for (let i = order - 1; i < w.length; i++) { let p = 1 / V; for (let k = 0; k < order; k++) { const m = next.get(w.slice(i - k, i)); if (!m) break; p = ((m.c.get(w[i]) ?? 0) + m.c.size * p) / (m.n + m.c.size); } bits -= Math.log2(p); chars++; } } return { bits, chars }; };
};
const ids = SOURCES.map((s) => s.id), tests = TESTS(), report = {};
const rng = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const BASE = "grc-combined";
for (const order of [3, 5]) {
  const lm = Object.fromEntries(SOURCES.map((s) => [s.id, charModel(s.trainingFiles, order)]));
  const sur = Object.fromEntries(Object.entries(tests).map(([set, S]) => [set, S.map((s) => Object.fromEntries(ids.map((n) => [n, lm[n](s.tokens.filter((t) => t.upos !== "PUNCT").map((t) => t.form))])))]));
  for (const span of [1, 20, Infinity]) {
    const rows = [], r = rng(20261130);
    for (const [set, S] of Object.entries(sur)) S.forEach((_, i) => { const a = span === Infinity ? 0 : Math.floor(i / span) * span, b = span === Infinity ? S.length : Math.min(S.length, a + span); let best = null; for (const n of ids) { let bits = 0, ch = 0; for (let j = a; j < b; j++) { bits += S[j][n].bits; ch += S[j][n].chars; } const v = bits / Math.max(1, ch); if (!best || v < best.v) best = { n, v }; } const per = Object.fromEntries(ids.map((n) => [n, res[n][set][i]])); rows.push({ set, pick: best.n, surfed: per[best.n], base: per[BASE], oracle: ids.map((n) => per[n]).sort((x, y) => y.cr - x.cr || y.las - x.las)[0], random: per[ids[Math.floor(r() * ids.length)]] }); });
    const score = (k) => pc(rows.reduce((a, x) => a + x[k].cr, 0), rows.reduce((a, x) => a + x[k].core, 0));
    const q = rng(7), diffs = []; for (let d = 0; d < 2000; d++) { let c = 0, a = 0, b = 0; for (let i = 0; i < rows.length; i++) { const x = rows[Math.floor(q() * rows.length)]; c += x.base.core; a += x.surfed.cr; b += x.base.cr; } diffs.push(100 * (a - b) / c); } diffs.sort((a, b) => a - b);
    const chosen = Object.fromEntries(Object.keys(tests).map((set) => { const n = {}; for (const x of rows.filter((y) => y.set === set)) n[x.pick] = (n[x.pick] ?? 0) + 1; return [set, n]; }));
    const out = { surfed: score("surfed"), alwaysCombined: score("base"), bestPossiblePerSentence: score("oracle"), random: score("random"), surfedMinusCombined95: [+diffs[50].toFixed(2), +diffs[1949].toFixed(2)], barMet: diffs[50] > 0, chosen };
    report[`order${order}_over_${span === Infinity ? "file" : span + "sentences"}`] = out; console.log(`order ${order}, choice over ${span === Infinity ? "a whole file" : span + " sentence(s)"}`, JSON.stringify(out));
  }
}
fs.writeFileSync(path.join(WORK, "surf.json"), JSON.stringify({ stamp: new Date().toISOString(), report }, null, 1));
PHAROS.act({ door: DOOR, addr: "codec:grc:surf-by-surprise", body: { base: BASE, report }, capacities: ["character-model", "surprise-choice", "held-out-score", "resampled-range"] });
