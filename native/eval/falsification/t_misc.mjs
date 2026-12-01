// t_misc.mjs — H5 sentence-level, H6(i) label-level redundancy, test 8a (entity shares of the lexical report). node t_misc.mjs [--reps 500 --boots 1000]
import fs from "node:fs";
import readline from "node:readline";
import path from "node:path";
import { loadClauses, CELLS, CELL_IX } from "./lib/model.mjs";
import { rng, shuffle, quantile, nmi, entropy, groupBy } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const REPS = +(A.reps || 500), BOOTS = +(A.boots || 1000);
const { clauses } = await loadClauses("data/joined.jsonl"); const out = { seed: 20261124, h5: {}, h6: {}, t8a: {} };
const mh = (idx, pres, isG) => { const by = new Map(); for (const i of idx) { const l = clauses[i].lang; const o = by.get(l) ?? [0, 0, 0, 0]; const g = isG(i), p = pres(i); o[p ? (g ? 0 : 1) : (g ? 2 : 3)]++; by.set(l, o); } let num = 0, den = 0; for (const [a, b, c, d] of by.values()) { const n = a + b + c + d; num += a * d / n; den += b * c / n; } return den ? num / den : NaN; };
for (const SET of A.smoke ? ["C"] : ["C", "claude", "gpt4"]) {
  const y = labelVector(clauses, SET, A.smoke); const idx = idxOf(y); const pres = (i) => clauses[i].A.has("R:advcl") || clauses[i].A.has("R:acl"); const isG = (i) => CELLS[y[i]].endsWith("Ground");
  const obs = mh(idx, pres, isG); const dg = groupBy(idx.length, (t) => clauses[idx[t]].doc); const docs = [...dg.values()].map((v) => v.map((t) => idx[t])); const r = rng(5); const bs = [];
  for (let b = 0; b < BOOTS; b++) { const pick = []; for (let q = 0; q < docs.length; q++) for (const i of docs[Math.floor(r() * docs.length)]) pick.push(i); bs.push(mh(pick, pres, isG)); }
  const byLang = new Map(); for (const i of idx) { const l = clauses[i].lang; if (!byLang.has(l)) byLang.set(l, []); byLang.get(l).push(i); } const nul = []; const r2 = rng(6);
  for (let b = 0; b < REPS; b++) { const gv = new Map(); for (const [, ix] of byLang) { const v = ix.map((i) => isG(i)); shuffle(v, r2); ix.forEach((i, t) => gv.set(i, v[t])); } nul.push(mh(idx, pres, (i) => gv.get(i))); }
  const withSub = idx.filter(pres), without = idx.filter((i) => !pres(i));
  out.h5[SET] = { n: idx.length, nWithSub: withSub.length, groundShareWith: withSub.filter(isG).length / withSub.length, groundShareWithout: without.filter(isG).length / without.length, orMH: obs, ci: [quantile(bs, 0.025), quantile(bs, 0.975)], nullQ975: quantile(nul, 0.975), p: (1 + nul.filter((v) => v >= obs).length) / (1 + REPS) };
}
{ // H6(i): operator vs grain in C (all) and in the Ground/Figure subset
  const y = labelVector(clauses, "C", A.smoke); const idx = idxOf(y); const op = (i) => Math.floor(y[i] / 3), gr = (i) => y[i] % 3;
  const calc = (pick) => ({ nmi: nmi(pick.map(op), pick.map(gr)), hGrainGivenOpOverHGrain: (() => { const hg = entropy([0, 1, 2].map((g) => pick.filter((i) => gr(i) === g).length)); let h = 0; for (let o = 0; o < 9; o++) { const sub = pick.filter((i) => op(i) === o); if (sub.length) h += (sub.length / pick.length) * entropy([0, 1, 2].map((g) => sub.filter((i) => gr(i) === g).length)); } return hg ? h / hg : NaN; })() });
  const dg = groupBy(idx.length, (t) => clauses[idx[t]].doc); const docs = [...dg.values()].map((v) => v.map((t) => idx[t])); const r = rng(8);
  for (const [name, sub] of [["all27", idx], ["groundFigure", idx.filter((i) => gr(i) !== 2)]]) { const ss = new Set(sub); const dd = docs.map((d) => d.filter((i) => ss.has(i))).filter((d) => d.length); const bs = []; for (let b = 0; b < BOOTS; b++) { const pick = []; for (let q = 0; q < dd.length; q++) for (const i of dd[Math.floor(r() * dd.length)]) pick.push(i); bs.push(calc(pick)); } const o = calc(sub); out.h6[name] = { n: sub.length, nmi: o.nmi, nmiCI: [quantile(bs.map((b) => b.nmi), 0.025), quantile(bs.map((b) => b.nmi), 0.975)], condEntropyRatio: o.hGrainGivenOpOverHGrain, condEntropyRatioCI: [quantile(bs.map((b) => b.hGrainGivenOpOverHGrain), 0.025), quantile(bs.map((b) => b.hGrainGivenOpOverHGrain), 0.975)] }; }
}
if (!A.smoke) { // 8a: grain shares among consensus clauses in Corpus A and B (whole classified files, not only joined)
  const OPMAP = { ALT: "DEF", SUP: "EVA" }, GR = { ENTITY: "Figure", CONDITION: "Ground", PATTERN: "Pattern" }; const cell = (c) => c ? `${OPMAP[c.operator] || c.operator}·${GR[c.q3]}` : null;
  for (const [name, run] of [["A (run_2026-03-15, UD)", "run_2026-03-15_122636"], ["B (run_2026-03-19, specialist English)", "run_2026-03-19_144302"]]) {
    const BASE = path.join(process.env.HOME, "Documents/2.0_run/eo-lexical-analysis-2.0-main", run); const cnt = { recomputed: { Ground: 0, Figure: 0, Pattern: 0, n: 0 }, file: { Ground: 0, Figure: 0, Pattern: 0, n: 0 } }; const cells = {}; let total = 0;
    for await (const line of readline.createInterface({ input: fs.createReadStream(path.join(BASE, "classified.jsonl")) })) { const d = JSON.parse(line); total++; const a = cell(d.classifications.claude), b = cell(d.classifications.gpt4); if (a && a === b) { cnt.recomputed[a.split("·")[1]]++; cnt.recomputed.n++; cells[a] = (cells[a] || 0) + 1; } if (d.consensus) { const f = cell(d.consensus); cnt.file[f.split("·")[1]]++; cnt.file.n++; } }
    out.t8a[name] = { classified: total, ...Object.fromEntries(Object.entries(cnt).map(([k, v]) => [k, { n: v.n, GroundShare: v.Ground / v.n, FigureShare: v.Figure / v.n, PatternShare: v.Pattern / v.n }])), topCells: Object.entries(cells).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c, n]) => [c, n]) };
  }
}
fs.writeFileSync(A.out || `results/misc${A.smoke ? "-smoke" : ""}.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out.h5.C), JSON.stringify(out.h6.all27), JSON.stringify(out.t8a, null, 0).slice(0, 400));
