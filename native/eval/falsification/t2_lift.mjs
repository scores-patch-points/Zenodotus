// t2_lift.mjs — run 2, R2-B: lift of the kernel's Ground-cell placements (measured and declared) on each rater's own labels. Copy of t_lift.mjs with another probe list.
// Statistic: lift of the claimed cell among clauses carrying the probe, within-language expected counts; nulls N1 (labels) and N2 (probe) within language; doc bootstrap.
// node t_lift.mjs --set C --reps 500 --boots 1000 [--smoke planted|null]
import fs from "node:fs";
import { loadClauses, CELLS, CELL_IX } from "./lib/model.mjs";
import { langGroupsOf, permuteWithinLang } from "./lib/eval.mjs";
import { rng, shuffle, quantile, groupBy, bhAdjust, wilson } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const REPS = +(A.reps || 500), BOOTS = +(A.boots || 1000); const K = 27, FLOOR = 50;
const { clauses, CELL_OF_GRAMMAR } = await loadClauses("data/joined.jsonl");
const ug = await import(`${process.env.KHORA || "/set-KHORA-to-a-khora-checkout-at-94b4e89"}/native/kernel/universal-grammar.js`);
const G_DIMS = ["Mood", "Voice", "Tense", "Aspect", "VerbForm", "Person", "Number", "Polarity", "Evident", "Reflex", "Case"];
const probes = [];
for (const dim of G_DIMS) for (const v of (ug.UD_FEATURES[dim] || [])) { const a = ug.addressOfFeature(dim, v); if (a && a.grain === "Ground") probes.push({ group: "R2B", name: `G:${dim}=${v}`, basis: a.basis, target: a.cell, pres: (c) => c.Gset.has(`${dim}=${v}`) }); }
function run(SET) {
  const y = labelVector(clauses, SET, A.smoke); const idxSet = idxOf(y); const groups = langGroupsOf(clauses, idxSet);
  const langs = [...groups.keys()]; const L = langs.length; const lix = new Map(langs.map((l, t) => [l, t]));
  const lang = new Int16Array(clauses.length).fill(-1); for (const i of idxSet) lang[i] = lix.get(clauses[i].lang);
  const base = (w) => { const cnt = new Float64Array(L * K), nl = new Float64Array(L); for (const i of idxSet) { const wi = w ? w[i] : 1; if (!wi) continue; nl[lang[i]] += wi; cnt[lang[i] * K + y[i]] += wi; } return { cnt, nl }; };
  const stat = (members, yv, w, B) => { const O = new Float64Array(K), nA = new Float64Array(L); for (const i of members) { const wi = w ? w[i] : 1; if (!wi) continue; O[yv[i]] += wi; nA[lang[i]] += wi; } const E = new Float64Array(K); for (let l = 0; l < L; l++) if (B.nl[l] > 0 && nA[l] > 0) for (let k = 0; k < K; k++) E[k] += nA[l] * B.cnt[l * K + k] / B.nl[l]; return { O, E }; };
  const liftOf = (O, E, k) => Math.log2((O[k] + 0.5) / (E[k] + 0.5));
  const rankOf = (O, E, k) => { const lk = liftOf(O, E, k); let r = 1; for (let j = 0; j < K; j++) if (j !== k && liftOf(O, E, j) > lk) r++; return r; };
  const B0 = base(null);
  const r1 = rng(1101), r2 = rng(1103); const yPerm = [], idxPerm = [];
  for (let b = 0; b < REPS; b++) { yPerm.push(permuteWithinLang(y, groups, r1)); const p = new Int32Array(clauses.length); for (const [, idx] of groups) { const q = idx.slice(); shuffle(q, r2); idx.forEach((i, t) => { p[i] = q[t]; }); } idxPerm.push(p); }
  const dg = groupBy(idxSet.length, (t) => clauses[idxSet[t]].doc); const docs = [...dg.values()].map((v) => v.map((t) => idxSet[t]));
  const rb = rng(1107); const W = []; const Bb = []; for (let b = 0; b < BOOTS; b++) { const w = new Float64Array(clauses.length); for (let t = 0; t < docs.length; t++) for (const i of docs[Math.floor(rb() * docs.length)]) w[i]++; W.push(w); Bb.push(base(w)); }
  const res = [];
  for (const pr of probes) {
    const pres = new Uint8Array(clauses.length); for (const i of idxSet) pres[i] = pr.pres(clauses[i]) ? 1 : 0;
    const members = idxSet.filter((i) => pres[i]); const n = members.length;
    const rec = { group: pr.group, name: pr.name, concept: pr.concept, basis: pr.basis, fit: pr.fit, target: pr.target, n, floorMet: n >= FLOOR };
    const { O, E } = stat(members, y, null, B0); const ki = pr.target ? CELL_IX[pr.target] : null;
    rec.top = CELLS.map((c, k) => [c, liftOf(O, E, k), O[k], E[k]]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, l, o, e]) => ({ cell: c, lift: +l.toFixed(3), O: o, E: +e.toFixed(1) }));
    if (ki !== null && ki !== undefined && n >= 1) {
      rec.lift = liftOf(O, E, ki); rec.O = O[ki]; rec.E = E[ki]; rec.rank = rankOf(O, E, ki);
      const o1 = [], o2 = [], rk1 = [], rk2 = [];
      for (let b = 0; b < REPS; b++) { const s1 = stat(members, yPerm[b], null, B0); o1.push(s1.O[ki]); rk1.push(rankOf(s1.O, s1.E, ki)); const m2 = idxSet.filter((i) => pres[idxPerm[b][i]]); const s2 = stat(m2, y, null, B0); o2.push(s2.O[ki]); rk2.push(rankOf(s2.O, s2.E, ki)); }
      rec._o1 = o1; rec._o2 = o2;
      const ob = [], eb = []; const lb = [];
      for (let b = 0; b < BOOTS; b++) { const s = stat(members, y, W[b], Bb[b]); ob.push(s.O[ki]); eb.push(s.E[ki]); lb.push(liftOf(s.O, s.E, ki)); }
      rec._ob = ob; rec._eb = eb; rec.ci = [quantile(lb, 0.025), quantile(lb, 0.975)];
      const pge = (arr, v) => (1 + arr.filter((x) => x >= v).length) / (1 + arr.length), ple = (arr, v) => (1 + arr.filter((x) => x <= v).length) / (1 + arr.length);
      rec.p1 = pge(o1, O[ki]); rec.p2 = pge(o2, O[ki]); rec.pRank1 = ple(rk1, rec.rank); rec.pRank2 = ple(rk2, rec.rank);
    }
    res.push(rec);
  }
  // pooled per target cell (H2)
  const pooled = [];
  for (const cell of new Set(res.filter((r) => r.group === "R2B" && r.floorMet).map((r) => r.target))) {
    const rs = res.filter((r) => r.group === "R2B" && r.floorMet && r.target === cell); const sum = (f) => rs.reduce((s, r) => s + f(r), 0);
    const Oo = sum((r) => r.O), Ee = sum((r) => r.E); const lf = (o, e) => Math.log2((o + 0.5) / (e + 0.5));
    const o1 = Array.from({ length: REPS }, (_, b) => sum((r) => r._o1[b])), o2 = Array.from({ length: REPS }, (_, b) => sum((r) => r._o2[b]));
    const lb = Array.from({ length: BOOTS }, (_, b) => lf(sum((r) => r._ob[b]), sum((r) => r._eb[b])));
    pooled.push({ cell, nValues: rs.length, values: rs.map((r) => r.name), O: Oo, E: Ee, lift: lf(Oo, Ee), ci: [quantile(lb, 0.025), quantile(lb, 0.975)], p1: (1 + o1.filter((v) => v >= Oo).length) / (1 + REPS), p2: (1 + o2.filter((v) => v >= Oo).length) / (1 + REPS), q975_1: quantile(o1.map((o) => lf(o, Ee)), 0.975), q975_2: quantile(o2.map((o) => lf(o, Ee)), 0.975) });
  }
  const pj = bhAdjust(pooled.map((p) => Math.max(p.p1, p.p2))); pooled.forEach((p, t) => { p.bhMaxP = pj[t]; });
  for (const r of res) { delete r._o1; delete r._o2; delete r._ob; delete r._eb; }
  return { set: SET, n: idxSet.length, langs, probes: res, pooled };
}
const out = { reps: REPS, boots: BOOTS, floor: FLOOR, seed: 20261125, probes: probes.length, sets: {} };
for (const SET of A.smoke ? ["claude"] : ["claude", "gpt4"]) { out.sets[SET] = run(SET); console.error("lift set", SET, "done"); }
fs.writeFileSync(A.out || `results/r2-lift${A.smoke ? "-smoke-" + A.smoke : ""}.json`, JSON.stringify(out));
const s = out.sets[Object.keys(out.sets)[0]]; console.log("probes", out.probes);
for (const p of s.pooled) console.log(p.cell.padEnd(11), "values", p.nValues, "lift", p.lift.toFixed(3), "ci", p.ci.map((v) => v.toFixed(2)).join(".."), "p1", p.p1.toFixed(3), "p2", p.p2.toFixed(3));
