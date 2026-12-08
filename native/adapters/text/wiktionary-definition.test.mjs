// wiktionary-definition.test.mjs — a word's entry comes from the pack in the shape callers read; no pack is a refusal, never an empty answer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { definitionOf } from "./wiktionary-definition.mjs";

const PACK = { wat: [{ pos: "noun", senses: [{ gloss: "A Buddhist temple.", of: null }] }, { pos: "pron", senses: [{ gloss: null, of: "what" }] }],
  yo: [{ pos: "intj", senses: [{ gloss: "A greeting.", of: null }] }, { pos: "det", senses: [{ gloss: null, of: "your" }] }],
  odd: [{ pos: "pron", senses: [{ gloss: null, of: "[[year]]" }] }] };
const ask = async (forms) => ({ results: Object.fromEntries(forms.map((f) => [f, PACK[f] ?? null])) });
const lookup = (w) => definitionOf(w, { ask });

test("the pack answers in the shape the callers read", async () => {
  assert.deepEqual((await lookup("wat")).en[1], { partOfSpeech: "Pronoun", definitions: [{ definition: "form of what", of: "what" }] });
  assert.equal(await lookup("zzz"), null);
});
test("no pack is a refusal", async () => {
  await assert.rejects(definitionOf("wat", { ask: async () => ({ gap: "no Wiktionary pack on this machine" }) }), /no_wiktionary_pack/);
});
