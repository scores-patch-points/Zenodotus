// english-codec.test.mjs — English is read through the same codec path as every other language (2026-11-30): the generic loader finds its
// parser in the priors home and its tokenizer in priors-shipped; a missing file is a typed gap that names it and the read goes on bare.
//   node --test native/adapters/text/english-codec.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { loadGrammar, codecStatus } from "./grammar-ud.js";
import { rowsOfFor } from "../../reading.js";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "english-codec-"));

test("English reads through the generic grammar: rows, claims and the pack's recaser", async () => {
  const p = await rowsOfFor("eng");
  assert.equal(p.by, "grammar-ud:en");
  const rows = p.rowsOf("i met john in france on monday.");
  assert.ok(rows.some((r) => r.recased), "the pack's recaser restores the capitals a message was typed without");
  const [c] = p.claimsOf("Mina gave Jonathan a book.", p.rowsOf("Mina gave Jonathan a book."));
  assert.deepEqual([c.rel, c.ARG0.head, c.ARG1.head, c.ARG2.head, c.by], ["give", "mina", "book", "jonathan", "grammar-ud"]);
});

test("one grammar by either code, with the English pack", async () => {
  const a = await loadGrammar("en"), b = await loadGrammar("eng");
  assert.equal(a, b);
  assert.equal(a.packGap, undefined);
});

test("a parser with no tokenizer is a typed gap that names the missing file, never a reading", async () => {
  const dir = tmp(); fs.writeFileSync(path.join(dir, "ud-parser-eng-ewt.json.gz"), "");
  const s = codecStatus("en", { priors: dir, cache: path.join(dir, "none") });
  assert.equal(s.held, false);
  assert.match(s.why, /ud-tokenizer-eng\.json\.gz/);
  assert.equal(await loadGrammar("en", { priors: dir, cache: path.join(dir, "none") }), null);
});

test("with no English parser anywhere, the reader says so and hands no rows", () => {
  const dir = tmp(), reading = new URL("../../reading.js", import.meta.url).href;
  const out = execFileSync(process.execPath, ["--input-type=module", "-e", `const { rowsOfFor } = await import(${JSON.stringify(reading)}); const p = await rowsOfFor("eng"); console.log(JSON.stringify({ gap: p.gap, rows: typeof p.rowsOf }));`],
    { env: { ...process.env, KHORA_PRIORS_DIR: dir, FOLD_UD_CODECS: path.join(dir, "none") }, encoding: "utf8" });
  const r = JSON.parse(out.trim().split("\n").at(-1));
  assert.equal(r.rows, "undefined");
  assert.match(r.gap, /no UD codec is filed for eng/);
});
