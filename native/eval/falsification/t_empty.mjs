// t_empty.mjs — test 7: family-wise marker search for every cell (the 5 "empty" cells and 13 filled positive controls), Mantel-Haenszel z stratified by language, max-|z| permutation.
// Also: expected count of consensus under rater independence, and language concentration. node t_empty.mjs --reps 500 [--smoke planted|null]
import fs from "node:fs";
import readline from "node:readline";
import path from "node:path";
import { loadClauses, CELLS, CELL_IX } from "./lib/model.mjs";
import { rng, shuffle, quantile } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const REPS = +(A.reps || 500); const MINDF = 10;
const { clauses, names } = await loadClauses("data/joined.jsonl");
const dict = new Map(); const fnames = []; const id = (s) => { let i = dict.get(s); if (i === undefined) { i = fnames.length; dict.set(s, i); fnames.push(s); } return i; };
const lens = clauses.map((c) => c.n).sort((a, b) => a - b); const dec = (n) => { let d = 0; while (d < 9 && n > lens[Math.floor((d + 1) * lens.length / 10)]) d++; return d; };
const feats = clauses.map((c) => { const s = new Set(c.A); for (const j of c.x.L) s.add(names[j]); for (const j of c.x.O) s.add(names[j]); for (const j of c.x.G) s.add(names[j]); s.add(`len=d${dec(c.n)}`); return Int32Array.from([...s].map(id)); });
function search(SET, label) {
  const y = labelVector(clauses, SET === "any" ? "any" : SET, A.smoke); const idx = idxOf(y);
  const byLang = new Map(); for (const i of idx) { const l = clauses[i].lang; if (!byLang.has(l)) byLang.set(l, []); byLang.get(l).push(i); }
  const langs = [...byLang.keys()]; const L = langs.length; const J = fnames.length;
  const f = new Float64Array(L * J), nl = new Float64Array(L); langs.forEach((l, t) => { nl[t] = byLang.get(l).length; for (const i of byLang.get(l)) for (const j of feats[i]) f[t * J + j]++; });
  const df = new Float64Array(J); for (let t = 0; t < L; t++) for (let j = 0; j < J; j++) df[j] += f[t * J + j];
  const keep = []; for (let j = 0; j < J; j++) if (df[j] >= MINDF && df[j] < idx.length) keep.push(j);
  const res = {};
  for (let k = 0; k < 27; k++) {
    const posBy = langs.map((l) => byLang.get(l).filter((i) => y[i] === k)); const m = posBy.map((p) => p.length); const M = m.reduce((s, x) => s + x, 0);
    if (M < 5) { res[CELLS[k]] = { positives: M, verdict: "UNTESTABLE (fewer than 5 positives)" }; continue; }
    const act = []; langs.forEach((l, t) => { if (m[t] > 0 && m[t] < nl[t]) act.push(t); });
    const denom = (t, j) => { const n = nl[t], ft = f[t * J + j]; return m[t] * ft * (n - m[t]) * (n - ft) / (n * n * (n - 1)); };
    const zOf = (a) => { const z = new Float64Array(keep.length); for (let q = 0; q < keep.length; q++) { const j = keep[q]; let num = 0, v = 0; for (const t of act) { num += a[t * J + j] - m[t] * f[t * J + j] / nl[t]; v += denom(t, j); } z[q] = v > 0 ? num / Math.sqrt(v) : 0; } return z; };
    const cnt = (sets) => { const a = new Float64Array(L * J); sets.forEach((p, t) => { for (const i of p) for (const j of feats[i]) a[t * J + j]++; }); return a; };
    const zobs = zOf(cnt(posBy)); const r = rng(1000 + k); const maxNull = [];
    for (let b = 0; b < REPS; b++) { const sets = langs.map((l, t) => { if (m[t] === 0) return []; const arr = byLang.get(l).slice(); for (let q = 0; q < m[t]; q++) { const j = q + Math.floor(r() * (arr.length - q)); [arr[q], arr[j]] = [arr[j], arr[q]]; } return arr.slice(0, m[t]); }); const z = zOf(cnt(sets)); let mx = 0; for (const v of z) if (Math.abs(v) > mx) mx = Math.abs(v); maxNull.push(mx); }
    const order = [...zobs.keys()].sort((a, b) => Math.abs(zobs[b]) - Math.abs(zobs[a])).slice(0, 10);
    const top = order.map((q) => { const j = keep[q]; const dirs = act.filter((t) => { const posRate = posBy[t].filter((i) => feats[i].includes(j)).length / m[t]; const negRate = (f[t * J + j] - posBy[t].filter((i) => feats[i].includes(j)).length) / (nl[t] - m[t]); return zobs[q] > 0 ? posRate > negRate : posRate < negRate; }).length; return { feature: fnames[j], z: +zobs[q].toFixed(2), adjP: (1 + maxNull.filter((v) => v >= Math.abs(zobs[q])).length) / (1 + REPS), langsAgree: `${dirs}/${act.length}`, dfInSet: df[j] }; });
    res[CELLS[k]] = { positives: M, languagesWithPositives: act.length, familyWiseP: top.length ? top[0].adjP : NaN, maxNullQ95: quantile(maxNull, 0.95), maxNullQ975: quantile(maxNull, 0.975), nFeaturesTested: keep.length, top };
    console.error(SET, CELLS[k], "positives", M, "fwP", res[CELLS[k]].familyWiseP);
  }
  return { set: SET, n: idx.length, cells: res };
}
const out = { reps: REPS, minDf: MINDF, seed: 20261124, sets: {} };
for (const SET of A.smoke ? ["C"] : ["C", "any"]) out.sets[SET] = search(SET);
if (!A.smoke) { // expected agreement under rater independence, and language concentration of the consensus positives
  const BASE = path.join(process.env.HOME, "Documents/2.0_run/eo-lexical-analysis-2.0-main/run_2026-03-15_122636"); const OPMAP = { ALT: "DEF", SUP: "EVA" }, GR = { ENTITY: "Figure", CONDITION: "Ground", PATTERN: "Pattern" }; const cell = (c) => c ? `${OPMAP[c.operator] || c.operator}·${GR[c.q3]}` : null;
  const per = new Map(); for await (const line of readline.createInterface({ input: fs.createReadStream(path.join(BASE, "classified.jsonl")) })) { const d = JSON.parse(line); const a = cell(d.classifications.claude), b = cell(d.classifications.gpt4); const o = per.get(d.language) ?? { n: 0, a: {}, b: {}, both: {} }; o.n++; o.a[a] = (o.a[a] || 0) + 1; o.b[b] = (o.b[b] || 0) + 1; if (a === b) o.both[a] = (o.both[a] || 0) + 1; per.set(d.language, o); }
  out.independence = {}; for (const c of CELLS) { let exp = 0, obs = 0; const concentration = {}; for (const [l, o] of per) { exp += o.n * ((o.a[c] || 0) / o.n) * ((o.b[c] || 0) / o.n); obs += o.both[c] || 0; if (o.both[c]) concentration[l] = o.both[c]; } out.independence[c] = { observedBoth: obs, expectedIfIndependent: +exp.toFixed(2), byLanguage: concentration }; }
}
fs.writeFileSync(A.out || `results/empty${A.smoke ? "-smoke-" + A.smoke : ""}.json`, JSON.stringify(out));
for (const c of ["EVA·Figure", "NUL·Ground", "SEG·Figure"]) { const r = out.sets.C.cells[c]; if (r && r.top) console.log(c, "pos", r.positives, "fwP", r.familyWiseP, JSON.stringify(r.top.slice(0, 3).map((t) => [t.feature, t.z, t.adjP]))); }
