// t2_rivals.mjs — run 2, R2-D and R2-F on one rater's labels (--set claude|gpt4); copy of t_rivals.mjs with the label set as an argument. test 5 (rival ontologies by held-out mixture likelihood of the feature vector) and test 6 (ablation: merge a cell into its nearest neighbour).
// Features: binary presence over families G, R, U (training df >= 20). Marginal likelihood of x under a k-class Bernoulli mixture whose classes come from the ontology.
// node t_rivals.mjs --out results/rivals.json [--restarts 20] [--draws 100] [--merges 200] [--boots 1000] [--smoke planted|null]
import fs from "node:fs";
import { loadClauses, CELLS, CELL_IX, OPS, NON_PATTERN, fam } from "./lib/model.mjs";
import { foldsOf } from "./lib/model.mjs";
import { rng, shuffle, quantile, mean, groupBy, logsumexp, nmi, ari } from "./lib/stats.mjs";
import { args, labelVector, idxOf } from "./common.mjs";
const A = args(); const RESTARTS = +(A.restarts || 5), DRAWS = +(A.draws || 100), MERGES = +(A.merges || 200), BOOTS = +(A.boots || 1000); const ALPHA = 1, MINDF = 20, SEED = 20261125;
const { clauses } = await loadClauses("data/joined.jsonl");
const rows = clauses.map((c) => fam(c, ["G", "R", "U"]));
const y = labelVector(clauses, A.set || "claude", A.smoke); const idxAll = idxOf(y);
const opOf = (k) => Math.floor(k / 3), grOf = (k) => k % 3; // CELLS = OPS x GRAINS(Ground,Figure,Pattern)

function vocabOf(train) { const df = new Map(); for (const i of train) for (const j of rows[i]) df.set(j, (df.get(j) || 0) + 1); const v = new Map(); for (const [j, c] of df) if (c >= MINDF) v.set(j, v.size); return v; }
// supervised class-conditional Bernoulli profile from hard labels z over train (class ids 0..Kc-1)
function fitHard(train, z, Kc, vocab) { const V = vocab.size; const nk = new Float64Array(Kc), c = new Float64Array(Kc * V); for (const i of train) { const k = z[i]; if (k < 0) continue; nk[k]++; for (const j of rows[i]) { const v = vocab.get(j); if (v !== undefined) c[k * V + v]++; } } return { nk, c, V, Kc }; }
function params(m) { const { nk, c, V, Kc } = m; const N = nk.reduce((s, x) => s + x, 0); const logpi = new Float64Array(Kc), base = new Float64Array(Kc), w = new Float64Array(Kc * V); for (let k = 0; k < Kc; k++) { logpi[k] = Math.log((nk[k] + ALPHA) / (N + Kc * ALPHA)); let b = 0; for (let v = 0; v < V; v++) { const th = (c[k * V + v] + ALPHA) / (nk[k] + 2 * ALPHA); b += Math.log(1 - th); w[k * V + v] = Math.log(th / (1 - th)); } base[k] = b; } return { logpi, base, w, V, Kc }; }
function compLik(p, vocab, i, out, off) { const { logpi, base, w, V, Kc } = p; for (let k = 0; k < Kc; k++) { let s = logpi[k] + base[k]; for (const j of rows[i]) { const v = vocab.get(j); if (v !== undefined) s += w[k * V + v]; } out[off + k] = s; } }
const marg = (l, off, Kc) => { let m = -Infinity; for (let k = 0; k < Kc; k++) if (l[off + k] > m) m = l[off + k]; let s = 0; for (let k = 0; k < Kc; k++) s += Math.exp(l[off + k] - m); return m + Math.log(s); };
// EM for a Bernoulli mixture (hard random init), best of restarts by training LL
function fitEM(train, Kc, vocab, seed) {
  const V = vocab.size, n = train.length; const xs = train.map((i) => { const a = []; for (const j of rows[i]) { const v = vocab.get(j); if (v !== undefined) a.push(v); } return Int32Array.from(a); });
  let best = null; const r = rng(seed);
  for (let rs = 0; rs < RESTARTS; rs++) {
    const R = new Float64Array(n * Kc); for (let t = 0; t < n; t++) R[t * Kc + Math.floor(r() * Kc)] = 1;
    let prev = -Infinity, ll = -Infinity, logpi, base, w;
    for (let it = 0; it < 200; it++) {
      const nk = new Float64Array(Kc), c = new Float64Array(Kc * V);
      for (let t = 0; t < n; t++) for (let k = 0; k < Kc; k++) { const rk = R[t * Kc + k]; if (rk === 0) continue; nk[k] += rk; for (const v of xs[t]) c[k * V + v] += rk; }
      logpi = new Float64Array(Kc); base = new Float64Array(Kc); w = new Float64Array(Kc * V);
      for (let k = 0; k < Kc; k++) { logpi[k] = Math.log((nk[k] + ALPHA) / (n + Kc * ALPHA)); let b = 0; for (let v = 0; v < V; v++) { const th = (c[k * V + v] + ALPHA) / (nk[k] + 2 * ALPHA); b += Math.log(1 - th); w[k * V + v] = Math.log(th / (1 - th)); } base[k] = b; }
      ll = 0; const l = new Float64Array(Kc);
      for (let t = 0; t < n; t++) { for (let k = 0; k < Kc; k++) { let s = logpi[k] + base[k]; for (const v of xs[t]) s += w[k * V + v]; l[k] = s; } const m = marg(l, 0, Kc); ll += m; for (let k = 0; k < Kc; k++) R[t * Kc + k] = Math.exp(l[k] - m); }
      ll /= n; if (Math.abs(ll - prev) < 1e-6) break; prev = ll;
    }
    if (!best || ll > best.ll) best = { ll, logpi, base, w, V, Kc };
  }
  return best;
}
const ontologies = (set) => {
  const isS18 = set === "S18";
  return isS18
    ? { k1: (k) => 0, "a:9 operators": (k) => opOf(k), "b:2 grains": (k) => (grOf(k) === 0 ? 0 : 1), "c:18 cells": (k) => NON_PATTERN.indexOf(CELLS[k]) }
    : { k1: (k) => 0, "a:9 operators": (k) => opOf(k), "b:3 grains": (k) => grOf(k), "c:27 cells": (k) => k };
};
const nClass = { k1: 1, "a:9 operators": 9, "b:2 grains": 2, "b:3 grains": 3, "c:18 cells": 18, "c:27 cells": 27 };
const out = { restarts: RESTARTS, draws: DRAWS, merges: MERGES, boots: BOOTS, alpha: ALPHA, minDf: MINDF, seed: SEED, rival: {}, ablation: {} };

