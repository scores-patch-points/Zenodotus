// what the reader of pages gave comes out of the pack whole, and every word in it is found
import { test } from "node:test"; import assert from "node:assert/strict"; import { execFileSync } from "node:child_process"; import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs"; import { join } from "node:path"; import { tmpdir } from "node:os"; import { brotliDecompressSync } from "node:zlib";
test("nothing the reader gave is dropped, and words lie in the order they are looked up in", () => {
  const T = mkdtempSync(join(tmpdir(), "slim-")); try {
    const E = [{ w: "water", n: "English", p: "noun", s: [{ g: ["a liquid"], q: [["1611", "a writer", "a book", "words"]], x: ["shown"] }], e: [["inh", "enm", "water"]], i: ["ˈwɔːtə"], a: ["watter"], d: ["x"], o: ["=noun"], u: ["a rule"], ts: ["liquid"], t: [["fr", "eau", 0, "f"]], rel: { syn: ["aqua"] }, later: 1 }, ...["𠀀", "ﬀ", "\uFF21", "é", "a", "𝒜"].map((w) => ({ w, n: "Translingual", p: "symbol", s: [{ g: ["a sign"] }] })), { w: "q", n: "No Such Tongue", p: "noun", s: [], i: ["k"] }];
    writeFileSync(join(T, "in.tsv"), E.map((e) => `${e.w}\t${JSON.stringify(e)}\n`).join("")); writeFileSync(join(T, "labels.json"), JSON.stringify({ slang: ["usage"] })); writeFileSync(join(T, "codes.json"), JSON.stringify({ English: "en", Translingual: "mul" }));
    execFileSync(process.execPath, [new URL("./build-slim.mjs", import.meta.url).pathname, "--tsv", join(T, "in.tsv"), "--codes", join(T, "codes.json"), "--labels", join(T, "labels.json"), "--out", join(T, "slim"), "--chunk-mb", "0.0001"], { env: { ...process.env, TMPDIR: T } });
    const M = JSON.parse(readFileSync(join(T, "slim", "manifest.json"), "utf8")), W = M.chunks.flatMap((c) => brotliDecompressSync(readFileSync(join(T, "slim", "chunks", `${c.sha256}.br`))).toString().trim().split("\n").map((l) => JSON.parse(l)));
    assert.deepEqual(W.map((x) => x.w), E.map((e) => e.w).sort()); // the plain order of JavaScript, as every reader's search compares
    const got = W.find((x) => x.w === "water").e[0]; assert.equal(got.c, "en"); for (const [k, v] of Object.entries(E[0])) assert.deepEqual(got[k], v, k);
    const odd = W.find((x) => x.w === "q").e[0]; assert.equal(odd.c, null); assert.deepEqual(odd.i, ["k"]); assert.equal(M.unmappedEntries, 1); assert.deepEqual(M.labels, { slang: ["usage"] });
  } finally { rmSync(T, { recursive: true }); }
});
