// lib/eval.mjs — held-out scoring over document folds, within-language macro AUC, label/feature permutation nulls.
import { nbScores, foldsOf } from "./model.mjs";
import { auc, rng, shuffle, quantile, mean, groupBy } from "./stats.mjs";

/** labels: Int8Array/Array y (class index or -1). idxSet = indices with a label. */
export function heldoutScores(rows, y, idxSet, clauses, K, opts) {
  const S = new Float64Array(clauses.length * K);
  const folds = foldsOf(clauses, idxSet);
  for (let f = 0; f < folds.length; f++) {
    const test = folds[f]; if (!test.length) continue;
    const train = []; for (let g = 0; g < folds.length; g++) if (g !== f) for (const i of folds[g]) train.push(i);
    const { scores } = nbScores(rows, y, train, test, K, opts);
    for (let t = 0; t < test.length; t++) for (let k = 0; k < K; k++) S[test[t] * K + k] = scores[t * K + k];
  }
  return S;
}
/** within-language macro AUC per class. langIdx: Map lang -> indices (subset of idxSet). */
export function macroAuc(S, y, K, langGroups, minPos = 5, classes = null) {
  const res = [];
  const ks = classes ?? Array.from({ length: K }, (_, k) => k);
  for (const k of ks) {
    let sum = 0, nl = 0, npos = 0; const per = {};
    const col = new Float64Array(0);
    for (const [lang, idx] of langGroups) {
      let p = 0; for (const i of idx) if (y[i] === k) p++;
      if (p < minPos || idx.length - p < minPos) continue;
      const sc = {}; const pos = {};
      // build compact arrays for this language
      const s = new Float64Array(idx.length), q = new Uint8Array(idx.length), ix = new Array(idx.length);
      for (let t = 0; t < idx.length; t++) { s[t] = S[idx[t] * K + k]; q[t] = y[idx[t]] === k ? 1 : 0; ix[t] = t; }
      const a = auc(s, q, ix); if (!Number.isNaN(a)) { sum += a; nl++; npos += p; per[lang] = [a, p, idx.length - p]; }
    }
    let totalPos = 0; for (const [, idx] of langGroups) for (const i of idx) if (y[i] === k) totalPos++;
    res.push({ k, auc: nl ? sum / nl : NaN, nLang: nl, nPosEligible: npos, nPos: totalPos, per });
  }
  return res;
}
export const langGroupsOf = (clauses, idxList) => { const m = new Map(); for (const i of idxList) { const l = clauses[i].lang; if (!m.has(l)) m.set(l, []); m.get(l).push(i); } return m; };

/** permute y within language over idxSet */
export function permuteWithinLang(yArr, groups, r) { const y2 = Int16Array.from(yArr); for (const [, idx] of groups) { const v = idx.map((i) => yArr[i]); shuffle(v, r); idx.forEach((i, t) => { y2[i] = v[t]; }); } return y2; }
/** permute rows within language */
export function permuteRows(rows, groups, r) { const rows2 = rows.slice(); for (const [, idx] of groups) { const p = idx.slice(); shuffle(p, r); idx.forEach((i, t) => { rows2[i] = rows[p[t]]; }); } return rows2; }

/** full-pipeline null: returns array [rep][cellOrder] of macro AUC */
export function nullAuc({ kind, rows, y, idxSet, clauses, K, reps, seed, opts, classes, rowMaker }) {
  const groups = langGroupsOf(clauses, idxSet); const r = rng(seed); const out = [];
  for (let b = 0; b < reps; b++) {
    let rowsB = rows, yB = y;
    if (kind === "N1") yB = permuteWithinLang(y, groups, r);
    else if (kind === "N2") rowsB = permuteRows(rows, groups, r);
    else if (kind === "N3") rowsB = rowMaker(r);
    const S = heldoutScores(rowsB, yB, idxSet, clauses, K, opts);
    out.push(macroAuc(S, yB, K, groups, 5, classes).map((o) => o.auc));
  }
  return out;
}
export function bootstrapAuc({ S, y, idxSet, clauses, K, reps, seed, classes }) {
  const groupsDocs = groupBy(idxSet.length, (t) => clauses[idxSet[t]].doc); const docs = [...groupsDocs.values()].map((v) => v.map((t) => idxSet[t]));
  const r = rng(seed); const out = [];
  for (let b = 0; b < reps; b++) { const pick = []; for (let t = 0; t < docs.length; t++) for (const i of docs[Math.floor(r() * docs.length)]) pick.push(i); out.push(macroAuc(S, y, K, langGroupsOf(clauses, pick), 5, classes).map((o) => o.auc)); }
  return out;
}
export const ci = (vals) => { const v = vals.filter((x) => !Number.isNaN(x)); return v.length ? [quantile(v, 0.025), quantile(v, 0.975)] : [NaN, NaN]; };
