// reasoning-counterfactual — C1 (counterfactual / hypothetical), EXPLORATORY.
// Organ: organs/universe.js. Its handle cites Lewis ("read every counterfactual in the closest world where its
//   antecedent holds"); what it implements is a CLASSIFIER of the build's universe:
//   counterfactual = "a world with ONE of its facts replaced by a stipulated value known to be false";
//   hypothetical   = "the same, with the stipulated value's truth left open"; stipulated = no source; world;
//   workspace (code); score (music). groundOfRecord builds the text a stipulated universe is read against.
// Giver: SEP "Counterfactuals", «5. Variably Strict Analyses: The Lewis-Stalnaker Semantics»: A □→ C is true at w iff
//   C holds at every closest A-world (or there is none); needs a similarity ordering of worlds.
// What we check: the classifier against a hand table over the whole input product; the 'ONE fact' claim; and we
//   pin that no similarity ordering / no evaluation of A □→ C exists (C1 inference proper is a GAP in this organ).
import { test } from "node:test";
import assert from "node:assert/strict";
import { universeOf, groundOfRecord, UNIVERSE_KINDS } from "../organs/universe.js";

const SPLIT = "EXPLORATORY (synthetic, no corpus; stamp: khora bdc2d92 working tree, 2026-11-29)";
const SRC = [{ ref: "wiki:dolphin" }];
const F = { fact: "dolphins are fish", truth: "false" };
const OPEN = { fact: "dolphins can talk", truth: "open" };
const TRUE = { fact: "dolphins are mammals", truth: "true" };

// gold from the header's own definitions
function gold(mediumKind, sources, stips) {
  if (mediumKind === "music") return "score";
  if (mediumKind === "code") return "workspace";
  if (mediumKind === "prose") {
    if (!sources.length) return "stipulated";
    if (!stips.length) return "world";
    if (stips.every((s) => s.truth === "false")) return "counterfactual";
    if (stips.every((s) => s.truth !== "true")) return "hypothetical"; // truth left open
    return "?"; // a stipulation known TRUE replaces nothing: neither counterfactual nor open — the header has no row for it
  }
  return "world";
}

test(`C1 universeOf against the header's table over the input product — ${SPLIT}`, () => {
  const media = [undefined, { kind: "prose" }, { kind: "code" }, { kind: "music" }, { kind: "image" }];
  const sourceSets = [[], SRC];
  const stipSets = [[], [F], [OPEN], [F, OPEN], [F, F]];
  let rows = 0, agree = 0, undefinedRow = 0;
  for (const medium of media) for (const sources of sourceSets) for (const stipulations of stipSets) {
    const want = gold(medium?.kind, sources, stipulations);
    const got = universeOf({ medium, sources, stipulations });
    rows += 1;
    if (want === "?") { undefinedRow += 1; continue; }
    assert.equal(got.kind, want, JSON.stringify({ medium, sources: sources.length, stipulations }));
    assert.deepEqual({ knowing: got.knowing, ground: got.ground, lookups: got.lookups, revision: got.revision }, { ...UNIVERSE_KINDS[want] });
    agree += 1;
  }
  console.log(`# C1 universeOf: ${agree}/${rows - undefinedRow} rows agree with the hand table`);
  // falsifier: a counterfactual stipulation flipped to open moves the class
  assert.equal(universeOf({ medium: { kind: "prose" }, sources: SRC, stipulations: [F] }).kind, "counterfactual");
  assert.equal(universeOf({ medium: { kind: "prose" }, sources: SRC, stipulations: [{ ...F, truth: "open" }] }).kind, "hypothetical");
});

test("C1 observed: stipulations without a source are dropped into 'stipulated'; an unknown medium is 'world'", () => {
  const u = universeOf({ medium: { kind: "prose" }, sources: [], stipulations: [F] });
  assert.equal(u.kind, "stipulated");
  assert.equal(u.stipulations.length, 1, "the stipulation is carried, but the class no longer says it is counterfactual");
  assert.equal(universeOf({ medium: { kind: "image" } }).kind, "world");
  assert.equal(universeOf().kind, "world");
});

test("C1 observed: a stipulation known TRUE is classed 'hypothetical' ('truth open')", () => {
  const u = universeOf({ medium: { kind: "prose" }, sources: SRC, stipulations: [TRUE] });
  console.log(`# C1 universeOf(truth:'true'): ${u.kind}`);
  assert.equal(u.kind, "hypothetical");
});

test("C1 finding: 'ONE of its facts replaced' is not enforced — two false stipulations are still 'counterfactual'", { todo: "finding: universe.js defines counterfactual as ONE replaced fact; universeOf classes any number of false stipulations as counterfactual, and nothing checks two stipulations are not about the same fact (contradictory antecedents)" }, () => {
  const u = universeOf({ medium: { kind: "prose" }, sources: SRC, stipulations: [F, { fact: "dolphins are birds", truth: "false" }] });
  assert.notEqual(u.kind, "counterfactual");
});

test("C1 finding: no Lewis–Stalnaker evaluation — no similarity ordering, no A □→ C (pinned absence)", async () => {
  const m = await import("../organs/universe.js");
  assert.deepEqual(Object.keys(m).sort(), ["UNIVERSE_KINDS", "UNIVERSE_SCHEMA", "groundOfRecord", "universeOf"]);
  // the classifier never consults a consequent: the same antecedent with any consequent gives the same universe
  const a = universeOf({ medium: { kind: "prose" }, sources: SRC, stipulations: [{ ...F, consequent: "dolphins breathe water" }] });
  const b = universeOf({ medium: { kind: "prose" }, sources: SRC, stipulations: [{ ...F, consequent: "dolphins breathe air" }] });
  assert.equal(a.kind, b.kind);
});

test("C1 groundOfRecord: lines and cast details for the people a leaf names, by whole-word presence (hand gold)", () => {
  const prop = (label, value) => ({ label, value });
  const outline = {
    leaves: [
      { part: { id: "p1", props: [prop("says", "Lily meets Max")] }, within: [] },
      { part: { id: "p2", props: [prop("says", "Maxwell sleeps!")] }, within: [{ props: [prop("says", "Night falls")] }] },
    ],
    cast: [{ name: "Lily", props: [prop("age", "9")] }, { name: "Max", props: [prop("age", "10")] }],
  };
  const g = groundOfRecord({ outline, castDetails: ["age"] });
  assert.deepEqual(g.parts, ["p1", "p2"]);
  assert.equal(g.text, "Lily meets Max. Lily's age is 9. Max's age is 10.\n\nNight falls. Maxwell sleeps!");
  // falsifier: Max inside Maxwell is not a mention (no Max fact in block 2)
  assert.equal(g.text.split("\n\n")[1].includes("Max's age"), false);
});
