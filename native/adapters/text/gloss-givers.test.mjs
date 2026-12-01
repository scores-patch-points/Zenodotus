// gloss-givers.test.mjs — the chain of gloss givers: asked in the declared order, every gloss carrying the giver that gave it, every NUL naming everything it asked. Built from SYNTHETIC givers
// (a tiny treebank, Unihan and CC-CEDICT written to a temp folder by the real builder), so nothing here depends on the machine and no character of the held-out line is used.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildGivers } from "../../scripts/build-gloss-givers.mjs";
import { openGlossGivers, GIVER_ORDER } from "./gloss-givers.mjs";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "gloss-givers-"));
const tok = (id, form, upos, gloss) => `${id}\t${form}\t${form}\t${upos}\t_\t_\t0\troot\t_\t${gloss ? `Gloss=${gloss}` : "_"}`;
fs.mkdirSync(`${tmp}/kyoto`, { recursive: true }); fs.mkdirSync(`${tmp}/unihan`, { recursive: true });
fs.writeFileSync(`${tmp}/kyoto/lzh_x-ud-train.conllu`, ["# sent_id = a", tok(1, "馬", "NOUN", "horse"), tok(2, "馬", "NOUN", "horse"), tok(3, "馬", "VERB", "ride"), tok(4, "糸", "NOUN", null), "", "# sent_id = b", tok(1, "犬", "NOUN", "dog"), ""].join("\n"));
fs.writeFileSync(`${tmp}/kyoto/lzh_x-ud-dev.conllu`, ["# sent_id = c", tok(1, "鳥", "NOUN", "bird-only-in-dev"), ""].join("\n"));
fs.writeFileSync(`${tmp}/kyoto/LICENSE.txt`, "The treebank is licensed under the Creative Commons License Attribution-ShareAlike 4.0 International.\n");
const U = (cp, k, v) => `U+${cp.toString(16).toUpperCase()}\t${k}\t${v}`;
fs.writeFileSync(`${tmp}/unihan/Unihan_Readings.txt`, ["# Unihan_Readings.txt", "# Unicode Version 18.0.0", U(0x99ac, "kDefinition", "horse; steed, charger"), U(0x6c34, "kDefinition", "water; river, lake"), U(0x9a6c, "kDefinition", "simplified horse")].join("\n"));
fs.writeFileSync(`${tmp}/unihan/Unihan_NumericValues.txt`, ["# x", U(0x4e94, "kPrimaryNumeric", "5"), U(0x5169, "kOtherNumeric", "2")].join("\n"));
fs.writeFileSync(`${tmp}/unihan/Unihan_Variants.txt`, ["# x", U(0x9a6c, "kTraditionalVariant", "U+99AC")].join("\n"));
fs.writeFileSync(`${tmp}/cedict.u8`, ["# CC-CEDICT", "馬 马 [ma3] /horse/CL:匹|匹[pi3]/", "草 草 [cao3] /grass/straw/variant of 艸|艸[cao3]/see 草稿|草稿[cao3 gao3]/"].join("\n"));
buildGivers({ kyotoDir: `${tmp}/kyoto`, unihanDir: `${tmp}/unihan`, cedictFile: `${tmp}/cedict.u8`, out: `${tmp}/priors`, fetched: "2026-01-01", builtAt: "2026-01-01T00:00:00Z" });
const G = openGlossGivers({ dir: `${tmp}/priors` });

test("the givers are asked in the declared order, and a word several givers hold keeps the rank of that order; every candidate names its giver", () => {
  assert.deepEqual([...GIVER_ORDER], ["kyoto-gloss", "unihan", "cc-cedict", "wiktionary", "shuowen"]);
  const r = G.glossOf("馬", "NOUN");
  const order = r.candidates.map((c) => c.giver); assert.equal(order[0], "kyoto-gloss"); assert.ok(order.indexOf("unihan") < order.indexOf("cc-cedict"));
  assert.deepEqual(r.candidates.map((c) => c.rank), r.candidates.map((_, i) => i), "ranks are 0..n in the order asked");
  assert.ok(r.candidates.every((c) => GIVER_ORDER.includes(c.giver) && typeof c.gloss === "string"));
  assert.equal(r.candidates[0].gloss, "horse"); assert.equal(r.candidates[0].by, "form and part of speech NOUN");
  assert.equal(G.glossOf("馬", "VERB").candidates[0].gloss, "ride", "the part of speech the parser gave picks the treebank's gloss for it");
  assert.equal(r.nul, false);
});

