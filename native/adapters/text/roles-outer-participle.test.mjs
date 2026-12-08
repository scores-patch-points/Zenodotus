// Three role faults found 2026-12-07 on sentences from four old books (29 cards): each is a parse the step that makes roles read wrong.
// Rows are the parser's own shapes for those sentences, cut to what the fault needs.
import test from "node:test"; import assert from "node:assert/strict";
import { textMereology } from "./text-mereology.mjs";
import { karakaRows } from "./karaka-total.mjs";

const R = (id, form, lemma, upos, head, deprel, feats = "_") => ({ id, form, lemma, upos, feats, head, deprel });
const frames = (text, rows) => {
  const m = textMereology(text, [{ order: 0, offset: 0, text, rows: karakaRows(rows, { stem: "eng" }) }]);
  const textOf = new Map(m.nodes.map((n) => [n.id, text.slice(n.span?.[0] ?? 0, n.span?.[1] ?? 0)]));
  return Object.fromEntries(m.frames.map((f) => [String(f.kriya), Object.fromEntries(Object.entries(f.roles).map(([k, ids]) => [k, ids.map((i) => textOf.get(i)).join(" ")]))]));
};

test("the subject of an outer clause is not the doer of the inner verb: a hope does not get facts", () => {
  const f = frames("My hope was to get the facts.", [R(1, "My", "my", "PRON", 2, "nmod:poss"), R(2, "hope", "hope", "NOUN", 5, "nsubj:outer"), R(3, "was", "be", "AUX", 5, "cop"), R(4, "to", "to", "PART", 5, "mark"), R(5, "get", "get", "VERB", 0, "root"), R(6, "the", "the", "DET", 7, "det"), R(7, "facts", "fact", "NOUN", 5, "obj"), R(8, ".", ".", "PUNCT", 5, "punct")]);
  assert.equal(f.get["kartṛ"], undefined);
  assert.match(f.get["karman"], /facts/);
});

test("the inner verb keeps its own doer when an outer subject is also there", () => {
  const f = frames("The problem is that he left.", [R(1, "The", "the", "DET", 2, "det"), R(2, "problem", "problem", "NOUN", 6, "nsubj:outer"), R(3, "is", "be", "AUX", 6, "cop"), R(4, "that", "that", "SCONJ", 6, "mark"), R(5, "he", "he", "PRON", 6, "nsubj"), R(6, "left", "leave", "VERB", 0, "root"), R(7, ".", ".", "PUNCT", 6, "punct")]);
  assert.match(f.leave["kartṛ"], /^he$/);
});

test("a passive participle after a noun: the noun is what was assigned", () => {
  const f = frames("He crossed the region assigned to Leopold.", [R(1, "He", "he", "PRON", 2, "nsubj"), R(2, "crossed", "cross", "VERB", 0, "root"), R(3, "the", "the", "DET", 4, "det"), R(4, "region", "region", "NOUN", 2, "obj"), R(5, "assigned", "assign", "VERB", 4, "acl", "Tense=Past|VerbForm=Part|Voice=Pass"), R(6, "to", "to", "ADP", 7, "case"), R(7, "Leopold", "Leopold", "PROPN", 5, "obl"), R(8, ".", ".", "PUNCT", 2, "punct")]);
  assert.match(f.assign["karman"] ?? "", /region/);
});

test("an infinitive after 'the first' is done by whoever was the first", () => {
  const f = frames("America was the first to give recognition.", [R(1, "America", "America", "PROPN", 4, "nsubj"), R(2, "was", "be", "AUX", 4, "cop"), R(3, "the", "the", "DET", 4, "det"), R(4, "first", "first", "ADJ", 0, "root", "Degree=Pos|NumType=Ord"), R(5, "to", "to", "PART", 6, "mark"), R(6, "give", "give", "VERB", 4, "advcl"), R(7, "recognition", "recognition", "NOUN", 6, "obj"), R(8, ".", ".", "PUNCT", 4, "punct")]);
  assert.match(f.give["kartṛ"] ?? "", /America/);
});

test("an infinitive after an ordinary predicate takes no doer from it: the book is easy to read, and the book reads nothing", () => {
  const f = frames("The book is easy to read.", [R(1, "The", "the", "DET", 2, "det"), R(2, "book", "book", "NOUN", 4, "nsubj"), R(3, "is", "be", "AUX", 4, "cop"), R(4, "easy", "easy", "ADJ", 0, "root", "Degree=Pos"), R(5, "to", "to", "PART", 6, "mark"), R(6, "read", "read", "VERB", 4, "advcl"), R(7, ".", ".", "PUNCT", 4, "punct")]);
  assert.equal(f.read?.["kartṛ"], undefined);
});
