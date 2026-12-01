// t5_all27.mjs — POST HOC, descriptive (AMENDMENTS-5 A5-1): lift of negation for all 27 cells, per label set. Point estimates and counts only.
import fs from "node:fs";
import { loadClauses, CELLS } from "./lib/model.mjs";
import { langGroupsOf } from "./lib/eval.mjs";
import { labelVector, idxOf } from "./common.mjs";
const { clauses } = await loadClauses("data/joined.jsonl"); const K = 27; const out = {};
const F = { "Polarity=Neg": (c) => c.A.has("F:Polarity=Neg"), "union": (c) => c.A.has("F:Polarity=Neg") || c.A.has("F:PronType=Neg") };
for (const SET of ["C", "claude", "gpt4"]) {
  const y = labelVector(clauses, SET); const idx = idxOf(y); const groups = langGroupsOf(clauses, idx); const langs = [...groups.keys()]; const lix = new Map(langs.map((l, t) => [l, t])); const L = langs.length;
  const cnt = new Float64Array(L * K), nl = new Float64Array(L); for (const i of idx) { nl[lix.get(clauses[i].lang)]++; cnt[lix.get(clauses[i].lang) * K + y[i]]++; }
  out[SET] = {}; for (const [name, f] of Object.entries(F)) { const O = new Float64Array(K), nA = new Float64Array(L); for (const i of idx) if (f(clauses[i])) { O[y[i]]++; nA[lix.get(clauses[i].lang)]++; } const E = new Float64Array(K); for (let l = 0; l < L; l++) if (nl[l] > 0 && nA[l] > 0) for (let k = 0; k < K; k++) E[k] += nA[l] * cnt[l * K + k] / nl[l]; out[SET][name] = CELLS.map((c, k) => ({ cell: c, labels: idx.filter((i) => y[i] === k).length, O: O[k], E: +E[k].toFixed(2), lift: +Math.log2((O[k] + 0.5) / (E[k] + 0.5)).toFixed(3) })); }
}
fs.writeFileSync("results/r5-all27.json", JSON.stringify(out, null, 1));
for (const SET of Object.keys(out)) { console.log(`\n${SET}, Polarity=Neg (cells with at least 50 labels, ranked by lift):`); console.log(out[SET]["Polarity=Neg"].filter((x) => x.labels >= 50).sort((a, b) => b.lift - a.lift).map((x) => `${x.cell} ${x.lift}`).join("; ")); console.log(`   all cells with lift above 1 (any labels): ${out[SET]["Polarity=Neg"].filter((x) => x.lift > 1).map((x) => `${x.cell} ${x.lift}(n${x.labels})`).join("; ")}`); }
