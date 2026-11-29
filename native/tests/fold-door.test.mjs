// fold-door.test.mjs — every read that is written into the pharos also leaves its fold there (the-fold/fold-door.mjs, 2026-11-28). Claims, each with its falsifier:
// (1) a read through EITHER front door leaves a text-marks and a text-referents entry for its text in the gate's log, under the canonical fold, and the two doors leave the same fold;
// (2) the entry the door returns is JSON-identical with the fold on and off (`fold` is carried beside it, not in it), so nothing that reads the entry changes;
// (3) what is written opens back into referents with the kinds the canonical read does not admit (a speaker, a common-noun referent), every id scoped to the text, and the log does not hold the text's words;
// (4) KHORA_NO_FOLD=1 writes neither entry; a language with no parser prior is a typed gap on `fold`, never another language's parse.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PRI = process.env.KHORA_PRIORS_DIR ?? path.join(os.homedir(), "Documents", "janus", "priors"); const HAVE = fs.existsSync(path.join(PRI, "pos-eng.json")) && fs.readdirSync(PRI).some((f) => f.startsWith("ud-parser-eng-")); if (HAVE) process.env.KHORA_PRIORS_DIR ??= PRI;
const PH = [process.env.PHAROS_HOME, path.resolve(new URL("../../../pharos", import.meta.url).pathname)].filter(Boolean).map((p) => path.join(p, "lib", "pharos.mjs")).find((f) => fs.existsSync(f));
const T = "Anna Petrova walked to the market on Monday. She bought bread there, and Boris met her at the gate.\n\nThe market was crowded. It closed at noon, and Petrova went home with her bread. I'm sure the report was late, and I read the report twice. Boris said he would follow them.".repeat(2);
test("1-4. both doors leave the fold in the pharos; the entry is unchanged; the fold can be switched off", { skip: !(HAVE && PH), timeout: 300000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fold-door-")), was = { P: process.env.PHAROS, N: process.env.KHORA_NO_FOLD }; process.env.PHAROS = dir; delete process.env.KHORA_NO_FOLD;
  try {
    const { readToWeft } = await import("../the-fold/read-process.mjs"); const { readDocument } = await import("../reading.js"); const { referentsOf, CANONICAL_FOLD } = await import("../the-fold/pharos-fold.mjs"); const { sha16 } = await import("../the-fold/pharos-reading.mjs"); const P = await import(PH);
    const w = readToWeft(T, { language: "eng", address: "sc:fold-door:1" }), sha = sha16(T), h = P.open("khora", { dir, writer: "reader" }), of = (kind) => (P.fold(h, { kind }).entries ?? []).filter((e) => e.addr.endsWith(sha));
    assert.equal(Object.keys(w).includes("fold"), false); assert.equal(w.fold.sha, sha); assert.equal(w.fold.round, CANONICAL_FOLD.round); assert.equal(of("text-marks").length, 1); assert.equal(of("text-referents").length, 1);
    const d = await readDocument(T, { language: "eng", lexicon: false }); assert.deepEqual(d.fold.body, w.fold.body, "the two doors leave the same fold"); assert.equal(of("text-referents").length, 2, "each read is its own act: the second read wrote again (bulk, latest by at)");
    const body = referentsOf(P, h, of("text-referents").at(-1), T); assert.ok(body.referents.some((r) => r.kind === "speaker") && body.referents.some((r) => r.kind === "nominal") && body.referents.some((r) => r.face === "Anna Petrova")); assert.ok(body.referents.every((r) => r.ref.startsWith(`ref:${sha}:`)));
    const bytes = Buffer.concat(fs.readdirSync(dir).filter((f) => f.endsWith(".phb")).map((f) => fs.readFileSync(path.join(dir, f)))).toString("latin1"); if (bytes.length) for (const word of ["crowded", "walked"]) assert.equal(bytes.includes(word), false, `the blobs spell "${word}"`);
    process.env.KHORA_NO_FOLD = "1"; const T2 = T + " Maria Silva waved."; const off = readToWeft(T2, { language: "eng", address: "sc:fold-door:2" }); assert.equal(off.fold, undefined); assert.equal((P.fold(h, { kind: "text-marks" }).entries ?? []).some((e) => e.addr.endsWith(sha16(T2))), false);
    delete process.env.KHORA_NO_FOLD; const on = readToWeft(T2, { language: "eng", address: "sc:fold-door:2" }); assert.equal(JSON.stringify({ ...on, ms: 0 }), JSON.stringify({ ...off, ms: 0 }), "the entry is the same with the fold on and off");
  } finally { for (const [k, v] of [["PHAROS", was.P], ["KHORA_NO_FOLD", was.N]]) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
});
test("4b. the fold of a read with no parser prior for its language is a typed gap", { skip: !(HAVE && PH) }, async () => {
  const { foldRead } = await import("../the-fold/fold-door.mjs"); const w = { competency: { stem: "zzz" } }; foldRead(w, "abc def", {}); assert.equal(w.fold.gap, "no_parser_prior"); const s = { skipped: "too_short" }; foldRead(s, "x", {}); assert.equal(s.fold.gap, "skipped");
});
