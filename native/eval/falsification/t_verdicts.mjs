// t_verdicts.mjs — applies PREREG section 3 and AMENDMENTS A3 to the raw result files. No threshold here was chosen after seeing results.
// node t_verdicts.mjs [--smoke]  ->  results/verdicts.json, results/TABLE.md
import fs from "node:fs";
import { NON_PATTERN, FILLED13, EMPTY5 } from "./lib/model.mjs";
import { wilson, bhAdjust } from "./lib/stats.mjs";
const SM = process.argv.includes("--smoke");
const ld = (f) => { try { return JSON.parse(fs.readFileSync(f)); } catch { return null; } };
const F = SM ? { s1C: "results/smoke-planted.json", s1claude: null, s1gpt4: null, s2: "results/smoke-s2.json", kappa: "results/smoke-kappa.json", lift: "results/smoke-lift.json", rivals: "results/smoke-rivals.json", empty: "results/smoke-empty.json", misc: "results/smoke-misc.json" }
  : { s1C: "results/s1-C.json", s1claude: "results/s1-claude.json", s1gpt4: "results/s1-gpt4.json", s2: "results/s2-C.json", kappa: "results/kappa.json", lift: "results/lift.json", rivals: "results/rivals.json", empty: "results/empty.json", misc: "results/misc.json" };
const R = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, f ? ld(f) : null]));
const f3 = (x) => (x === null || x === undefined || Number.isNaN(x) ? "NA" : (+x).toFixed(3));
const binomTail = (k, n) => { let s = 0; const lc = (a, b) => { let r = 0; for (let i = 1; i <= b; i++) r += Math.log((a - b + i) / i); return r; }; for (let j = k; j <= n; j++) s += Math.exp(lc(n, j) + n * Math.log(0.5)); return s; };
const pick = (arr, cell) => arr?.find((c) => c.cell === cell);
const out = { cells: {}, global: {} };

