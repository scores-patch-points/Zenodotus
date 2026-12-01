// karaka-markers-learned.test.mjs — marker entries DERIVED from a treebank's glosses reach the kāraka table (Fix 6): built by native/scripts/build-karaka-markers.mjs from the TRAIN split by
// plurality of gloss, merged by markerTableFor from a prior, a declared entry never overridden, no prior = the declared table unchanged. Synthetic treebank and characters; none of the held-out line's.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildMarkers } from "../../scripts/build-karaka-markers.mjs";
import { setPriorSource } from "../../the-fold/prior-source.mjs";
import { markerTableFor, karakaRows, MARKER_TABLES } from "./karaka-total.mjs";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karaka-markers-"));
const tok = (id, form, upos, head, deprel, gloss) => `${id}\t${form}\t${form}\t${upos}\t_\t_\t${head}\t${deprel}\t_\t${gloss ? `Gloss=${gloss}` : "_"}`;
fs.mkdirSync(`${tmp}/tb`, { recursive: true });
fs.writeFileSync(`${tmp}/tb/x_t-ud-train.conllu`, ["# sent_id = 1", ...[0, 1, 2, 3].map((i) => tok(1 + i, "氏", "SCONJ", 0, "case", "'s")), tok(5, "氏", "SCONJ", 0, "case", "family-name"),   // "'s" 4 times against 1: the possessive wins by plurality
  tok(6, "以", "ADP", 0, "case", "use"), tok(7, "以", "ADP", 0, "case", "'s"),                                                                   // glossed "'s" once and "use" once: no plurality, not a possessive
  tok(8, "的", "PART", 0, "mark", "'s"), "", "# sent_id = 2", tok(1, "馬", "NOUN", 0, "root", "horse"), ""].join("\n"));
fs.writeFileSync(`${tmp}/tb/x_t-ud-dev.conllu`, ["# sent_id = 3", tok(1, "旁", "ADP", 0, "case", "'s"), tok(2, "旁", "ADP", 0, "case", "'s"), ""].join("\n"));
fs.writeFileSync(`${tmp}/tb/LICENSE.txt`, "Creative Commons License Attribution-ShareAlike 4.0 International.\n");
const built = buildMarkers({ kyotoDir: `${tmp}/tb`, out: `${tmp}/priors`, builtAt: "2026-01-01T00:00:00Z" });

test("the entries are the forms the TRAIN split glosses as the possessive more often than anything else, with their evidence and provenance; the mapping to sambandha is said to be declared", () => {
  assert.deepEqual(Object.keys(built.case), ["氏"], "氏 by plurality; 以 is a tie; 旁 is only in dev, which is not read"); assert.deepEqual(built.case["氏"], ["sambandha"]);
  assert.deepEqual(Object.keys(built.mark), ["的"], "a form attached by `mark` goes in the mark table");
  assert.equal(built.evidence["氏"].n, 4); assert.equal(built.evidence["氏"].gloss, "'s"); assert.equal(built.evidence["氏"].deprel, "case"); assert.equal(built.evidence["氏"].upos, "SCONJ");
  assert.equal(built.provenance.split, "train only"); assert.match(built.provenance.giver, /DECLARED/u); assert.ok(built.provenance.source_sha256 && built.provenance.license.includes("Attribution-ShareAlike"));   // regex-ok: a test reading a label, not language
  assert.deepEqual(built.provenance.applies_to_stems, ["lzh", "zh", "cmn", "zho"]);
});

const rows = [
  { id: 1, form: "鳥", lemma: "鳥", upos: "NOUN", head: 3, deprel: "nmod", feats: "_" }, { id: 2, form: "氏", lemma: "氏", upos: "SCONJ", head: 1, deprel: "case", feats: "_" },
  { id: 3, form: "飛", lemma: "飛", upos: "NOUN", head: 0, deprel: "root", feats: "_" },
];
const reader = (name) => (name === "karaka-markers-zh.json" ? JSON.parse(fs.readFileSync(`${tmp}/priors/karaka-markers-zh.json`, "utf8")) : null);
const via = (r) => r.find((x) => x.form === "鳥");

test("with the prior, a possessive marker on a noun is READ (marker:氏, sambandha) and not unlisted; without it, the table is the declared one and the marker is unlisted, as before", () => {
  setPriorSource({ read: () => null, list: () => [] });
  assert.equal(markerTableFor("lzh"), MARKER_TABLES.zh, "no prior: the very declared table"); assert.match(via(karakaRows(rows, { stem: "lzh" })).karakaVia, /^marker_unlisted:氏$/u);   // regex-ok: a test reading an evidence label, not language
  setPriorSource({ read: reader, list: () => ["karaka-markers-zh.json"] });
  const t = markerTableFor("lzh"); assert.deepEqual(t.case["氏"], ["sambandha"]); assert.equal(t.learned.evidence["氏"].n, 4); assert.equal(t.learned.file, "karaka-markers-zh.json");
  const r = via(karakaRows(rows, { stem: "lzh" })); assert.equal(r.panini, "sambandha"); assert.equal(r.karakaVia, "marker:氏");
  assert.equal(markerTableFor("zh"), markerTableFor("cmn"), "the stems that share a table share the learned entries"); assert.equal(markerTableFor("eng"), MARKER_TABLES.eng, "English is untouched");
});

test("a DECLARED entry is never overridden by a learned one", () => {
  setPriorSource({ read: () => ({ schema: "KarakaMarkers@1", case: { "的": ["kartṛ"], "氏": ["sambandha"] }, mark: {}, evidence: {} }), list: () => [] });
  const t = markerTableFor("zh"); assert.deepEqual(t.case["的"], MARKER_TABLES.zh.case["的"], "the declared 的 stands"); assert.deepEqual(t.case["氏"], ["sambandha"]);
  setPriorSource(null);
});
