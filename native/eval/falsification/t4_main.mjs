// t4_main.mjs — PREREG-4 tests A (pooling), B (document share vs grammar), C (genericity). One label set per run.
// node t4_main.mjs --set C --reps 500 --boots 1000 --out results/r4-main-C.json [--smoke planted]
import fs from "node:fs";
import { loadClauses, CELLS, fam } from "./lib/model.mjs";
import { heldoutScores, macroAuc, langGroupsOf, permuteWithinLang } from "./lib/eval.mjs";
import { rng, quantile, docBootstrapper, auc } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const SET = A.set || "C"; const REPS = +(A.reps || 500), BOOTS = +(A.boots || 1000); const SEED = 20261127; const opts = { minDf: 20, alpha: 1 };
const { clauses } = await loadClauses("data/joined.jsonl");
const y27 = labelVector(clauses, SET, A.smoke); const idx = idxOf(y27); const groups = langGroupsOf(clauses, idx);
const modeOf = (k) => Math.floor(k / 3) % 3, domOf = (k) => Math.floor(Math.floor(k / 3) / 3), grainOf = (k) => k % 3;
const AXES = { mode: modeOf, domain: domOf, grain: grainOf }; const AXVAL = { mode: ["Differentiate", "Relate", "Generate"], domain: ["Existence", "Structure", "Interpretation"], grain: ["Ground", "Figure", "Pattern"] };
const yAx = Object.fromEntries(Object.entries(AXES).map(([a, f]) => { const v = new Int16Array(clauses.length).fill(-1); for (const i of idx) v[i] = f(y27[i]); return [a, v]; }));
const nCell = Array.from({ length: 27 }, (_, k) => idx.filter((i) => y27[i] === k).length);
const ci = (v) => { const x = v.filter((z) => !Number.isNaN(z)); return x.length ? [quantile(x, 0.025), quantile(x, 0.975)] : [NaN, NaN]; };
const mean = (a) => { const x = a.filter((z) => !Number.isNaN(z)); return x.length ? x.reduce((s, z) => s + z, 0) / x.length : NaN; };
const out = { set: SET, smoke: A.smoke || null, n: idx.length, seed: SEED, reps: REPS, boots: BOOTS, A: {}, B: {}, C: {} };
const boot = docBootstrapper((i) => clauses[i].doc, idx, SEED + 1);
// ---------- Test A: pooling gain ----------
for (const fs_ of [["G", "R", "U"], ["G"], ["R", "U"]]) {
  const name = fs_.join("+"); const rows = clauses.map((c) => fam(c, fs_));
  const S27 = heldoutScores(rows, y27, idx, clauses, 27, opts); const SA = Object.fromEntries(Object.keys(AXES).map((a) => [a, heldoutScores(rows, yAx[a], idx, clauses, 3, opts)]));
  const cells = (g) => macroAuc(S27, y27, 27, g, 5); const axes = (g) => Object.fromEntries(Object.keys(AXES).map((a) => [a, macroAuc(SA[a], yAx[a], 3, g, 5)]));
  const c0 = cells(groups), a0 = axes(groups);
  const plan = []; // fixed inclusion from the point estimates
  for (const a of Object.keys(AXES)) for (let v = 0; v < 3; v++) { const members = Array.from({ length: 27 }, (_, k) => k).filter((k) => AXES[a](k) === v); const nV = members.reduce((s, k) => s + nCell[k], 0); const inc = members.filter((k) => nCell[k] >= 50 && !Number.isNaN(c0[k].auc)); const cov = inc.reduce((s, k) => s + nCell[k], 0); if (nV >= 50 && !Number.isNaN(a0[a][v].auc) && cov * 2 >= nV) plan.push({ a, v, inc, nV, cov }); }
  const delta = (cs, as) => plan.map((p) => { const w = p.inc.reduce((s, k) => s + nCell[k], 0); const wm = p.inc.reduce((s, k) => s + nCell[k] * cs[k].auc, 0) / w; return as[p.a][p.v].auc - wm; });
  const d0 = delta(c0, a0); const bs = []; for (let b = 0; b < BOOTS; b++) { const pick = boot(); const g = langGroupsOf(clauses, pick); bs.push(delta(cells(g), axes(g))); }
  out.A[name] = { values: plan.map((p, t) => ({ axis: p.a, value: AXVAL[p.a][p.v], nLabels: p.nV, cellsIncluded: p.inc.map((k) => CELLS[k]), axisAuc: a0[p.a][p.v].auc, delta: d0[t], ci: ci(bs.map((r) => r[t])) })), meanDelta: mean(d0), meanCI: ci(bs.map((r) => mean(r))) };
  console.error("A", name, "mean delta", out.A[name].meanDelta?.toFixed(3), out.A[name].meanCI.map((x) => x?.toFixed(3)).join(".."));
}
// ---------- Test B: document share (holon above) vs grammar ----------
{
  const docN = new Map(), docC = new Map(); // doc -> n, doc -> Float64Array(27)
  for (const i of idx) { const d = clauses[i].doc; docN.set(d, (docN.get(d) || 0) + 1); if (!docC.has(d)) docC.set(d, new Float64Array(27)); docC.get(d)[y27[i]]++; }
  const idxB = idx.filter((i) => docN.get(clauses[i].doc) >= 3); const gB = langGroupsOf(clauses, idxB);
  const docShare = (yv) => { // leave-one-out share inside the document, prior from the language outside the document
    const S = new Float64Array(clauses.length * 27); const langC = new Map(), langN = new Map();
    for (const i of idxB) { const l = clauses[i].lang; if (!langC.has(l)) { langC.set(l, new Float64Array(27)); langN.set(l, 0); } langC.get(l)[yv[i]]++; langN.set(l, langN.get(l) + 1); }
    const dC = new Map(), dN = new Map(); for (const i of idxB) { const d = clauses[i].doc; if (!dC.has(d)) { dC.set(d, new Float64Array(27)); dN.set(d, 0); } dC.get(d)[yv[i]]++; dN.set(d, dN.get(d) + 1); }
    const dLangC = new Map(); // doc -> counts of its own language inside that doc are dC; prior excludes the doc
    for (const i of idxB) { const d = clauses[i].doc, l = clauses[i].lang; const nd = dN.get(d), cd = dC.get(d), cl = langC.get(l), nl = langN.get(l); for (let k = 0; k < 27; k++) { const prior = nl - nd > 0 ? (cl[k] - cd[k]) / (nl - nd) : 1 / 27; S[i * 27 + k] = (cd[k] - (yv[i] === k ? 1 : 0) + prior) / (nd - 1 + 1); } }
    return S;
  };
  const yB = new Int16Array(clauses.length).fill(-1); for (const i of idxB) yB[i] = y27[i];
  const Sdoc = docShare(yB); const rows = clauses.map((c) => fam(c, ["G", "R", "U"])); const Sg = heldoutScores(rows, yB, idxB, clauses, 27, opts);
  const nB = Array.from({ length: 27 }, (_, k) => idxB.filter((i) => yB[i] === k).length); const cellsB = Array.from({ length: 27 }, (_, k) => k).filter((k) => nB[k] >= 50);
  const aucs = (S, y, g) => macroAuc(S, y, 27, g, 5, cellsB); const d0 = aucs(Sdoc, yB, gB), g0 = aucs(Sg, yB, gB);
  const r1 = rng(SEED + 3); const nullsPer = []; for (let b = 0; b < REPS; b++) { const yp = permuteWithinLang(yB, gB, r1); nullsPer.push(macroAuc(docShare(yp), yp, 27, gB, 5, cellsB)); }
  const langsAll = [...gB.keys()];
  const per = cellsB.map((k, t) => { const o = {}; for (const l of langsAll) { const d = d0[t].per[l], g = g0[t].per[l]; if (!d || !g) continue; const nm = mean(nullsPer.map((r) => (r[t].per[l] ? r[t].per[l][0] : NaN))); o[l] = { aucDocRaw: d[0], docNullMean: nm, aucDocCorrected: d[0] - nm + 0.5, aucGrammar: g[0], delta: d[0] - nm + 0.5 - g[0] }; } return o; });
  const stat = (ls) => mean(per.map((o) => mean(ls.filter((l) => o[l]).map((l) => o[l].delta))));
  const rl = rng(SEED + 6); const bsAll = [], bsCell = cellsB.map(() => []); for (let b = 0; b < BOOTS; b++) { const ls = langsAll.map(() => langsAll[Math.floor(rl() * langsAll.length)]); bsAll.push(stat(ls)); per.forEach((o, t) => bsCell[t].push(mean(ls.filter((l) => o[l]).map((l) => o[l].delta)))); }
  out.B = { nSentences: idxB.length, nDocs: docN.size, nLanguages: langsAll.length, cells: cellsB.map((k, t) => { const o = per[t]; const ls = Object.keys(o); return { cell: CELLS[k], nLabels: nB[k], nLanguages: ls.length, aucDocRaw: mean(ls.map((l) => o[l].aucDocRaw)), docNullMean: mean(ls.map((l) => o[l].docNullMean)), aucDocCorrected: mean(ls.map((l) => o[l].aucDocCorrected)), aucGrammar: mean(ls.map((l) => o[l].aucGrammar)), delta: mean(ls.map((l) => o[l].delta)), ci: ci(bsCell[t]) }; }), meanDelta: stat(langsAll), meanCI: ci(bsAll) };
  // axes (descriptive)
  out.B.axes = {}; for (const a of Object.keys(AXES)) { const ya = new Int16Array(clauses.length).fill(-1); for (const i of idxB) ya[i] = AXES[a](y27[i]); const cnt = new Map(), cd = new Map(), lang = new Map(); const S3 = new Float64Array(clauses.length * 3);
    for (const i of idxB) { const d = clauses[i].doc, l = clauses[i].lang; if (!cd.has(d)) cd.set(d, [0, 0, 0, 0]); if (!lang.has(l)) lang.set(l, [0, 0, 0, 0]); cd.get(d)[ya[i]]++; cd.get(d)[3]++; lang.get(l)[ya[i]]++; lang.get(l)[3]++; }
    for (const i of idxB) { const d = clauses[i].doc, l = clauses[i].lang; const D = cd.get(d), Lg = lang.get(l); for (let v = 0; v < 3; v++) { const prior = Lg[3] - D[3] > 0 ? (Lg[v] - D[v]) / (Lg[3] - D[3]) : 1 / 3; S3[i * 3 + v] = (D[v] - (ya[i] === v ? 1 : 0) + prior) / D[3]; } }
    const Sa = heldoutScores(rows, ya, idxB, clauses, 3, opts); const da = macroAuc(S3, ya, 3, gB, 5), ga = macroAuc(Sa, ya, 3, gB, 5); out.B.axes[a] = AXVAL[a].map((nm, v) => ({ value: nm, aucDoc: da[v].auc, aucGrammar: ga[v].auc, n: da[v].nPos })); }
  console.error("B mean delta", out.B.meanDelta?.toFixed(3), out.B.meanCI.map((x) => x?.toFixed(3)).join(".."));
}
// ---------- Test C: genericity composite for Pattern ----------
{
  const conds = [(c) => c.A.has("F:Aspect=Hab"), (c) => !c.A.has("U:PROPN"), (c) => c.Gset.has("Tense=Pres"), (c) => !c.A.has("F:Person=1") && !c.A.has("F:Person=2"), (c) => c.A.has("R:cop")];
  const score = new Float64Array(clauses.length); const single = conds.map(() => new Float64Array(clauses.length)); for (const i of idx) { conds.forEach((f, t) => { const v = f(clauses[i]) ? 1 : 0; single[t][i] = v; score[i] += v; }); }
  const test = (idxSet, isPos) => { const g = langGroupsOf(clauses, idxSet); const pos = new Uint8Array(clauses.length); for (const i of idxSet) pos[i] = isPos(i) ? 1 : 0;
    const macro = (sc, gg) => { let s = 0, n = 0; for (const [, ix] of gg) { let p = 0; for (const i of ix) p += pos[i]; if (p < 5 || ix.length - p < 5) continue; const a = auc(sc, pos, ix); if (!Number.isNaN(a)) { s += a; n++; } } return n ? s / n : NaN; };
    const a0 = macro(score, g); const bt = docBootstrapper((i) => clauses[i].doc, idxSet, SEED + 4); const bs = []; for (let b = 0; b < BOOTS; b++) bs.push(macro(score, langGroupsOf(clauses, bt())));
    const r2 = rng(SEED + 5); const nul = []; const yy = Int16Array.from(clauses.map((_, i) => pos[i])); for (let b = 0; b < REPS; b++) { const yp = permuteWithinLang(yy, g, r2); for (const i of idxSet) pos[i] = yp[i]; nul.push(macro(score, g)); for (const i of idxSet) pos[i] = yy[i]; }
    const singles = single.map((s) => macro(s, g)); return { n: idxSet.length, nPos: idxSet.filter((i) => pos[i]).length, auc: a0, ci: ci(bs), nullQ975: quantile(nul.filter((z) => !Number.isNaN(z)), 0.975), singleConditionAucs: singles }; };
  out.C.patternVsRest = test(idx, (i) => y27[i] % 3 === 2); const noGround = idx.filter((i) => y27[i] % 3 !== 0); out.C.patternVsFigure = test(noGround, (i) => y27[i] % 3 === 2);
  out.C.conditions = ["Aspect=Hab", "no PROPN", "Tense=Pres on predicate", "no 1st/2nd person", "copula present"];
  console.error("C pattern AUC", out.C.patternVsRest.auc?.toFixed(3), out.C.patternVsRest.ci.map((x) => x?.toFixed(3)).join(".."), "null", out.C.patternVsRest.nullQ975?.toFixed(3));
}
fs.writeFileSync(A.out || `results/r4-main-${SET}${A.smoke ? "-smoke" : ""}.json`, JSON.stringify(out));
