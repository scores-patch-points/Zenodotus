// reasoning-modal — M1 (necessity / possibility / standpoint), EXPLORATORY.
// Organs: kernel/holder-scope.js (accessibleHolders, admissibleUnder, resolveUnderHolder) and
//         kernel/perspective.js (projectPerspectives: standpoints kept apart, read at a cursor).
// Giver: SEP "Modal Logic", «6. Possible Worlds Semantics»: a frame <W,R>; ◇A true at w iff A true at
//        SOME v with wRv; □A true at w iff A true at EVERY v with wRv; K (□(A→B)→(□A→□B)) is valid on every
//        frame; T (□A→A) needs R reflexive; 4 (□A→□□A) needs R transitive.
// What the organs claim: holder-scope "computes no nesting ... this file only walks" a caller-declared
//        accessibility map; perspective keeps "standpoints apart rather than merged into one voice".
// What we check: admissibleUnder behaves as ◇ over the REFLEXIVE-TRANSITIVE CLOSURE of the declared map
//        (brute-force Kripke gold), K/T/4 on the organ-induced relation, and a falsifier showing the
//        declared ONE-STEP relation is not what the organ uses. There is no □ operator in either organ:
//        modal inference proper (evaluating □/◇ formulas) is absent, and that is reported, not built.
import { test } from "node:test";
import assert from "node:assert/strict";
import { accessibleHolders, admissibleUnder, resolveUnderHolder, READER } from "../kernel/holder-scope.js";
import { projectPerspectives, perspectiveOperation, STANCE, BASIS } from "../kernel/perspective.js";

const SPLIT = "EXPLORATORY (synthetic frames, no corpus; stamp: khora bdc2d92 working tree, 2026-11-29)";
const rng = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

// ── gold: Kripke semantics by brute force ───────────────────────────────────
const W = ["w0", "w1", "w2", "w3", "w4"];
const oneStep = (acc) => (w, v) => (acc[w] ?? []).includes(v);
function rtClosure(acc) {
  const R = new Map(W.map((w) => [w, new Set([w, ...(acc[w] ?? [])])]));
  for (const k of W) for (const i of W) if (R.get(i).has(k)) for (const j of R.get(k)) R.get(i).add(j);
  return (w, v) => R.get(w).has(v);
}
const diamond = (R, val) => (w) => W.some((v) => R(w, v) && val(v));
const box = (R, val) => (w) => W.every((v) => !R(w, v) || val(v));
function randomFrame(r) {
  const acc = {};
  for (const w of W) acc[w] = W.filter((v) => v !== w && r() < 0.3);
  return acc;
}

test(`M1 admissibleUnder is ◇ over the reflexive-transitive closure of the declared map — ${SPLIT}`, () => {
  const r = rng(777);
  let frames = 0, checks = 0, differFromOneStep = 0;
  for (let t = 0; t < 150; t++) {
    const acc = randomFrame(r);
    // one established referent per world, each id owned by one holder; valuation p(v) = "x is established at v"
    const holderOfX = W[Math.floor(r() * W.length)];
    const established = [{ id: "x", holder: holderOfX }];
    const p = (v) => v === holderOfX;
    const goldClosure = diamond(rtClosure(acc), p);
    const goldOneStep = diamond(oneStep(acc), p);
    frames += 1;
    for (const w of W) {
      const got = admissibleUnder(w, established, acc)("x");
      assert.equal(got, goldClosure(w), `frame ${JSON.stringify(acc)} at ${w}`);
      checks += 1;
      if (got !== goldOneStep(w)) differFromOneStep += 1;
    }
  }
  console.log(`# M1: ${checks} world-checks over ${frames} random frames agree with ◇ on R*; ${differFromOneStep} of them differ from ◇ on the declared one-step R`);
  assert.ok(differFromOneStep > 0, "falsifier: the one-step relation is a distinguishable alternative gold, and the organ is not it");
});

test("M1 the organ's frame is forced reflexive and transitive: T and 4 hold, a K/T-only frame cannot be declared", () => {
  // declared: w0 -> w1 -> w2 only, irreflexive and non-transitive
  const acc = { w0: ["w1"], w1: ["w2"] };
  const reach = accessibleHolders("w0", acc);
  assert.deepEqual([...reach].sort(), ["w0", "w1", "w2"], "w0 reaches itself (reflexive) and w2 (transitive) though neither was declared");
  // the organ-induced relation, read back from accessibleHolders, as a Kripke relation
  const R = (w, v) => accessibleHolders(w, acc).has(v);
  const r = rng(99);
  let valuations = 0;
  for (let t = 0; t < 64; t++) {
    const A = new Set(W.filter(() => r() < 0.5)), B = new Set(W.filter(() => r() < 0.5));
    const a = (v) => A.has(v), b = (v) => B.has(v);
    for (const w of W) {
      // K: □(A→B) → (□A → □B)
      const K = !box(R, (v) => !a(v) || b(v))(w) || !box(R, a)(w) || box(R, b)(w);
      // T: □A → A
      const T = !box(R, a)(w) || a(w);
      // 4: □A → □□A
      const F = !box(R, a)(w) || box(R, box(R, a))(w);
      assert.ok(K && T && F, `K/T/4 at ${w}`);
    }
    valuations += 1;
  }
  // falsifier: on the DECLARED relation (one-step), T fails somewhere — so T holding above is the organ's closure, not the input
  const R1 = oneStep(acc);
  const a = (v) => v === "w1";
  assert.equal(box(R1, a)("w0") && !a("w0"), true, "T fails on the declared irreflexive relation at w0");
  console.log(`# M1: K, T, 4 checked on ${valuations} random valuations x ${W.length} worlds on the organ-induced relation`);
});

