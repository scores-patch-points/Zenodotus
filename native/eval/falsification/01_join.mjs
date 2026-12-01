// 01_join.mjs — PREREG 2.2: join labelled clauses to gold UD sentences by exact text. Prints counts only.
// Usage: node 01_join.mjs [run_dir=run_2026-03-15_122636] [out=data/joined.jsonl]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import readline from "node:readline";
import { sentences } from "./lib/ud.mjs";

const RUN = process.argv[2] || "run_2026-03-15_122636";
const OUT = process.argv[3] || "data/joined.jsonl";
const BASE = path.join(process.env.HOME, "Documents/2.0_run/eo-lexical-analysis-2.0-main", RUN);
const UD = process.env.UD_TREEBANKS || "ud-treebanks";
const OPMAP = { ALT: "DEF", SUP: "EVA" };
const GRAIN = { ENTITY: "Figure", CONDITION: "Ground", PATTERN: "Pattern" };
const RES2G = { Clearing: "Ground", Tending: "Ground", Cultivating: "Ground", Dissecting: "Figure", Binding: "Figure", Making: "Figure", Unraveling: "Pattern", Tracing: "Pattern", Composing: "Pattern" }; // STANCE_BY_MODE in cube.js
const cellOf = (c) => c ? `${OPMAP[c.operator] || c.operator}·${GRAIN[c.q3]}` : null;
const gap = [];

const clauses = new Map(); // text -> [records]
let nClass = 0, nResMismatch = 0, nCons = 0, nConsFile = 0;
for await (const line of readline.createInterface({ input: fs.createReadStream(path.join(BASE, "classified.jsonl")) })) {
  const d = JSON.parse(line); nClass++;
  const raters = {};
  for (const r of ["claude", "gpt4"]) { const c = d.classifications[r]; if (c) { if (RES2G[c.resolution] !== GRAIN[c.q3]) nResMismatch++; raters[r] = cellOf(c); } }
  const cons = raters.claude && raters.gpt4 && raters.claude === raters.gpt4 ? raters.claude : null;
  if (cons) nCons++; if (d.consensus) nConsFile++;
  const rec = { id: d.id, lang: d.language, raters, cons, consFile: d.consensus ? cellOf(d.consensus) : null };
  if (!clauses.has(d.clause)) clauses.set(d.clause, []); clauses.get(d.clause).push(rec);
}
console.log(JSON.stringify({ classified: nClass, consensusRecomputed: nCons, consensusInFile: nConsFile, resolutionVsQ3Mismatch: nResMismatch }));

const found = new Map(); // text -> [{tb, file, doc, sentId, toks}]
const tbs = fs.readdirSync(UD).filter((d) => d.startsWith("UD_")).sort();
for (const tb of tbs) {
  const files = fs.readdirSync(path.join(UD, tb)).filter((f) => f.endsWith(".conllu")).sort();
  for (const f of files) {
    let idx = 0, curDoc = null, docChunk = 0;
    for await (const s of sentences(path.join(UD, tb, f))) {
      if (s.newdoc) curDoc = s.newdoc;
      const key = s.text; idx++;
      if (key && clauses.has(key)) {
        const doc = curDoc ? `${tb}|${f}|${curDoc}` : `${tb}|${f}|c${Math.floor((idx - 1) / 100)}`;
        if (!found.has(key)) found.set(key, []);
        found.get(key).push({ tb, file: f, doc, sentId: s.sentId, toks: s.toks });
      }
    }
  }
}
const langOfTb = (tb) => tb.slice(3).split("-")[0];
const out = fs.createWriteStream(OUT);
const per = {}; let joined = 0, dropMultiLang = 0, multTb = 0, noMatch = 0;
for (const [text, recs] of clauses) {
  const hits = found.get(text);
  if (!hits) { for (const r of recs) { noMatch++; per[r.lang] ??= { n: 0, j: 0 }; per[r.lang].n++; } continue; }
  const tbsHit = [...new Set(hits.map((h) => h.tb))];
  const h = hits.sort((a, b) => (a.tb < b.tb ? -1 : a.tb > b.tb ? 1 : 0))[0];
  const langs = new Set(tbsHit.map(langOfTb));
  for (const r of recs) {
    per[r.lang] ??= { n: 0, j: 0 }; per[r.lang].n++;
    if (langs.size > 1) { dropMultiLang++; continue; }
    if (tbsHit.length > 1) multTb++;
    per[r.lang].j++; joined++;
    out.write(JSON.stringify({ ...r, tb: h.tb, doc: h.doc, sentId: h.sentId, nTb: tbsHit.length, toks: h.toks.map((t) => [t.form, t.lemma, t.upos, t.feats, t.head, t.deprel]) }) + "\n");
  }
}
out.end();
const sha = crypto.createHash("sha256").update(fs.readFileSync(path.join(BASE, "classified.jsonl"))).digest("hex");
console.log(JSON.stringify({ run: RUN, classifiedSha256: sha, joined, noMatch, dropMultiLang, multiTreebankSameLang: multTb }));
console.log("per-language joined/total:", JSON.stringify(Object.fromEntries(Object.entries(per).sort().map(([k, v]) => [k, `${v.j}/${v.n}`]))));
