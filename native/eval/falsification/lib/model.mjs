// lib/model.mjs — load joined clauses, build feature families, folds, labels, and the one-vs-rest NB scorer.
import fs from "node:fs";
import readline from "node:readline";
import { featureFamilies } from "./ud.mjs";
import { foldOf } from "./stats.mjs";

export const KHORA = process.env.KHORA || "/set-KHORA-to-a-khora-checkout-at-94b4e89";
export const OPS = ["NUL", "SIG", "INS", "SEG", "CON", "SYN", "DEF", "EVA", "REC"];
export const GRAINS = ["Ground", "Figure", "Pattern"];
export const CELLS = OPS.flatMap((o) => GRAINS.map((g) => `${o}·${g}`)); // 27
export const CELL_IX = Object.fromEntries(CELLS.map((c, i) => [c, i]));
export const NON_PATTERN = CELLS.filter((c) => !c.endsWith("Pattern")); // the 18
export const EMPTY5 = ["NUL·Figure", "INS·Ground", "SYN·Ground", "DEF·Ground", "DEF·Figure"];
export const FILLED13 = ["CON·Ground", "EVA·Ground", "NUL·Ground", "REC·Ground", "SEG·Ground", "SIG·Ground", "CON·Figure", "EVA·Figure", "INS·Figure", "REC·Figure", "SEG·Figure", "SIG·Figure", "SYN·Figure"];

export async function loadKernel() {
  const ug = await import(`${KHORA}/native/kernel/universal-grammar.js`);
  const cube = await import(`${KHORA}/native/kernel/cube.js`);
  return { addr: { addressOfFeature: ug.addressOfFeature, addressOfRelation: ug.addressOfRelation, addressOfUpos: ug.addressOfUpos }, CELL_OF_GRAMMAR: cube.CELL_OF_GRAMMAR };
}

/** Load the joined file and build per-clause records; `dict` interns feature strings across families. */
export async function loadClauses(path, { dropLangs = ["grc"] } = {}) {
  const { addr, CELL_OF_GRAMMAR } = await loadKernel();
  const dict = new Map(); const names = [];
  const intern = (s) => { let i = dict.get(s); if (i === undefined) { i = names.length; dict.set(s, i); names.push(s); } return i; };
  const out = [];
  for await (const line of readline.createInterface({ input: fs.createReadStream(path) })) {
    const d = JSON.parse(line);
    if (dropLangs.includes(d.lang)) continue;
    const toks = d.toks.map((t, i) => ({ id: i + 1, form: t[0], lemma: t[1], upos: t[2], feats: t[3], head: t[4], deprel: t[5] }));
    const f = featureFamilies(toks, addr);
    const ids = (pref, set) => Int32Array.from([...set].map((s) => intern(`${pref}:${s}`)));
    out.push({ id: d.id, lang: d.lang, tb: d.tb, doc: d.doc, claude: d.raters.claude ?? null, gpt4: d.raters.gpt4 ?? null, cons: d.cons, consFile: d.consFile,
      x: { G: ids("G", f.G), R: ids("R", f.R), U: ids("U", f.U), L: ids("L", f.L), O: ids("O", f.O) },
      Gset: f.G, A: f.A, T: f.T, T2: f.T2, T3: f.T3, n: f.n, rootUpos: f.rootUpos, nPunct: f.nPunct });
  }
  return { clauses: out, dict, names, CELL_OF_GRAMMAR, addr };
}

export const fam = (clause, families) => families.length === 1 ? clause.x[families[0]] : (clause._cat?.[families.join("+")] ?? (clause._cat = clause._cat || {}, clause._cat[families.join("+")] = Int32Array.from(families.flatMap((f) => [...clause.x[f]]))));

/**
 * One-vs-rest Bernoulli naive-Bayes log-odds scores.
 * rows[i] = Int32Array of feature ids for row i; y[i] = class index or -1 (excluded); train/test = index arrays.
 * Returns Float64Array(test.length * K) of scores for classes in `classes`.
 */
export function nbScores(rows, y, train, test, K, { minDf = 20, alpha = 1 } = {}) {
  const df = new Map();
  for (const i of train) for (const j of rows[i]) df.set(j, (df.get(j) || 0) + 1);
  const vocab = new Map(); for (const [j, c] of df) if (c >= minDf) vocab.set(j, vocab.size);
  const V = vocab.size, N = train.length;
  const nk = new Float64Array(K), ckj = new Float64Array(K * V), Cj = new Float64Array(V);
  for (const i of train) { const k = y[i]; if (k < 0) continue; nk[k]++; for (const j of rows[i]) { const v = vocab.get(j); if (v !== undefined) { ckj[k * V + v]++; Cj[v]++; } } }
  const Ntot = nk.reduce((s, x) => s + x, 0);
  const w = new Float64Array(K * V), c0 = new Float64Array(K);
  for (let k = 0; k < K; k++) {
    let cons = 0; const nOther = Ntot - nk[k];
    for (let v = 0; v < V; v++) {
      const th = (ckj[k * V + v] + alpha) / (nk[k] + 2 * alpha), tn = (Cj[v] - ckj[k * V + v] + alpha) / (nOther + 2 * alpha);
      cons += Math.log((1 - th) / (1 - tn)); w[k * V + v] = Math.log(th / (1 - th)) - Math.log(tn / (1 - tn));
    }
    c0[k] = cons;
  }
  const out = new Float64Array(test.length * K);
  for (let t = 0; t < test.length; t++) { const r = rows[test[t]]; for (let k = 0; k < K; k++) { let s = c0[k]; for (const j of r) { const v = vocab.get(j); if (v !== undefined) s += w[k * V + v]; } out[t * K + k] = s; } }
  return { scores: out, V };
}
export const foldsOf = (clauses, idx, k = 5) => { const f = Array.from({ length: k }, () => []); for (const i of idx) f[foldOf(clauses[i].doc, k)].push(i); return f; };
