// numerals-lzh.test.mjs — the composition rule on plain values (no character is named), and the Unihan values when the priors are on this machine.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { composeNumeral, numeralOfChars } from "./numerals-lzh.mjs";

test("a digit times a place, summed; a bare place is times one; 10000 multiplies its section", () => {
  const v = (a) => composeNumeral(a).value;
  assert.equal(v([2, 10, 5]), 25); assert.equal(v([9, 10]), 90); assert.equal(v([10]), 10); assert.equal(v([10, 5]), 15); assert.equal(v([100]), 100);
  assert.equal(v([1, 100, 2, 10, 3]), 123); assert.equal(v([2, 100, 5]), 205); assert.equal(v([2, 1000, 0, 3]), 2003, "a zero is a placeholder");
  assert.equal(v([3, 10000]), 30000); assert.equal(v([100, 10000]), 1000000); assert.equal(v([5, 10000, 2, 1000]), 52000); assert.equal(v([10000]), 10000);
  assert.equal(v([20, 5]), 25, "a composite value is added as it stands"); assert.equal(v([7]), 7); assert.equal(v([0]), 0);
});

test("what the rule cannot compose is a typed gap that says why, never a guess", () => {
  assert.equal(composeNumeral([2, 3]).gap, "adjacent_digits"); assert.equal(composeNumeral([10, 100]).gap, "place_out_of_order"); assert.equal(composeNumeral([100, 100]).gap, "place_out_of_order");
  assert.equal(composeNumeral([]).gap, "empty"); assert.equal(composeNumeral([2.5]).gap, "not_a_numeral_value"); assert.equal(composeNumeral([-1]).gap, "not_a_numeral_value"); assert.equal(composeNumeral([null]).gap, "not_a_numeral_value");
  assert.equal(composeNumeral([2, 3, 4]).gap, "adjacent_digits", "digits side by side are not one number");
  assert.equal(composeNumeral([0, 5]).gap, "digit_sequence_ambiguous", "digits and a zero with no place: positional, a count or two numbers; not composed");
  const r = numeralOfChars(["a", "b"], (c) => (c === "a" ? 2 : null)); assert.equal(r.gap, "numeral_value_unknown"); assert.equal(r.char, "b");
});

const PRIORS = process.env.GLOSS_GIVERS_DIR ?? "gloss-priors-not-built";   // set GLOSS_GIVERS_DIR to a folder made by native/scripts/build-gloss-givers.mjs (the gloss data is not in this repo)
const T = { skip: fs.existsSync(`${PRIORS}/gloss-unihan.json`) ? false : `no gloss priors at ${PRIORS}` };
test("with Unihan's own values: a run of numeral characters composes to its number (characters other than the held-out line's)", T, async () => {
  const { openGlossGivers } = await import("./gloss-givers.mjs"); const G = openGlossGivers({ dir: PRIORS });
  assert.equal(numeralOfChars([...["二", "百", "五"]], G.numericOf).value, 205);   // two, hundred, five
  assert.equal(numeralOfChars([...["九", "千", "零", "八"]], G.numericOf).value, 9008);   // nine, thousand, zero, eight
  assert.equal(numeralOfChars([...["廿", "五"]], G.numericOf).value, 25, "a composite twenty, then five");
});