function holdsS2(cell) {
  const fa = R.s2?.families?.G; if (!fa) return { ok: null, n: 0 };
  const a = []; for (const v of Object.values(fa)) { const c = pick(v.cells, cell); if (c) a.push(c.auc); }
  if (!a.length) return { ok: false, n: 0, note: "no eligible language" };
  const pos = a.filter((x) => x > 0.5).length; const m = a.reduce((s, x) => s + x, 0) / a.length; const p = binomTail(pos, a.length);
  return { ok: m > 0.5 && p < 0.05, n: a.length, mean: m, above: pos, p };
}
function h1(cell) {
  const r = pick(R.s1C?.families?.G, cell); if (!r) return { v: "UNTESTABLE", why: "no S1 result" };
  if (r.nPos < 50) return { v: "UNTESTABLE", why: `n=${r.nPos} < 50`, auc: r.auc };
  const s2 = holdsS2(cell); const ratersOk = ["s1claude", "s1gpt4"].every((s) => { const rr = pick(R[s]?.families?.G, cell); return rr ? rr.auc > rr.N1.q975 : false; });
  const have = R.s1claude && R.s1gpt4;
  let v; if (!(r.ci[0] > 0.5)) v = "KILLED"; else v = r.auc > r.N1.q975 && r.auc > r.N2.q975 && s2.ok && (have ? ratersOk : true) ? "SURVIVED" : "WEAKENED";
  return { v, auc: r.auc, ci: r.ci, n1: r.N1.q975, n2: r.N2.q975, nPos: r.nPos, nLang: r.nLang, s2, ratersOk: have ? ratersOk : "n/a" };
}
function h2(cell) {
  const nCell = R.s1C?.nLabels?.[cell] ?? 0; const p = R.lift?.sets?.C?.pooled?.find((x) => x.cell === cell); if (!p) return { v: "UNTESTABLE", why: "no table value of this cell has >= 50 clauses" }; if (nCell < 50) return { v: "UNTESTABLE", why: `only ${nCell} consensus labels carry this cell (< 50)`, lift: p.lift, ci: p.ci };
  const ratersOk = ["claude", "gpt4"].every((s) => { const q = R.lift?.sets?.[s]?.pooled?.find((x) => x.cell === cell); return q ? q.lift > Math.max(q.q975_1, q.q975_2) : false; });
  const have = !!(R.lift?.sets?.claude && R.lift?.sets?.gpt4);
  const v = !(p.ci[0] > 0) ? "KILLED" : (p.bhMaxP < 0.05 && (have ? ratersOk : true) ? "SURVIVED" : "WEAKENED");
  return { v, lift: p.lift, ci: p.ci, values: p.values, O: p.O, E: p.E, bhMaxP: p.bhMaxP, ratersOk: have ? ratersOk : "n/a" };
}
function k3b(cell) {
  const c = pick(R.kappa?.b3?.["C/T"]?.cells, cell); if (!c) return { v: "UNTESTABLE", why: "no result" };
  if (c.nT === 0) return { v: "UNTESTABLE", why: "T never produces this cell", nLabel: c.nLabel };
  if (c.nLabel < 50) return { v: "UNTESTABLE", why: `labels n=${c.nLabel} < 50` };
  const have = !!R.kappa?.b3?.["claude/T"]; const ro = ["claude", "gpt4"].every((s) => { const q = pick(R.kappa?.b3?.[`${s}/T`]?.cells, cell); return q && q.ci[0] > 0; });
  const v = !(c.ci[0] > 0) ? "KILLED" : (c.kappa > c.q975 && (have ? ro : true) ? "SURVIVED" : "WEAKENED");
  return { v, kappa: c.kappa, ci: c.ci, q975: c.q975, nT: c.nT, nLabel: c.nLabel, ratersOk: have ? ro : "n/a" };
}
const GRAMM = ["G:", "F:", "R:", "U:", "rootUPOS:", "rootREL:"];
function h3(cell) {
  const e = R.empty?.sets?.C?.cells?.[cell]; if (!e) return { v: "UNTESTABLE", why: "no result" };
  const controls = FILLED13.filter((c) => (R.empty?.sets?.C?.cells?.[c]?.familyWiseP ?? 1) < 0.05).length;
  const base = { positives: e.positives, controlsWithMarker: controls, top: (e.top || []).slice(0, 3) };
  if (e.positives < 20) return { v: "UNTESTABLE", why: `positives n=${e.positives} < 20`, ...base };
  if (controls < 7) return { v: "UNTESTABLE", why: `search insensitive: only ${controls} of 13 filled cells show a family-wise marker`, ...base };
  const sig = (e.top || []).filter((t) => t.adjP < 0.05); const rep = (t) => { const [a, b] = t.langsAgree.split("/").map(Number); return b > 0 && a / b > 0.5; };
  const gram = sig.filter((t) => GRAMM.some((p) => t.feature.startsWith(p)) && rep(t));
  const v = gram.length ? "KILLED" : sig.length ? "WEAKENED" : "SURVIVED";
  return { v, ...base, significant: sig.map((t) => [t.feature, t.z, t.adjP, t.langsAgree]) };
}
function abl(cell) { const a = R.rivals?.ablation?.[cell]; if (!a) return { v: "UNTESTABLE", why: "no result" }; if (a.verdict) return { v: "UNTESTABLE", why: a.verdict, members: a.members }; return { v: a.costsNothing ? "KILLED" : "SURVIVED", lossPerMember: a.lossPerMember, ci: a.ci, randomMedian: a.randomMerge.median, randomQ975: a.randomMerge.q975, members: a.members, neighbours: [...new Set(a.neighbours)] }; }
const combine = (vs) => { const v = vs.filter((x) => x !== "UNTESTABLE"); if (!v.length) return "UNTESTABLE"; if (v.every((x) => x === "SURVIVED")) return "SURVIVED"; if (v.filter((x) => x === "KILLED").length * 2 >= v.length) return "KILLED"; return "WEAKENED"; };
for (const cell of NON_PATTERN) {
  const primaryKey = FILLED13.includes(cell) ? "H2" : "H3"; const t = { H1: h1(cell), "3b": k3b(cell), [primaryKey]: primaryKey === "H2" ? h2(cell) : h3(cell), ablation: abl(cell) };
  const c3 = pick(R.kappa?.c3?.cells, cell);
  out.cells[cell] = { primary: primaryKey, tests: t, reliability3c: c3 ? { kappa: c3.kappa, ci: c3.ci, nullQ975: c3.nullQ975, nBoth: c3.nBoth } : null, verdict: combine(Object.values(t).map((x) => x.v)) };
}
// globals
const G = out.global;
{ const fa = (n) => R.s1C?.families?.[n]; if (fa("L") && fa("G+R+U")) { const cells = NON_PATTERN.filter((c) => (pick(fa("L"), c)?.nPos ?? 0) >= 50); const L_ = cells.map((c) => pick(fa("L"), c)), GRU = cells.map((c) => pick(fa("G+R+U"), c)), ALL = cells.map((c) => pick(fa("G+R+U+L"), c));
  const beats = L_.filter((r) => r.auc > r.N1.q975 && r.auc > r.N2.q975).length; const geq = L_.filter((r, i) => r.auc >= GRU[i].auc).length; const adds = cells.filter((c, i) => ALL[i].ci[0] > GRU[i].auc);
  G.H4 = { v: beats * 2 >= cells.length && geq * 2 >= cells.length ? "KILLED" : "SURVIVED", cellsTested: cells.length, LbeatsNulls: beats, LgeqGRU: geq, neverKilledBy: adds, meanAuc: { L: L_.reduce((s, r) => s + r.auc, 0) / L_.length, GRU: GRU.reduce((s, r) => s + r.auc, 0) / GRU.length, G: cells.reduce((s, c) => s + pick(fa("G"), c).auc, 0) / cells.length } }; if (adds.length) G.H4.strongNeverKilled = true; } }
