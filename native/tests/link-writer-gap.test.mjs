// The Structure link entries (karaka, identity, binding) are janus's writer. When it is absent the read says so; until 2026-12-03 it skipped them silently.
// Needs pharos beside this repo (or PHAROS_HOME), as every gated read does. Each case runs in its own process: the gate resolves its siblings at import.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url";
const GATE = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "the-fold", "pharos-gate.mjs")).href;
const CHILD = `const G = await import(${JSON.stringify(GATE)}); const w = { gaps: [], language: { stem: "eng" } }; try { G.recordRead(w, "Mary came. She sat.", { door: "native/the-fold/read-process.mjs#readToWeft", allowDegraded: true }); } catch (e) { w.error = String(e.message).slice(0, 300); } console.log(JSON.stringify({ error: w.error ?? null, gaps: w.gaps }));`;
const run = (janusHome) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "link-gap-")); const env = { ...process.env, PHAROS: path.join(dir, "log"), PHAROS_CHATTER: path.join(dir, "chatter"), KHORA_JANUS_HOME: janusHome(dir), KHORA_NO_LANGUAGE_LOOP: "1" }; delete env.KHORA_NO_PHAROS_GATE; return JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", CHILD], { env, encoding: "utf8" }).trim().split("\n").pop()); };
test("no janus link writer: the read carries the typed gap no_link_writer and says how to get it", () => {
  const r = run((d) => path.join(d, "no-janus")); assert.equal(r.error, null);
  const g = r.gaps.find((x) => x.gap === "no_link_writer"); assert.ok(g, JSON.stringify(r.gaps)); assert.match(g.detail, /link-gate\.mjs/); assert.match(g.detail, /gh repo clone scores-patch-points\/janus/);
});
test("a link writer that throws is the gap link_weave_failed, never silence", () => {
  const r = run((d) => { const h = path.join(d, "janus"); fs.mkdirSync(path.join(h, "native", "organs"), { recursive: true }); fs.writeFileSync(path.join(h, "native", "organs", "link-gate.mjs"), "const boom = () => { throw new Error('boom'); }; export const weaveKarakaEdges = boom, weaveBindings = boom, weaveIdentityLinks = boom;\n"); return h; });
  assert.equal(r.error, null); assert.ok(!r.gaps.some((x) => x.gap === "no_link_writer")); assert.equal(r.gaps.filter((x) => x.gap === "link_weave_failed").length, 2, JSON.stringify(r.gaps));
});
