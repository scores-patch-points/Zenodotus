// fold-episodes.test.mjs — blocks (declared) and episodes (found) (the-fold/fold-episodes.mjs, PREREG-ROUND36). Claims, each with its falsifier:
// (1) blocksOfText gives the runs between blank lines with their addresses, and nothing for an empty text; (2) episodesByCarry puts a boundary where the next sentences mention nothing the previous ones did, and none inside
//     a run that keeps one referent; a stream with too little to shuffle gives no boundary, never a guess; (3) with a declared speaker turn, I is that speaker and you the one addressed, and the you said to a speaker is the
//     same referent as that speaker's own I; with no declared speaker the one-per-document referents are unchanged; (4) a candidate outside the pronoun's own group is not offered to it/they.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const PH = [process.env.PHAROS_HOME, path.resolve(new URL("../../../pharos", import.meta.url).pathname)].filter(Boolean).find((p) => fs.existsSync(path.join(p, "rules", "rules.json"))); if (PH) process.env.PHAROS_HOME ??= PH;
const E = await import("../the-fold/fold-episodes.mjs"); const C = await import("../the-fold/fold-coref.mjs"); const { SURPRISE_DEFAULTS } = await import("../the-fold/surprise-gate.mjs"); const RULES = Number.isFinite(SURPRISE_DEFAULTS.alpha);
let at = 0; const row = (s, id, form, upos, feats = "", head = 0, deprel = "dep") => { const r = { s, id, form, lemma: form.toLowerCase(), upos, feats, head, deprel, at, end: at + form.length }; at += form.length + 1; return r; };
test("1. blocks a plain text declares by layout", () => {
  const T = "One line.\nSame block.\n\n  \nSecond block.\n\n\nThird."; const b = E.blocksOfText(T); assert.deepEqual(b.map((x) => T.slice(x.at, x.end)), ["One line.\nSame block.", "Second block.", "Third."]); assert.ok(b.every((x) => x.kind === "p")); assert.deepEqual(E.blocksOfText(""), []);
  assert.equal(E.blockAt(b, b[1].at + 2), 1); assert.equal(E.blockAt(b, b[0].end + 1), -1, "the blank line between two blocks is in neither");
});
test("2. an episode begins where nothing is carried over", { skip: !RULES }, () => {
  at = 0; const rows = [], mentions = []; for (let s = 0; s < 24; s++) { rows.push(row(s, 1, "x", "NOUN")); mentions.push({ being: s < 12 ? "ref:a" : "ref:b", s, at: rows.at(-1).at, end: rows.at(-1).end }); if (s % 3 === 0) mentions.push({ being: `ref:once${s}`, s, at: 0, end: 1 }); }
  const e = E.episodesByCarry(rows, mentions); assert.deepEqual(e.boundaries, [12], "one boundary, where a gives way to b"); assert.equal(E.groupOfSentence(e.boundaries)(11), 0); assert.equal(E.groupOfSentence(e.boundaries)(12), 1);
  assert.deepEqual(E.episodesByCarry([row(0, 1, "x", "NOUN")], [{ being: "ref:a", s: 0 }]).boundaries, []);
});
test("3. a declared turn says who I and you are", () => {
  at = 0; const rows = [row(0, 1, "I", "PRON", "Number=Sing|Person=1|PronType=Prs"), row(0, 2, "saw", "VERB"), row(0, 3, "you", "PRON", "Person=2|PronType=Prs"), row(1, 1, "I", "PRON", "Number=Sing|Person=1|PronType=Prs"), row(1, 2, "know", "VERB"), row(2, 1, "you", "PRON", "Person=2|PronType=Prs")];
  const blocks = [{ at: rows[0].at, end: rows[2].end, kind: "sp", who: "#Dan", whom: "#Jen" }, { at: rows[3].at, end: rows[4].end, kind: "sp", who: "#Jen", whom: null }, { at: rows[5].at, end: rows[5].end, kind: "p", who: null, whom: null }];
  const m = C.speakersFromRows(rows, { blocks }).mentions.map((x) => x.being); assert.deepEqual(m, ["ref:speaker:#Dan", "ref:speaker:#Jen", "ref:speaker:#Jen", "ref:addressee"]); assert.equal(m[1], m[2], "the you said to Jen is Jen's own I");
  assert.deepEqual(C.speakersFromRows(rows).mentions.map((x) => x.being), ["ref:speaker", "ref:addressee", "ref:speaker", "ref:addressee"]); assert.deepEqual(C.speakersFromRows(rows, { blocks: blocks.map((b) => ({ ...b, who: null })) }).mentions.map((x) => x.being), ["ref:speaker", "ref:addressee", "ref:speaker", "ref:addressee"]);
});
test("4. it/they is not offered a candidate outside its own group", () => {
  at = 0; const rows = [row(0, 1, "dog", "NOUN", "Number=Sing", 0, "nsubj"), row(1, 1, "It", "PRON", "Gender=Neut|Number=Sing|Person=3|PronType=Prs")]; const N = C.nominalsFromRows(rows, { rule: "head" });
  assert.equal(C.neuterFromRows(rows, N.mentions, { window: 2 }).bindings.length, 1); assert.equal(C.neuterFromRows(rows, N.mentions, { window: 2, groupOf: (x) => x.s }).bindings.length, 0);
});
