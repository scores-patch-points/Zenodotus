import test from "node:test";
import assert from "node:assert/strict";
import { parseNotationLineShadow } from "./notation-position.mjs";

const row = (line) => parseNotationLineShadow(line).positional[0];

test("a one-place line claims NO grain by position (target vs ground undecidable)", () => {
  const r = row("∅(field−)");
  assert.equal(r.marked, "Ground");
  assert.equal(r.positional, null);
  assert.equal(r.ambiguous, true);
  assert.equal(r.agrees, null);
});

test("a nested-expression target is composition, not a grain — ambiguous", () => {
  const r = row("ε(ε(Maria+, program−), cohort−)");
  assert.equal(r.marked, "Figure");
  assert.equal(r.positional, null);
  assert.equal(r.ambiguous, true);
});

test("a two-place line with a name target resolves to Figure and agrees with the mark", () => {
  const r = row("ε(Maria+, program−)");
  assert.equal(r.marked, "Figure");
  assert.equal(r.positional, "Figure");
  assert.equal(r.agrees, true);
});

test("an unmarked two-place line gives Figure by position (no mark to compare)", () => {
  const r = row("ε(Maria, program)");
  assert.equal(r.marked, null);
  assert.equal(r.positional, "Figure");
  assert.equal(r.agrees, null);
});
