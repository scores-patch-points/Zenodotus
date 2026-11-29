// reasoning-dispute — R3 (a dispute that needs a third source), EXPLORATORY.
// Organs:
//   kernel/notes.js (via makeNotes; hyperlexicon re-exports the same dispute/settleDispute):
//     dispute: "A source disputes a note ONCE ... a source already standing on the note is refused";
//     DISPUTE_KINDS / NEEDS_THIRD_SOURCE: "only ONE of its kinds [contest] is the undecidable-at-n=2 case that wants a third source";
//     settleDispute: "a third source arrived and the contest is over" — and it never concedes by itself.
//   organs/corroboration.js:
//     contestedSearch: "A source that already spoke — on either side — is not a third source";
//     thirdSourceCandidates: "Returns ranked {source, window}" by per-end feasibility;
//     askValue: contested 2, thin 1, settled/disconfirmed 0.
//   kernel/contest.js adjudicate: pronoun-candidate margin adjudication. It is NOT a dispute organ (no sources);
//     pinned here only as the co-presence rule it states ("co-presence raises the BAR; it never raises a SCORE").
// Gold: hand-computed tables; brute-force co-presence counts for the ranking claim. Falsifier per check.
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeNotes } from "../kernel/notes.js";
import { contestedSearch, thirdSourceCandidates, askValue, endsCopresentWindow, textFeatures } from "../organs/corroboration.js";
import { adjudicate, CONTEST_VERDICTS } from "../kernel/contest.js";

const SPLIT = "EXPLORATORY (synthetic ledgers, no corpus; stamp: khora bdc2d92 working tree, 2026-11-29)";
const N = makeNotes();
const SPAN = [{ ref: "A", start: 0, end: 3 }];
function ledgerWithNote() {
  const a = N.admit(N.createNotes({}), [{ end1: "pirates", label: "won", end2: "series", spans: SPAN }], { witness: "A#0-3" });
  return { log: a.log, id: a.heard[0].id };
}
const door = { disputesOf: N.disputesOf, foldNotes: (l) => N.fold(l) };

test(`R3 dispute refuses the note's own witness, refuses no-source / no-decider, and is once per source — ${SPLIT}`, () => {
  const { log, id } = ledgerWithNote();
  assert.equal(N.dispute(log, id, { source: "A", because: "x", kind: "contest" }).refused.type, "source_already_witnesses");
  assert.equal(N.dispute(log, id, { because: "x" }).refused.type, "no_source");
  assert.equal(N.dispute(log, id, { source: "B" }).refused.type, "no_decider");
  assert.equal(N.dispute(log, id, { source: "B", because: "x", kind: "made-up" }).refused.type, "unknown_kind");
  const d = N.dispute(log, id, { source: "B", because: "the Yankees won", kind: "contest" });
  assert.equal(d.refused, null);
  assert.equal(N.dispute(d.log, id, { source: "B", because: "again", kind: "contest" }).noop, true, "a source disputes a note once");
  assert.deepEqual([...N.disputedIds(d.log)], [id]);
  // falsifier: an undisputed ledger has no live disputes
  assert.equal(N.disputedIds(log).size, 0);
  assert.deepEqual(N.NEEDS_THIRD_SOURCE, ["contest"]);
});

test("R3 contestedSearch routes only declared kinds and excludes every source that already spoke (hand gold)", () => {
  const { log, id } = ledgerWithNote();
  let l = N.dispute(log, id, { source: "B", because: "the Yankees won", kind: "contest" }).log;
  l = N.dispute(l, id, { source: "C", because: "same office, two tenures", kind: "individuation" }).log;
  const sources = [
    { ref: "A", text: "The pirates won the series." },
    { ref: "B", text: "The pirates lost the series." },
    { ref: "D", text: "In 1960 the pirates won the world series." },
    { ref: "E", text: "A page about something else entirely." },
  ];
  const out = contestedSearch(l, door, sources, { limit: 10, kinds: N.NEEDS_THIRD_SOURCE });
  assert.equal(out.seeking.length, 1);
  assert.deepEqual(out.seeking[0].contradicting, ["B"]);
  assert.deepEqual(out.seeking[0].candidates.map((c) => c.source.ref), ["D"], "A and B already spoke; E carries neither end");
  assert.deepEqual(out.unrouted.map((u) => u.kind), ["individuation"]);
  // falsifier: routing every kind would send the seeker after the individuation dispute too
  const all = contestedSearch(l, door, sources, { limit: 10, kinds: ["contest", "individuation"] });
  assert.equal(all.unrouted.length, 0);
  assert.throws(() => contestedSearch(l, door, sources, { limit: 10 }), /kinds/);
});

