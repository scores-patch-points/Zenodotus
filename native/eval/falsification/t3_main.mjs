// t3_main.mjs — run 3 (JOINED=data/joined3.jsonl); copy of t_main.mjs — H1 / H4 / tests 1-2 (S1: five folds by document). Within-language macro AUC per cell, nulls N1 N2 (N3 for O), doc bootstrap.
// node t_main.mjs --set C --reps 500 --boots 1000 --out results/s1-C.json [--smoke planted|null]
import fs from "node:fs";
import { loadClauses, CELLS, NON_PATTERN, fam } from "./lib/model.mjs";
import { heldoutScores, macroAuc, langGroupsOf, nullAuc, bootstrapAuc, ci } from "./lib/eval.mjs";
import { quantile } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const SET = A.set || "C"; const REPS = +(A.reps || 500); const BOOTS = +(A.boots || 1000);
const FAMS = (A.families || "G;R+U;G+R+U;L;G+R+U+L;O").split(";").map((s) => s.split("+"));
const { clauses, dict } = await loadClauses(process.env.JOINED || "data/joined.jsonl");
const y = labelVector(clauses, SET, A.smoke); const idxSet = idxOf(y); const K = 27;
const groups = langGroupsOf(clauses, idxSet);
console.error(`set=${SET} smoke=${A.smoke || "no"} n=${idxSet.length} langs=${groups.size}`);
const out = { set: SET, smoke: A.smoke || null, n: idxSet.length, langs: [...groups.keys()].sort(), reps: REPS, boots: BOOTS, seed: 20261126, families: {} };
const nLabels = Array.from({ length: K }, (_, k) => idxSet.filter((i) => y[i] === k).length); out.nLabels = Object.fromEntries(CELLS.map((c, k) => [c, nLabels[k]]));
for (const fs_ of FAMS) {
  const name = fs_.join("+"); const rows = clauses.map((c) => fam(c, fs_)); const opts = { minDf: 20, alpha: 1 };
  const S = heldoutScores(rows, y, idxSet, clauses, K, opts); const obs = macroAuc(S, y, K, groups, 5);
  const boot = bootstrapAuc({ S, y, idxSet, clauses, K, reps: BOOTS, seed: 2011 });
  const n1 = nullAuc({ kind: "N1", rows, y, idxSet, clauses, K, reps: REPS, seed: 2021, opts });
  const n2 = nullAuc({ kind: "N2", rows, y, idxSet, clauses, K, reps: REPS, seed: 2031, opts });
  let n3 = null;
  if (name === "O") {
    const ids = (s) => dict.get("O:" + s);
    const mk = (r) => clauses.map((c) => { const p = Math.floor(r() * c.n); const rel = c.n > 1 ? p / (c.n - 1) : 0; return Int32Array.from([ids(`rootpos=${rel < 1 / 3 ? "T1" : rel < 2 / 3 ? "T2" : "T3"}`), ids(`lastPUNCT=${r() < c.nPunct / c.n ? 1 : 0}`)]); });
    n3 = nullAuc({ kind: "N3", rows, y, idxSet, clauses, K, reps: REPS, seed: 2041, opts, rowMaker: mk });
  }
  out.families[name] = CELLS.map((cell, k) => {
    const col = (arr) => arr.map((r) => r[k]).filter((v) => !Number.isNaN(v));
    const o = obs[k]; const p1 = col(n1), p2 = col(n2), p3 = n3 ? col(n3) : null;
    const pv = (nullv) => nullv.length ? (1 + nullv.filter((v) => v >= o.auc).length) / (1 + nullv.length) : NaN;
    return { cell, auc: o.auc, ci: ci(boot.map((r) => r[k])), nLang: o.nLang, nPos: o.nPos, nPosEligible: o.nPosEligible, per: o.per,
      N1: { q975: quantile(p1, 0.975), mean: p1.reduce((s, v) => s + v, 0) / (p1.length || 1), p: pv(p1) }, N2: { q975: quantile(p2, 0.975), mean: p2.reduce((s, v) => s + v, 0) / (p2.length || 1), p: pv(p2) },
      N3: p3 ? { q975: quantile(p3, 0.975), p: pv(p3) } : "N/A (order-free family; PREREG section 3)" };
  });
  console.error(`family ${name} done`);
}
fs.writeFileSync(A.out || `results/s1-${SET}${A.smoke ? "-smoke-" + A.smoke : ""}.json`, JSON.stringify(out));
// brief console table (G family, 18 cells)
for (const name of Object.keys(out.families)) { console.log("\nFAMILY", name); for (const r of out.families[name]) if (r.nPos >= 5) console.log(r.cell.padEnd(12), "n+", String(r.nPos).padStart(5), "auc", r.auc?.toFixed(3), "ci", r.ci.map((v) => v?.toFixed(3)).join(".."), "N1q975", r.N1.q975?.toFixed(3), "p1", r.N1.p.toFixed(3), "p2", r.N2.p.toFixed(3)); }
