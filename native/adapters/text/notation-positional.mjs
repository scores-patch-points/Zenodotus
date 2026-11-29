// notation-positional.mjs — A SECOND NOTATION SURFACE: grain by position.
//
// The decal surface (`ε(Maria+, program−)`, notation.js) stays exactly as it is.
// This is a SEPARATE reading in which grain is carried by the SHAPE of the call,
// borrowing what solved this elsewhere:
//   · ground is a CONTEXT written once on the left (typing judgment, `Γ ⊢ t`)
//   · a place is empty (Ground), a name (Figure), or a hole `_` (Pattern)
//   · an empty place is the unspecified filler (Lojban), the open place (APL/J)
//
//   0 places        g ▸ ⊨              Ground   the act on the ambient itself
//   a name          g ▸ ⊨ Maria        Figure   the act on one particular
//   a hole          g ▸ ⊨ _            Pattern  the act on whatever fills the hole
//   two names       g ▸ ⋈ Maria Jon    Figure   a two-place bond (CON and its kin)
//
// Grain is read over the WHOLE place list: none -> Ground, any hole -> Pattern,
// otherwise Figure. 0 / n / 1 per the cube.
//
// SCOPE, STATED (the honest boundary): this surface fixes the number of places
// only implicitly (0, 1, 2, ...). A per-operator fixed arity is NOT yet pinned —
// the notation page's place structures are the authority and are not in this
// checkout, so a line is parsed by its slots, not checked against an arity
// table. That is a known open item, not a silent assumption.
//
// DECALS ARE OVERRIDES ONLY. A decal that restates what position already says is
// an ERROR (Pāṇini's anabhihita: mark only what is not already said).
//
// `_` AS A HOLE vs `_` as a path segment: the two surfaces are disjoint — this
// parser never reads the decal surface's paths, so `_` here is unambiguously the
// hole; the old segment rule does not apply in this grammar.
//
// SEPARATOR `▸` (U+25B8) is a single constant (change here, everywhere). Its
// rendered width in GitHub's code font is NOT yet measured; the tapestry must
// measure it before printing, or use an already-measured one.
//
// PURE. No I/O. Single-source glyph tables (pharos/lib/glyph.mjs).

import { OPERATOR_GLYPHS, OPERATOR_GREEK } from "../../the-fold/surface/grounding-glyphs.mjs";

const GLYPH_TO_CODE = Object.freeze({ ...Object.fromEntries(Object.entries(OPERATOR_GLYPHS).map(([c, g]) => [g, c])) });
const GREEK_TO_CODE = Object.freeze({ ...Object.fromEntries(Object.entries(OPERATOR_GREEK).map(([c, g]) => [g, c])) });
const CODES = new Set(Object.keys(OPERATOR_GLYPHS));
export const SEPARATOR = "▸";
export const SEPARATOR_ASCII = "|";   // type it like SQL: g | EVA Maria
export const HOLE = "_";
export const SEPARATOR_WIDTH_MEASURED = false; // tapestry must measure before printing

const DECAL_TO_GRAIN = Object.freeze({ "+": "Figure", "−": "Ground", "-": "Ground", "*": "Pattern" });

/** operatorAt(token) -> { code, surface } | null. Accepts a 3-letter code, a glyph, or a greek. */
export function operatorAt(token) {
  if (!token) return null;
  if (CODES.has(token)) return { code: token, surface: token };
  if (GLYPH_TO_CODE[token]) return { code: GLYPH_TO_CODE[token], surface: token };
  if (GREEK_TO_CODE[token]) return { code: GREEK_TO_CODE[token], surface: token };
  return null;
}

/** grain over the place list: none -> Ground, any hole -> Pattern, else Figure. */
export function grainOf(slots) {
  if (!slots.length) return "Ground";
  if (slots.some((s) => s.kind === "hole")) return "Pattern";
  return "Figure";
}

/** parsePositional(line) -> { ground, operator, operatorSurface, slots, target, grain }.
 *  A slot is { kind: "name", value, decal } or { kind: "hole" }. `target` is slots[0]
 *  (or {kind:"none"}) for single-place readers. */