if (R.misc?.h5?.C) { const m = R.misc.h5.C; G.H5sentence = { v: m.ci[0] > 1 && m.p < 0.05 ? "SUPPORTED" : "KILLED (this form)", orMH: m.orMH, ci: m.ci, p: m.p, groundShareWith: m.groundShareWith, groundShareWithout: m.groundShareWithout, n: m.n }; }
if (R.rivals?.rival?.S18) { const s = R.rivals.rival.S18; const ca = s.cellsVs["c-a (cells minus operators)"], ce = s.cellsVs["c-e (cells minus EM18)"], cd = s.randomDraws; G.H6 = { v: ca.ci[0] > 0 ? "SURVIVED" : "KILLED", cMinusA: ca, nmi: R.misc?.h6 }; G.rivals = { earned: ca.ci[0] > 0 && cd.cellsAboveQ975 && ce.ci[1] >= 0 ? true : false, cMinusA: ca, cMinusE: ce, randomDraws: cd, emVsCells: s.emVsCells, meanLL: s.meanLL, S27: R.rivals.rival.S27 ? { meanLL: R.rivals.rival.S27.meanLL, cMinusA: R.rivals.rival.S27.cellsVs["c-a (cells minus operators)"], cMinusB: R.rivals.rival.S27.cellsVs["c-b (cells minus grains)"] } : null }; }
if (R.lift?.sets?.C) { const rows = R.lift.sets.C.probes.filter((p) => p.group === "H7" && p.floorMet && p.target); const bh = bhAdjust(rows.map((p) => p.p1)); const right = rows.map((p, i) => ({ p, ok: p.rank <= 3 && bh[i] < 0.05 })); const k = right.filter((r) => r.ok).length; const w = wilson(k, rows.length);
  const bySplit = (basis) => { const s = right.filter((r) => r.p.basis === basis); return { n: s.length, right: s.filter((r) => r.ok).length }; };
  G.H7 = { v: w[0] > 0.5 ? "SURVIVED" : w[1] < 0.5 ? "KILLED" : "WEAKENED", testable: rows.length, right: k, wilson: w, byBasis: { "Repo today": bySplit("Repo today"), Proposed: bySplit("Proposed") }, rows: right.map((r) => ({ name: r.p.name, basis: r.p.basis, target: r.p.target, n: r.p.n, rank: r.p.rank, lift: r.p.lift, p1: r.p.p1, ok: r.ok })), untestable: R.lift.sets.C.probes.filter((p) => p.group === "H7" && !p.floorMet).length };
  G.T9 = R.lift.sets.C.probes.filter((p) => p.group === "T9" || p.group === "T9cal").map((p) => ({ name: p.name, n: p.n, floorMet: p.floorMet, target: p.target, lift: p.lift, ci: p.ci, rank: p.rank, p1: p.p1, top: p.top })); }
fs.writeFileSync(SM ? "results/smoke-verdicts.json" : "results/verdicts.json", JSON.stringify(out, null, 1));
const L = ["| cell | tests | verdict |", "|---|---|---|"]; for (const c of NON_PATTERN) { const o = out.cells[c]; L.push(`| ${c} | ${Object.entries(o.tests).map(([k, v]) => `${k}:${v.v}`).join(" ")} | ${o.verdict} |`); }
fs.writeFileSync(SM ? "results/smoke-TABLE.md" : "results/TABLE.md", L.join("\n") + "\n"); console.log(L.join("\n")); console.log(JSON.stringify({ H4: G.H4?.v, H5: G.H5sentence?.v, H6: G.H6?.v, rivals: G.rivals?.earned, H7: G.H7?.v }));
