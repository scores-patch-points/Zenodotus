// reasoning-identity — D4 (identity / equivalence of names), EXPLORATORY.
// Row from janus priors/reasoning-taxonomy.json (UNTESTED-ORGAN). Organs:
//   organs/aliases.js   aliasClasses: "the referent is the EQUIVALENCE CLASS" of declared aliases,
//                       its key "order-independent ... the two directions of a gloss reach the same identity".
//                       declaredAliases: a gloss is admitted only with its re-read address and >= minUses uses.
//   organs/cast.js      makeReferentIndex.resolve: "Sub-forms of an established name resolve; extensions of it do not";
//                       near-miss spelling "REFUSED ... the instant it would merge the candidate with more than one DISTINCT referent".
//   kernel/scoped-kind.js  "two DIFFERENT quantifiers minting the same key ... are two different Pattern referents, never accidentally fused".
// Gold: brute-force transitive closure (Floyd–Warshall over a boolean matrix), hand-computed cases.
// Every check carries a falsifier: a tampered input/output the same check must catch.
// No volume thresholds; counts are reported with console.log.
import { test } from "node:test";
import assert from "node:assert/strict";
import { aliasClasses, aliasClassMap, aliasIndex, declaredAliases, shapesFrom, ALIAS_REFUSALS } from "../organs/aliases.js";
import { makeReferentIndex } from "../organs/cast.js";
import { mintScopedKind, candidatesInScope, resolveInScope } from "../kernel/scoped-kind.js";
import { namesCorefer, diaNorm, isNearMissSpelling } from "../adapters/text/surfaces.js";
import { splitSentences } from "../adapters/text/spans.js";
import { priorJson } from "../the-fold/prior-source.mjs";

const SPLIT = "EXPLORATORY (synthetic, no corpus split; stamp: khora bdc2d92 working tree, 2026-11-29)";

// ── independent gold: equivalence closure by Floyd–Warshall ─────────────────
function closurePartition(pairs) {
  const forms = [...new Set(pairs.flat())].sort();
  const ix = new Map(forms.map((f, i) => [f, i]));
  const n = forms.length;
  const R = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j));
  for (const [a, b] of pairs) { R[ix.get(a)][ix.get(b)] = true; R[ix.get(b)][ix.get(a)] = true; }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (R[i][k] && R[k][j]) R[i][j] = true;
  const seen = new Set(); const classes = [];
  for (let i = 0; i < n; i++) {
    if (seen.has(i)) continue;
    const cls = forms.filter((_, j) => R[i][j]); cls.forEach((f) => seen.add(ix.get(f)));
    if (cls.length >= 2) classes.push(cls.join("|"));
  }
  return classes.sort();
}
const organPartition = (pairs) => aliasClasses(pairs.map(([full, alias]) => ({ full, alias, start: 0, end: 0, sentence: "" }))).map((c) => c.forms.join("|")).sort();

// seeded generator (Park–Miller), so the random cases are reproducible
const rng = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test(`D4 aliasClasses equals the brute-force equivalence closure on random gloss graphs — ${SPLIT}`, () => {
  const r = rng(12345);
  const alphabet = ["a1", "b2", "c3", "d4", "e5", "f6", "g7", "h8", "i9", "j10"];
  let cases = 0, agree = 0;
  for (let t = 0; t < 200; t++) {
    const m = 1 + Math.floor(r() * 8);
    const pairs = [];
    for (let k = 0; k < m; k++) {
      const a = alphabet[Math.floor(r() * alphabet.length)], b = alphabet[Math.floor(r() * alphabet.length)];
      if (a !== b) pairs.push([a, b]);
    }
    if (!pairs.length) continue;
    cases += 1;
    const gold = closurePartition(pairs), got = organPartition(pairs);
    if (JSON.stringify(gold) === JSON.stringify(got)) agree += 1;
    assert.deepEqual(got, gold, `pairs ${JSON.stringify(pairs)}`);
  }
  console.log(`# D4 aliasClasses: ${agree}/${cases} random graphs agree with Floyd–Warshall closure`);
});

