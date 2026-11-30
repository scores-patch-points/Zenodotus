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

// the priors home is fixed when prior-source.mjs loads, so each home is read in its own process
const inHome = (dir, body) => JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", `const R = await import(${JSON.stringify(new URL("../../reading.js", import.meta.url).href)});\n${body}\nprocess.exit(0);`],
  { env: { ...process.env, KHORA_PRIORS_DIR: dir, FOLD_UD_CODECS: path.join(dir, "none") }, encoding: "utf8", timeout: 600000 }).trim().split("\n").at(-1));

test("with no parser anywhere, any language is a typed gap and a bare read: the words as typed, no parse, no claims", () => {
  const r = inHome(tmp(), `const out = {}; for (const [stem, text] of [["eng", "pierre wrote a letter."], ["spa", "Ella escribió una carta."]]) { const p = await R.rowsOfFor(stem), q = await R.rowsOfWithPaniniRoles(stem);
    out[stem] = { gap: p.gap, by: p.by, cut: p.cut, claims: typeof p.claimsOf, gaps: (p.gaps ?? []).map((g) => g.gap), text, rows: p.rowsOf(text), roles: q.rowsOf(text) }; } console.log(JSON.stringify(out));`);
  assert.deepEqual([r.eng.cut, r.spa.cut], ["ud-tokenizer", "unicode-words"], "English's tokenizer is shipped; Spanish's is not in an empty home");
  for (const x of [r.eng, r.spa]) {
    assert.match(x.gap, /no UD codec is filed for|has a UD parser but no tokenizer/);
    assert.equal(x.by, "bare"); assert.equal(x.claims, "undefined");
    assert.ok(x.gaps.includes("no_morphology") && x.gaps.includes("no_pos_prior"), String(x.gaps));
    for (const row of x.rows) { assert.equal(x.text.slice(row.start, row.end), row.form); assert.deepEqual([row.lemma, row.upos, row.head, row.deprel, row.karaka], [row.form, "_", null, "_", undefined]); }
    assert.ok(x.roles.every((row) => !("paniniRoles" in row)));
  }
  assert.deepEqual(r.eng.rows.map((x) => x.form), ["pierre", "wrote", "a", "letter", "."], "nothing is recased without a parser");
});

test("a parser without its lexicon or the morphology file parses, and says what it lacks", async (t) => {
  const g = await loadGrammar("en"), dir = tmp();
  fs.symlinkSync(g.parser.file, path.join(dir, path.basename(g.parser.file)));
  // pharos' gate asks for the vocabulary prior before readDocument runs at all
  fs.symlinkSync(path.join(path.dirname(g.parser.file), "pos-eng.json"), path.join(dir, "pos-eng.json"));
  const r = inHome(dir, `const p = await R.rowsOfFor("eng"); const e = await R.readDocument("She wrote a letter.", { language: "eng", rows: true, lexicon: false, allowDegraded: true });
    console.log(JSON.stringify({ gap: p.gap ?? null, by: p.by, gaps: (p.gaps ?? []).map((x) => x.gap), upos: p.rowsOf("She wrote a letter.").map((x) => x.upos), entry: (e.gaps ?? []).map((x) => x.gap) }));`);
  assert.equal(r.gap, null); assert.equal(r.by, "grammar-ud:en");
  assert.ok(r.upos.includes("VERB"));
  for (const gap of ["no_parser_lexicon", "no_morphology"]) { assert.ok(r.gaps.includes(gap), `the parser names ${gap}: ${r.gaps}`); assert.ok(r.entry.includes(gap), `the entry names ${gap}: ${r.entry}`); }
});

test("with every prior held, the English parser lists no gap of its own", async () => {
  const p = await rowsOfFor("eng");
  assert.ok(!(p.gaps ?? []).some((g) => /^no_(parser|pack|morphology)/.test(g.gap)), JSON.stringify(p.gaps));
});
