// The cube's domain rule (the owner, 2026-11-29): khora WRITES Existence cells only (NUL, SIG, INS). It may READ every cell. The check is pharos's one implementation
// (pharos tools/domain-ledger.mjs, with the ledger in pharos docs/CUBE-LEDGER.md); the out-of-domain writes khora still carries are recorded in domain-baseline.jsonl at the repo
// root, each to move to its owner. A NEW one fails here, and the count may only shrink. Skips with a typed reason when pharos is not beside khora (khora works only through pharos).
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const TOOL = [process.env.PHAROS_HOME, path.join(ROOT, "..", "pharos")].filter(Boolean).map((d) => path.join(d, "tools", "domain-ledger.mjs")).find((f) => fs.existsSync(f));
const T = { skip: TOOL ? false : "pharos-absent: clone scores-patch-points/pharos beside khora, or set PHAROS_HOME (tools/domain-ledger.mjs is the check)" };
const run = (...extra) => spawnSync(process.execPath, [TOOL, "--repo", ROOT, "--domain", "Existence", ...extra], { encoding: "utf8" });

test("khora writes only Existence cells: no out-of-domain write beyond the recorded baseline", T, () => {
  const r = run("--baseline", "domain-baseline.jsonl"); assert.equal(r.status, 0, r.stderr);
});
test("control built to fail: with no baseline the same scan fails, so the check is not passing vacuously", T, () => {
  const r = run("--baseline", "/dev/null"); assert.equal(r.status, 1); assert.match(r.stderr, /NEW write\(s\) outside Existence/);
});
