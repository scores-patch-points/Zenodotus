// eyes-reconcile: several readings of one page, agreement and named dissent. Each test names how it could be false.
import test from "node:test"; import assert from "node:assert/strict";
import { reconcileEyes, slotsOf, collapseEyes, revisedByPlurality, pluralityRule } from "./eyes-reconcile.mjs";
const R = { raw: "Tbe bank signed tbe agreement on Monday.", up3: "The bank signed the agreement on Monday.", otsu: "The hank signed the agreernent on Monday.", up3otsu: "The bank signed the agreement on Mon day." };
test("FALSE IF the first reading can be lost or agreement is invented: only base tokens another eye read differently are slots; each keeps the base token and offsets; candidate 0 is the base's reading with the eyes that share it", () => {
  const rc = reconcileEyes(R, { base: "raw" }); assert.equal(rc.independent, false); assert.deepEqual(rc.tokens.map((t) => t.initial), ["Tbe", "bank", "tbe", "agreement"]);
  for (const t of rc.tokens) assert.equal(R.raw.slice(t.at[0], t.at[1]), t.initial); assert.deepEqual(rc.tokens[0].readings, [["Tbe", ["raw"]], ["The", ["up3", "otsu", "up3otsu"]]]);
  assert.deepEqual(rc.tokens[1].readings, [["bank", ["raw", "up3", "up3otsu"]], ["hank", ["otsu"]]]); assert.equal(rc.counts.agreed + rc.counts.dissent + rc.counts.unwitnessed, rc.counts.tokens);
  const s = slotsOf(rc); assert.equal(s[0].schema, "EOUndecided@1"); assert.equal(s[0].candidates[0].value, "Tbe"); assert.equal(s[0].candidates[0].via, "first reading (the base eye)"); assert.equal(s[0].standing, "open");
});
test("FALSE IF one eye can overrule or a split token counts as dissent: the plurality rule needs two eyes and a lead; an eye that split 'Monday.' abstains there; a 1-1 tie is contested", () => {
  const rc = reconcileEyes(R, { base: "raw" }), s = slotsOf(rc), c = (i) => collapseEyes(s[i], { forWhom: { id: "t" } });
  assert.equal(c(0).chosen.value, "The"); assert.equal(c(1).chosen.value, "bank", "the base's own reading wins when most eyes share it"); assert.equal(c(3).chosen.value, "agreement"); assert.ok(!rc.tokens.some((t) => t.initial === "Monday."), "three eyes agree and the fourth abstains: no slot");
  assert.equal(revisedByPlurality(R.raw, rc), "The bank signed the agreement on Monday.");
  const tie = reconcileEyes({ a: "one cat", b: "one cot" }, { base: "a" }); assert.equal(collapseEyes(slotsOf(tie)[0], { forWhom: { id: "t" } }).verdict, "contested"); assert.equal(revisedByPlurality("one cat", tie), "one cat"); assert.equal(pluralityRule.params.min, 2);
});
test("typed gaps: no base named, or a single reading", () => { assert.equal(reconcileEyes(R, {}).gap, "no_base_eye"); assert.equal(reconcileEyes({ a: "x" }, { base: "a" }).gap, "one_eye"); });
