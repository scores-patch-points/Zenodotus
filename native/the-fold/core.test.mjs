// Without the Declaration, exactly as pinned, nothing reads, records or replies — and no switch turns that off.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url";

const NATIVE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REAL = path.resolve(NATIVE, "../06-government-legal/un-udhr");
const at = (rel) => JSON.stringify(pathToFileURL(path.join(NATIVE, rel)).href);
const copy = (change) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "core-")); for (const f of fs.readdirSync(REAL)) if (f.endsWith(".txt")) fs.symlinkSync(path.join(REAL, f), path.join(d, f)); change?.(d); return d; };
const oneByteChanged = () => copy((d) => { const f = path.join(d, "udhr-eng.txt"), body = fs.readFileSync(f); fs.unlinkSync(f); fs.writeFileSync(f, Buffer.concat([body, Buffer.from(" ")])); });
const oneMissing = () => copy((d) => fs.unlinkSync(path.join(d, "udhr-zul.txt")));
const run = (code, env) => spawnSync(process.execPath, ["--input-type=module", "-e", code], { env: { ...process.env, ...env }, encoding: "utf8" });
const DOORS = {
  "the core itself": `(await import(${at("the-fold/core.mjs")})).assertCore();`,
  "the pharos gate (every record)": `(await import(${at("the-fold/pharos-gate.mjs")})).assertPharos();`,
  "the parser door": `await (await import(${at("reading.js")})).rowsOfFor("eng");`,
  "the codec": `await (await import(${at("adapters/text/grammar-ud.js")})).loadGrammar("en");`,
  "the reading door": `await (await import(${at("reading.js")})).readDocument("The farmer sold a horse.", { language: "eng" });`,
};

test("with the Declaration as pinned, the core stands", () => {
  const r = run(DOORS["the core itself"] + "console.log('OK');", {}); assert.match(r.stdout, /OK/, r.stderr.slice(-300));
});
for (const [name, door] of Object.entries(DOORS)) {
  test(`${name} refuses when the Declaration is gone, and no switch lets it through`, () => {
    const r = run(door + "console.log('OPENED');", { FOLD_CORE_DIR: fs.mkdtempSync(path.join(os.tmpdir(), "empty-")), KHORA_NO_PHAROS_GATE: "1" });
    assert.doesNotMatch(r.stdout, /OPENED/); assert.match(r.stderr, /Universal Declaration of Human Rights/);
  });
}
test("one byte changed, or one edition missing, is a refusal", () => {
  for (const dir of [oneByteChanged(), oneMissing()]) { const r = run(DOORS["the core itself"] + "console.log('OPENED');", { FOLD_CORE_DIR: dir }); assert.doesNotMatch(r.stdout, /OPENED/); assert.match(r.stderr, /not here as it was pinned/); }
});
