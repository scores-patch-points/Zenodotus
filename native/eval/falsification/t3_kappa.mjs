// t3_kappa.mjs — run 3 (JOINED); copy of t_kappa.mjs — test 3b (table-derived clause cell T vs a rater) and 3c (rater vs rater). Per-cell Cohen's kappa, doc bootstrap, N1.
// node t_kappa.mjs --reps 500 --boots 1000 --out results/kappa.json [--smoke planted|null]
import fs from "node:fs";
import readline from "node:readline";
import path from "node:path";
import { loadClauses, CELLS, CELL_IX, NON_PATTERN, FILLED13, EMPTY5 } from "./lib/model.mjs";
import { langGroupsOf, permuteWithinLang } from "./lib/eval.mjs";
import { rng, kappa2x2, quantile, groupBy, mean } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const REPS = +(A.reps || 500), BOOTS = +(A.boots || 1000); const K = 27;
const { clauses } = await loadClauses(process.env.JOINED || "data/joined.jsonl");
const kappaCells = (xT, y, idx) => { // xT: class index of T per clause (-1 none); returns per-cell kappa
  const a = new Float64Array(K), nt = new Float64Array(K), ny = new Float64Array(K); let N = 0;
  for (const i of idx) { N++; const t = xT[i], l = y[i]; if (t >= 0) nt[t]++; if (l >= 0) ny[l]++; if (t >= 0 && t === l) a[t]++; }
  return Array.from({ length: K }, (_, k) => { const A_ = a[k], b = nt[k] - a[k], c = ny[k] - a[k], d = N - A_ - b - c; return kappa2x2(A_, b, c, d); });
};
const out = { reps: REPS, boots: BOOTS, seed: 20261126, b3: {}, c3: {} };
for (const SET of A.smoke ? ["C"] : ["C", "claude", "gpt4"]) {
  const y = labelVector(clauses, SET, A.smoke); const idxSet = idxOf(y); const groups = langGroupsOf(clauses, idxSet);
  for (const Tn of ["T", "T2", "T3"]) {
    const xT = Int16Array.from(clauses.map((c) => (CELL_IX[c[Tn]] ?? -1)));
    const obs = kappaCells(xT, y, idxSet);
    const r = rng(2061); const dg = groupBy(idxSet.length, (t) => clauses[idxSet[t]].doc); const docs = [...dg.values()].map((v) => v.map((t) => idxSet[t]));
    const bs = []; for (let b = 0; b < BOOTS; b++) { const pick = []; for (let t = 0; t < docs.length; t++) for (const i of docs[Math.floor(r() * docs.length)]) pick.push(i); bs.push(kappaCells(xT, y, pick)); }
    const nul = []; const r2 = rng(2071); for (let b = 0; b < REPS; b++) nul.push(kappaCells(xT, permuteWithinLang(y, groups, r2), idxSet));
    const cells = CELLS.map((cell, k) => { const nt = idxSet.filter((i) => xT[i] === k).length, ny = idxSet.filter((i) => y[i] === k).length; const nv = nul.map((v) => v[k]).filter((v) => !Number.isNaN(v)); const bv = bs.map((v) => v[k]).filter((v) => !Number.isNaN(v));
      return { cell, nT: nt, nLabel: ny, kappa: obs[k], ci: bv.length ? [quantile(bv, 0.025), quantile(bv, 0.975)] : [NaN, NaN], q975: nv.length ? quantile(nv, 0.975) : NaN, p: nv.length ? (1 + nv.filter((v) => v >= obs[k]).length) / (1 + nv.length) : NaN }; });
    const prod = cells.map((c) => c.nT > 0 && NON_PATTERN.includes(c.cell));
    const mCI = (() => { const v = bs.map((row) => { const x = row.filter((y, k) => prod[k] && !Number.isNaN(y)); return x.length ? x.reduce((s_, y) => s_ + y, 0) / x.length : NaN; }).filter((z) => !Number.isNaN(z)); return v.length ? [quantile(v, 0.025), quantile(v, 0.975)] : [NaN, NaN]; })();
    const macro = (set) => { const v = cells.filter((c) => set.includes(c.cell) && !Number.isNaN(c.kappa) && c.nT > 0).map((c) => c.kappa); return { n: v.length, mean: v.length ? mean(v) : NaN }; };
    let agree = 0, majority = 0; const cnt = {}; for (const i of idxSet) { if (clauses && xT[i] === y[i]) agree++; cnt[y[i]] = (cnt[y[i]] || 0) + 1; } majority = Math.max(...Object.values(cnt));
    out.b3[`${SET}/${Tn}`] = { n: idxSet.length, cells, macro18: macro(NON_PATTERN), macro18CI: mCI, macro13: macro(FILLED13), accuracy: agree / idxSet.length, majorityBaseline: majority / idxSet.length, tNoneShare: idxSet.filter((i) => xT[i] < 0).length / idxSet.length };
  }
}
// 3c: rater vs rater, on every classified clause (not only joined) — read classified.jsonl directly
if (!A.smoke && !A.no3c) {
  const BASE = path.join(process.env.HOME, "Documents/2.0_run/eo-lexical-analysis-2.0-main/run_2026-03-15_122636");
  const OPMAP = { ALT: "DEF", SUP: "EVA" }, GR = { ENTITY: "Figure", CONDITION: "Ground", PATTERN: "Pattern" };
  const cell = (c) => c ? `${OPMAP[c.operator] || c.operator}·${GR[c.q3]}` : null; const P = [];
  for await (const line of readline.createInterface({ input: fs.createReadStream(path.join(BASE, "classified.jsonl")) })) { const d = JSON.parse(line); P.push([d.language, CELL_IX[cell(d.classifications.claude)], CELL_IX[cell(d.classifications.gpt4)], d.id]); }
  const kap = (idx) => Array.from({ length: K }, (_, k) => { let a = 0, b = 0, c = 0, d = 0; for (const i of idx) { const x = P[i][1] === k, z = P[i][2] === k; if (x && z) a++; else if (x) b++; else if (z) c++; else d++; } return kappa2x2(a, b, c, d); });
  const all = P.map((_, i) => i); const obs = kap(all); const r = rng(81); const bs = []; for (let b = 0; b < BOOTS; b++) bs.push(kap(all.map(() => Math.floor(r() * all.length))));
  const rr = rng(91); const nul = []; for (let b = 0; b < REPS; b++) { const perm = all.slice(); const byLang = groupBy(all.length, (i) => P[i][0]); const P2 = P.map((p) => p.slice()); for (const [, idx] of byLang) { const v = idx.map((i) => P[i][2]); for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } idx.forEach((i, t) => { P2[i][2] = v[t]; }); } nul.push(Array.from({ length: K }, (_, k) => { let a = 0, bb = 0, c = 0, d = 0; for (let i = 0; i < P2.length; i++) { const x = P2[i][1] === k, z = P2[i][2] === k; if (x && z) a++; else if (x) bb++; else if (z) c++; else d++; } return kappa2x2(a, bb, c, d); })); }
  out.c3 = { n: P.length, cells: CELLS.map((c, k) => { const bv = bs.map((v) => v[k]).filter((v) => !Number.isNaN(v)); const nv = nul.map((v) => v[k]).filter((v) => !Number.isNaN(v)); return { cell: c, nClaude: P.filter((p) => p[1] === k).length, nGpt4: P.filter((p) => p[2] === k).length, nBoth: P.filter((p) => p[1] === k && p[2] === k).length, kappa: obs[k], ci: [quantile(bv, 0.025), quantile(bv, 0.975)], nullQ975: quantile(nv, 0.975) }; }) };
}
fs.writeFileSync(A.out || `results/kappa${A.smoke ? "-smoke-" + A.smoke : ""}.json`, JSON.stringify(out));
const b = out.b3["C/T"]; console.log("C/T macro18", b.macro18, "macro13", b.macro13, "acc", b.accuracy.toFixed(3), "maj", b.majorityBaseline.toFixed(3), "T none share", b.tNoneShare.toFixed(3));
