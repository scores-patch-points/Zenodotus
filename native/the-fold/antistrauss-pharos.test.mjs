// The anti-Strauss audit trail goes to the shared pharos log (kind work), not to a file of its own; with no pharos it says so on stderr and never fails the call.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const logDir = fs.mkdtempSync(path.join(os.tmpdir(), "as-log-")); process.env.PHAROS = logDir; process.env.PHAROS_CHATTER = fs.mkdtempSync(path.join(os.tmpdir(), "as-chat-"));
const { review } = await import("./antistrauss.mjs");
test("a review call leaves an antistrauss.audit entry in the pharos log, and no antistrauss-log.jsonl is written", () => {
  const before = fs.existsSync("antistrauss-log.jsonl");
  review({ model: "m", messages: [{ role: "user", content: "hello there" }], output: "a reply", route: "chat", sessionId: "s1" });
  const text = fs.readdirSync(logDir).map((f) => fs.readFileSync(path.join(logDir, f), "utf8")).join("\n");
  assert.match(text, /antistrauss\.audit/); assert.equal(fs.existsSync("antistrauss-log.jsonl"), before);
});
test("with the pharos gate off the call still returns, and stderr names the dropped row", () => {
  const prev = process.env.KHORA_NO_PHAROS_GATE; process.env.KHORA_NO_PHAROS_GATE = "1"; const w = process.stderr.write.bind(process.stderr); let said = "";
  process.stderr.write = (c) => { said += c; return true; };
  try { review({ model: "m", messages: [{ role: "user", content: "hello there" }], output: "a reply", route: "chat", sessionId: "s2" }); } finally { process.stderr.write = w; if (prev === undefined) delete process.env.KHORA_NO_PHAROS_GATE; else process.env.KHORA_NO_PHAROS_GATE = prev; }
  assert.match(said, /audit log write failed/);
});
