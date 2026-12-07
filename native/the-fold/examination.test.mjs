// The Declaration examines a parser: one that cannot tell its prohibitions from its rights does not parse. Needs the reader's priors; skips without them.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { byChance, examine } from "./examination.mjs";

const rows = (neg) => [{ form: "x", feats: neg ? "Polarity=Neg" : "_", deprel: "advmod" }];

test("a parser that marks nothing fails, and so does one that marks everything", () => {
  for (const rowsOf of [() => rows(false), () => rows(true)]) { const r = examine("eng", rowsOf); assert.equal(r.passed, false); assert.match(r.why, /did not pass the Declaration/); }
});
test("the test is against chance, not a typed count", () => {
  assert.ok(byChance(8, 8, 2, 12) < 0.05); assert.ok(byChance(8, 8, 11, 12) > 0.05); assert.ok(byChance(1, 8, 2, 12) > 0.05);
});
test("a language with no edition cannot be examined and does not pass", () => {
  const r = examine("grc", () => rows(false)); assert.equal(r.passed, false); assert.match(r.why, /cannot be examined/);
});

let load = null, why = null;
try { process.env.FOLD_EXAM_PROBE = "1"; load = (await import("../adapters/text/grammar-ud.js")).loadGrammar; if (!(await load("en"))) throw new Error("no English codec here"); } catch (e) { why = String(e?.message ?? e).slice(0, 160); load = null; }
const T = { skip: load ? false : `no codec here: ${why}` };

test("English passes and parses, and its result names the Declaration it passed", T, async () => {
  const g = await load("en"); assert.ok(g?.rowsOf("No one shall be held in slavery.").length);
  assert.equal(g.examination.passed, true); assert.ok(g.examination.core);
});
test("a parser that fails the Declaration still parses, but may not assert", T, async () => {
  const { codecStatus } = await import("../adapters/text/grammar-ud.js");
  if (!codecStatus("nld").held) return;   // Dutch's codec marks no negation on these articles
  const g = await load("nld"); assert.ok(g.rowsOf("Niemand zal in slavernij gehouden worden.").length);
  assert.equal(g.examination.passed, false);
  assert.ok(g.gaps.some((x) => x.gap === "negation_not_examined"));
  assert.ok(g.claimsOf("De man verkocht een paard.").every((c) => c.asserted === false));
});

test("a negating particle written only as PartType=Neg says it negates", async () => {
  const { marked } = await import("./negation-marks.mjs");
  const [a, b] = marked([{ form: "nie", feats: "PartType=Neg" }, { form: "kat", feats: "_" }]);
  assert.match(a.feats, /Polarity=Neg/); assert.equal(b.feats, "_");
});

test("a word the Declaration taught may deny, never affirm, and never buys a pass", T, async () => {
  const { codecStatus } = await import("../adapters/text/grammar-ud.js");
  if (!codecStatus("nld").held) return;
  const { GROWN_METHOD } = await import("./negation-marks.mjs"), { CORE_ROOT } = await import("./core.mjs");
  const cache = fs.mkdtempSync(path.join(os.tmpdir(), "grown-")); fs.mkdirSync(path.join(cache, "grown"));
  fs.writeFileSync(path.join(cache, "grown", "nld.json"), JSON.stringify({ core: CORE_ROOT, method: GROWN_METHOD, words: ["niemand"], verified: { ok: true } }));
  const unchecked = fs.mkdtempSync(path.join(os.tmpdir(), "grown-no-")); fs.mkdirSync(path.join(unchecked, "grown"));
  fs.writeFileSync(path.join(unchecked, "grown", "nld.json"), JSON.stringify({ core: CORE_ROOT, method: GROWN_METHOD, words: ["niemand"], verified: null }));
  assert.ok((await load("nld", { cache: unchecked })).claimsOf("Niemand zal in slavernij gehouden worden.").every((c) => c.asserted === false && c.basis !== "grown_negator"), "a word nothing confirmed is not used");
  const g = await load("nld", { cache });
  assert.equal(g.examination.passed, false);
  const no = g.claimsOf("Niemand zal in slavernij gehouden worden.");
  assert.ok(no.some((c) => c.polarity === "-" && c.basis === "grown_negator"), JSON.stringify(no.map((c) => [c.polarity, c.asserted])));
  assert.ok(g.claimsOf("De man verkocht een paard.").every((c) => c.asserted === false));
});
