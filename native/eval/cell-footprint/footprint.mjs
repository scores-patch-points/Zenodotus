// footprint.mjs — DESCRIPTIVE, no hypothesis. Applies the kernel's own declared placements
// (native/kernel/universal-grammar.js) to every token of every local UD treebank and tallies,
// per language, which structure (word class, relation, feature value) lands in which of the 27 cells.
// It restates the declared map's footprint; it validates nothing.
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { addressOfUpos, addressOfRelation, addressOfFeature } from "../../kernel/universal-grammar.js";

const ROOT = process.env.UD_TREEBANKS || "ud-treebanks";
const OUT = process.argv[2];

const inv = fs.readFileSync(path.join(ROOT, "INVENTORY.tsv"), "utf8").trim().split("\n").map((l) => l.split("\t"));
const head = inv.shift();
const col = Object.fromEntries(head.map((h, i) => [h, i]));
const langOf = new Map(inv.map((r) => [r[col.repo], r[col.language]]));

// lang -> Map("cell\tkey" -> count);   lang -> tokens
const hits = new Map();
const tokens = new Map();
const basisOf = new Map(); // "cell\tkey" -> basis

const cache = new Map();
const place = (kind, a, b) => {
  const k = `${kind}\t${a}\t${b ?? ""}`;
  if (cache.has(k)) return cache.get(k);
  let addr = null, key = null;
  if (kind === "upos") { addr = addressOfUpos(a); key = `upos:${a}`; }
  else if (kind === "rel") { addr = addressOfRelation(a); key = `rel:${String(a).split(":")[0]}`; }
  else { addr = addressOfFeature(a, b); key = `feat:${a}=${b}`; }
  const res = !addr ? { gap: key } : addr.form ? { form: key } : { cell: addr.cell, key, basis: addr.basis };
  cache.set(k, res);
  return res;
};

let files = 0;
for (const repo of fs.readdirSync(ROOT)) {
  const dir = path.join(ROOT, repo);
  if (!fs.statSync(dir).isDirectory() || !langOf.has(repo)) continue;
  const lang = langOf.get(repo);
  if (!hits.has(lang)) { hits.set(lang, new Map()); tokens.set(lang, 0); }
  const H = hits.get(lang);
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".conllu")) continue;
    files++;
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(dir, f)), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line || line[0] === "#") continue;
      const c = line.split("\t");
      if (c.length < 8 || c[0].includes("-") || c[0].includes(".")) continue;
      tokens.set(lang, tokens.get(lang) + 1);
      const bump = (r) => {
        const k = r.cell ? `${r.cell}\t${r.key}` : r.form ? `FORM\t${r.form}` : `GAP\t${r.gap}`;
        H.set(k, (H.get(k) ?? 0) + 1);
        if (r.cell && !basisOf.has(k)) basisOf.set(k, r.basis);
      };
      bump(place("upos", c[3]));
      bump(place("rel", c[7]));
      if (c[5] && c[5] !== "_") for (const kv of c[5].split("|")) {
        const i = kv.indexOf("=");
        if (i > 0) bump(place("feat", kv.slice(0, i), kv.slice(i + 1).split(",")[0]));
      }
    }
  }
}
const out = { files, languages: {}, basis: Object.fromEntries(basisOf) };
for (const [lang, H] of hits) out.languages[lang] = { tokens: tokens.get(lang), hits: Object.fromEntries(H) };
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`files ${files}, languages ${hits.size}`);
