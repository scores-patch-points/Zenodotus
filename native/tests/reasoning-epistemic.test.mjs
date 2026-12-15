// reasoning-epistemic — M4 (who knows / believes what), EXPLORATORY.
// Organs:
//   kernel/perspective.js   commonGround (claims BOTH hold), divergence (A holds, B lacks or does not hold),
//                           mentalModel(of, from): "reads exactly one hop ... which is what a theory of mind IS".
//   organs/experiencer.js   requireExperiencer/withExperiencer: "every belief names who is believing it, never a default".
//   adapters/text/speakers.js speakerReferents: I inside a quotation -> that quotation's speaker; you -> the previous
//                           adjacent quotation's speaker; first person outside quotations -> one narrator when it recurs.
// Gold: brute-force set algebra over randomly generated holder/claim tables; hand-computed quotation cases.
// Falsifier per check. Counts are reported, no volume thresholds.
// LAW-OF-TEXT NOTE: speakers.js finds I/you by English word regexes (FIRST, SECOND). This test pins that as a
// finding (it binds nothing for a French "je" and files no gap at the organ); the typed gap
// `speakers_english_only` lives upstream in readWith, which tests/speaker-rung.test.mjs already covers.
import { test } from "node:test";
import { sourceOf } from "./source-of.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { projectPerspectives, perspectiveOperation, commonGround, divergence, mentalModel, STANCE, READER } from "../kernel/perspective.js";
import { requireExperiencer, withExperiencer } from "../organs/experiencer.js";
import { speakerReferents, quotesOf } from "../adapters/text/speakers.js";

const SPLIT = "EXPLORATORY (synthetic, no corpus; stamp: khora bdc2d92 working tree, 2026-11-29)";
const rng = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const entry = (op) => ({ schema: "DeltaFold@1", operations: [op] });
const STANCES = [STANCE.HOLDS, STANCE.DOUBTS, STANCE.REFUSES];

test(`M4 commonGround and divergence equal brute-force set algebra on random belief tables — ${SPLIT}`, () => {
  const r = rng(4242);
  const claims = ["c0", "c1", "c2", "c3", "c4", "c5"];
  let tables = 0;
  for (let t = 0; t < 150; t++) {
    const final = { a: new Map(), b: new Map() };
    const log = [];
    for (let k = 0; k < 10; k++) {
      const holder = r() < 0.5 ? "a" : "b";
      const claim = claims[Math.floor(r() * claims.length)];
      const stance = STANCES[Math.floor(r() * STANCES.length)];
      log.push(entry(perspectiveOperation({ holder, claim, stance })));
      final[holder].set(claim, stance); // gold: last write wins, per holder
    }
    const pr = projectPerspectives(log);
    const heldA = new Set([...final.a].filter(([, s]) => s === STANCE.HOLDS).map(([c]) => c));
    const heldB = new Set([...final.b].filter(([, s]) => s === STANCE.HOLDS).map(([c]) => c));
    const goldShared = [...heldA].filter((c) => heldB.has(c)).sort();
    const goldAsym = [...heldA].filter((c) => !final.b.has(c)).sort();
    const goldConflict = [...heldA].filter((c) => final.b.has(c) && final.b.get(c) !== STANCE.HOLDS).sort();
    assert.deepEqual(commonGround(pr, "a", "b").shared.map((x) => x.claim).sort(), goldShared);
    const dv = divergence(pr, "a", "b");
    assert.deepEqual(dv.asymmetric.map((x) => x.claim).sort(), goldAsym);
    assert.deepEqual(dv.conflicting.map((x) => x.claim).sort(), goldConflict);
    tables += 1;
  }
  console.log(`# M4: ${tables} random two-holder belief tables agree with brute-force intersection/difference`);
});

test("M4 falsifier: a tampered log (one holder's stance flipped) changes commonGround, and the gold catches it", () => {
  const base = [entry(perspectiveOperation({ holder: "a", claim: "p" })), entry(perspectiveOperation({ holder: "b", claim: "p" }))];
  const tampered = [base[0], entry(perspectiveOperation({ holder: "b", claim: "p", stance: STANCE.DOUBTS }))];
  assert.equal(commonGround(projectPerspectives(base), "a", "b").count, 1);
  assert.equal(commonGround(projectPerspectives(tampered), "a", "b").count, 0);
  assert.deepEqual(divergence(projectPerspectives(tampered), "a", "b").conflicting.map((x) => x.claim), ["p"]);
});

test("M4 mentalModel reads relayed beliefs (via) — what the reader attributes to the creature through Victor", () => {
  const log = [
    entry(perspectiveOperation({ holder: READER, claim: "felix-taught-safie", via: ["victor", "creature"] })),
    entry(perspectiveOperation({ holder: READER, claim: "victor-built-creature" })),
    entry(perspectiveOperation({ holder: "creature", claim: "felix-taught-safie" })),
    entry(perspectiveOperation({ holder: "creature", claim: "de-lacey-blind" })),
  ];
  const pr = projectPerspectives(log);
  const mm = mentalModel(pr, "creature");
  assert.deepEqual(mm.attributed.map((x) => x.claim), ["felix-taught-safie"]);
  assert.equal(mm.attributed[0].relayDepth, 2);
  assert.equal(pr.perspectives[READER].beliefs.find((b) => b.claim === "felix-taught-safie").basis, "reported", "relayed, never witnessed");
  assert.equal(mm.ofHoldsInTotal, 2);
  assert.equal(mm.coverage, 0.5, "half of what the creature holds is modelled by the reader");
  // falsifier: a holder nobody recorded yields a typed gap, not an empty model passed off as knowledge
  assert.equal(mentalModel(pr, "creature", "walton").gap.type, "unknown_holder");
  assert.equal(mentalModel(pr, "elizabeth").gap.type, "no_attributed_beliefs");
});

