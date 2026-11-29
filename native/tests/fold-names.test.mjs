// fold-names.test.mjs — the whole name is the key (the-fold/fold-names.mjs behind beingsFromRows(rows, { names: "whole" }); OFF by default). Claims, each with its falsifier:
// (0) with no option the result is what it was: the first name met is the key, no `aliases`; (1) the key is the longest whole name whichever came first, and the capitalised-lemma adjective the parse hangs on the
// name is part of it ("United States"); an ordinary adjective is not; (2) a fragment of two longer names is held open, of none is its own being; (3) a title from the name-parts prior is not in the key, a title
// alone joins its one carrier, and with no prior nothing is left out and the gap is said; (4) a name continued by a linking particle keeps its continuation in the key and is never joined through it;
// (5) a name in a parenthesis directly after another is returned as an alias pair, not merged; (6) the mentions (their addresses) are the same in both modes.
import test from "node:test"; import assert from "node:assert/strict"; import crypto from "node:crypto"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PRI = process.env.KHORA_PRIORS_DIR ?? path.join(os.homedir(), "Documents", "janus", "priors"); const HAVE = fs.existsSync(path.join(PRI, "name-parts-en.json")); if (HAVE) process.env.KHORA_PRIORS_DIR ??= PRI;
delete process.env.FOLD_NAMES; delete process.env.FOLD_NAMES_LANG;   // the measurement switch must not reach a test of the default
const { beingsFromRows } = await import("../the-fold/fold-coref.mjs"); const { namePartsFrom } = await import("../adapters/text/name-spans.js");
const sha16 = (s) => crypto.createHash("sha256").update(s, "utf8").digest("hex").slice(0, 16), K = (...l) => l.join("\u0001"), refOf = (...l) => `ref:name:${sha16(K(...l))}`;
const PARTS = namePartsFrom({ schema: "NamePartsPrior@1", language: "xx", provenance: { giver: "the test" }, titles: ["mr", "professor"] });
let at = 0, s = 0, id = 0; const begin = () => { at = 0; s = 0; id = 0; }, stop = () => { s++; id = 0; };
const w = (form, upos, head = 0, deprel = "dep", lemma = upos === "PROPN" ? form : form.toLowerCase()) => { const r = { s, id: ++id, form, lemma, upos, feats: "_", head, deprel, at, end: at + form.length }; at += form.length + 1; return r; };
const whole = (rows, o = {}) => beingsFromRows(rows, { names: "whole", nameParts: PARTS, ...o }), keys = (B) => B.beings.map((b) => b.key);

