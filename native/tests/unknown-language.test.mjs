// unknown-language.test.mjs — A DECLARED LANGUAGE WITH NO STEM FILED IS NOT READ AS ENGLISH (2026-11-28).
// read-core reads a text whose declared language has no stem with the default (English) priors and files `unknown_language`; the canonical doors
// used to return that read as a read. Claims, each with its falsifier: (1) both front doors refuse it, naming the language and the way out; (2) a
// caller who asks for the degraded read gets it, with the gap on it; (3) a filed language still reads (else the refusal proves nothing).
// The probe language is `qaa`, from ISO 639-2's reserved local-use range (qaa–qtz): never assigned, so never filed.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PRI = process.env.KHORA_PRIORS_DIR ?? path.join(os.homedir(), "Documents", "janus", "priors"); const HAVE = fs.existsSync(path.join(PRI, "pos-eng.json")); if (HAVE) process.env.KHORA_PRIORS_DIR ??= PRI;
const TEXT = "Anna walked to the market on Monday. Anna bought bread and apples there. She carried them home along the river. Boris met Anna at the gate. He asked Anna about the market.".repeat(2);
test("1. both front doors refuse a declared language with no stem filed", { skip: !HAVE, timeout: 300000 }, async () => {
  const { stemOf } = await import("../the-fold/language-grammar.js"); assert.equal(stemOf("qaa"), null, "the probe language must have no stem (else this test proves nothing)");
  const { readToWeft } = await import("../the-fold/read-process.mjs"); const { readDocument } = await import("../reading.js");
  assert.throws(() => readToWeft(TEXT, { language: "qaa" }), /khora read refused: language "qaa" \(no alias names it\) has no stem filed/);
  await assert.rejects(readDocument(TEXT, { language: "qaa", lexicon: false }), /khora read refused: language "qaa" \(no alias names it\) has no stem filed/);
});
test("2. allowDegraded reads it on purpose, with the gap on the entry", { skip: !HAVE, timeout: 300000 }, async () => {
  const { readToWeft } = await import("../the-fold/read-process.mjs");
  const w = readToWeft(TEXT, { language: "qaa", allowDegraded: true });
  assert.ok((w.gaps ?? []).some((g) => (g?.gap ?? g) === "unknown_language"));
});
test("3. a filed language still reads", { skip: !HAVE, timeout: 300000 }, async () => {
  const { readToWeft } = await import("../the-fold/read-process.mjs");
  const w = readToWeft(TEXT, { language: "eng" });
  assert.ok(!(w.gaps ?? []).some((g) => (g?.gap ?? g) === "unknown_language")); assert.ok(w.cast.length > 0);
});
