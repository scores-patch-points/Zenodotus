// lzh-no-demo-line.test.mjs — LAW 1 of the Classical Chinese -> English brief: no fix names a character of the held-out line in code. The line's characters are given by CODE POINT here so
// this file does not name them either. A derived prior (data built from a treebank or a dictionary) holds every character it was built from and is not scanned; code and tests are.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..", "..", "..");
const HELD_OUT = new Set([0x4e09, 0x5341, 0x8f3b, 0x5171, 0x4e00, 0x8f42, 0x7576, 0x5176, 0x7121, 0x6709, 0x8eca, 0x4e4b, 0x7528]);   // the thirteen distinct characters of the line
const FILES = [
  "native/adapters/text/gloss-givers.mjs", "native/adapters/text/gloss-givers.test.mjs", "native/adapters/text/eot-notation.mjs", "native/adapters/text/eot-notation.test.mjs",
  "native/adapters/text/eot-formula.mjs", "native/adapters/text/eot-formula.test.mjs", "native/adapters/text/numerals-lzh.mjs", "native/adapters/text/numerals-lzh.test.mjs",
  "native/scripts/build-gloss-givers.mjs", "native/scripts/build-karaka-markers.mjs", "native/scripts/build-english-subtype-order.mjs", "native/scripts/build-english-existential.mjs", "native/scripts/build-english-pronoun3.mjs", "native/adapters/text/lzh-pronouns.mjs", "native/adapters/text/lzh-pronouns.test.mjs", "native/adapters/text/lzh-english.mjs", "native/adapters/text/lzh-english.test.mjs", "native/adapters/text/karaka-markers-learned.test.mjs", ...(fs.existsSync(path.join(ROOT, "native/eval/translate-lzh-en")) ? fs.readdirSync(path.join(ROOT, "native/eval/translate-lzh-en")).filter((f) => f.endsWith(".mjs")).map((f) => `native/eval/translate-lzh-en/${f}`) : []),
].filter((f) => fs.existsSync(path.join(ROOT, f)));

test("no code or test of the Classical Chinese pipeline names a character of the held-out line", () => {
  assert.ok(FILES.length >= 8, `the scan covers the pipeline's files (${FILES.length})`);
  const hits = [];
  for (const f of FILES) { const text = fs.readFileSync(path.join(ROOT, f), "utf8"); for (const ch of text) if (HELD_OUT.has(ch.codePointAt(0))) hits.push(`${f}: U+${ch.codePointAt(0).toString(16).toUpperCase()}`); }
  assert.deepEqual([...new Set(hits)], [], "a character of the held-out line appears in code or a test");
});
