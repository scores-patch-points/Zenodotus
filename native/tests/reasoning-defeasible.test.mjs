// reasoning-defeasible — N5 (defeasible reasons and law), EXPLORATORY.
// Organs:
//   organs/testimony.js foldTestimony: "THE VERDICT IS DERIVED, NEVER ASKED: claim-yes with the sibling refused is
//     'states'; claim-no with the sibling AFFIRMED is 'contradicts' ... Both-yes is ... insensitive, refused.
//     Both-no (or claim-no with nothing to swap) is a page that states neither". Unarmed testimony "still ships but
//     carries armed: false". The decider must be contained in the slice it read ("uncontained" otherwise).
//   organs/testimony.js foldSelect: a pick outside [1,n] is refused; "A 'no' that POINTS is not a no" (incoherent).
//   organs/witness-sentences.js settledBy / rowFor: a bound or witnessed claim settles its sentence; refusals never
//     manufacture a contradiction.
// The defeasible shape: a 'yes' is a reason for 'states' that is DEFEATED by an affirmed sibling (an undercutting
//   defeater: the witness is insensitive), and a 'no' becomes 'contradicts' only with a rebutting sibling.
// Gold: the header's own table, written out by hand over the full input product; non-monotonicity checked as a
//   property (adding the defeater withdraws the conclusion). Law (statute, precedence among rules) is absent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { foldTestimony, foldSelect, readTestimony } from "../organs/testimony.js";
import { settledBy, rowFor } from "../organs/witness-sentences.js";

const SPLIT = "EXPLORATORY (synthetic, no corpus; stamp: khora bdc2d92 working tree, 2026-11-29)";
const SLICE = "The Pittsburgh Pirates won the 1960 World Series. The Yankees lost.";
const CLAIM = "The Pittsburgh Pirates won the 1960 World Series.";
const SWAPPED = "The Yankees won the 1960 World Series.";
const YES_IN = { answer: "yes", because: "The Pittsburgh Pirates won the 1960 World Series." };
const NO = { answer: "no", because: "" };
const ARM_YES = { answer: "yes", because: "The Yankees lost." };

// gold table, from the header (decider contained in every case here)
function gold(real, arm, armed) {
  if (!real) return "refused:unreadable";
  const armYes = armed && arm?.answer === "yes";
  if (real.answer === "yes") return armYes ? "refused:insensitive" : "states";
  if (armYes) return "contradicts";
  return "refused:no-testimony";
}
const verdictOf = (r) => (r.verdict ? r.verdict : `refused:${r.refused}`);

test(`N5 foldTestimony equals the header's table over the full input product — ${SPLIT}`, () => {
  const reals = [null, YES_IN, NO];
  const arms = [null, ARM_YES, { answer: "no", because: "" }];
  let rows = 0;
  for (const real of reals) for (const arm of arms) for (const armed of [false, true]) {
    const got = foldTestimony({ real, arm, armed, slice: SLICE, claim: CLAIM, swapped: SWAPPED });
    assert.equal(verdictOf(got), gold(real, arm, armed), JSON.stringify({ real, arm, armed }));
    if (got.verdict === "states") assert.equal(got.armed, Boolean(armed && arm), "armed is disclosed, never implied");
    rows += 1;
  }
  console.log(`# N5 foldTestimony: ${rows} input combinations agree with the hand table`);
});

test("N5 defeasibility: adding the defeater withdraws 'states'; removing it restores it (non-monotonic)", () => {
  const without = foldTestimony({ real: YES_IN, arm: { answer: "no" }, armed: true, slice: SLICE, claim: CLAIM, swapped: SWAPPED });
  const withDefeater = foldTestimony({ real: YES_IN, arm: ARM_YES, armed: true, slice: SLICE, claim: CLAIM, swapped: SWAPPED });
  assert.equal(without.verdict, "states");
  assert.equal(withDefeater.refused, "insensitive");
  // rebuttal: the same defeater over a 'no' yields a contradiction, never a 'states'
  assert.equal(foldTestimony({ real: NO, arm: ARM_YES, armed: true, slice: SLICE, claim: CLAIM, swapped: SWAPPED }).verdict, "contradicts");
  // falsifier: a tampered gold that ignored the defeater would say 'states' and is caught
  assert.notEqual(verdictOf(withDefeater), "states");
});

