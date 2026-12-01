// t5_negation.mjs — PREREG-5: named placements of negation (kernel, sheet, data), union feature, paired separations. Writes results/r5-negation.json and results/REPORT-5.md.
// node t5_negation.mjs --reps 500 --boots 1000 [--smoke plantedN]
import fs from "node:fs";
import { loadClauses, CELLS, CELL_IX } from "./lib/model.mjs";
import { langGroupsOf, permuteWithinLang } from "./lib/eval.mjs";
import { rng, shuffle, quantile, groupBy, bhAdjust } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const REPS = +(A.reps || 500), BOOTS = +(A.boots || 1000), SEED = 20261128, K = 27, FLOOR = 50;
const { clauses } = await loadClauses("data/joined.jsonl");
const neg = (c) => c.A.has("F:Polarity=Neg"), pron = (c) => c.A.has("F:PronType=Neg");
const FEATURES = { F1: { name: "Polarity=Neg", f: neg }, F2: { name: "PronType=Neg", f: pron }, F3: { name: "Polarity=Neg or PronType=Neg", f: (c) => neg(c) || pron(c) }, F4: { name: "Polarity=Pos", f: (c) => c.A.has("F:Polarity=Pos") } };
const SRC = { "DEF·Ground": "kernel K1 (Polarity); sheet-free", "NUL·Ground": "sheet S1 (clausal negation)", "NUL·Figure": "sheet S2 (constituent negation, negative existential; my proxy)", "DEF·Figure": "data D1 (runs 1-2, same sentences)", "SIG·Figure": "kernel K2 (PronType home cell)" };
const NAMED = ["DEF·Ground", "NUL·Ground", "NUL·Figure", "DEF·Figure"];
const PAIRS = { F1: NAMED, F2: ["SIG·Figure", ...NAMED], F3: NAMED, F4: ["DEF·Ground"] };
const NEEDED = ["DEF·Ground", "NUL·Ground", "NUL·Figure", "DEF·Figure", "SIG·Figure"].map((c) => CELL_IX[c]);
const lift = (o, e) => Math.log2((o + 0.5) / (e + 0.5)); const ci = (v) => { const x = v.filter((z) => !Number.isNaN(z)); return x.length ? [quantile(x, 0.025), quantile(x, 0.975)] : [NaN, NaN]; };
function run(SET) {
  const y = labelVector(clauses, SET, A.smoke); const idx = idxOf(y); const groups = langGroupsOf(clauses, idx); const langs = [...groups.keys()]; const L = langs.length; const lix = new Map(langs.map((l, t) => [l, t]));
  const lang = new Int16Array(clauses.length).fill(-1); for (const i of idx) lang[i] = lix.get(clauses[i].lang);
  const base = (w) => { const cnt = new Float64Array(L * K), nl = new Float64Array(L); for (const i of idx) { const wi = w ? w[i] : 1; if (!wi) continue; nl[lang[i]] += wi; cnt[lang[i] * K + y[i]] += wi; } return { cnt, nl }; };
  const stat = (members, yv, w, B) => { const O = new Float64Array(K), nA = new Float64Array(L); for (const i of members) { const wi = w ? w[i] : 1; if (!wi) continue; O[yv[i]] += wi; nA[lang[i]] += wi; } const E = new Float64Array(K); for (let l = 0; l < L; l++) if (B.nl[l] > 0 && nA[l] > 0) for (let k = 0; k < K; k++) E[k] += nA[l] * B.cnt[l * K + k] / B.nl[l]; return { O, E }; };
  const B0 = base(null); const nLab = Array.from({ length: K }, (_, k) => idx.filter((i) => y[i] === k).length);
  const r1 = rng(SEED + 1), r2 = rng(SEED + 2); const yPerm = [], idxPerm = []; for (let b = 0; b < REPS; b++) { yPerm.push(permuteWithinLang(y, groups, r1)); const p = new Int32Array(clauses.length); for (const [, ix] of groups) { const q = ix.slice(); shuffle(q, r2); ix.forEach((i, t) => { p[i] = q[t]; }); } idxPerm.push(p); }
  const dg = groupBy(idx.length, (t) => clauses[idx[t]].doc); const docs = [...dg.values()].map((v) => v.map((t) => idx[t])); const rb = rng(SEED + 3); const W = [], Bb = []; for (let b = 0; b < BOOTS; b++) { const w = new Float64Array(clauses.length); for (let t = 0; t < docs.length; t++) for (const i of docs[Math.floor(rb() * docs.length)]) w[i]++; W.push(w); Bb.push(base(w)); }
  const out = { set: SET, n: idx.length, labels: Object.fromEntries(NEEDED.map((k) => [CELLS[k], nLab[k]])), features: {} };
  for (const [fk, F] of Object.entries(FEATURES)) {
    const pres = new Uint8Array(clauses.length); for (const i of idx) pres[i] = F.f(clauses[i]) ? 1 : 0; const members = idx.filter((i) => pres[i]); const n = members.length; const o = { name: F.name, n, pairs: [], diffs: [] };
    const s0 = stat(members, y, null, B0); const lifts0 = NEEDED.map((k) => lift(s0.O[k], s0.E[k]));
    const LB = NEEDED.map(() => []); for (let b = 0; b < BOOTS; b++) { const s = stat(members, y, W[b], Bb[b]); NEEDED.forEach((k, t) => LB[t].push(lift(s.O[k], s.E[k]))); }
    const p1 = NEEDED.map(() => 0), p2 = NEEDED.map(() => 0); for (let b = 0; b < REPS; b++) { const s1 = stat(members, yPerm[b], null, B0); const m2 = idx.filter((i) => pres[idxPerm[b][i]]); const s2 = stat(m2, y, null, B0); NEEDED.forEach((k, t) => { if (lift(s1.O[k], s1.E[k]) >= lifts0[t]) p1[t]++; if (lift(s2.O[k], s2.E[k]) >= lifts0[t]) p2[t]++; }); }
    const all27 = Array.from({ length: K }, (_, k) => [k, lift(s0.O[k], s0.E[k])]).sort((a, b) => b[1] - a[1]);
    for (const cell of PAIRS[fk] || []) { const t = NEEDED.indexOf(CELL_IX[cell]); const k = CELL_IX[cell]; const floorMet = n >= FLOOR && nLab[k] >= FLOOR; o.pairs.push({ cell, source: SRC[cell], labels: nLab[k], floorMet, O: s0.O[k], E: +s0.E[k].toFixed(2), lift: lifts0[t], ci: ci(LB[t]), rank: 1 + all27.findIndex((x) => x[0] === k), p1: (1 + p1[t]) / (1 + REPS), p2: (1 + p2[t]) / (1 + REPS) }); }
    o.top3 = all27.slice(0, 3).map(([k, l]) => ({ cell: CELLS[k], lift: +l.toFixed(3) }));
    const names = (PAIRS[fk] || []).filter((c) => nLab[CELL_IX[c]] >= FLOOR); for (let a = 0; a < names.length; a++) for (let b2 = a + 1; b2 < names.length; b2++) { const ta = NEEDED.indexOf(CELL_IX[names[a]]), tb = NEEDED.indexOf(CELL_IX[names[b2]]); o.diffs.push({ a: names[a], b: names[b2], diff: lifts0[ta] - lifts0[tb], ci: ci(LB[ta].map((v, b) => v - LB[tb][b])) }); }
    o._LB = LB; o._lifts0 = lifts0; out.features[fk] = o;
  }
  // E: does the union sharpen DEF·Figure over Polarity=Neg alone?
  const tD = NEEDED.indexOf(CELL_IX["DEF·Figure"]); const d3 = out.features.F3._lifts0[tD] - out.features.F1._lifts0[tD]; out.E = { diff: d3, ci: ci(out.features.F3._LB[tD].map((v, b) => v - out.features.F1._LB[tD][b])) };
  for (const o of Object.values(out.features)) { delete o._LB; delete o._lifts0; }
  // BH over testable pairs of this set
  const tp = []; for (const o of Object.values(out.features)) for (const p of o.pairs) if (p.floorMet) tp.push(p); const q = bhAdjust(tp.map((p) => Math.max(p.p1, p.p2))); tp.forEach((p, t) => { p.bhP = q[t]; p.verdict = !(p.ci[0] > 0) ? "KILLED" : p.bhP < 0.05 ? "SURVIVED" : "WEAKENED"; });
  for (const o of Object.values(out.features)) for (const p of o.pairs) if (!p.floorMet) p.verdict = "UNTESTABLE";
  return out;
}
const sets = A.smoke ? ["C"] : ["C", "claude", "gpt4"]; const res = Object.fromEntries(sets.map((s) => [s, run(s)]));
const cross = (vs) => { const v = vs.filter((x) => x !== "UNTESTABLE"); if (!v.length) return "UNTESTABLE"; if (v.every((x) => x === "SURVIVED")) return "SURVIVED"; if (v.every((x) => x === "KILLED")) return "KILLED"; return "WEAKENED"; };
const verdicts = []; for (const [fk, F] of Object.entries(FEATURES)) for (const cell of PAIRS[fk]) verdicts.push({ feature: F.name, cell, source: SRC[cell], perSet: Object.fromEntries(sets.map((s) => [s, res[s].features[fk].pairs.find((p) => p.cell === cell).verdict])), verdict: cross(sets.map((s) => res[s].features[fk].pairs.find((p) => p.cell === cell).verdict)) });
const separations = []; for (const fk of Object.keys(FEATURES)) { const pairsSeen = new Set(res.C.features[fk].diffs.map((d) => `${d.a}|${d.b}`)); for (const key of pairsSeen) { const [a, b] = key.split("|"); const per = sets.map((s) => res[s].features[fk].diffs.find((d) => d.a === a && d.b === b)).filter(Boolean); const sep = per.length === sets.length && per.every((d) => d.ci[0] > 0 || d.ci[1] < 0) && per.every((d) => Math.sign(d.diff) === Math.sign(per[0].diff)); separations.push({ feature: FEATURES[fk].name, a, b, perSet: Object.fromEntries(sets.map((s, t) => [s, per[t] ? `${per[t].diff.toFixed(3)} (${per[t].ci.map((x) => x.toFixed(3)).join(" to ")})` : "n/a"])), separated: sep }); } }
const sharper = sets.every((s) => res[s].E.ci[0] > 0);
fs.writeFileSync(A.out || `results/r5-negation${A.smoke ? "-smoke" : ""}.json`, JSON.stringify({ seed: SEED, reps: REPS, boots: BOOTS, res, verdicts, separations, unionSharper: sharper }, null, 1));
const f3 = (x) => (x === null || x === undefined || Number.isNaN(x) ? "NA" : (+x).toFixed(3)); const cc = (c) => (c ? `${f3(c[0])} to ${f3(c[1])}` : "NA");
const Lr = ["# REPORT-5 (generated by t5_negation.mjs)", ""]; const row = (...c) => Lr.push("| " + c.join(" | ") + " |"); const hdr = (...c) => { row(...c); row(...c.map(() => "---")); };
Lr.push("## Verdicts per named placement (cross-set rule)", ""); hdr("feature", "cell", "source", ...sets, "verdict"); for (const v of verdicts) row(v.feature, v.cell, v.source, ...sets.map((s) => v.perSet[s]), `**${v.verdict}**`);
for (const s of sets) { Lr.push("", `## ${s}: lifts (n = ${res[s].n}; labels of the named cells ${JSON.stringify(res[s].labels)})`, ""); hdr("feature", "sentences", "cell", "labels", "observed / expected", "lift (95% CI)", "rank/27", "p N1", "p N2", "BH p", "verdict"); for (const o of Object.values(res[s].features)) for (const p of o.pairs) row(o.name, o.n, p.cell, p.labels, `${p.O} / ${p.E}`, p.floorMet ? `${f3(p.lift)} (${cc(p.ci)})` : `${f3(p.lift)} (below floor)`, p.rank, f3(p.p1), f3(p.p2), f3(p.bhP), p.verdict); Lr.push("", "Top three cells by lift per feature: " + Object.values(res[s].features).map((o) => `${o.name}: ${o.top3.map((t) => `${t.cell} ${t.lift}`).join(", ")}`).join("; ")); }
Lr.push("", "## Separation of the named placements (paired lift differences)", ""); hdr("feature", "cell A minus cell B", ...sets, "separated"); for (const x of separations) row(x.feature, `${x.a} minus ${x.b}`, ...sets.map((s) => x.perSet[s]), x.separated);
Lr.push("", "## E: does the union sharpen DEF·Figure over Polarity=Neg alone?", ""); hdr("set", "lift(union) minus lift(Polarity=Neg)"); for (const s of sets) row(s, `${f3(res[s].E.diff)} (${cc(res[s].E.ci)})`); Lr.push("", `Sharper in every set: ${sharper}`);
fs.writeFileSync(A.smoke ? "results/smoke-REPORT-5.md" : "results/REPORT-5.md", Lr.join("\n") + "\n"); console.log(verdicts.map((v) => `${v.feature} -> ${v.cell}: ${v.verdict}`).join("\n")); console.log("union sharper:", sharper);
