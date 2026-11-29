// fold-assertions.test.mjs — what is said of a referent, typed by the kārakas (the-fold/fold-assertions.mjs, exploratory, 2026-11-28). Claims, each with its falsifier:
// (1) a second, different KIND said of one referent in the same frame is a contradiction; the same two kinds in different frames (a past year against the present) are a change across frames;
// (2) a second, different STATE is a change, never a contradiction, and a state said again is the same;
// (3) the type comes from the kāraka label and the predicate's class, so a state and a kind said of one referent do not move each other.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PRI = process.env.KHORA_PRIORS_DIR ?? path.join(os.homedir(), "Documents", "janus", "priors"); const HAVE = fs.existsSync(path.join(PRI, "pos-eng.json")) && fs.readdirSync(PRI).some((f) => f.startsWith("ud-parser-eng-")); if (HAVE) process.env.KHORA_PRIORS_DIR = PRI;
const moved = async (text) => { const PR = await import("../the-fold/pharos-reading.mjs"); const F = await import("../the-fold/pharos-fold.mjs"); const A = await import("../the-fold/fold-assertions.mjs"); const g = await PR.grammarFor("eng", F.CANONICAL_FOLD.codec), rows = PR.readingRows(g, text), body = F.foldReferents({ text, rows, cuts: PR.cutsOf(g, text), kinds: F.CANONICAL_FOLD.kinds }).body, refAt = new Map(); for (const r of body.referents) for (const [a] of r.spans) refAt.set(a, r.ref); for (const x of [...body.guess, ...(body.neuter ?? [])]) refAt.set(x.at[0], x.ref); return A.movementOf(A.assertionsFromRows(rows, refAt)); };
const of = (mv, type) => mv.filter((m) => m.type === type).map((m) => `${m.value}:${m.verdict}`);
test("1. a kind against a kind: contradicted in one frame, changed across frames", { skip: !HAVE, timeout: 120000 }, async () => {
  assert.deepEqual(of(await moved("Maria is a pharmacist. Maria is a doctor."), "kind"), ["pharmacist:first", "doctor:contradicted"]);
  assert.deepEqual(of(await moved("In 2010 Maria was a pharmacist. Maria is a doctor."), "kind"), ["pharmacist:first", "doctor:changed-across-frames"]);
  assert.deepEqual(of(await moved("Maria is a pharmacist. Maria is a pharmacist."), "kind"), ["pharmacist:first", "pharmacist:same"]);
});
test("2-3. a state against a state is a change; a state does not move a kind", { skip: !HAVE, timeout: 120000 }, async () => {
  assert.deepEqual(of(await moved("Boris was hungry. Boris was tired. Boris was hungry."), "state"), ["hungry:first", "tired:changed", "hungry:same"]);
  const mv = await moved("Maria is a doctor. Maria is tired."); assert.deepEqual(of(mv, "kind"), ["doctor:first"]); assert.deepEqual(of(mv, "state"), ["tired:first"]);
});