test("M1 finding: accessibility is not 'only walked' — transitivity and reflexivity are imposed", { todo: "finding: holder-scope.js says accessibility is caller-declared and 'never inferred'; accessibleHolders takes its reflexive-transitive closure (an S4 frame), so a caller cannot declare a K- or T-only frame (e.g. a hypothesis that must not reach its grandparent's facts)" }, () => {
  assert.deepEqual([...accessibleHolders("w0", { w0: ["w1"], w1: ["w2"] })].sort(), ["w0", "w1"]);
});

test("M1 modal subordination: a wolf introduced under 'might' is reachable from the hypothesis, not from the reader", () => {
  const established = [{ id: "wolf", holder: "hyp:might#1" }, { id: "grandma", holder: READER }];
  const acc = { "hyp:might#1": [READER] }; // the hypothesis may reach the reader's facts, never the reverse
  const opts = { scores: [["wolf", 0.9], ["grandma", 0.2]], minActivation: 0.1, minMargin: 0.1, contestedMargin: 0.2 };
  const inHyp = resolveUnderHolder("hyp:might#1", established, acc, opts);
  const inReader = resolveUnderHolder(READER, established, acc, opts);
  assert.equal(inHyp.id, "wolf");
  assert.equal(inHyp.verdict, "bound");
  assert.equal(inReader.id, "grandma", "the reader's own CON never reaches a wolf only the hypothesis introduced");
  // falsifier: with the map reversed, the reader would reach the wolf — the check is sensitive to direction
  const flipped = resolveUnderHolder(READER, established, { [READER]: ["hyp:might#1"] }, opts);
  assert.equal(flipped.id, "wolf");
});

test("M1 there is no necessity operator: neither organ exports □ / ◇ evaluation (pinned absence)", async () => {
  const hs = await import("../kernel/holder-scope.js");
  const pv = await import("../kernel/perspective.js");
  const names = [...Object.keys(hs), ...Object.keys(pv)];
  console.log(`# M1 exports: ${names.join(", ")}`);
  assert.deepEqual(Object.keys(hs).sort(), ["READER", "RESOLUTION_CELL", "accessibleHolders", "admissibleUnder", "resolveUnderHolder"]);
});

// ── perspective.js: standpoints kept apart, read at a cursor ───────────────
const entry = (op) => ({ schema: "DeltaFold@1", operations: [op] });

test("M1 standpoint: Victor's claim is not the reader's, and the cursor reads the past", () => {
  const log = [
    entry(perspectiveOperation({ holder: "victor", claim: "creature-is-fiend" })),
    entry(perspectiveOperation({ holder: READER, claim: "creature-spoke" })),
    entry(perspectiveOperation({ holder: "victor", claim: "creature-is-fiend", stance: STANCE.CONCEDED })),
  ];
  const all = projectPerspectives(log);
  assert.deepEqual([...all.holders], [READER, "victor"].sort());
  const reader = all.perspectives[READER].beliefs.map((b) => b.claim);
  assert.deepEqual(reader, ["creature-spoke"], "the reader does not hold what Victor holds");
  const v = all.perspectives.victor.beliefs[0];
  assert.equal(v.stance, STANCE.CONCEDED);
  assert.deepEqual(v.supersedes, { stance: STANCE.HOLDS, atSeq: 0 }, "the concession keeps what it conceded");
  assert.equal(v.basis, BASIS.ASSERTED);
  const at1 = projectPerspectives(log, { atSeq: 1 });
  assert.equal(at1.perspectives.victor.beliefs[0].stance, STANCE.HOLDS, "at chapter 1 Victor still held it");
  assert.equal(at1.perspectives[READER], undefined);
  // falsifier: a non-Lens op (the reading's structure) never becomes anyone's belief
  const structural = projectPerspectives([{ schema: "EOOperation@1", terrain: "Entity", payload: { holder: "victor", claim: "x" } }]);
  assert.equal(structural.holders.length, 0);
  assert.equal(structural.gap.type, "no_perspective_acts");
});

test("M1 finding: a holder's DOUBTS is not ◇ and a HOLDS is not □ — stance is a label, no modal entailment between stances", () => {
  // pinned: holding p and doubting p are recorded side by side for two holders with no consequence drawn
  const log = [entry(perspectiveOperation({ holder: "a", claim: "p" })), entry(perspectiveOperation({ holder: "b", claim: "p", stance: STANCE.DOUBTS }))];
  const pr = projectPerspectives(log);
  assert.equal(pr.perspectives.a.beliefs[0].stance, "holds");
  assert.equal(pr.perspectives.b.beliefs[0].stance, "doubts");
  assert.equal(Object.keys(pr.perspectives).length, 2);
});
