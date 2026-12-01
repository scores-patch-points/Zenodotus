// p3_prep.mjs — run 3 inputs: (1) fresh sentences = classified sentences with no gold join; (2) the 3a sample with shuffled copies. No label statistics are computed here.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import readline from "node:readline";
import { rng, shuffle } from "./lib/stats.mjs";
const RUN = path.join(process.env.HOME, "Documents/2.0_run/eo-lexical-analysis-2.0-main/run_2026-03-15_122636");
const OPMAP = { ALT: "DEF", SUP: "EVA" }, GRAIN = { ENTITY: "Figure", CONDITION: "Ground", PATTERN: "Pattern" };
const cellOf = (c) => (c ? `${OPMAP[c.operator] || c.operator}·${GRAIN[c.q3]}` : null);
const SLANG = (l) => ({ zh: "zh-hans", no: "nb" }[l] || l);
const joinedIds = new Set(); const joinedRows = [];
for await (const line of readline.createInterface({ input: fs.createReadStream("data/joined.jsonl") })) { const d = JSON.parse(line); joinedIds.add(d.id); joinedRows.push(d); }
const text = new Map(), idxInLang = new Map(); const cnt = {};
for await (const line of readline.createInterface({ input: fs.createReadStream(path.join(RUN, "raw_clauses.jsonl")) })) { const d = JSON.parse(line); cnt[d.language] = (cnt[d.language] || 0); idxInLang.set(d.id, cnt[d.language]++); text.set(d.id, d.clause); }
const fresh = fs.createWriteStream("data/fresh_texts.jsonl"); let nFresh = 0; const perLang = {};
for await (const line of readline.createInterface({ input: fs.createReadStream(path.join(RUN, "classified.jsonl")) })) {
  const d = JSON.parse(line); if (joinedIds.has(d.id)) continue;
  const raters = {}; for (const r of ["claude", "gpt4"]) raters[r] = cellOf(d.classifications[r]);
  const cons = raters.claude && raters.claude === raters.gpt4 ? raters.claude : null;
  fresh.write(JSON.stringify({ id: d.id, lang: d.language, slang: SLANG(d.language), idx: idxInLang.get(d.id), text: d.clause, raters, cons, consFile: d.consensus ? cellOf(d.consensus) : null }) + "\n"); nFresh++; perLang[d.language] = (perLang[d.language] || 0) + 1;
}
fresh.end(); console.log("fresh sentences", nFresh, JSON.stringify(perLang));
const LANGS = ["zh", "fi", "hu", "eu", "ta", "hi", "de", "it", "pl", "he", "id", "bg"]; const sample = fs.createWriteStream("data/sample3a.jsonl"); const nOut = {};
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
for (const lang of LANGS) {
  const rows = joinedRows.filter((r) => r.lang === lang && r.toks.length > 0).sort((a, b) => (sha(a.id) < sha(b.id) ? -1 : 1)).slice(0, 100);
  for (const r of rows) {
    const words = r.toks.filter((t) => t[2] !== "PUNCT").map((t) => t[0]); const r_ = rng(parseInt(sha(r.id).slice(0, 8), 16) ^ 20261126); const sh = shuffle(words.slice(), r_);
    const orig = text.get(r.id); sample.write(JSON.stringify({ id: r.id, lang, slang: SLANG(lang), text: orig, shuffled: sh.join(lang === "zh" ? "" : " "), goldToks: r.toks, doc: r.doc }) + "\n"); nOut[lang] = (nOut[lang] || 0) + 1;
  }
}
sample.end(); console.log("3a sample", JSON.stringify(nOut));