test("D4 falsifier: the closure check catches a dropped bridge (A~B, B~C is one class; A~B, C~D is two)", () => {
  const joined = [["alpha", "beta"], ["beta", "gamma"]];
  const tampered = [["alpha", "beta"], ["delta", "gamma"]];
  assert.deepEqual(organPartition(joined), ["alpha|beta|gamma"]);
  assert.notDeepEqual(organPartition(tampered), closurePartition(joined), "a tampered graph must not pass as the original closure");
  // and a tampered OUTPUT (a fake merge) is caught by the same comparison
  const fakeOutput = ["alpha|beta|delta|gamma"];
  assert.notDeepEqual(fakeOutput, closurePartition(tampered));
});

test("D4 class key is order-independent and direction-independent; the display form is byte-least", () => {
  const forward = aliasClasses([{ full: "Regional Transit Authority", alias: "RTA" }]);
  const backward = aliasClasses([{ full: "RTA", alias: "Regional Transit Authority" }]);
  assert.equal(forward.length, 1); assert.equal(backward.length, 1);
  assert.equal(forward[0].key, backward[0].key, "the two directions of a gloss reach the same identity");
  const p = [["x1", "y1"], ["y1", "z1"], ["q1", "r1"]].map(([full, alias]) => ({ full, alias }));
  const keys1 = aliasClasses(p).map((c) => c.key).sort();
  const keys2 = aliasClasses([...p].reverse()).map((c) => c.key).sort();
  assert.deepEqual(keys1, keys2);
  const map = aliasClassMap(aliasClasses(p));
  assert.equal(map.get("x1"), map.get("z1"), "x1 and z1 are one referent through y1");
  assert.notEqual(map.get("x1"), map.get("q1"), "falsifier: two unglossed classes never share a key");
  assert.equal(forward[0].display, [...forward[0].forms].sort()[0]);
});

test("D4 aliasIndex keeps BOTH fulls when one alias is glossed two ways (not resolved for the reader)", () => {
  const idx = aliasIndex([{ full: "Central Zoning Board", alias: "CZB", start: 0, end: 1, sentence: "a" }, { full: "Coastal Zone Bureau", alias: "CZB", start: 2, end: 3, sentence: "b" }]);
  assert.deepEqual(idx.get("czb").fulls, ["Central Zoning Board", "Coastal Zone Bureau"]);
  // aliasClasses, on the same input, MERGES the two fulls into one referent through the shared alias.
  // Pinned as observed: equivalence is transitive, so a two-way gloss fuses two different bodies.
  const cls = aliasClasses([{ full: "Central Zoning Board", alias: "CZB" }, { full: "Coastal Zone Bureau", alias: "CZB" }]);
  assert.equal(cls.length, 1);
  assert.deepEqual(cls[0].forms, ["central zoning board", "coastal zone bureau", "czb"]);
});

// ── declaredAliases against khora's OWN sentence splitter ───────────────────
const prior = priorJson("alias-declaration-en.json");
const TEXT = "The Regional Transit Authority (RTA) met on Monday. The RTA voted to expand service. Later the RTA adjourned.";

test("D4 declaredAliases with khora's own splitSentences: observed behaviour pinned", { skip: prior ? false : "typed gap: alias-declaration-en.json not found through prior-source.mjs (janus priors absent)" }, () => {
  const shapes = shapesFrom(prior, { minConfirmRate: 0.4, minFires: 100 });
  assert.deepEqual(shapes.map((s) => s.id), ["parenthetical"]);
  const raw = declaredAliases(TEXT, { splitSentences, minUses: 2, shapes });
  // spans.js returns { text, offset, order }; aliases.js reads s.start, so every address reads back unverified.
  console.log(`# D4 declaredAliases(raw spans.js): admitted ${raw.aliases.length}, refused ${raw.refused.length} (${raw.refused.map((r) => r.why).join(",")})`);
  assert.equal(raw.aliases.length, 0);
  assert.ok(raw.refused.every((r) => r.why === ALIAS_REFUSALS.ADDRESS_UNVERIFIED));
  // with the offset mapped to start, the same text admits the gloss, and the address re-reads
  const adapted = (t) => splitSentences(t).map((s) => ({ text: s.text, start: s.offset }));
  const ok = declaredAliases(TEXT, { splitSentences: adapted, minUses: 2, shapes });
  assert.equal(ok.aliases.length, 1);
  assert.equal(ok.aliases[0].full, "The Regional Transit Authority"); // observed: the determiner rides into the full form
  assert.equal(ok.aliases[0].alias, "RTA");
  assert.equal(ok.aliases[0].uses, 3);
  assert.equal(TEXT.slice(ok.aliases[0].start, ok.aliases[0].end), ok.aliases[0].sentence);
  // falsifier: the use-wall refuses the same gloss when the text never uses it again
  const once = declaredAliases("The Regional Transit Authority (RTA) met on Monday. Nothing else.", { splitSentences: adapted, minUses: 2, shapes });
  assert.equal(once.aliases.length, 0);
  assert.equal(once.refused[0].why, ALIAS_REFUSALS.USED_ONCE);
});