for (const SET of ["S18", "S27"]) {
  const idx = SET === "S18" ? idxAll.filter((i) => grOf(y[i]) !== 2) : idxAll; const folds = foldsOf(clauses, idx);
  const ont = ontologies(SET); const LL = {}; for (const name of [...Object.keys(ont), "d:random partition (mean of draws)", "e:EM 18 clusters"]) LL[name] = new Float64Array(clauses.length);
  const drawMeans = []; const emAssign = []; const emTrainTest = [];
  const r = rng(SEED);
  for (let f = 0; f < folds.length; f++) {
    const test = folds[f]; const train = []; for (let g = 0; g < folds.length; g++) if (g !== f) for (const i of folds[g]) train.push(i);
    const vocab = vocabOf(train); const lt = new Float64Array(Math.max(...Object.values(nClass), 18));
    for (const [name, fn] of Object.entries(ont)) { const z = new Int16Array(clauses.length).fill(-1); for (const i of train) z[i] = fn(y[i]); const Kc = nClass[name]; const p = params(fitHard(train, z, Kc, vocab)); for (const i of test) { compLik(p, vocab, i, lt, 0); LL[name][i] = marg(lt, 0, Kc); } }
    // (d) random partition with the 18 (or 27) cells' class sizes: permute training labels globally
    const Kd = SET === "S18" ? 18 : 27; const zc = new Int16Array(clauses.length).fill(-1); for (const i of train) zc[i] = SET === "S18" ? NON_PATTERN.indexOf(CELLS[y[i]]) : y[i];
    for (let d = 0; d < DRAWS; d++) { const labs = train.map((i) => zc[i]); shuffle(labs, r); const z = new Int16Array(clauses.length).fill(-1); train.forEach((i, t) => { z[i] = labs[t]; }); const p = params(fitHard(train, z, Kd, vocab)); let s = 0; for (const i of test) { compLik(p, vocab, i, lt, 0); const m = marg(lt, 0, Kd); s += m; LL["d:random partition (mean of draws)"][i] += m / DRAWS; } (drawMeans[d] ??= []).push([s, test.length]); }
    // (e) EM
    const em = fitEM(train, 18, vocab, SEED + f); for (const i of test) { const l = new Float64Array(18); for (let k = 0; k < 18; k++) { let s = em.logpi[k] + em.base[k]; for (const j of rows[i]) { const v = vocab.get(j); if (v !== undefined) s += em.w[k * em.V + v]; } l[k] = s; } LL["e:EM 18 clusters"][i] = marg(l, 0, 18); } emTrainTest.push({ f, trainLL: em.ll });
      // cluster assignment of test clauses for NMI/ARI
      emAssign.push(...test.map((i) => { let bk = 0, bv = -Infinity; for (let k = 0; k < 18; k++) { let s = em.logpi[k] + em.base[k]; for (const j of rows[i]) { const v = vocab.get(j); if (v !== undefined) s += em.w[k * em.V + v]; } if (s > bv) { bv = s; bk = k; } } return [i, bk]; }));
    console.error(SET, "fold", f, "done");
  }
  // summaries
  const dg = groupBy(idx.length, (t) => clauses[idx[t]].doc); const docs = [...dg.values()].map((v) => v.map((t) => idx[t]));
  const mean_ = (name, pick) => mean(pick.map((i) => LL[name][i]));
  const pairBoot = (a, b) => { const rb = rng(SEED + 5); const diffs = []; for (let t = 0; t < BOOTS; t++) { let s = 0, n = 0; for (let q = 0; q < docs.length; q++) for (const i of docs[Math.floor(rb() * docs.length)]) { s += LL[a][i] - LL[b][i]; n++; } diffs.push(s / n); } return { mean: mean(idx.map((i) => LL[a][i] - LL[b][i])), ci: [quantile(diffs, 0.025), quantile(diffs, 0.975)] }; };
  const names = Object.keys(LL); const cEnd = SET === "S18" ? "c:18 cells" : "c:27 cells";
  const dMeans = drawMeans.map((d) => d.reduce((s, x) => s + x[0], 0) / d.reduce((s, x) => s + x[1], 0));
  const zcl = emAssign.map(([i]) => (SET === "S18" ? NON_PATTERN.indexOf(CELLS[y[i]]) : y[i])), ze = emAssign.map(([, k]) => k);
  // N1 null for NMI/ARI: permute cell labels
  const rN = rng(SEED + 9); const nm0 = nmi(zcl, ze), ar0 = ari(zcl, ze), nn = [], an = []; for (let b = 0; b < 200; b++) { const zp = zcl.slice(); shuffle(zp, rN); nn.push(nmi(zp, ze)); an.push(ari(zp, ze)); }
  out.rival[SET] = { n: idx.length, meanLL: Object.fromEntries(names.map((nm) => [nm, mean_(nm, idx)])), vsK1: Object.fromEntries(names.filter((n) => n !== "k1").map((n) => [n, pairBoot(n, "k1")])),
    cellsVs: { "c-a (cells minus operators)": pairBoot(cEnd, "a:9 operators"), "c-e (cells minus EM18)": pairBoot(cEnd, "e:EM 18 clusters"), "c-d (cells minus random mean)": pairBoot(cEnd, "d:random partition (mean of draws)"), "c-b (cells minus grains)": pairBoot(cEnd, SET === "S18" ? "b:2 grains" : "b:3 grains") },
    randomDraws: { meanOfDrawMeans: mean(dMeans), q025: quantile(dMeans, 0.025), q975: quantile(dMeans, 0.975), cellsAboveQ975: mean_(cEnd, idx) > quantile(dMeans, 0.975) },
    emVsCells: { nmi: nm0, nmiNullQ975: quantile(nn, 0.975), ari: ar0, ariNullQ975: quantile(an, 0.975) }, emTrainLL: emTrainTest };
  console.error(SET, "rival summaries done");
  if (SET === "S27") {
    // ---------- test 6: ablation on the 27-cell set ----------
    const members = Array.from({ length: 27 }, (_, k) => idx.filter((i) => y[i] === k).length); const abl = {};
    const rM = rng(SEED + 13);
    for (const cell of NON_PATTERN) {
      const a = CELL_IX[cell]; if (members[a] < 50) { abl[cell] = { members: members[a], verdict: "UNTESTABLE (n < 50)" }; continue; }
      const dObs = new Float64Array(clauses.length), isMem = new Uint8Array(clauses.length); const nbrs = []; const rnd = Array.from({ length: MERGES }, () => ({ s: 0 }));
      for (let f = 0; f < folds.length; f++) {
        const test = folds[f]; const train = []; for (let g = 0; g < folds.length; g++) if (g !== f) for (const i of folds[g]) train.push(i);
        const vocab = vocabOf(train); const m = fitHard(train, Int16Array.from(clauses.map((c, i) => (y[i] >= 0 ? y[i] : -1))), 27, vocab); const p = params(m); const V = vocab.size;
        const lik = new Float64Array(test.length * 27); test.forEach((i, t) => compLik(p, vocab, i, lik, t * 27)); const mx = new Float64Array(test.length), S = new Float64Array(test.length);
        for (let t = 0; t < test.length; t++) { let q = -Infinity; for (let k = 0; k < 27; k++) if (lik[t * 27 + k] > q) q = lik[t * 27 + k]; mx[t] = q; let s = 0; for (let k = 0; k < 27; k++) s += Math.exp(lik[t * 27 + k] - q); S[t] = s; }
        const mergedLL = (b) => { const nab = m.nk[a] + m.nk[b]; const th = new Float64Array(V); let base = 0, w = new Float64Array(V); for (let v = 0; v < V; v++) { const t_ = (m.c[a * V + v] + m.c[b * V + v] + ALPHA) / (nab + 2 * ALPHA); base += Math.log(1 - t_); w[v] = Math.log(t_ / (1 - t_)); } const lpi = Math.log(Math.exp(p.logpi[a]) + Math.exp(p.logpi[b])); const out_ = new Float64Array(test.length); test.forEach((i, t) => { let s = lpi + base; for (const j of rows[i]) { const v = vocab.get(j); if (v !== undefined) s += w[v]; } const Sn = Math.max(1e-300, S[t] - Math.exp(lik[t * 27 + a] - mx[t]) - Math.exp(lik[t * 27 + b] - mx[t]) + Math.exp(s - mx[t])); out_[t] = mx[t] + Math.log(Sn); }); return out_; };
        // nearest neighbour by mean Bernoulli Jensen-Shannon distance on the training profile
        const th = (k, v) => (m.c[k * V + v] + ALPHA) / (m.nk[k] + 2 * ALPHA); const js = (k) => { let d = 0; for (let v = 0; v < V; v++) { const p1 = th(a, v), p2 = th(k, v), mm = (p1 + p2) / 2; const kl = (u, w_) => u * Math.log(u / w_) + (1 - u) * Math.log((1 - u) / (1 - w_)); d += 0.5 * kl(p1, mm) + 0.5 * kl(p2, mm); } return d / V; };
        let nb = -1, nd = Infinity; for (let k = 0; k < 27; k++) if (k !== a && m.nk[k] >= 1) { const d = js(k); if (d < nd) { nd = d; nb = k; } } nbrs.push(CELLS[nb]);
        const mlObs = mergedLL(nb); test.forEach((i, t) => { dObs[i] = (mx[t] + Math.log(S[t])) - mlObs[t]; if (y[i] === a) isMem[i] = 1; });
        for (let d = 0; d < MERGES; d++) { let b; do { b = Math.floor(rM() * 27); } while (b === a || m.nk[b] < 1); const ml = mergedLL(b); let s = 0; test.forEach((i, t) => { s += (mx[t] + Math.log(S[t])) - ml[t]; }); rnd[d].s += s; }
      }
      const nMem = idx.filter((i) => isMem[i]).length; const lossOf = (pick) => { let s = 0, q = 0; for (const i of pick) { s += dObs[i]; q += isMem[i]; } return s / q; };
      const rb = rng(SEED + 17); const bs = []; for (let t = 0; t < BOOTS; t++) { const pick = []; for (let q = 0; q < docs.length; q++) for (const i of docs[Math.floor(rb() * docs.length)]) pick.push(i); bs.push(lossOf(pick)); }
      const rl = rnd.map((o) => o.s / nMem); const loss = lossOf(idx); const ciL = [quantile(bs, 0.025), quantile(bs, 0.975)];
      abl[cell] = { members: nMem, neighbours: nbrs, lossPerMember: loss, ci: ciL, randomMerge: { median: quantile(rl, 0.5), q025: quantile(rl, 0.025), q975: quantile(rl, 0.975) }, costsNothing: ciL[1] <= quantile(rl, 0.5), lossWholeSetPerClause: mean(idx.map((i) => dObs[i])) };
      console.error("ablation", cell, "done");
    }
    out.ablation = abl;
  }
}
fs.writeFileSync(A.out || `results/r2-rivals${A.smoke ? "-smoke-" + A.smoke : ""}.json`, JSON.stringify(out));
for (const SET of Object.keys(out.rival)) { console.log("\n", SET, "n", out.rival[SET].n); for (const [k, v] of Object.entries(out.rival[SET].meanLL)) console.log(k.padEnd(36), v.toFixed(3)); console.log("c-a", JSON.stringify(out.rival[SET].cellsVs["c-a (cells minus operators)"]), "\n c-e", JSON.stringify(out.rival[SET].cellsVs["c-e (cells minus EM18)"])); }
