import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { ledgerHere } from "./build.mjs";
import { runConvergence } from "./convergence.mjs";
import { structureRoot } from "./charter.mjs";
import { mindAt } from "./mind.mjs";

const ledger = ledgerHere();
const epochs = existsSync(new URL("./epochs.json", import.meta.url)) ? JSON.parse(readFileSync(new URL("./epochs.json", import.meta.url), "utf8")) : [];

test("the mind at cursor 0 is empty; at the end it has the root, six stated relations, ten candidates", () => {
  const none = mindAt(ledger, { cursor: 0 });
  assert.equal(none.charterRoot, null);
  assert.match(none.judgment, /nothing on the ledger yet/);
  const all = mindAt(ledger, { epochs });
  assert.match(all.charterRoot, /^[0-9a-f]{32}$/);
  assert.equal(all.stated.length, 6);
  assert.equal(all.candidates.length, 10);
  assert.ok(all.variants.byType.attested > 0);
  assert.match(all.judgment, /earned: charter:udhr@/);
  assert.match(all.judgment, /withheld-candidate:/);
});

test("the mind is a pure fold: an earlier cursor never sees later events", () => {
  const mid = mindAt(ledger, { cursor: ledger.events.findIndex((e) => e.transform === "relate") });
  assert.equal(mid.stated.length, 0);
  assert.ok(mid.referents > 0);
});

// The convergence event is filed by run-convergence.mjs (part of `node all.mjs`): a log that has not been through it is put through the same test here, in memory.
test("the convergence verdict on the record is carried into the mind", () => {
  if (!ledger.events.some((e) => e.transform === "convergence")) ledger.event({ stage: "verify", unit: "charter:udhr", transform: "convergence", detail: { ...runConvergence(ledger, { setRoot: JSON.parse(readFileSync(new URL("./manifest.json", import.meta.url), "utf8")).root }), charterRoot: structureRoot(ledger) } });
  const m = mindAt(ledger, { epochs });
  assert.equal(m.convergence.holds, true);
  assert.equal(m.convergence.articleExactAtClaim, 1);
  assert.deepEqual(m.refuted, []);
});
