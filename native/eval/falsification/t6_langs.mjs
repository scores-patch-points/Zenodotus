// t6_langs.mjs — PREREG-6: named placements of negation and definiteness, language-clustered intervals, per-language direction.
// node t6_langs.mjs --reps 500 --boots 1000 [--smoke plantedF]
import fs from "node:fs";
import { loadClauses, CELLS, CELL_IX } from "./lib/model.mjs";
import { langGroupsOf, permuteWithinLang } from "./lib/eval.mjs";
import { rng, quantile, groupBy } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const REPS = +(A.reps || 500), BOOTS = +(A.boots || 1000), SEED = 20261129, K = 27, FLOOR = 50, LFLOOR = 20;
const { clauses } = await loadClauses("data/joined.jsonl");
const has = (k) => (c) => c.A.has(k);
const FEATURES = { N1: { name: "Polarity=Neg", f: has("F:Polarity=Neg"), group: "neg" }, N2: { name: "PronType=Neg", f: has("F:PronType=Neg"), group: "neg" }, N3: { name: "Polarity=Neg or PronType=Neg (primary)", f: (c) => c.A.has("F:Polarity=Neg") || c.A.has("F:PronType=Neg"), group: "neg" }, D1: { name: "Definite=Def", f: has("F:Definite=Def"), group: "def" }, D2: { name: "Definite=Ind", f: has("F:Definite=Ind"), group: "def" } };
const NAMED = { neg: { "DEF·Ground": "kernel (declared)", "NUL·Ground": "sheet (clausal negation)", "DEF·Figure": "my runs 1-5 (seen on this data)", "NUL·Figure": "sheet (constituent negation; my proxy)" }, def: { "SIG·Pattern": "kernel (declared)", "DEF·Figure": "sheet (Definiteness, Strong)" } };
const lift = (o, e) => Math.log2((o + 0.5) / (e + 0.5)); const ci = (v) => { const x = v.filter((z) => !Number.isNaN(z)); return x.length ? [quantile(x, 0.025), quantile(x, 0.975)] : [NaN, NaN]; };
function run(SET) {
  const y = labelVector(clauses, SET, A.smoke); const idx = idxOf(y); const groups = langGroupsOf(clauses, idx); const langs = [...groups.keys()].sort(); const L = langs.length; const lix = new Map(langs.map((l, t) => [l, t]));
  const lang = new Int16Array(clauses.length).fill(-1); for (const i of idx) lang[i] = lix.get(clauses[i].lang);
  const nl = new Float64Array(L), cnt = new Float64Array(L * K); for (const i of idx) { nl[lang[i]]++; cnt[lang[i] * K + y[i]]++; } const nLab = Array.from({ length: K }, (_, k) => idx.filter((i) => y[i] === k).length);
  const dg = groupBy(idx.length, (t) => clauses[idx[t]].doc); const docs = [...dg.values()].map((v) => v.map((t) => idx[t])); const rb = rng(SEED + 1); const W = []; for (let b = 0; b < BOOTS; b++) { const w = new Float64Array(clauses.length); for (let t = 0; t < docs.length; t++) for (const i of docs[Math.floor(rb() * docs.length)]) w[i]++; W.push(w); }
  const r1 = rng(SEED + 2); const yPerm = []; for (let b = 0; b < REPS; b++) yPerm.push(permuteWithinLang(y, groups, r1));
  const out = { set: SET, n: idx.length, languages: langs, labels: {}, features: {} };
  for (const g of Object.values(NAMED)) for (const c of Object.keys(g)) out.labels[c] = nLab[CELL_IX[c]];
  for (const [fk, F] of Object.entries(FEATURES)) {
    const members = idx.filter((i) => F.f(clauses[i])); const n = members.length;
    const nA = new Float64Array(L), O = new Float64Array(L * K); for (const i of members) { nA[lang[i]]++; O[lang[i] * K + y[i]]++; }
    const Eof = (l, k) => (nl[l] > 0 && nA[l] > 0 ? nA[l] * cnt[l * K + k] / nl[l] : 0); const marking = langs.map((l, t) => ({ l, t })).filter((x) => nA[x.t] > 0);
    const pooled = (k, ls) => { let o = 0, e = 0; for (const t of ls) { o += O[t * K + k]; e += Eof(t, k); } return { o, e, lift: lift(o, e) }; }; const allT = marking.map((x) => x.t);
    const all27 = Array.from({ length: K }, (_, k) => [k, pooled(k, allT).lift]).sort((a, b) => b[1] - a[1]);
    const rl = rng(SEED + 10 + fk.charCodeAt(0) + fk.charCodeAt(1)); const bootLang = []; for (let b = 0; b < BOOTS; b++) bootLang.push(marking.map(() => marking[Math.floor(rl() * marking.length)].t));
    const dirLangs = marking.filter((x) => nA[x.t] >= LFLOOR);
    const o = { name: F.name, n, markingLanguages: marking.map((x) => `${x.l} ${nA[x.t]}`), languagesAtFloor: dirLangs.length, top3: all27.slice(0, 3).map(([k, l]) => ({ cell: CELLS[k], lift: +l.toFixed(3) })), pairs: [] };
    for (const [cell, src] of Object.entries(NAMED[F.group])) {
      const k = CELL_IX[cell]; const pt = pooled(k, allT); const floorMet = n >= FLOOR && nLab[k] >= FLOOR; const lb = bootLang.map((ls) => pooled(k, ls).lift);
      const pos = dirLangs.filter((x) => O[x.t * K + k] > Eof(x.t, k)).length, neg = dirLangs.filter((x) => O[x.t * K + k] < Eof(x.t, k)).length;
      // secondary: document bootstrap and label permutation null (as PREREG-5)
      const sec = { docCI: [NaN, NaN], p1: NaN };
      if (floorMet) { const dl = []; for (let b = 0; b < BOOTS; b++) { let oo = 0, ee = 0; const nAw = new Float64Array(L); let ow = 0; for (const i of members) { const wi = W[b][i]; if (!wi) continue; nAw[lang[i]] += wi; if (y[i] === k) ow += wi; } const nlw = new Float64Array(L), cw = new Float64Array(L); for (const i of idx) { const wi = W[b][i]; if (!wi) continue; nlw[lang[i]] += wi; if (y[i] === k) cw[lang[i]] += wi; } for (let l = 0; l < L; l++) if (nlw[l] > 0 && nAw[l] > 0) ee += nAw[l] * cw[l] / nlw[l]; dl.push(lift(ow, ee)); } sec.docCI = ci(dl);
        let ge = 0; for (let b = 0; b < REPS; b++) { const yp = yPerm[b]; let oo = 0; for (const i of members) if (yp[i] === k) oo++; if (lift(oo, pt.e) >= pt.lift) ge++; } sec.p1 = (1 + ge) / (1 + REPS); }
      const verdict = !floorMet ? "UNTESTABLE" : (lb.length && ci(lb)[0] > 0 && pos > (pos + neg) / 2) ? "SURVIVED" : (ci(lb)[0] <= 0 && pos <= (pos + neg) / 2) ? "KILLED" : "WEAKENED";
      o.pairs.push({ cell, source: src, labels: nLab[k], floorMet, O: pt.o, E: +pt.e.toFixed(2), lift: pt.lift, langCI: ci(lb), languagesLeaningPositive: pos, languagesLeaningNegative: neg, rank: 1 + all27.findIndex((x) => x[0] === k), ...sec, verdict });
    }
    out.features[fk] = o;
  }
  return out;
}
const sets = A.smoke ? ["C"] : ["C", "claude", "gpt4"]; const res = Object.fromEntries(sets.map((s) => [s, run(s)]));
const cross = (vs) => { const v = vs.filter((x) => x !== "UNTESTABLE"); if (!v.length) return "UNTESTABLE"; if (v.every((x) => x === "SURVIVED")) return "SURVIVED"; if (v.every((x) => x === "KILLED")) return "KILLED"; return "WEAKENED"; };
const verdicts = []; for (const [fk, F] of Object.entries(FEATURES)) for (const cell of Object.keys(NAMED[F.group])) { const per = Object.fromEntries(sets.map((s) => [s, res[s].features[fk].pairs.find((p) => p.cell === cell).verdict])); verdicts.push({ feature: F.name, cell, source: NAMED[F.group][cell], perSet: per, verdict: cross(Object.values(per)) }); }
fs.writeFileSync(A.out || `results/r6-langs${A.smoke ? "-smoke" : ""}.json`, JSON.stringify({ seed: SEED, reps: REPS, boots: BOOTS, res, verdicts }, null, 1));
const f3 = (x) => (x === null || x === undefined || Number.isNaN(x) ? "NA" : (+x).toFixed(3)); const cc = (c) => (c ? `${f3(c[0])} to ${f3(c[1])}` : "NA");
const Lr = ["# REPORT-6 (generated by t6_langs.mjs)", ""]; const row = (...c) => Lr.push("| " + c.join(" | ") + " |"); const hdr = (...c) => { row(...c); row(...c.map(() => "---")); };
Lr.push("## Verdicts per named placement (language-clustered interval and direction; cross-set rule)", ""); hdr("feature", "cell", "source", ...sets, "verdict"); for (const v of verdicts) row(v.feature, v.cell, v.source, ...sets.map((s) => v.perSet[s]), `**${v.verdict}**`);
for (const s of sets) { Lr.push("", `## ${s} (n = ${res[s].n}; labels of the named cells ${JSON.stringify(res[s].labels)})`, ""); hdr("feature", "sentences", "cell", "labels", "observed / expected", "lift", "language-clustered 95% CI", "languages leaning + / −", "document CI", "p N1", "rank/27", "verdict"); for (const o of Object.values(res[s].features)) for (const p of o.pairs) row(o.name, o.n, p.cell, p.labels, `${p.O} / ${p.E}`, f3(p.lift), cc(p.langCI), `${p.languagesLeaningPositive} / ${p.languagesLeaningNegative} (of ${o.languagesAtFloor})`, cc(p.docCI), f3(p.p1), p.rank, p.verdict); Lr.push("", "Top three cells by lift: " + Object.values(res[s].features).map((o) => `${o.name}: ${o.top3.map((t) => `${t.cell} ${t.lift}`).join(", ")}`).join("; ")); }
Lr.push("", "## Languages carrying each feature (sentences, labelled in the consensus set)", ""); for (const o of Object.values(res[sets[0]].features)) Lr.push(`- ${o.name}: ${o.markingLanguages.join(", ")}`);
fs.writeFileSync(A.smoke ? "results/smoke-REPORT-6.md" : "results/REPORT-6.md", Lr.join("\n") + "\n"); console.log(verdicts.map((v) => `${v.feature} -> ${v.cell}: ${v.verdict} (${Object.values(v.perSet).join("/")})`).join("\n"));