export function parsePositional(line) {
  const raw = String(line ?? "").trim();
  if (!raw) throw new Error("empty line");
  let ground = null, rest = raw;
  const uIdx = rest.indexOf(SEPARATOR);        // ▸
  const aIdx = rest.indexOf(SEPARATOR_ASCII);  // |
  let sepIdx = -1, sepLen = 0;
  if (uIdx >= 0 && (aIdx < 0 || uIdx < aIdx)) { sepIdx = uIdx; sepLen = SEPARATOR.length; }
  else if (aIdx >= 0) { sepIdx = aIdx; sepLen = SEPARATOR_ASCII.length; }
  if (sepIdx >= 0) {
    ground = rest.slice(0, sepIdx).trim();
    rest = rest.slice(sepIdx + sepLen).trim();
    if (!ground) throw new Error("empty ground context before the separator");
  }
  let op = null, after = "";
  const three = rest.slice(0, 3);
  if (CODES.has(three)) { op = operatorAt(three); after = rest.slice(3); }
  else { op = operatorAt(rest[0]); after = op ? rest.slice(1) : rest; }
  if (!op) throw new Error(`no operator at ${JSON.stringify(rest)}`);
  after = after.trim();
  const tokens = after ? after.split(/\s+/) : [];
  const slots = tokens.map((t) => {
    if (t === HOLE) return { kind: "hole" };
    const m = /^(.+?)([+\-−*])$/.exec(t);          // trailing decal (override) is optional
    const name = m ? m[1] : t;
    const decal = m ? DECAL_TO_GRAIN[m[2]] : null;
    if (!name || !/^[\p{L}\p{N}._]+$/u.test(name)) throw new Error(`unreadable place ${JSON.stringify(t)}`);
    return { kind: "name", value: name, decal };
  });
  const target = slots.length ? slots[0] : { kind: "none", value: null };
  return { ground, operator: op.code, operatorSurface: op.surface, slots, target, grain: grainOf(slots) };
}

function slotText(s) { return s.kind === "hole" ? HOLE : s.value; }

/** printPositional(ast, { ascii, glyph }) -> the canonical string.
 *  surface (default): whatever operator surface was written, with ▸.
 *  ascii:  3-letter code and `|`  — type it like SQL (`g | EVA Maria`).
 *  glyph:  the operator glyph and ▸ (`g ▸ ⊨ Maria`). */
export function printPositional(ast, { ascii = false, glyph = false } = {}) {
  const op = ascii ? ast.operator : glyph ? (OPERATOR_GLYPHS[ast.operator] ?? ast.operatorSurface) : ast.operatorSurface;
  const sep = ascii ? ` ${SEPARATOR_ASCII} ` : ` ${SEPARATOR} `;
  const act = op + (ast.slots.length ? " " + ast.slots.map(slotText).join(" ") : "");
  return ast.ground ? `${ast.ground}${sep}${act}` : act;
}

/** toAscii(line) -> the same expression in plain keyboard characters. */
export function toAscii(line) { return printPositional(parsePositional(line), { ascii: true }); }

/** toGlyph(line) -> the same expression in canonical glyphs. */
export function toGlyph(line) { return printPositional(parsePositional(line), { glyph: true }); }

/** originOf(ast) -> "position" | the decal that overrode position | null (redundant). */
export function originOf(ast) {
  const overriding = ast.slots.filter((s) => s.kind === "name" && s.decal && s.decal !== ast.grain);
  if (overriding.length) return overriding[0].decal;
  const redundant = ast.slots.filter((s) => s.kind === "name" && s.decal && s.decal === ast.grain);
  if (redundant.length) return null; // a decal restating position = lint error
  return "position";
}

/** lintPositional(line) -> { ast, error }. */
export function lintPositional(line) {
  let ast;
  try { ast = parsePositional(line); } catch (e) { return { ast: null, error: e.message }; }
  const origin = originOf(ast);
  if (origin === null) return { ast, error: `redundant decal: position already says ${ast.grain}` };
  return { ast, error: null };
}

/** canonicalSpelling(opCode, grain, { ground = "g" } = {}) -> the one canonical string for a cell. */
export function canonicalSpelling(opCode, grain, { ground = "g", ascii = false } = {}) {
  const op = operatorAt(opCode);
  if (!op) throw new Error(`unknown operator ${opCode}`);
  const places = grain === "Ground" ? "" : grain === "Pattern" ? " " + HOLE : " x";
  return ascii ? `${ground} ${SEPARATOR_ASCII} ${op.code}${places}` : `${ground} ${SEPARATOR} ${op.surface}${places}`;
}

export default { SEPARATOR, SEPARATOR_ASCII, HOLE, SEPARATOR_WIDTH_MEASURED, operatorAt, grainOf, parsePositional, printPositional, toAscii, toGlyph, originOf, lintPositional, canonicalSpelling };