test("D4 finding: declaredAliases with khora's own splitter admits nothing (s.start vs spans.js offset)", { todo: "finding: aliases.js reads sentence.start, spans.js::splitSentences returns offset; declaredAliases has no caller in khora (grep), so the mismatch is live but unexercised" }, () => {
  const shapes = prior ? shapesFrom(prior, { minConfirmRate: 0.4, minFires: 100 }) : [];
  assert.ok(declaredAliases(TEXT, { splitSentences, minUses: 2, shapes }).aliases.length > 0);
});

test("D4 finding: a non-Latin gloss is refused not-a-name by the ASCII \\w shape test (English by default)", { skip: prior ? false : "typed gap: alias prior absent" }, () => {
  // the shape regex in the received prior is English-capital-shaped; we hand declaredAliases a shape whose
  // match succeeds and see what the organ's OWN gloss test does with a Greek alias.
  const adapted = (t) => splitSentences(t).map((s) => ({ text: s.text, start: s.offset }));
  const fixture = [{ id: "fixture-paren", re: /(\S+(?: \S+)*) \((\S+)\)/gu, full: 1, alias: 2 }]; // regex-ok: a fixture shape (a parenthesised group) standing in for the received prior, to reach aliases.js's own gloss wall
  const greek = declaredAliases("Οργανισμός Ηνωμένων Εθνών (ΟΗΕ) συνεδρίασε. Ο ΟΗΕ ψήφισε.", { splitSentences: adapted, minUses: 2, shapes: fixture });
  const latin = declaredAliases("United Nations Organisation (UNO) met. The UNO voted.", { splitSentences: adapted, minUses: 2, shapes: fixture });
  console.log(`# D4 gloss wall: greek admitted ${greek.aliases.length} refused ${greek.refused.map((r) => r.why)}; latin admitted ${latin.aliases.length}`);
  assert.equal(latin.aliases.length, 1, "control: the same shape admits a Latin-script gloss");
  assert.equal(greek.aliases.length, 0);
  assert.equal(greek.refused[0].why, ALIAS_REFUSALS.NOT_A_NAME);
});

// ── cast.js: resolve is support (asymmetric), identity is the referent id ───
// Stub organs make the gold independent of capitalisation physics: the referent events are declared here.
function indexWith(events, extra = {}) {
  const organs = {
    splitSentences: (t) => [{ text: t }],
    extractSurfaces: () => [],
    discoverReferents: () => ({ events }),
    namesCorefer, diaNorm, ...extra,
  };
  return makeReferentIndex(organs)([{ text: "material present" }]);
}

test("D4 cast resolve: sub-forms resolve to the referent, extensions do not (hand gold)", () => {
  const idx = indexWith([{ referent_id: "r:pierre", surface: "Pierre Bezukhov" }, { referent_id: "r:natasha", surface: "Natasha Rostova" }]);
  const gold = { "Pierre": ["r:pierre"], "Bezukhov": ["r:pierre"], "Pierre Bezukhov": ["r:pierre"], "Natasha": ["r:natasha"], "Pierre Kirilovich": [], "Andrei": [] };
  for (const [name, want] of Object.entries(gold)) assert.deepEqual([...idx.resolve(name)].sort(), want, name);
  const only = indexWith([{ referent_id: "r:p", surface: "Pierre" }]);
  assert.deepEqual([...only.resolve("Pierre Bezukhov")], [], "an extension is model-supplied content, never supported");
  assert.equal(idx.represent("r:pierre"), "Pierre Bezukhov");
  // falsifier: a tampered gold (extension supported) is caught by the same comparison
  assert.notDeepEqual([...only.resolve("Pierre Bezukhov")], ["r:p"]);
});

