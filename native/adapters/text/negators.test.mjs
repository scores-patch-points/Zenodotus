// negators.test.mjs — a negator the other parser left unmarked takes the codec's mark; everything else is left as read.
import { test } from "node:test";
import assert from "node:assert/strict";
import { denying } from "./negators.mjs";

const codec = { negatorMark: (form, upos) => ({ "never|ADV": "PronType=Neg", "nowhere|ADV": "PronType=Neg", "not|PART": "Polarity=Neg" })[`${form.toLowerCase()}|${upos}`] ?? null };
test("unmarked: takes the codec's mark, beside what it had", () => {
  assert.equal(denying({ form: "Never", upos: "ADV", feats: "_" }, codec).feats, "PronType=Neg");
  assert.equal(denying({ form: "nowhere", upos: "ADV", feats: "Degree=Pos" }, codec).feats, "Degree=Pos|PronType=Neg");
});
test("already marked, not a negator, another word class, or no codec: left as read", () => {
  const marked = { form: "not", upos: "PART", feats: "Polarity=Neg" }, often = { form: "often", upos: "ADV", feats: "_" };
  assert.equal(denying(marked, codec), marked);
  assert.equal(denying(often, codec), often);
  assert.equal(denying({ form: "never", upos: "NOUN", feats: "_" }, codec).feats, "_");
  assert.equal(denying(often, null), often);
});
