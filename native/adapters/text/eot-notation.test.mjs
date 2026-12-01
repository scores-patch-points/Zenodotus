// eot-notation.test.mjs — every emitted operator carries its grain decal: − Ground, + Figure, * Pattern (the canonical Decal Notation, held once in grounding-glyphs.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { markOf, markCell, parseMark, formulaOf, DECALS, ASCII_DECALS, FORMULA, OPERATORS, GRAINS } from "./eot-notation.mjs";
import { CELLS, cellOf } from "../../the-fold/surface/grounding-glyphs.mjs";
import { UD_UPOS, UD_DEPRELS, addressOfUpos, addressOfRelation } from "../../kernel/universal-grammar.js";

test("the three marks are the owner's: Ground −, Figure +, Pattern * (the true minus U+2212; the ASCII mode writes the keyboard hyphen)", () => {
  assert.deepEqual({ ...DECALS }, { Ground: "−", Figure: "+", Pattern: "*" });
  assert.deepEqual({ ...ASCII_DECALS }, { Ground: "-", Figure: "+", Pattern: "*" });
  assert.equal(markOf("SEG", "Ground"), "SEG−"); assert.equal(markOf("SEG", "Ground", { ascii: true }), "SEG-");
  assert.equal(markOf("CON", "Figure"), "CON+"); assert.equal(markOf("EVA", "Pattern"), "EVA*");
});

test("all 27 cells: the code form, the glyph form and the parse back agree with the repo's own cell table", () => {
  assert.equal(OPERATORS.length * GRAINS.length, 27); assert.equal(Object.keys(CELLS).length, 27);
  for (const op of OPERATORS) for (const grain of GRAINS) {
    const code = markOf(op, grain), glyph = markOf(op, grain, { glyph: true });
    assert.equal(markCell(`${op}·${grain}`), code); assert.equal(glyph, cellOf(op, grain).glyph, `${op}·${grain}: the glyph form is the surface's own`);
    assert.deepEqual(parseMark(code), { op, grain }); assert.deepEqual(parseMark(glyph), { op, grain });
    assert.deepEqual(parseMark(markOf(op, grain, { ascii: true })), { op, grain }, "the ASCII Ground mark parses too");
  }
});

test("a thing that is not a cell is a gap, never a made-up mark; a formula never goes out unmarked", () => {
  for (const bad of [null, undefined, "", "CON", "CON·Fig", "XYZ·Figure", "CON·figure", 7]) assert.equal(markCell(bad), null, String(bad));
  assert.equal(markOf("CON", "Nope"), null); assert.equal(parseMark("CON?"), null); assert.equal(parseMark("XYZ+"), null);
  assert.equal(markCell("CON·Figure (Link)"), "CON+", "the kernel's own gloss suffix is allowed");
  assert.equal(formulaOf("CON·Figure", ["a", "b"]), "CON+(a, b)");
  assert.match(formulaOf("nothing", ["a"]), /^⟨unplaced:nothing⟩\(a\)$/u);   // regex-ok: a test checking a printed gap marker, not language
});

test("every cell the kernel assigns to a word class or a relation gets a mark (so a trace of a parsed sentence has no unmarked operator)", () => {
  let n = 0;
  for (const u of UD_UPOS) { const a = addressOfUpos(u); assert.ok(a?.cell, `UPOS ${u} has a cell`); assert.ok(markCell(a.cell), `UPOS ${u}: ${a.cell} is markable`); n++; }
  for (const r of UD_DEPRELS) { const a = addressOfRelation(r); assert.ok(a?.cell, `relation ${r} has a cell`); assert.ok(markCell(a.cell), `relation ${r}: ${a.cell} is markable`); n++; }
  assert.ok(n >= 50);
});

test("the FORMULA style is the owner's example: glyph, decal before it (+\u22c8 for a Figure connection, \u2212\u25b3 a Ground synthesis, *\u25b3 a Pattern synthesis), and it parses back", () => {
  assert.equal(markOf("CON", "Figure", FORMULA), "+\u22c8"); assert.equal(markOf("SYN", "Ground", FORMULA), "\u2212\u25b3"); assert.equal(markOf("SYN", "Pattern", FORMULA), "*\u25b3");
  for (const op of OPERATORS) for (const grain of GRAINS) assert.deepEqual(parseMark(markOf(op, grain, FORMULA)), { op, grain }, `${op}\u00b7${grain}`);
  assert.equal(formulaOf("CON\u00b7Figure", ["agent", "x"], FORMULA), "+\u22c8(agent, x)");
});
