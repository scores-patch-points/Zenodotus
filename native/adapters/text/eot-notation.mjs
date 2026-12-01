// eot-notation.mjs — HOW AN OPERATOR IS WRITTEN WHEN IT IS EMITTED: the three-letter code plus its GRAIN DECAL, so every output operator says which grain it works at.
//
//   Ground  −    an ambient condition, substrate, atmosphere        (−1)
//   Figure  +    a specific, bounded entity or particular           (+1)
//   Pattern *    a recurring regularity or process                  (emergent, τ)
//
//   markOf("CON", "Figure")  -> "CON+"        markCell("SEG·Ground") -> "SEG−"        markCell("EVA·Pattern", { glyph: true }) -> "⊨*"
//   FORMULA style (the owner's example, 2026-11-25: =*△(en, −△(…, +⋈(agent, …)))): the GLYPH, and the decal written BEFORE it:   markOf("CON", "Figure", FORMULA) -> "+⋈"   ("SYN", "Ground") -> "−△"
//
// The marks are NOT declared here: they are the canonical Decal Notation of experientialontology.org as khora already holds it (the-fold/surface/grounding-glyphs.mjs,
// GRAIN_DECALS and OPERATOR_GLYPHS; the owner confirmed − / + / * on 2026-11-25). The Ground mark is the true minus sign U+2212, as the site writes it; `ascii: true`
// writes the keyboard hyphen "-" for places where U+2212 is unsafe (code, URLs, a shell). Three-letter codes in discourse, glyphs in applied work: both are the same cell.
// A cell nothing places is a typed gap (null), never a mark made up.
import { GRAIN_DECALS, OPERATOR_GLYPHS } from "../../the-fold/surface/grounding-glyphs.mjs";

export const DECALS = GRAIN_DECALS;
export const ASCII_DECALS = Object.freeze({ Ground: "-", Figure: "+", Pattern: "*" });
export const OPERATORS = Object.freeze(Object.keys(OPERATOR_GLYPHS));
export const GRAINS = Object.freeze(Object.keys(GRAIN_DECALS));

/** the style formulas are written in: operator glyphs, the decal before the glyph (the owner's example) */
export const FORMULA = Object.freeze({ glyph: true, decalFirst: true });

/** the cell's mark: operator code (or glyph) + grain decal (decal first with `decalFirst`); null when the operator or grain is not one of the nine and the three */
export function markOf(op, grain, { ascii = false, glyph = false, decalFirst = false } = {}) {
  if (!OPERATORS.includes(op) || !GRAINS.includes(grain)) return null;
  const o = glyph ? OPERATOR_GLYPHS[op] : op, d = (ascii ? ASCII_DECALS : DECALS)[grain];
  return decalFirst ? `${d}${o}` : `${o}${d}`;
}
/** a cell written the kernel's way ("CON·Figure", optionally followed by a gloss in brackets: "CON·Figure (Link)") to its mark; null for anything else */
export function markCell(cell, opts = {}) {
  if (typeof cell !== "string") return null;
  const head = cell.split(" ")[0], i = head.indexOf("·");
  return i < 0 ? null : markOf(head.slice(0, i), head.slice(i + 1), opts);
}
const grainOfDecal = (d) => (d === "−" || d === "-" ? "Ground" : d === "+" ? "Figure" : d === "*" ? "Pattern" : null);
/** the inverse: "CON+", "SEG−" or "SEG-" (either Ground mark), a glyph form, or the decal-first form ("+⋈"), to { op, grain }; null when it is not a mark */
export function parseMark(mark) {
  if (typeof mark !== "string" || [...mark].length < 2) return null;
  const cs = [...mark], opOf = (h) => (OPERATORS.includes(h) ? h : OPERATORS.find((o) => OPERATOR_GLYPHS[o] === h) ?? null);
  const after = { grain: grainOfDecal(cs[cs.length - 1]), op: opOf(cs.slice(0, -1).join("")) }, before = { grain: grainOfDecal(cs[0]), op: opOf(cs.slice(1).join("")) };
  const hit = after.grain && after.op ? after : before.grain && before.op ? before : null;
  return hit ? { op: hit.op, grain: hit.grain } : null;
}
/** one emitted operator application as a prefix formula: OP<decal>(arg, arg, ...); a cell that is not placed is written as a gap, loudly, never unmarked */
export function formulaOf(cell, args = [], opts = {}) {
  const m = markCell(cell, opts);
  return `${m ?? `⟨unplaced:${cell}⟩`}(${args.join(", ")})`;
}
