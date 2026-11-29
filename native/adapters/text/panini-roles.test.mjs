// panini-roles.test.mjs: the JS port equals the frozen Python labeller on 200 Treebank sentences; English only; missing priors are a refusal that says how to build them; the read stays additive.
// One deliberate divergence from the Python original: the phrase-level relations (śeṣa, saha-yukta, ittham-bhūta, sambodhana) now carry level 3 instead of level null (the phrase level got its own number);
// the fixture's `labels` are the Python output with that single field renumbered, everything else byte-identical.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { paniniRolesOf, withPaniniRoles, paniniPriors } from "./panini-roles.mjs";

const fx = JSON.parse(fs.readFileSync(new URL("../../tests/fixtures/panini-roles-parity.json", import.meta.url), "utf8"));

test("parity with the frozen Python labeller (200 sentences, every labelled row)", () => {
  let n = 0;
  for (const s of fx) {
    const r = paniniRolesOf(s.rows, { stem: "eng" });
    assert.ok(!r.gap, JSON.stringify(r));
    const got = Object.fromEntries([...r.roles].map(([k, v]) => [String(k), v]));
    assert.deepEqual(got, s.labels, s.key);
    n += Object.keys(s.labels).length;
  }
  assert.ok(n > 1000);
});

test("a toy sentence: the agent, the object, the means, the source", () => {
  const rows = [
    { id: 1, head: 2, form: "She", lemma: "she", upos: "PRON", deprel: "nsubj" },
    { id: 2, head: 0, form: "cut", lemma: "cut", upos: "VERB", deprel: "root" },
    { id: 3, head: 4, form: "the", lemma: "the", upos: "DET", deprel: "det" },
    { id: 4, head: 2, form: "rope", lemma: "rope", upos: "NOUN", deprel: "obj" },
    { id: 5, head: 7, form: "with", lemma: "with", upos: "ADP", deprel: "case" },
    { id: 6, head: 7, form: "a", lemma: "a", upos: "DET", deprel: "det" },
    { id: 7, head: 2, form: "knife", lemma: "knife", upos: "NOUN", deprel: "obl" },
  ];
  const { roles } = paniniRolesOf(rows, { stem: "eng" });
  assert.equal(roles.get(1)[0].name, "kartṛ");
  assert.equal(roles.get(4)[0].name, "karman");
  assert.equal(roles.get(7)[0].name, "karaṇa");
});

test("another language is a typed gap, never English by default", () => {
  const r = paniniRolesOf([], { stem: "fra" });
  assert.equal(r.gap, "no_panini_table");
  assert.equal(withPaniniRoles([{ id: 1 }], { stem: "grc" }).gap.gap, "no_panini_table");
});

test("missing priors: a refusal that names the build script", () => {
  const old = process.env.KHORA_PRIORS_DIR;
  assert.ok(paniniPriors().verbs, "shipped priors load");
  const r = paniniRolesOf([], { stem: "eng", priors: { gap: "no_panini_priors", detail: "build with scripts/build-panini-priors.py" } });
  assert.equal(r.gap, "no_panini_priors");
  assert.match(r.detail, /build-panini-priors/);
  if (old !== undefined) process.env.KHORA_PRIORS_DIR = old;
});

test("additive: rows keep every field, only paniniRoles is added", () => {
  const s = fx[0], out = withPaniniRoles(s.rows, { stem: "eng" }).rows;
  out.forEach((o, i) => { const { paniniRoles, ...rest } = o; assert.deepEqual(rest, s.rows[i]); });
});

import { paniniDocRoles } from "./panini-doc.mjs";
test("a document's rows (sentences told apart by s) are labelled sentence by sentence; another language is a typed gap", () => {
  const rows = fx.slice(0, 3).flatMap((s, k) => s.rows.map((r) => ({ ...r, s: k })));
  const d = paniniDocRoles(rows, { stem: "eng", wiktionary: false });
  assert.equal(d.gap, null);
  assert.equal(d.rows.length, rows.length);
  assert.ok(d.summary.labelled > 0);
  const want = fx.slice(0, 3).flatMap((s) => Object.keys(s.labels).length);
  assert.equal(d.rows.filter((r) => r.paniniRoles).length, fx.slice(0, 3).reduce((n, s) => n + Object.keys(s.labels).length, 0));
  assert.equal(paniniDocRoles(rows, { stem: "fra" }).gap.gap, "no_panini_table");
});
