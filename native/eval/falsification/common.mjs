// common.mjs — argument parsing, label sets, smoke-test label generators (smoke never reads real labels).
import { CELL_IX, CELLS } from "./lib/model.mjs";
import { rng } from "./lib/stats.mjs";
export function args() { const a = {}; const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) if (v[i].startsWith("--")) { const k = v[i].slice(2); const nx = v[i + 1]; if (nx === undefined || nx.startsWith("--")) a[k] = true; else { a[k] = nx; i++; } } return a; }
/** y vector for a label set. set: C | claude | gpt4 | any (either rater, first non-null) ; smoke: planted | null (synthetic; real labels untouched) */
export function labelVector(clauses, set, smoke, seed = 7) {
  const y = new Int16Array(clauses.length).fill(-1);
  if (smoke) {
    const r = rng(seed); const pool = ["SEG·Figure", "CON·Figure", "EVA·Figure", "INS·Figure", "SIG·Ground", "CON·Ground", "NUL·Ground", "EVA·Ground"].map((c) => CELL_IX[c]);
    for (let i = 0; i < clauses.length; i++) {
      const c = clauses[i];
      if (smoke === "planted") y[i] = (c.Gset.has("Tense=Pres") && r() < 0.8) ? CELL_IX["EVA·Figure"] : (c.Gset.has("Mood=Imp") && r() < 0.8 ? CELL_IX["NUL·Ground"] : pool[Math.floor(r() * pool.length)]);
      else if (smoke === "plantedP") y[i] = (c.A.has("R:cop") && !c.A.has("U:PROPN") && r() < 0.8) ? CELL_IX["SEG·Pattern"] : (r() < 0.2 ? CELL_IX["CON·Pattern"] : pool[Math.floor(r() * pool.length)]);
      else if (smoke === "plantedN") { const pn = ["DEF·Ground", "NUL·Ground", "NUL·Figure", "DEF·Figure", "SIG·Figure", "CON·Figure", "EVA·Figure", "INS·Figure"].map((x) => CELL_IX[x]); y[i] = (c.A.has("F:Polarity=Neg") && r() < 0.7) ? CELL_IX["DEF·Figure"] : (c.A.has("F:PronType=Neg") && r() < 0.5) ? CELL_IX["NUL·Figure"] : pn[Math.floor(r() * pn.length)]; }
      else if (smoke === "plantedF") { const pf = ["SIG·Pattern", "DEF·Ground", "NUL·Figure", "DEF·Figure", "SIG·Figure", "CON·Figure", "EVA·Figure", "INS·Figure"].map((x) => CELL_IX[x]); y[i] = (c.A.has("F:Definite=Def") && r() < 0.6) ? CELL_IX["DEF·Figure"] : (c.A.has("F:Polarity=Neg") && r() < 0.6) ? CELL_IX["NUL·Figure"] : pf[Math.floor(r() * pf.length)]; }
      else if (smoke === "plantedD") { const h = parseInt(String(c.doc).split("").reduce((x, ch) => (x * 31 + ch.charCodeAt(0)) >>> 0, 7)) % pool.length; y[i] = r() < 0.7 ? pool[h] : pool[Math.floor(r() * pool.length)]; }
      else y[i] = pool[Math.floor(r() * pool.length)];
    }
    return y;
  }
  for (let i = 0; i < clauses.length; i++) { const c = clauses[i]; const cell = set === "C" ? c.cons : set === "any" ? (c.claude ?? c.gpt4) : c[set]; if (cell) { if (CELL_IX[cell] === undefined) throw new Error("unknown cell " + cell); y[i] = CELL_IX[cell]; } }
  return y;
}
export const idxOf = (y) => { const o = []; for (let i = 0; i < y.length; i++) if (y[i] >= 0) o.push(i); return o; };
export const cellName = (k) => CELLS[k];
