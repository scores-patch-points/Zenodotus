// t_s2.mjs — S2: leave one language out. Train on all other languages, score the held-out language; null = permute that language's labels.
// node t_s2.mjs --set C --reps 500 --families "G;R+U;O" --out results/s2-C.json [--smoke planted|null]
import fs from "node:fs";
import { loadClauses, CELLS, fam } from "./lib/model.mjs";
import { macroAuc, langGroupsOf } from "./lib/eval.mjs";
import { nbScores } from "./lib/model.mjs";
import { rng, shuffle, quantile } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const SET = A.set || "C"; const REPS = +(A.reps || 500); const K = 27;
const FAMS = (A.families || "G;R+U;O;G+R+U").split(";").map((s) => s.split("+"));
const { clauses } = await loadClauses("data/joined.jsonl");
const y = labelVector(clauses, SET, A.smoke); const idxSet = idxOf(y); const groups = langGroupsOf(clauses, idxSet);
const out = { set: SET, reps: REPS, seed: 20261124, families: {} };
for (const fs_ of FAMS) {
  const name = fs_.join("+"); const rows = clauses.map((c) => fam(c, fs_)); out.families[name] = {};
  for (const [lang, test] of groups) {
    if (test.length < 100) { out.families[name][lang] = { skipped: `n=${test.length} < 100` }; continue; }
    const train = idxSet.filter((i) => clauses[i].lang !== lang);
    const { scores } = nbScores(rows, y, train, test, K, { minDf: 20, alpha: 1 });
    const S = new Float64Array(clauses.length * K); for (let t = 0; t < test.length; t++) for (let k = 0; k < K; k++) S[test[t] * K + k] = scores[t * K + k];
    const g1 = new Map([[lang, test]]); const obs = macroAuc(S, y, K, g1, 5);
    // null: permute labels within the held-out language, scores fixed
    const r = rng(51 + lang.charCodeAt(0)); const nul = Array.from({ length: K }, () => []);
    const yt = test.map((i) => y[i]);
    for (let b = 0; b < REPS; b++) { const yb = yt.slice(); shuffle(yb, r); const y2 = y.slice(); test.forEach((i, t) => { y2[i] = yb[t]; }); const m = macroAuc(S, y2, K, g1, 5); for (let k = 0; k < K; k++) nul[k].push(m[k].auc); }
    out.families[name][lang] = { n: test.length, cells: obs.map((o, k) => { const nv = nul[k].filter((v) => !Number.isNaN(v)); return Number.isNaN(o.auc) ? null : { cell: CELLS[k], auc: o.auc, nPos: o.nPos, q975: quantile(nv, 0.975), p: (1 + nv.filter((v) => v >= o.auc).length) / (1 + nv.length) }; }).filter(Boolean) };
    const cs = out.families[name][lang].cells; out.families[name][lang].macro = cs.length ? cs.reduce((s, c) => s + c.auc, 0) / cs.length : NaN; out.families[name][lang].nCellsEligible = cs.length;
  }
  console.error("S2 family", name, "done");
}
fs.writeFileSync(A.out || `results/s2-${SET}${A.smoke ? "-smoke-" + A.smoke : ""}.json`, JSON.stringify(out));
for (const name of Object.keys(out.families)) { console.log("FAMILY", name); for (const [l, v] of Object.entries(out.families[name])) if (v.cells) console.log(l.padEnd(4), "n", String(v.n).padStart(4), "cellsEligible", v.nCellsEligible, "macroAUC", v.macro?.toFixed(3)); }
