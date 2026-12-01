// t3_grain.mjs — run 3 (JOINED, --ops); copy of t2_grain.mjs — run 2, R2-E: within an operator, can grammar tell X·Ground from X·Figure? One rater's labels per run set.
// node t2_grain.mjs --sets claude,gpt4 --reps 500 --boots 1000 --out results/r2-grain.json [--smoke planted]
import fs from "node:fs";
import { loadClauses, CELL_IX, OPS, fam } from "./lib/model.mjs";
import { heldoutScores, macroAuc, langGroupsOf, nullAuc, bootstrapAuc, ci } from "./lib/eval.mjs";
import { quantile } from "./lib/stats.mjs";
import { args, labelVector } from "./common.mjs";
const A = args(); const REPS = +(A.reps || 500), BOOTS = +(A.boots || 1000); const FAMS = [["G"], ["R", "U"], ["G", "R", "U"]]; const opts = { minDf: 20, alpha: 1 };
const { clauses } = await loadClauses(process.env.JOINED || "data/joined.jsonl");
const out = { reps: REPS, boots: BOOTS, seed: 20261126, sets: {} };
for (const SET of A.smoke ? ["claude"] : (A.sets || "claude,gpt4").split(",")) {
  const y27 = labelVector(clauses, SET, A.smoke); out.sets[SET] = {};
  for (const op of (A.ops ? A.ops.split(",") : OPS)) {
    const g = CELL_IX[`${op}·Ground`], f = CELL_IX[`${op}·Figure`]; const y2 = new Int16Array(clauses.length).fill(-1); const idx = []; let nG = 0, nF = 0;
    for (let i = 0; i < clauses.length; i++) { if (y27[i] === g) { y2[i] = 1; idx.push(i); nG++; } else if (y27[i] === f) { y2[i] = 0; idx.push(i); nF++; } }
    const rec = { nGround: nG, nFigure: nF, families: {} };
    if (nG < 50 || nF < 50) { rec.verdict = `UNTESTABLE (Ground ${nG}, Figure ${nF}; floor 50)`; out.sets[SET][op] = rec; continue; }
    const groups = langGroupsOf(clauses, idx);
    for (const fs_ of FAMS) {
      const name = fs_.join("+"); const rows = clauses.map((c) => fam(c, fs_));
      const S = heldoutScores(rows, y2, idx, clauses, 2, opts); const obs = macroAuc(S, y2, 2, groups, 5, [1])[0];
      const boot = bootstrapAuc({ S, y: y2, idxSet: idx, clauses, K: 2, reps: BOOTS, seed: 2011, classes: [1] }).map((r) => r[0]);
      const n1 = nullAuc({ kind: "N1", rows, y: y2, idxSet: idx, clauses, K: 2, reps: REPS, seed: 2021, opts, classes: [1] }).map((r) => r[0]).filter((v) => !Number.isNaN(v));
      const n2 = nullAuc({ kind: "N2", rows, y: y2, idxSet: idx, clauses, K: 2, reps: REPS, seed: 2031, opts, classes: [1] }).map((r) => r[0]).filter((v) => !Number.isNaN(v));
      rec.families[name] = { auc: obs.auc, ci: ci(boot), nLang: obs.nLang, n1q975: quantile(n1, 0.975), n2q975: quantile(n2, 0.975), p1: (1 + n1.filter((v) => v >= obs.auc).length) / (1 + n1.length), p2: (1 + n2.filter((v) => v >= obs.auc).length) / (1 + n2.length) };
    }
    out.sets[SET][op] = rec; console.error(SET, op, "G auc", rec.families.G.auc?.toFixed(3), "R+U", rec.families["R+U"].auc?.toFixed(3));
  }
}
fs.writeFileSync(A.out || `results/r2-grain${A.smoke ? "-smoke" : ""}.json`, JSON.stringify(out));
for (const [s, ops] of Object.entries(out.sets)) for (const [op, r] of Object.entries(ops)) console.log(s, op, r.verdict ?? `G ${r.families.G.auc?.toFixed(3)} (${ci(r.families.G.ci)}) null ${Math.max(r.families.G.n1q975, r.families.G.n2q975).toFixed(3)} n ${r.nGround}/${r.nFigure}`);