test("R3 settleDispute hands back a concession and never concedes by itself", () => {
  const { log, id } = ledgerWithNote();
  const d = N.dispute(log, id, { source: "B", because: "the Yankees won", kind: "contest" });
  const s = N.settleDispute(d.log, d.id, { trigger: "source D: the Pirates won", outcome: "conceded" });
  assert.equal(s.concession.id, id);
  assert.equal(N.concededIds(s.log).has(id), false, "settlement is not a conviction");
  assert.deepEqual(N.pendingConcessions(s.log).map((p) => p.note), [id]);
  assert.equal(N.disputesOf(s.log).size, 0, "the contest is no longer live");
  assert.equal(N.disputeHistory(s.log)[0].settled.outcome, "conceded", "history stays whole");
  // falsifier: upheld hands back no concession
  const u = N.settleDispute(d.log, d.id, { trigger: "source D agrees with A", outcome: "upheld" });
  assert.equal(u.concession, null);
  assert.equal(N.settleDispute(d.log, d.id, { outcome: "upheld" }).refused.type, "no_trigger");
});

test("R3 observed: settleDispute accepts the disputing source itself (or any string) as the settler", () => {
  const { log, id } = ledgerWithNote();
  const d = N.dispute(log, id, { source: "B", because: "the Yankees won", kind: "contest" });
  const byB = N.settleDispute(d.log, d.id, { trigger: "B", outcome: "conceded" });
  const byA = N.settleDispute(d.log, d.id, { trigger: "A", outcome: "upheld" });
  console.log(`# R3 settle by disputer B: refused=${JSON.stringify(byB.refused)}; by witness A: refused=${JSON.stringify(byA.refused)}`);
  assert.equal(byB.refused, null);
  assert.equal(byA.refused, null);
  // and an individuation dispute (decidable at n=1, "no third source whatever") settles the same way
  const ind = N.dispute(log, id, { source: "C", because: "two tenures", kind: "individuation" });
  assert.equal(N.settleDispute(ind.log, ind.id, { trigger: "anything", outcome: "conceded" }).refused, null);
});

test("R3 finding: a settlement does not require a THIRD source", { todo: "finding: settleDispute's header says 'a third source arrived', but `trigger` is a free string; neither the note's witness (A) nor the disputer (B) is refused as the settler, and no source field is recorded to check independence against" }, () => {
  const { log, id } = ledgerWithNote();
  const d = N.dispute(log, id, { source: "B", because: "the Yankees won", kind: "contest" });
  assert.notEqual(N.settleDispute(d.log, d.id, { trigger: "B", outcome: "conceded" }).refused, null);
});

// ── thirdSourceCandidates: is it ranked? ────────────────────────────────────
// gold: the best per-end co-presence count, computed independently (words of 4+ letters folded, as textFeatures
// declares), over the same window size endsCopresentWindow uses (400). A source whose window holds more of both
// ends' features is the stronger third source.
function goldScore(text, end1, end2) {
  const f1 = [...textFeatures(end1)], f2 = [...textFeatures(end2)];
  const lower = text.toLowerCase();
  let best = 0;
  for (const w1 of f1) for (let i = lower.indexOf(w1); i >= 0; i = lower.indexOf(w1, i + 1)) {
    const win = lower.slice(Math.max(0, i - 400), i + 400);
    const h2 = f2.filter((w) => win.includes(w)).length;
    if (h2) best = Math.max(best, h2 + f1.filter((w) => win.includes(w)).length);
  }
  return best;
}
const note = { end1: "Pittsburgh Pirates", end2: "World Series champions", witnesses: ["A#0-1"] };
const weak = { ref: "W", text: "The Pirates appeared somewhere near a series of games." };
const strong = { ref: "S", text: "The Pittsburgh Pirates were the 1960 World Series champions." };