test("0. off by default: the first name met is the key and there is no aliases field", () => {
  begin(); const rows = [w("Petrova", "PROPN", 2, "nsubj"), w("left", "VERB")]; stop(); rows.push(w("Anna", "PROPN", 2, "nsubj"), w("Petrova", "PROPN", 1, "flat"), w("stayed", "VERB"));
  const B = beingsFromRows(rows); assert.deepEqual(keys(B), ["Petrova"]); assert.equal(B.beings[0].ref, refOf("Petrova")); assert.equal("aliases" in B, false); assert.deepEqual(Object.keys(B.counts), ["beings", "mentions", "ambiguous", "unaddressed"]);
  assert.deepEqual(beingsFromRows(rows, {}), B); assert.throws(() => beingsFromRows(rows, { names: "last" }), /"whole" or absent/);
});
test("1. the key is the longest whole name whichever came first; a capitalised-lemma adjective hung on the name is part of it", () => {
  begin(); const rows = [w("Petrova", "PROPN", 2, "nsubj"), w("left", "VERB")]; stop(); rows.push(w("Anna", "PROPN", 2, "nsubj"), w("Petrova", "PROPN", 1, "flat"), w("stayed", "VERB")); stop();
  rows.push(w("States", "PROPN", 2, "nsubj", "State"), w("voted", "VERB")); stop(); rows.push(w("the", "DET", 3, "det"), w("United", "ADJ", 3, "amod", "United"), w("States", "PROPN", 4, "nsubj", "State"), w("voted", "VERB")); stop();
  rows.push(w("ancient", "ADJ", 2, "amod"), w("Greece", "PROPN", 3, "nsubj"), w("fell", "VERB"));
  const B = whole(rows); assert.deepEqual(keys(B), [K("Anna", "Petrova"), K("United", "State"), "Greece"]); assert.equal(B.beings[0].ref, refOf("Anna", "Petrova")); assert.equal(B.beings[1].ref, refOf("United", "State"));
  assert.equal(B.beings[1].spans.length, 2, "the bare 'States' is that being"); assert.deepEqual(B.beings[1].names, [["State"], ["United", "State"]]); assert.equal(B.counts.ambiguous, 0);
  assert.deepEqual(keys(beingsFromRows(rows)), ["Petrova", "State", "Greece"], "the falsifier: by default the fragments are the keys");
});
test("2. a fragment of two longer names is held open; of none, its own being", () => {
  begin(); const rows = [w("Smith", "PROPN", 2, "nsubj"), w("left", "VERB")]; stop(); rows.push(w("John", "PROPN", 3, "nsubj"), w("Smith", "PROPN", 1, "flat"), w("stayed", "VERB")); stop(); rows.push(w("Mary", "PROPN", 3, "nsubj"), w("Smith", "PROPN", 1, "flat"), w("came", "VERB")); stop(); rows.push(w("Jones", "PROPN", 2, "nsubj"), w("slept", "VERB"));
  const B = whole(rows); assert.deepEqual(keys(B), ["Smith", K("John", "Smith"), K("Mary", "Smith"), "Jones"]); assert.equal(B.counts.ambiguous, 1);
  assert.equal(beingsFromRows(rows).counts.beings, 3, "by default the first longer name met takes the short one over: the order decided");
});
test("3. a title is not in the key; a title alone joins its one carrier; with no prior the gap is said", () => {
  begin(); const rows = [w("Mr.", "PROPN", 2, "compound"), w("Bennet", "PROPN", 3, "nsubj"), w("spoke", "VERB")]; stop(); rows.push(w("Bennet", "PROPN", 2, "nsubj"), w("left", "VERB")); stop();
  rows.push(w("Professor", "PROPN", 2, "compound"), w("Eastman", "PROPN", 3, "nsubj"), w("spoke", "VERB")); stop(); rows.push(w("the", "DET", 2, "det"), w("Professor", "PROPN", 3, "nsubj"), w("left", "VERB"));
  const B = whole(rows); assert.deepEqual(keys(B), ["Bennet", "Eastman"]); assert.deepEqual(B.beings.map((b) => b.spans.length), [2, 2]); assert.deepEqual(B.counts.gaps, []);
  const G = beingsFromRows(rows, { names: "whole" }); assert.deepEqual(G.counts.gaps, ["no_name_parts_prior"]); assert.ok(keys(G).includes(K("Mr.", "Bennet")), "no prior, no title left out; never English by default");
});
test("3b. the language's own name-parts prior through the priors door", { skip: !HAVE }, () => {
  begin(); const rows = [w("Lady", "PROPN", 2, "compound"), w("Catherine", "PROPN", 3, "nsubj"), w("spoke", "VERB")]; assert.deepEqual(keys(beingsFromRows(rows, { names: "whole", language: "en" })), ["Catherine"]);
  assert.deepEqual(beingsFromRows(rows, { names: "whole", language: "zz" }).counts.gaps, ["no_name_parts_prior"]);
});
test("4. a continuation by a linking particle is in the key, and nothing is joined through it", () => {
  begin(); const rows = [w("Earl", "PROPN", 4, "nsubj"), w("of", "ADP", 3, "case"), w("Clare", "PROPN", 1, "nmod"), w("rode", "VERB")]; stop(); rows.push(w("Clare", "PROPN", 2, "nsubj"), w("is", "AUX")); stop(); rows.push(w("the", "DET", 2, "det"), w("Earl", "PROPN", 3, "nsubj"), w("slept", "VERB"));
  const B = whole(rows); assert.deepEqual(keys(B), [K("Earl", "of", "Clare"), "Clare"]); assert.deepEqual(B.beings.map((b) => b.spans.length), [2, 2], "Earl joins the earl; both mentions of Clare are the place");
});
test("5. a name in a parenthesis directly after another is an alias pair, not a merge; 6. the mentions do not move", () => {
  begin(); const rows = [w("Large", "PROPN", 2, "compound"), w("Collider", "PROPN", 6, "nsubj"), w("(", "PUNCT", 4, "punct", "("), w("LHC", "PROPN", 2, "appos"), w(")", "PUNCT", 4, "punct", ")"), w("runs", "VERB")];
  const B = whole(rows); assert.equal(B.counts.beings, 2); assert.deepEqual(B.aliases, [[refOf("Large", "Collider"), refOf("LHC")]]); assert.equal(B.counts.aliases, 1);
  assert.deepEqual(B.mentions.map((m) => [m.at, m.end, m.s]), beingsFromRows(rows).mentions.map((m) => [m.at, m.end, m.s]));
});
