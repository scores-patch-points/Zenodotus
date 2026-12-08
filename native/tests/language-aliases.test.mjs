// language-aliases.test.mjs — THE LANGUAGE ALIAS TABLE (LanguageAliases@1, scripts/build-language-aliases.mjs, 2026-11-28).
// Claims, each with its falsifier: (1) labels the registry did not resolve now reach their stem through a giver's alias (af, fre, dut, a catalog
// label); (2) NO label the registry resolves changes: for every key of the table, stemOf equals the registry's own answer wherever the registry has
// one (the table is only a fallback); (3) a label naming two languages, or a language with no POS prior, names no stem, and the refusal says which;
// (4) every alias carries its giver, its scheme and the time it was declared, and the table its build time.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PRI = process.env.KHORA_PRIORS_DIR ?? path.join(os.homedir(), "Documents", "janus", "priors"); const HAVE = fs.existsSync(path.join(PRI, "pos-eng.json")); if (HAVE) process.env.KHORA_PRIORS_DIR ??= PRI;
const TABLE = JSON.parse(fs.readFileSync(new URL("../../../Panini/reader/priors-shipped/language-aliases.json", import.meta.url), "utf8"));
test("1. labels the registry missed reach their stem through an alias", { skip: !HAVE }, async () => {
  const g = await import("../the-fold/language-grammar.js");
  for (const [label, stem] of [["af", "afr"], ["fre", "fra"], ["dut", "nld"], ["ca", "cat"], ["German (original)", "deu"], ["zh (Classical Chinese)", "lzh"]]) {
    assert.equal(g.stemOfWithoutAliases(label), null, `${label}: the registry alone must miss it (else this test proves nothing)`);
    assert.equal(g.stemOf(label), stem, label);
  }
});
test("2. no label the registry resolves changes", { skip: !HAVE }, async () => {
  const g = await import("../the-fold/language-grammar.js");
  let checked = 0;
  for (const a of TABLE.aliases) { const before = g.stemOfWithoutAliases(a.label); if (before) { assert.equal(g.stemOf(a.label), before, a.label); checked++; } }
  assert.ok(checked > 100, `checked ${checked} registry-resolved labels`);
});
test("3. two languages, or no POS prior: no stem, and the refusal names the language", { skip: !HAVE, timeout: 300000 }, async () => {
  const g = await import("../the-fold/language-grammar.js"); const { readToWeft } = await import("../the-fold/read-process.mjs");
  assert.equal(g.stemOf("Akkadian (cuneiform transliteration) + English"), null); assert.equal(g.languageOfLabel("Akkadian (cuneiform transliteration) + English").mixed, true);
  assert.equal(g.stemOf("nso"), null); assert.deepEqual(g.languageOfLabel("nso").languages, ["nso"]);
  const T = "Anna walked to the market on Monday. Anna bought bread and apples there. She carried them home along the river. Boris met Anna at the gate.".repeat(2);
  assert.throws(() => readToWeft(T, { language: "nso" }), /language "nso" \(nso: no POS prior filed/);
  assert.throws(() => readToWeft(T, { language: "Akkadian (cuneiform transliteration) + English" }), /akk \+ eng: two languages/);
});
test("4. every alias has its giver, its scheme and its time; the table its build time", () => {
  assert.equal(TABLE.schema, "LanguageAliases@1"); assert.ok(!Number.isNaN(Date.parse(TABLE.built)));
  for (const a of TABLE.aliases) { assert.ok(a.giver && a.scheme && !Number.isNaN(Date.parse(a.asOf)) && Array.isArray(a.languages) && a.languages.length, a.key); }
  assert.ok(TABLE.ambiguous.every((x) => !TABLE.aliases.some((a) => a.key === x.key)), "an ambiguous key is never aliased");
});
