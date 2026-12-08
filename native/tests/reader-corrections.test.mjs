// The layered reader's corrections can be read back (loop 2), one a sentence, and are not written out inside a repository. Skips where pharos is not beside the repo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { weaveReaderCorrection, readerCorrections } from "../the-fold/pharos-gate.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const rows = [{ id: 1, form: "Ann", lemma: "Ann", upos: "PROPN", head: 2, deprel: "nsubj" }, { id: 2, form: "left", lemma: "leave", upos: "VERB", head: 0, deprel: "root" }];
const text = `Ann left ${process.pid}-${Date.now()}`;
const woven = weaveReaderCorrection({ text, rows, parser: "test" });

test("a correction logged twice is read back once, with its parse", { skip: woven ? false : "no pharos beside this repo (PHAROS_HOME)" }, () => {
  weaveReaderCorrection({ text, rows, parser: "test" });
  const mine = readerCorrections().filter((c) => c.text === text);
  assert.equal(mine.length, 1);
  assert.deepEqual(mine[0].rows.map((r) => r.deprel), ["nsubj", "root"]);
});

test("the export refuses to write inside a git working tree: the sentences may be private", () => {
  const r = spawnSync(process.execPath, [path.join(here, "..", "scripts", "reader-corrections.mjs"), path.join(here, "corrections.conllu")], { encoding: "utf8" });
  assert.equal(r.status, 2);
  assert.ok(r.stderr.includes("refused"));
});