test("a giver that holds a word alone answers alone: Unihan splits its definition on ; and , into senses; CC-CEDICT's cross-reference notes are not senses", () => {
  const w = G.glossOf("水", "NOUN"); assert.deepEqual(w.candidates.map((c) => [c.giver, c.gloss]), [["unihan", "water"], ["unihan", "river"], ["unihan", "lake"]]);
  assert.ok(w.candidates.every((c) => c.codepoint === "U+6C34"));
  const g = G.glossOf("草", null); assert.deepEqual(g.candidates.map((c) => [c.giver, c.gloss]), [["cc-cedict", "grass"], ["cc-cedict", "straw"]], "'variant of ...' and 'see ...' are notes about other entries");
  assert.equal(g.candidates[0].pinyin, "cao3");
});

test("a simplified form finds its traditional one through the givers' own variant tables, and says so", () => {
  const s = G.glossOf("马", "NOUN"); const u = s.candidates.filter((c) => c.giver === "unihan"), c = s.candidates.filter((c) => c.giver === "cc-cedict");
  assert.equal(u[0].gloss, "simplified horse", "Unihan's own entry for the simplified character comes first"); assert.ok(c.length && c[0].gloss === "horse" && /headword/u.test(c[0].via), "CC-CEDICT's simplified column leads to the traditional headword");   // regex-ok: a test reading a note, not language
});

test("NOTHING ANSWERS IS A NUL THAT NAMES EVERY GIVER ASKED AND WHAT EACH SAID; the Wiktionary pack is asked when handed in, unavailable when not, and answers only what it holds", () => {
  const n = G.glossOf("糸", "NOUN"); assert.equal(n.nul, true); assert.deepEqual(n.candidates, []);
  assert.deepEqual(n.asked.map((a) => a.giver), ["kyoto-gloss", "unihan", "cc-cedict", "wiktionary", "shuowen"], "all five asked, in order");
  assert.deepEqual(n.asked.map((a) => a.outcome), ["none", "none", "none", "unavailable", "not_built"]);
  const W = openGlossGivers({ dir: `${tmp}/priors`, wiktionary: { entries: () => [] } }).glossOf("糸", "NOUN"); assert.equal(W.asked.find((a) => a.giver === "wiktionary").outcome, "none");
  const H = openGlossGivers({ dir: `${tmp}/priors`, wiktionary: { entries: (lang) => (lang === "lzh" ? [{ s: [{ g: ["thread"] }] }] : []) } }).glossOf("糸", "NOUN");
  assert.deepEqual(H.candidates.map((c) => [c.giver, c.gloss, c.language]), [["wiktionary", "thread", "lzh"]]); assert.equal(H.nul, false);
});

test("the Kyoto giver is built from the TRAIN split only (a gloss only in dev is absent), a language no giver serves is a typed gap, and a missing prior is said", () => {
  assert.equal(G.glossOf("鳥", "NOUN").nul, true, "bird-only-in-dev is not a train gloss");
  const e = G.glossOf("馬", "NOUN", { lang: "eng" }); assert.equal(e.gap, "language_not_served"); assert.equal(e.nul, true);
  const none = openGlossGivers({ dir: `${tmp}/nowhere` }); const r = none.glossOf("馬", "NOUN"); assert.equal(r.nul, true); assert.ok(r.asked.slice(0, 3).every((a) => a.outcome === "unavailable"), "a missing prior is unavailable, not silently none");
  assert.match(none.status["kyoto-gloss"], /missing/u);   // regex-ok: a test reading a status message, not language
});

test("the numeric value of a character: Unihan's primary value, else its other value, else null (a typed absence)", () => {
  assert.equal(G.numericOf("五"), 5); assert.equal(G.numericOf("兩"), 2); assert.equal(G.numericOf("馬"), null);
});

test("every built prior carries its provenance: giver, licence, source hash, and the word DECLARED (a lexical resource, not a measurement)", () => {
  const m = JSON.parse(fs.readFileSync(`${tmp}/priors/gloss-givers-manifest.json`, "utf8")); assert.deepEqual(m.givers.map((g) => g.id), ["kyoto-gloss", "unihan", "cc-cedict", "wiktionary", "shuowen"]);
  for (const id of ["kyoto-gloss", "unihan", "cc-cedict"]) { const g = m.givers.find((x) => x.id === id); assert.ok(g.license && g.url && g.derived.sha256 && g.fetched === "2026-01-01" && g.status === "declared", id); }
  for (const f of ["gloss-kyoto-lzh.json", "gloss-unihan.json", "gloss-cedict.json"]) { const p = JSON.parse(fs.readFileSync(`${tmp}/priors/${f}`, "utf8")).provenance; assert.ok(p.giver.includes("DECLARED") && p.license && p.builder && p.built_at, f); }
  assert.equal(JSON.parse(fs.readFileSync(`${tmp}/priors/gloss-kyoto-lzh.json`, "utf8")).provenance.split.startsWith("train only"), true);
});
