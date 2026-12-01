// census.mjs — a COUNT, not a test (requested by the grammatical-categories session). For each candidate value: tokens, sentences, labelled sentences per label set, by language. No label statistic is computed.
import fs from "node:fs";
import readline from "node:readline";
import { featureFamilies, parseFeats } from "./lib/ud.mjs";
import { loadKernel } from "./lib/model.mjs";
const { addr } = await loadKernel();
const VALUES = [["Polarity", "Neg"], ["PronType", "Neg"], ["UNION", "Polarity=Neg or PronType=Neg"], ["Definite", "Def"], ["Definite", "Ind"], ["Case", "Com"], ["Case", "Abe"], ["Case", "Tra"], ["Case", "Ine"], ["Case", "Ela"], ["Case", "Ill"], ["Case", "Ade"], ["Case", "All"], ["Polite", "Form"], ["Clusivity", "In"], ["Clusivity", "Ex"], ["Evident", "Fh"], ["Evident", "Nfh"], ["Aspect", "Hab"], ["Aspect", "Iter"], ["Voice", "Antip"], ["Voice", "Cau"]];
const key = ([d, v]) => (d === "UNION" ? "Polarity=Neg|PronType=Neg" : `${d}=${v}`);
const T = Object.fromEntries(VALUES.map((v) => [key(v), { tokens: 0, sent: 0, C: 0, claude: 0, gpt4: 0, G_C: 0, byLang: {}, byLangC: {} }]));
const total = { sentences: 0, C: 0, claude: 0, gpt4: 0 }; const langs = new Set();
for await (const line of readline.createInterface({ input: fs.createReadStream("data/joined.jsonl") })) {
  const d = JSON.parse(line); if (d.lang === "grc") continue; langs.add(d.lang); total.sentences++; if (d.cons) total.C++; if (d.raters.claude) total.claude++; if (d.raters.gpt4) total.gpt4++;
  const toks = d.toks.map((t, i) => ({ id: i + 1, form: t[0], lemma: t[1], upos: t[2], feats: t[3], head: t[4], deprel: t[5] })); const F = featureFamilies(toks, addr);
  const has = {}; const tokN = {}; for (const t of toks) for (const [dim, val] of parseFeats(t.feats)) { const k = `${dim}=${val}`; has[k] = true; tokN[k] = (tokN[k] || 0) + 1; }
  for (const v of VALUES) { const k = key(v); const isU = v[0] === "UNION"; const present = isU ? (has["Polarity=Neg"] || has["PronType=Neg"]) : has[k]; if (!present) continue; const o = T[k]; o.tokens += isU ? (tokN["Polarity=Neg"] || 0) + (tokN["PronType=Neg"] || 0) : tokN[k]; o.sent++; o.byLang[d.lang] = (o.byLang[d.lang] || 0) + 1; if (d.cons) { o.C++; o.byLangC[d.lang] = (o.byLangC[d.lang] || 0) + 1; } if (d.raters.claude) o.claude++; if (d.raters.gpt4) o.gpt4++; const gk = isU ? null : k; if (gk && F.G.has(gk) && d.cons) o.G_C++; if (isU && (F.G.has("Polarity=Neg")) && d.cons) o.G_C++; }
}
const out = { note: "Counts over gold-joined sentences, Ancient Greek excluded; sentences carry the value on any token; labelled = the sentence has that label set's label (C = both raters agree). G_C = consensus sentences where the value is in the predicate bundle or core-argument cases (the grammatical-signal family G); 0 for dimensions G does not hold.", totals: total, languages: [...langs].sort(), values: T };
fs.writeFileSync("results/census-values.json", JSON.stringify(out, null, 1));
const L = ["# Census of candidate values in the labelled set", "", `Gold-joined sentences, Ancient Greek excluded: ${total.sentences} sentences in ${langs.size} languages; with a label: ${total.C} consensus (C), ${total.claude} claude, ${total.gpt4} gpt4. A count, not a test. English, Russian, Turkish, Arabic, Japanese, Korean, French, Spanish are not in this set (their treebank text is not on disk).`, "", "| value | tokens | sentences | C | claude | gpt4 | G (C) | clears 50 in C / claude / gpt4 | consensus sentences by language |", "|---|---|---|---|---|---|---|---|---|"];
for (const v of VALUES) { const k = key(v); const o = T[k]; const cl = (n) => (n >= 50 ? "yes" : "no"); L.push(`| ${v[0] === "UNION" ? "Polarity=Neg or PronType=Neg" : k} | ${o.tokens} | ${o.sent} | ${o.C} | ${o.claude} | ${o.gpt4} | ${o.G_C} | ${cl(o.C)} / ${cl(o.claude)} / ${cl(o.gpt4)} | ${Object.entries(o.byLangC).sort((a, b) => b[1] - a[1]).map(([l, n]) => `${l} ${n}`).join(", ") || "none"} |`); }
fs.writeFileSync("results/CENSUS.md", L.join("\n") + "\n"); console.log(L.join("\n"));