test("R3 thirdSourceCandidates: observed order is input order (the window carries no score)", () => {
  assert.ok(goldScore(strong.text, note.end1, note.end2) > goldScore(weak.text, note.end1, note.end2), "gold: S is the stronger source");
  assert.equal(endsCopresentWindow(strong.text, note).score, undefined, "endsCopresentWindow returns {start,end,text}, no score");
  const got = thirdSourceCandidates(note, [weak, strong], { limit: 1 }).map((c) => c.source.ref);
  const flipped = thirdSourceCandidates(note, [strong, weak], { limit: 1 }).map((c) => c.source.ref);
  console.log(`# R3 thirdSourceCandidates limit 1: [W,S] -> ${got}; [S,W] -> ${flipped}; gold scores W=${goldScore(weak.text, note.end1, note.end2)} S=${goldScore(strong.text, note.end1, note.end2)}`);
  assert.deepEqual(got, ["W"]);
  assert.deepEqual(flipped, ["S"]);
});

test("R3 finding: thirdSourceCandidates does not rank — limit truncates by input order", { todo: "finding: corroboration.js comparator `b.window.score ?? 0 - (a.window.score ?? 0)` parses as `b.window.score ?? (0 - ...)`, and endsCopresentWindow returns no score, so the comparator is always 0; the stronger third source is dropped when listed second" }, () => {
  assert.deepEqual(thirdSourceCandidates(note, [weak, strong], { limit: 1 }).map((c) => c.source.ref), ["S"]);
});

test("R3 askValue: hand-computed table (settleFloor 2)", () => {
  const n = (k) => ({ id: "n", witnesses: Array.from({ length: k }, (_, i) => `s${i}#0`) });
  const contras = (k) => new Map([["n", new Set(Array.from({ length: k }, (_, i) => `c${i}`))]]);
  const rows = [
    [1, 0, 1, "thin"], [2, 0, 0, "settled"], [1, 1, 2, "contested"], [3, 1, 2, "contested"], [0, 2, 0, "disconfirmed"], [1, 3, 0, "disconfirmed"],
  ];
  for (const [w, c, value, reason] of rows) {
    const got = askValue(n(w), { contradictSources: contras(c), settleFloor: 2 });
    assert.deepEqual([got.value, got.reason], [value, reason], `${w} stating, ${c} contradicting`);
  }
  // falsifier: a tampered expectation is caught by the same comparison
  assert.notDeepEqual([askValue(n(1), { contradictSources: contras(1), settleFloor: 2 }).value], [1]);
});

test("R3 contest.js adjudicate: co-presence raises the bar, never the score (it is not a dispute organ)", () => {
  const opts = { scores: [["x", 1.0], ["y", 0.7]], minActivation: 0.1, minMargin: 0.2, contestedMargin: 0.4 };
  const free = adjudicate({ ...opts, coPresent: [] });
  const contested = adjudicate({ ...opts, coPresent: ["y"] });
  assert.equal(free.verdict, CONTEST_VERDICTS.BOUND); // margin 0.3 >= 0.2
  assert.equal(contested.verdict, CONTEST_VERDICTS.CONTESTED_NO_MARGIN); // 0.3 < 0.4
  assert.equal(contested.score, free.score, "co-presence never raised a score");
  // falsifier: a co-present id that is not admissible does not raise the bar
  assert.equal(adjudicate({ ...opts, coPresent: ["y"], admissible: (id) => id === "x" }).verdict, CONTEST_VERDICTS.BOUND);
});