test("N5 the pointer wall: a decider not in the slice is refused uncontained", () => {
  const off = foldTestimony({ real: { answer: "yes", because: "The Dodgers won it all" }, armed: false, slice: "Nothing about baseball here.", claim: "The Dodgers won it all.", swapped: "" });
  assert.equal(off.refused, "uncontained");
  // falsifier: the same because inside the slice passes
  assert.equal(foldTestimony({ real: { answer: "yes", because: "The Dodgers won it all" }, armed: false, slice: "The Dodgers won it all in 1955.", claim: "The Dodgers won it all.", swapped: "" }).verdict, "states");
});

test("N5 observed: a real answer that is neither yes nor no is read as 'no' (and with an affirmed sibling becomes 'contradicts')", () => {
  const odd = foldTestimony({ real: { answer: "maybe", because: "" }, arm: ARM_YES, armed: true, slice: SLICE, claim: CLAIM, swapped: SWAPPED });
  console.log(`# N5 foldTestimony(real.answer='maybe', arm yes): ${verdictOf(odd)}`);
  assert.equal(odd.verdict, "contradicts");
  // readTestimony upstream filters such answers out — the wall is at the parser, not at the fold
  assert.equal(readTestimony('{"answer":"maybe","because":"x"}'), null);
  assert.deepEqual(readTestimony('noise {"answer":"yes","because":" b "} tail'), { answer: "yes", because: "b" });
});

test("N5 foldSelect: index bounds, the incoherent 'no that points', and a verbatim decider", () => {
  const cands = ["First sentence.", "Second  sentence."];
  assert.deepEqual(foldSelect({ stated: "yes", sentence: 2 }, cands), { verdict: "states", because: "Second sentence.", index: 2 });
  assert.equal(foldSelect({ stated: "yes", sentence: 3 }, cands).refused, "no-valid-pick");
  assert.equal(foldSelect({ stated: "yes", sentence: 0 }, cands).refused, "no-valid-pick");
  assert.equal(foldSelect({ stated: "no", sentence: 1 }, cands).refused, "incoherent");
  assert.equal(foldSelect({ stated: "no", sentence: 0 }, cands).refused, "no-testimony");
  assert.equal(foldSelect("not json", cands).refused, "unreadable");
  // falsifier: a 1.5 index is not an integer pick
  assert.equal(foldSelect({ stated: "yes", sentence: 1.5 }, cands).refused, "no-valid-pick");
});

test("N5 witness-sentences: settledBy and rowFor — a refusal never becomes a contradiction", () => {
  const claims = [{ sentence: "s1", verdict: "bound" }, { sentence: "s2", verdict: "unbound" }, { sentence: "s3", verdict: "witnessed" }, { sentence: "s4", verdict: "contradicted", key: "k4" }];
  assert.deepEqual(["s1", "s2", "s3", "s4", "s5"].map((s) => settledBy(s, claims)), [true, false, true, false, false]);
  assert.equal(settledBy("s4", claims, new Set(["k4"])), true, "an already-expected claim costs nothing to check");
  assert.equal(settledBy("s5", claims, new Set(["s5"])), false, "a sentence with no claims is never 'all matched'");
  assert.deepEqual(rowFor({ verdict: "states", because: "b", span: [0, 1], competitors: 3 }), { witness: "states", decider: "b", span: [0, 1], competitors: 3 });
  assert.equal(rowFor({ refused: "no-testimony" }).witness, "refused");
  const contra = rowFor({ verdict: "contradicts", because: "x" });
  console.log(`# N5 rowFor(contradicts): ${JSON.stringify(contra)}`);
  assert.equal(contra.witness, "skipped", "observed: a derived contradiction is reported as skipped, not as a contradiction row");
  // falsifier: no input to rowFor produces a 'contradicts' witness row
  for (const w of [{ verdict: "contradicts" }, { refused: "insensitive" }, { refused: "uncontained" }, {}]) assert.notEqual(rowFor(w).witness, "contradicts");
});

test("N5 finding: rowFor drops foldTestimony's 'contradicts' verdict into 'skipped: unknown'", { todo: "finding: witness-sentences.js rowFor maps only states/no-testimony; a derived 'contradicts' (testimony.js) surfaces as {witness:'skipped', why:'... unknown'}, so the rebutting defeater is lost at the answer's sentence rows" }, () => {
  assert.equal(rowFor({ verdict: "contradicts", because: "x" }).witness, "contradicts");
});

test("N5 finding: no rule-of-law layer — no priority among defeaters, no lex specialis/posterior", { todo: "finding: the defeasible logic here is one fixed two-ask table; there is no representation of rules, their priority, or a defeater defeating a defeater (reinstatement)" }, () => {
  assert.fail("no organ exports a rule-priority or reinstatement mechanism");
});
