import test from "node:test";
import assert from "node:assert/strict";
import * as N from "./notation-positional.mjs";

const OPS = ["NUL", "SIG", "INS", "SEG", "CON", "SYN", "DEF", "EVA", "REC"];
const GRAINS = ["Ground", "Figure", "Pattern"];

test("unique readability: 27 cells, distinct spellings, each parses to its own cell", () => {
  const seen = new Map();
  for (const op of OPS) for (const g of GRAINS) {
    const s = N.canonicalSpelling(op, g);
    assert.ok(!seen.has(s), `duplicate ${s}`);
    seen.set(s, `${op}·${g}`);
    const ast = N.parsePositional(s);
    assert.equal(ast.operator, op, s);
    assert.equal(ast.grain, g, s);
  }
  assert.equal(seen.size, 27);
});

test("round trip: print(parse(s)) === s for all 27 canonical spellings", () => {
  for (const op of OPS) for (const g of GRAINS) {
    const s = N.canonicalSpelling(op, g);
    assert.equal(N.printPositional(N.parsePositional(s)), s, s);
  }
});

test("three place kinds are the three grains (none / name / hole)", () => {
  assert.equal(N.parsePositional("g ▸ ⊨").grain, "Ground");
  assert.equal(N.parsePositional("g ▸ ⊨ Maria").grain, "Figure");
  assert.equal(N.parsePositional("g ▸ ⊨ _").grain, "Pattern");
});

test("a two-place bond parses and round-trips (CON is not one-place only)", () => {
  const ast = N.parsePositional("g ▸ ⋈ Maria Jonathan");
  assert.equal(ast.operator, "CON");
  assert.equal(ast.slots.length, 2);
  assert.equal(ast.grain, "Figure");
  assert.equal(N.printPositional(ast), "g ▸ ⋈ Maria Jonathan");
});

test("a hole anywhere opens the place list to Pattern", () => {
  assert.equal(N.parsePositional("g ▸ ⋈ Maria _").grain, "Pattern");
});

test("bare act with no ground context still reads (compact record)", () => {
  assert.equal(N.parsePositional("⊨").grain, "Ground");
  assert.equal(N.parsePositional("⊨ x").grain, "Figure");
  assert.equal(N.parsePositional("⊨ _").grain, "Pattern");
});

test("redundant decal is an error; a departing decal is an allowed override", () => {
  assert.match(N.lintPositional("g ▸ ⊨ Maria+").error, /redundant decal/);
  const ov = N.lintPositional("g ▸ ⊨ Maria−");
  assert.equal(ov.error, null);
  assert.equal(N.originOf(ov.ast), "Ground");
});

test("the ground context makes ∅(field) Ground, not ambiguous", () => {
  assert.equal(N.parsePositional("field ▸ ∅").grain, "Ground");
});

// ── ASCII mode: type it like SQL, no glyphs needed ──────────────────────
test("ascii: g | EVA Maria reads as Figure; bare and hole as Ground/Pattern", () => {
  assert.equal(N.parsePositional("g | EVA Maria").grain, "Figure");
  assert.equal(N.parsePositional("g | EVA").grain, "Ground");
  assert.equal(N.parsePositional("g | EVA _").grain, "Pattern");
});

test("ascii: 27 cells have distinct ascii spellings that round-trip", () => {
  const seen = new Set();
  for (const op of OPS) for (const g of GRAINS) {
    const s = N.canonicalSpelling(op, g, { ascii: true });
    assert.ok(!seen.has(s), `dup ${s}`);
    seen.add(s);
    assert.equal(N.printPositional(N.parsePositional(s), { ascii: true }), s, s);
  }
  assert.equal(seen.size, 27);
});

test("toAscii / toGlyph translate the same expression both ways", () => {
  assert.equal(N.toAscii("g ▸ ⊨ Maria"), "g | EVA Maria");
  assert.equal(N.toGlyph("g | EVA Maria"), "g ▸ ⊨ Maria");
  assert.equal(N.toAscii(N.toGlyph("g | CON A B")), "g | CON A B");
});

test("ascii codes work for every operator", () => {
  for (const op of OPS) {
    const ast = N.parsePositional(`g | ${op} x`);
    assert.equal(ast.operator, op);
    assert.equal(ast.grain, "Figure");
  }
});
