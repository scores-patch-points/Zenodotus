// reasoning-arithmetic — Q1 (counting / arithmetic), EXPLORATORY.
// Organ: organs/talk-reason.js reason({ fold, belief, spec }):
//   total  "a parent's sum of a number its parts carry" (only labels at least two parts carry)
//   shown  "how many parts of a kind a thing holds" (two or more)
//   top    "a parent's part with the highest value of the first number the request asked its parts to show"
//   correct "a heard value the record itself contradicts" (a count fewer than the parts shown)
//   retract "a heard part that repeats a sibling word for word"; drop "a heard value that only repeats a label".
// Gold: brute-force sum / count / argmax over randomly generated belief trees (seeded); hand cases elsewhere.
// LAW OF TEXT: talk-reason.js has no regex, but it reasons on English SURFACE strings: plural() is an English
//   pluralisation rule; "name"/"title" are English literals in drop; correct() matches a count's label to a kind
//   by word equality with the kind or plural(kind); retract keys on lowercased surface words; numberOf (talk-reader.js)
//   reads English number words. These are pinned below as findings and counted, never endorsed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reason } from "../organs/talk-reason.js";

const SPLIT = "EXPLORATORY (synthetic belief trees, no corpus; stamp: khora bdc2d92 working tree, 2026-11-29)";
const rng = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const prop = (label, value, note) => ({ label, value, note });

function randomTree(r) {
  const n = Math.floor(r() * 6); // 0..5 posts
  const posts = [];
  for (let i = 0; i < n; i++) {
    const props = [prop("says", `post number ${i} text ${Math.floor(r() * 1e6)}`, `n:says:${i}`)];
    if (r() < 0.8) props.push(prop("upvotes", String(Math.floor(r() * 2000)), `n:up:${i}`));
    posts.push({ id: `post#${i}`, kind: "post", name: null, props, children: [], parent: "c#0" });
  }
  const parent = { id: "c#0", kind: "community", name: "r/orca", props: [], children: posts.map((p) => p.id), parent: null };
  return { belief: [parent, ...posts], posts };
}

test(`Q1 total, shown and top equal brute-force sum / count / argmax on random trees — ${SPLIT}`, () => {
  const r = rng(2026);
  let trees = 0, totals = 0, tops = 0, shownN = 0;
  for (let t = 0; t < 300; t++) {
    const { belief, posts } = randomTree(r);
    const out = reason({ fold: [], belief, spec: { counted: [{ kind: "post", details: ["upvotes"] }] } });
    const ups = posts.map((p) => p.props.find((q) => q.label === "upvotes")).filter(Boolean).map((q) => Number(q.value));
    const total = out.derive.find((d) => d.rule === "total");
    const shown = out.derive.find((d) => d.rule === "shown");
    const top = out.derive.find((d) => d.rule === "top");
    // gold
    if (ups.length >= 2) { assert.equal(total?.end2, String(ups.reduce((a, b) => a + b, 0))); totals += 1; } else assert.equal(total, undefined);
    if (posts.length >= 2) { assert.equal(shown?.end2, String(posts.length)); shownN += 1; } else assert.equal(shown, undefined);
    const sorted = [...ups].sort((a, b) => b - a);
    if (ups.length >= 2 && sorted[0] > sorted[1]) {
      const winner = posts.find((p) => Number(p.props.find((q) => q.label === "upvotes")?.value) === sorted[0]);
      assert.equal(top?.end2, winner.kind, "top names the winning part (nameOf = modifier + kind when unnamed)"); tops += 1;
    } else assert.equal(top, undefined, "a tie or a single part has no top");
    trees += 1;
  }
  console.log(`# Q1: ${trees} trees; totals checked ${totals}, shown ${shownN}, tops ${tops}`);
});

test("Q1 falsifier: a tampered sum is caught, and a derived total follows its premises when one changes", () => {
  const mk = (a, b) => [
    { id: "c", kind: "community", name: "r/orca", props: [], children: ["p1", "p2"], parent: null },
    { id: "p1", kind: "post", name: "J-pod is back", props: [prop("upvotes", a, "u1")], children: [], parent: "c" },
    { id: "p2", kind: "post", name: "Calf sighted", props: [prop("upvotes", b, "u2")], children: [], parent: "c" },
  ];
  const t1 = reason({ fold: [], belief: mk("301", "111"), spec: {} }).derive.find((d) => d.rule === "total");
  assert.equal(t1.end2, "412");
  assert.deepEqual(t1.premises, ["u1", "u2"]);
  assert.notEqual(t1.end2, String(301 + 111 + 1), "falsifier: an off-by-one total would be caught");
  assert.equal(reason({ fold: [], belief: mk("301", "112"), spec: {} }).derive.find((d) => d.rule === "total").end2, "413");
  assert.equal(reason({ fold: [], belief: mk("1,301", "112"), spec: {} }).derive.find((d) => d.rule === "total").end2, "1413", "thousands separators are folded");
});

