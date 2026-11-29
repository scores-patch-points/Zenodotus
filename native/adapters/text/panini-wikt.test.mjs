// panini-wikt.test.mjs: the Wiktionary fallback for the role labeller's noun class. Needs the local pack (SKIPS with the typed reason when it is absent).
import test from "node:test";
import assert from "node:assert/strict";
import { wiktionaryNounFallback } from "./panini-wikt.mjs";
import { packPath } from "./wiktionary-pack.js";
import { paniniRolesOf } from "./panini-roles.mjs";
import fs from "node:fs";

test("an absent pack is a typed gap, never a silent degrade", () => {
  const r = wiktionaryNounFallback({ rowsOf: () => [], nounClassOf: () => undefined, pack: "/nonexistent/x.pack" });
  assert.equal(r.fn, null);
  assert.equal(r.gap.gap, "no_wiktionary_pack");
  assert.match(r.gap.detail, /fetch-wiktionary-slim/);
});

test("the fallback is consulted only for a noun WordNet misses, and its class is used", () => {
  const rows = [
    { id: 1, head: 2, form: "She", lemma: "she", upos: "PRON", deprel: "nsubj" },
    { id: 2, head: 0, form: "left", lemma: "leave", upos: "VERB", deprel: "root" },
    { id: 3, head: 4, form: "in", lemma: "in", upos: "ADP", deprel: "case" },
    { id: 4, head: 2, form: "zzquux", lemma: "zzquux", upos: "NOUN", deprel: "obl" },
  ];
  const seen = [];
  const withFb = paniniRolesOf(rows, { stem: "eng", nounFallback: (w) => { seen.push(w); return "time"; } }).roles.get(4).map((l) => l.name);
  const without = paniniRolesOf(rows, { stem: "eng" }).roles.get(4).map((l) => l.name);
  assert.deepEqual(seen, ["zzquux"]);
  assert.ok(withFb.includes("kāla") && !without.includes("kāla"));
});

test("with the pack: a gloss is read by the reader and its head noun's class is the word's", { skip: !(packPath() && fs.existsSync(packPath())) && "wiktionary-pack-absent" }, async () => {
  const { rowsOfFor } = await import("../../reading.js"), { paniniPriors, nounClassOfLemma } = await import("./panini-roles.mjs");
  const p = await rowsOfFor("eng"), nouns = paniniPriors().nouns;
  const wf = wiktionaryNounFallback({ rowsOf: (g) => p.rowsOf(g), nounClassOf: (w) => nounClassOfLemma(w, nouns) });
  assert.equal(wf.gap, null);
  assert.equal(wf.fn("bondholder"), "person"); // "The registered owner of a financial bond." -> owner
});