test("D4 cast resolve: MIN_STEM — a bare initial does not cover a surname", () => {
  const idx = indexWith([{ referent_id: "r:p", surface: "Pierre B." }]);
  assert.deepEqual([...idx.resolve("Pierre Bezukhov")], []);
  // observed: the >=4-glyph prefix tolerance never fires for a truncated token, because the namesCorefer
  // gate in front of it already refuses the prefix (namesCorefer("Kutuz","Kutuzov") === false).
  const stem = indexWith([{ referent_id: "r:k", surface: "Kutuzov" }]);
  assert.equal(namesCorefer("Kutuz", "Kutuzov", { fold: diaNorm }), false);
  assert.deepEqual([...stem.resolve("Kutuz")], []);
});

test("D4 finding: cast.js's MIN_STEM prefix tolerance ('for stems and inflections') is unreachable behind namesCorefer", { todo: "finding: a 5-glyph stem of an established one-token name resolves to nothing; the covers() prefix branch is gated off by namesCorefer" }, () => {
  const stem = indexWith([{ referent_id: "r:k", surface: "Kutuzov" }]);
  assert.deepEqual([...stem.resolve("Kutuz")], ["r:k"]);
});

test("D4 cast resolve: near-miss spelling resolves one referent, and is refused when it would merge two", () => {
  const one = indexWith([{ referent_id: "r:reed", surface: "Reed" }], { nameVariant: isNearMissSpelling });
  const two = indexWith([{ referent_id: "r:reed", surface: "Reed" }, { referent_id: "r:reid", surface: "Reid" }], { nameVariant: isNearMissSpelling });
  const reidOnly = [...one.resolve("Reid")];
  const ambiguous = [...two.resolve("Reud")];
  console.log(`# D4 near-miss: Reid vs {Reed} -> ${JSON.stringify(reidOnly)}; Reud vs {Reed,Reid} -> ${JSON.stringify(ambiguous)}`);
  assert.deepEqual(reidOnly, ["r:reed"]);
  assert.deepEqual(ambiguous, [], "ambiguous near-miss must be refused, never guessed");
  // falsifier: without nameVariant the near-miss never resolves
  assert.deepEqual([...indexWith([{ referent_id: "r:reed", surface: "Reed" }]).resolve("Reid")], []);
});

test("D4 cast identity is NOT symmetric support: pinned asymmetry of resolve", () => {
  const a = indexWith([{ referent_id: "r", surface: "Thomas Edison" }]);
  const b = indexWith([{ referent_id: "r", surface: "Edison" }]);
  assert.equal(a.resolve("Edison").size, 1);
  assert.equal(b.resolve("Thomas Edison").size, 0);
});

// ── scoped-kind: two scopes never fuse ──────────────────────────────────────
test("D4 scoped-kind: the same key under two scopes is two patterns; resolution stays in scope", () => {
  const k1 = mintScopedKind({ id: "k1", at: 1, scope: "farmer#1", key: "donkey" });
  const k2 = mintScopedKind({ id: "k2", at: 2, scope: "farmer#2", key: "donkey" });
  const in1 = candidatesInScope("farmer#1", [k1, k2]);
  assert.deepEqual(in1.map((k) => k.id), ["k1"]);
  const v = resolveInScope("farmer#1", in1, { scores: [["k1", 1]], minActivation: 0, minMargin: 0, contestedMargin: 0 });
  assert.equal(v.verdict, "bound"); assert.equal(v.id, "k1"); assert.equal(v.cell.terrain !== undefined, true);
  // finding pinned: resolveInScope does NOT itself restrict adjudicate to the scope — a score for an
  // out-of-scope id wins and then `key` comes back null (the candidate is not in the list).
  const leak = resolveInScope("farmer#1", in1, { scores: [["k2", 5], ["k1", 1]], minActivation: 0, minMargin: 0, contestedMargin: 0 });
  console.log(`# D4 scoped-kind leak probe: verdict ${leak.verdict} id ${leak.id} key ${leak.key}`);
  assert.equal(leak.id, "k2");
  assert.equal(leak.key, null);
});

test("D4 finding: resolveInScope binds an out-of-scope id when the caller's scores include one", { todo: "finding: scoped-kind.js header says resolution is 'restricted by construction to candidates sharing the reference's own declared scope', but resolveInScope passes opts to adjudicate without an admissible filter built from `candidates`" }, () => {
  const k1 = mintScopedKind({ id: "k1", at: 1, scope: "s1", key: "donkey" });
  const v = resolveInScope("s1", [k1], { scores: [["k2", 5], ["k1", 1]], minActivation: 0, minMargin: 0, contestedMargin: 0 });
  assert.equal(v.id, "k1");
});