test("Q1 correct: a heard count fewer than the parts shown is corrected (hand gold); a larger count is kept", () => {
  const b = (count) => [
    { id: "p", kind: "post", name: "J-pod", props: [prop("comment count", count, "cc")], children: ["k1", "k2"], parent: null },
    { id: "k1", kind: "comment", name: null, props: [prop("says", "Lovely")], children: [], parent: "p" },
    { id: "k2", kind: "comment", name: null, props: [prop("says", "Wow")], children: [], parent: "p" },
  ];
  const fewer = reason({ fold: [], belief: b("1"), spec: {} });
  assert.deepEqual(fewer.correct.map((c) => [c.label, c.from, c.to]), [["comment count", "1", "2"]]);
  assert.equal(reason({ fold: [], belief: b("5"), spec: {} }).correct.length, 0, "more said than shown is not a contradiction (parts may be unshown)");
  // falsifier: equal count is not corrected
  assert.equal(reason({ fold: [], belief: b("2"), spec: {} }).correct.length, 0);
});

test("Q1 retract and drop (hand gold)", () => {
  const belief = [
    { id: "c", kind: "community", name: "r/orca", props: [prop("moderators", "moderators", "m")], children: ["p1", "p2", "p3"], parent: null },
    { id: "p1", kind: "post", name: null, props: [prop("says", "Orca Watch.")], children: [], parent: "c" },
    { id: "p2", kind: "post", name: null, props: [prop("says", "orca  watch")], children: [], parent: "c" },
    { id: "p3", kind: "post", name: null, props: [prop("says", "Calf sighted")], children: [], parent: "c" },
  ];
  const out = reason({ fold: [], belief, spec: {} });
  assert.deepEqual(out.retract.map((x) => [x.thing, x.of]), [["p2", "p1"]]);
  assert.deepEqual(out.drop.map((x) => x.label), ["moderators"]);
  assert.equal(out.derive.find((d) => d.rule === "shown").end2, "2", "the retracted twin is not counted");
});

test("Q1 observed: numbers the organ cannot read — negative, a decimal comma read as thousands (2,5 -> 25), words beyond its English list", () => {
  const mk = (a, b) => [
    { id: "c", kind: "thing", name: "x", props: [], children: ["a", "b"], parent: null },
    { id: "a", kind: "part", name: "A", props: [prop("score", a, "na")], children: [], parent: "c" },
    { id: "b", kind: "part", name: "B", props: [prop("score", b, "nb")], children: [], parent: "c" },
  ];
  const totalOf = (a, b) => reason({ fold: [], belief: mk(a, b), spec: {} }).derive.find((d) => d.rule === "total")?.end2 ?? null;
  const probes = { "-5,7": totalOf("-5", "7"), "2.5,1.5": totalOf("2.5", "1.5"), "2,5|1": totalOf("2,5", "1"), "two,three": totalOf("two", "three"), "zwei,drei": totalOf("zwei", "drei"), "forty,2": totalOf("forty", "2") };
  console.log(`# Q1 number probes: ${JSON.stringify(probes)}`);
  assert.deepEqual(probes, { "-5,7": null, "2.5,1.5": "4", "2,5|1": "26", "two,three": "5", "zwei,drei": null, "forty,2": null });
});

test("Q1 finding (law of text): correct() relies on an English plural rule — a German count label is never matched", () => {
  const b = (kind, label) => [
    { id: "p", kind: "beitrag", name: "x", props: [prop(label, "1", "cc")], children: ["k1", "k2"], parent: null },
    { id: "k1", kind, name: null, props: [prop("says", "a")], children: [], parent: "p" },
    { id: "k2", kind, name: null, props: [prop("says", "b")], children: [], parent: "p" },
  ];
  const en = reason({ fold: [], belief: b("story", "stories count"), spec: {} }).correct.length;
  const de = reason({ fold: [], belief: b("kommentar", "kommentare anzahl"), spec: {} }).correct.length;
  const person = reason({ fold: [], belief: b("person", "people count"), spec: {} }).correct.length;
  console.log(`# Q1 correct() by language: en story/stories ${en}, de kommentar/kommentare ${de}, en person/people ${person}`);
  assert.deepEqual([en, de, person], [1, 0, 0]);
  // count the English surface devices in the organ's source (a count on a file, not on language)
  const src = readFileSync(new URL("../organs/talk-reason.js", import.meta.url), "utf8");
  const devices = [
    'k.endsWith("s")', // plural(): English -s
    "ies`", // plural(): English y -> ies
    'v === "name"', // drop(): English literal
    'v === "title"', // drop(): English literal
    "w === k || w === plural(k)", // correct(): label word equals kind or its English plural
    "said(c) || wordsOnly(c.name)", // retract(): word-for-word surface equality
  ].filter((s) => src.includes(s)).length;
  console.log(`# Q1 English-surface devices found in talk-reason.js: ${devices}`);
  assert.equal(devices, 6);
  assert.equal(src.includes("RegExp") || src.includes(".match(") || src.includes(".test("), false, "talk-reason.js itself applies no regex");
});

test("Q1 finding: arithmetic is reasoned on surface words, not EOT marks", { todo: "finding: talk-reason.js matches kinds to count labels by English plural spelling and reads English number words (talk-reader.js NUMBER_WORDS); under the law of text this should key on the parser's lemma/number features, so a German or irregular-plural count is never corrected" }, () => {
  const b = [
    { id: "p", kind: "beitrag", name: "x", props: [prop("kommentare anzahl", "1", "cc")], children: ["k1", "k2"], parent: null },
    { id: "k1", kind: "kommentar", name: null, props: [prop("says", "a")], children: [], parent: "p" },
    { id: "k2", kind: "kommentar", name: null, props: [prop("says", "b")], children: [], parent: "p" },
  ];
  assert.equal(reason({ fold: [], belief: b, spec: {} }).correct.length, 1);
});
