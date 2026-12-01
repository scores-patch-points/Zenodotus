// t4_excl.mjs — PREREG-4 Test D: are significant (feature, cell) lifts mostly depletions? One label set per run.
// node t4_excl.mjs --set C --reps 500 --out results/r4-excl-C.json [--smoke planted]
import fs from "node:fs";
import { loadClauses, CELLS } from "./lib/model.mjs";
import { langGroupsOf, permuteWithinLang } from "./lib/eval.mjs";
import { rng, bhAdjust } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const SET = A.set || "C"; const REPS = +(A.reps || 500); const SEED = 20261127;
const { clauses, names } = await loadClauses("data/joined.jsonl");
const y = labelVector(clauses, SET, A.smoke); const idx = idxOf(y); const groups = langGroupsOf(clauses, idx);
const nCell = Array.from({ length: 27 }, (_, k) => idx.filter((i) => y[i] === k).length); const cells = Array.from({ length: 27 }, (_, k) => k).filter((k) => nCell[k] >= 50);
// feature list: G items in >= 50 sentences; UPOS and base relations in >= 200 sentences
const feats = []; const add = (name, test) => { const mem = idx.filter(test); feats.push({ name, mem }); };
const gSet = new Map(), uSet = new Map(), rSet = new Map();
for (const i of idx) { for (const s of clauses[i].Gset) gSet.set(s, (gSet.get(s) || 0) + 1); for (const j of clauses[i].x.U) uSet.set(names[j], (uSet.get(names[j]) || 0) + 1); for (const j of clauses[i].x.R) rSet.set(names[j], (rSet.get(names[j]) || 0) + 1); }
for (const [s, n] of gSet) if (n >= 50) add(`G:${s}`, (i) => clauses[i].Gset.has(s));
for (const [s, n] of uSet) if (n >= 200) { const id = s; add(s, (i) => [...clauses[i].x.U].some((j) => names[j] === id)); }
for (const [s, n] of rSet) if (n >= 200) { const id = s; add(s, (i) => [...clauses[i].x.R].some((j) => names[j] === id)); }
const langIx = new Map([...groups.keys()].map((l, t) => [l, t])); const L = groups.size;
const base = new Float64Array(L * 27), nl = new Float64Array(L); for (const i of idx) { nl[langIx.get(clauses[i].lang)]++; base[langIx.get(clauses[i].lang) * 27 + y[i]]++; }
const lang = new Int16Array(clauses.length).fill(-1); for (const i of idx) lang[i] = langIx.get(clauses[i].lang);
const pairs = []; // [feature index, cell, E]
feats.forEach((f, fi) => { const nA = new Float64Array(L); for (const i of f.mem) nA[lang[i]]++; for (const k of cells) { let E = 0; for (let l = 0; l < L; l++) if (nl[l] > 0 && nA[l] > 0) E += nA[l] * base[l * 27 + k] / nl[l]; if (E >= 10) pairs.push({ fi, k, E }); } });
const counts = (yv) => pairs.map((p) => { let o = 0; for (const i of feats[p.fi].mem) if (yv[i] === p.k) o++; return o; });
const lift = (o, E) => Math.log2((o + 0.5) / (E + 0.5));
const O0 = counts(y); const L0 = pairs.map((p, t) => lift(O0[t], p.E));
const r = rng(SEED + 7); const ge = new Int32Array(pairs.length), le = new Int32Array(pairs.length);
for (let b = 0; b < REPS; b++) { const yp = permuteWithinLang(y, groups, r); const Ob = counts(yp); pairs.forEach((p, t) => { const lb = lift(Ob[t], p.E); if (lb >= L0[t]) ge[t]++; if (lb <= L0[t]) le[t]++; }); }
const pv = pairs.map((p, t) => Math.min(1, 2 * Math.min((1 + ge[t]) / (1 + REPS), (1 + le[t]) / (1 + REPS)))); const q = bhAdjust(pv);
const sig = pairs.map((p, t) => ({ feature: feats[p.fi].name, cell: CELLS[p.k], O: O0[t], E: +p.E.toFixed(1), lift: L0[t], p: pv[t], q: q[t] })).filter((x) => x.q < 0.05);
const pos = sig.filter((x) => x.lift > 0).length, neg = sig.filter((x) => x.lift < 0).length, n = pos + neg;
const binom = (k, n) => { let s = 0; const lc = (a, b) => { let v = 0; for (let i = 1; i <= b; i++) v += Math.log((a - b + i) / i); return v; }; for (let j = 0; j <= Math.min(k, n - k); j++) s += Math.exp(lc(n, j) + n * Math.log(0.5)); return Math.min(1, 2 * s); };
const out = { set: SET, smoke: A.smoke || null, seed: SEED, reps: REPS, nFeatures: feats.length, nCells: cells.length, nPairs: pairs.length, significant: n, enrichments: pos, depletions: neg, depletionShare: n ? neg / n : NaN, binomialP: n ? binom(neg, n) : NaN, top: { depletions: sig.filter((x) => x.lift < 0).sort((a, b) => a.lift - b.lift).slice(0, 12), enrichments: sig.filter((x) => x.lift > 0).sort((a, b) => b.lift - a.lift).slice(0, 12) } };
fs.writeFileSync(A.out || `results/r4-excl-${SET}${A.smoke ? "-smoke" : ""}.json`, JSON.stringify(out)); console.log(SET, "pairs", pairs.length, "significant", n, "enrichments", pos, "depletions", neg, "share", out.depletionShare?.toFixed(3), "p", out.binomialP?.toFixed(4));