test("M4 finding: mentalModel matches ANY hop in via, not 'exactly one hop' (pinned)", () => {
  // reader holds q via [victor, creature]; the model OF victor from the reader includes q though victor only relayed it
  const pr = projectPerspectives([entry(perspectiveOperation({ holder: READER, claim: "q", via: ["victor", "creature"] }))]);
  const ofVictor = mentalModel(pr, "victor");
  console.log(`# M4 mentalModel(of victor) over via [victor, creature]: ${ofVictor.count} attributed`);
  assert.equal(ofVictor.count, 1);
});

test("M4 finding: knowing vs believing is not separated — no factivity (K p -> p) anywhere", { todo: "finding: perspective.js has stances holds/doubts/refuses/conceded and bases witnessed/asserted/reported/inherited, but no knowledge operator; a holder can 'hold' a claim the reader refuses, and nothing marks either as knowledge" }, () => {
  const pr = projectPerspectives([
    entry(perspectiveOperation({ holder: "victor", claim: "p" })),
    entry(perspectiveOperation({ holder: READER, claim: "p", stance: STANCE.REFUSES })),
  ]);
  // a factive 'knows' would refuse to attribute knowledge of p to victor when the record refuses p
  assert.ok(pr.perspectives.victor.beliefs[0].knows === false);
});

test("M4 experiencer: who and read are required, revision is disclosed null, never defaulted", () => {
  const e = requireExperiencer({ who: "wikidata:curators", read: "https://www.wikidata.org/wiki/Q8612" });
  assert.deepEqual(e, { who: "wikidata:curators", read: "https://www.wikidata.org/wiki/Q8612", revision: null });
  assert.equal(withExperiencer({ claim: "x" }, e).experiencer.who, "wikidata:curators");
  // falsifiers: each missing field throws
  assert.throws(() => requireExperiencer({ read: "a" }), /who is required/);
  assert.throws(() => requireExperiencer({ who: "a" }), /read is required/);
  assert.throws(() => requireExperiencer({ who: " ", read: "a" }), /who is required/);
  assert.throws(() => requireExperiencer({ who: "a", read: "b", revision: 7 }), /revision/);
  assert.throws(() => requireExperiencer(null), /declared/);
  // pinned: "never 'the system' / 'the world'" is stated in the header but not enforced
  assert.doesNotThrow(() => requireExperiencer({ who: "the system", read: "the world" }));
});

// ── speakers.js ─────────────────────────────────────────────────────────────
const spanOf = (text, s) => { const a = text.indexOf(s); return [a, a + s.length]; };

test("M4 speakers: I in a quotation is its tagged speaker; you in the reply is the previous speaker (hand gold)", () => {
  const text = "“I will go,” said Pierre. “You must not,” said Natasha.";
  const entryCast = { cast: [{ ref: "pierre", mentionSpans: [spanOf(text, "Pierre")] }, { ref: "natasha", mentionSpans: [spanOf(text, "Natasha")] }] };
  const out = speakerReferents(text, entryCast);
  const got = out.mentions.map((m) => `${text.slice(m.a, m.b)}->${m.cl}:${m.kind}`);
  assert.deepEqual(got, ["I->pierre:speaker", "You->pierre:addressee"]);
  assert.equal(out.quotations, 2);
  // falsifier: swap the tags and the bindings swap — the check reads the structure, not the order of the cast list
  const swapped = "“I will go,” said Natasha. “You must not,” said Pierre.";
  const cast2 = { cast: [{ ref: "pierre", mentionSpans: [spanOf(swapped, "Pierre")] }, { ref: "natasha", mentionSpans: [spanOf(swapped, "Natasha")] }] };
  assert.deepEqual(speakerReferents(swapped, cast2).mentions.map((m) => m.cl), ["natasha", "natasha"]);
});

test("M4 speakers: an untagged quotation is an anonymous referent; a narrator needs two first persons", () => {
  const anon = speakerReferents("“I know,” came the answer.", { cast: [] });
  assert.deepEqual(anon.mentions.map((m) => m.cl), ["anon:q0"]);
  const one = speakerReferents("I walked home.", { cast: [] });
  const two = speakerReferents("I walked home. Then I slept.", { cast: [] });
  assert.equal(one.mentions.length, 0, "a single first person outside quotes is not admitted as a narrator");
  assert.deepEqual(two.mentions.map((m) => m.cl), ["narrator", "narrator"]);
  // you with no previous quotation is a typed gap
  const g = speakerReferents("“You there!”", { cast: [] });
  assert.deepEqual(g.gaps.map((x) => x.gap), ["addressee_unknown"]);
});

test("M4 finding (law of text): speakers.js keys I/you on English word regexes; a French je binds nothing and files no gap", () => {
  const fr = speakerReferents("« Je viendrai », dit Pierre. Je pense. Je suis.", { cast: [] });
  console.log(`# M4 speakers on French: mentions ${fr.mentions.length}, gaps ${fr.gaps.length}, quotations ${fr.quotations}`);
  assert.equal(fr.mentions.length, 0);
  assert.equal(fr.gaps.length, 0, "silent at the organ: no typed gap for a language its regexes do not cover");
  assert.equal(quotesOf("« Je viendrai »").length, 0, "guillemets are not quotation marks to quotesOf");
  // count the regex literals the organ applies to text (a count on the source file, not on language)
  const { src } = sourceOf(new URL("../adapters/text/speakers.js", import.meta.url));
  const pronounRegexes = ["const FIRST = /", "SECOND = /"].filter((s) => src.includes(s)).length;
  assert.equal(pronounRegexes, 2);
});
