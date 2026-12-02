// ud-parser-subtypes.test.mjs — a trained model keeps the treebank's whole relation names. Found 2026-12-02: the trainer cut each at the colon, so a retrained
// Spanish parser named 0 of 94 passives on a treebank that marks them.
import test from "node:test";
import assert from "node:assert/strict";
import { train, loadModel, analyse } from "./ud-parser.js";

const tok = (id, form, upos, head, deprel) => ({ id, form, lemma: form, upos, feats: "_", head, deprel });
const passive = (n, v) => ({ tokens: [tok(1, n, "NOUN", 3, "nsubj:pass"), tok(2, "was", "AUX", 3, "aux:pass"), tok(3, v, "VERB", 0, "root")] });
const active = (n, v, o) => ({ tokens: [tok(1, n, "NOUN", 2, "nsubj"), tok(2, v, "VERB", 0, "root"), tok(3, o, "NOUN", 2, "obj")] });
const sents = [];
for (const n of ["dog", "cat", "man", "house", "tree", "book"]) for (const v of ["seen", "taken", "held"]) sents.push(passive(n, v), active(n, "saw", "bird"));

test("subtypes survive training and can be said", () => {
  const json = train(sents, { iterations: 40, seed: "subtypes", folds: 2, tagIterations: 3 });
  assert.ok(json.labels.includes("aux:pass") && json.labels.includes("nsubj:pass"), json.labels.join(" "));
  const rows = analyse(loadModel(json), ["dog", "was", "seen"]);
  assert.equal(rows[0].deprel, "nsubj:pass"); assert.equal(rows[1].deprel, "aux:pass");
});
