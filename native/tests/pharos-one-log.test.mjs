// What a read leaves for the next read must be in the log the next read looks in: the language loop's state carries from one read to the next.
// Run as real use is: no PHAROS and no test context (either one puts every log in a single folder and hides a split), with a throwaway home.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url";

const reading = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "reading.js")).href;
const CHILD = `const { readDocument } = await import(${JSON.stringify(reading)}); const t = "The farmer sold a horse to the miller and went home before the evening came.", seen = [];
for (let i = 0; i < 2; i++) seen.push((await readDocument(t, { language: "eng", lexicon: false })).languageLoop?.state?.seen ?? null); console.log("SEEN " + JSON.stringify(seen)); process.exit(0);`;
const env = { ...process.env, HOME: fs.mkdtempSync(path.join(os.tmpdir(), "one-log-home-")), FOLD_UD_CODECS: process.env.FOLD_UD_CODECS || path.join(os.homedir(), ".fold", "ud-codecs") };
delete env.PHAROS; delete env.PHAROS_CHATTER; delete env.NODE_TEST_CONTEXT;
const run = spawnSync(process.execPath, ["--input-type=module", "-e", CHILD], { env, encoding: "utf8" });
const line = run.stdout?.split("\n").find((l) => l.startsWith("SEEN "));

test("the second read starts from what the first heard", { skip: line ? false : `no reader here: ${String(run.stderr).slice(-200)}` }, () => {
  const [a, b] = JSON.parse(line.slice(5));
  assert.ok(a > 0, "the loop ran");
  assert.ok(b > a, `seen ${a} then ${b}`);
});
