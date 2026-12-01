// eot-always.test.mjs — EVERY READ IS EOT (docs/THE-ISTHMUS.md, clause 1: material reaches reasoning only as EOT). A door that returns a read without EOT records, or without
// saying why not, fails here. Needs the priors where the reader looks for them (the-fold/prior-source.mjs; KHORA_PRIORS_DIR overrides). Falsifiers: a door that drops the
// codec (claims 1, 2) and a default language read as English (claim 4).
import test from "node:test"; import assert from "node:assert/strict"; import path from "node:path";
import { priorJson } from "../the-fold/prior-source.mjs";
const HAVE = !!priorJson("pos-eng.json");
const SHORT = "Anna did give Boris the letter. Boris did not open it.";
const LONG = "Anna walked to the market on Monday. Anna bought bread and apples there. She carried them home along the river. Boris met Anna at the gate. He asked Anna about the market. Anna told him the bread was good. She gave Boris an apple.";
const isRecord = (r) => r.schema === "EOTRich@1" && r.language === "eng" && r.meaning.nodes.length > 0 && r.surface.lines.length > 0;
const whole = (w, n) => { assert.ok(Array.isArray(w.eot), "the read has no eot field"); assert.equal(w.eot.length, n, JSON.stringify(w.gaps?.filter((g) => g.gap === "no_eot"))); assert.ok(w.eot.every(isRecord)); };

test("1. a short saying is EOT through the front door, with no option asked for", { skip: !HAVE, timeout: 600000 }, async () => {
  const { readDocument } = await import("../reading.js");
  const w = await readDocument(SHORT, { lexicon: false });
  assert.equal(w.skipped, "too_short", "the floor still holds for relations");
  whole(w, 2);
  assert.ok(!("parse" in w), "parser rows are still returned only when asked for");
});

test("2. a document is EOT through every door, sentence for sentence", { skip: !HAVE, timeout: 600000 }, async () => {
  const { readDocument, readForDoor } = await import("../reading.js"); const { readToWeft } = await import("../the-fold/read-process.mjs");
  const a = await readDocument(LONG, { lexicon: false }); whole(a, a.sentences.length);
  const b = readToWeft(LONG, { language: "eng" }); whole(b, b.sentences.length);   // the synchronous door, after the codec was loaded
  const c = await readForDoor(LONG, { lexicon: false }); whole(c, c.sentences.length);   // the HTTP body carries the records too
});

test("3. the meaning layer carries the roles and the denial", { skip: !HAVE, timeout: 600000 }, async () => {
  const { readDocument } = await import("../reading.js");
  const [first, second] = (await readDocument(SHORT, { lexicon: false })).eot;
  assert.ok(first.meaning.arcs.some((a) => a.panini === "kartṛ") && first.meaning.arcs.some((a) => a.panini === "karman"), "kāraka roles");
  assert.ok([...second.meaning.nodes, ...second.meaning.markers].some((x) => x.feats.some((f) => f.name === "Polarity" && f.value === "Neg")), "the denial");
});

test("4. a language the reader did not place is a typed gap, never EOT by another codec", { skip: !HAVE, timeout: 600000 }, async () => {
  const { readToWeft } = await import("../the-fold/read-process.mjs");
  const w = readToWeft("ዳና ውሉን ፈረመች።", { allowDegraded: true });
  assert.deepEqual(w.eot, []);
  assert.ok(w.gaps.some((g) => g.gap === "no_eot"), JSON.stringify(w.gaps?.map((g) => g.gap)));
});

test("5. the synchronous door with no codec loaded says so", { skip: !HAVE, timeout: 600000 }, async () => {
  const { execFileSync } = await import("node:child_process"); const { pathToFileURL, fileURLToPath } = await import("node:url");
  const door = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "../the-fold/read-process.mjs")).href;
  const out = execFileSync(process.execPath, ["--input-type=module", "-e", `const { readToWeft } = await import(${JSON.stringify(door)}); const w = readToWeft(${JSON.stringify(SHORT)}, { language: "eng", allowDegraded: true }); console.log(JSON.stringify({ n: w.eot.length, why: w.gaps.filter((g) => g.gap === "no_eot").map((g) => g.detail) }));`], { encoding: "utf8", env: process.env });
  const r = JSON.parse(out.trim().split("\n").at(-1));
  assert.equal(r.n, 0); assert.match(r.why.join(" "), /no codec/);
});

test("6. a read that also asks for parser rows is parsed once: the records are made from those rows", { skip: !HAVE, timeout: 600000 }, async () => {
  const { readDocument, rowsOfFor } = await import("../reading.js");
  const p = await rowsOfFor("eng"); let calls = 0;
  const w = await readDocument(LONG, { lexicon: false, rowsOf: (t) => { calls++; return p.rowsOf(t); } });
  whole(w, w.sentences.length);
  assert.equal(calls, w.sentences.length, "one parse per sentence");
});
