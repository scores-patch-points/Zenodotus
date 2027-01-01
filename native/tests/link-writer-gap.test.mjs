// The Structure link entries (karaka, identity, binding) are janus's to write. The reader loads nothing of janus's: it puts the links it worked out on the log as an entry of its own (`panini.link_data`)
// and janus folds that in a step of its own. Until 2026-12-25 the reader called janus's writer inside the read, and this file held its two gaps (`no_link_writer`, `link_weave_failed`), which no longer exist.
// Needs pharos handed in (PHAROS_HOME), as every gated read does. Each case runs in its own process: the gate resolves its siblings at import. The parse handed in holds one role, so there is a link to write.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url";
const GATE = pathToFileURL(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "the-fold", "pharos-gate.mjs")).href;
const PHAROS_LIB = (home) => pathToFileURL(path.join(path.resolve(home), "lib", "pharos.mjs")).href;
const CHILD = `const G = await import(${JSON.stringify(GATE)}); const w = { gaps: [], language: { stem: "eng" }, eot: [{ order: 0, offset: 0, surface: { text: "Mary came." }, meaning: { nodes: [{ key: "n1", lemma: "come" }, { key: "n2", lemma: "Mary" }], arcs: [{ from: "n1", to: "n2", karaka: "kartṛ" }] } }] }; try { G.recordRead(w, "Mary came. She sat.", { door: "native/the-fold/read-process.mjs#readToWeft", allowDegraded: true }); } catch (e) { w.error = String(e.message).slice(0, 300); }
const P = await import(process.env.LINK_TEST_PHAROS); const links = P.entries(P.open("khora", { dir: process.env.PHAROS, writer: "link-writer-gap-test" })).filter((e) => e.kind === "panini.link_data").map((e) => ({ writer: e.by, cell: e.cell }));
console.log(JSON.stringify({ error: w.error ?? null, gaps: w.gaps, links }));`;
const run = (more = () => ({})) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "link-gap-"));
  try {
    const env = { ...process.env, PHAROS: path.join(dir, "log"), PHAROS_CHATTER: path.join(dir, "chatter"), KHORA_JANUS_HOME: path.join(dir, "nothing-here"), KHORA_NO_LANGUAGE_LOOP: "1", LINK_TEST_PHAROS: PHAROS_LIB(process.env.PHAROS_HOME), ...more(dir) }; delete env.KHORA_NO_PHAROS_GATE;
    const r = JSON.parse(execFileSync(process.execPath, ["--input-type=module", "-e", CHILD], { env, encoding: "utf8" }).trim().split("\n").pop());
    return { ...r, janusLoaded: fs.existsSync(path.join(dir, "was-loaded")) };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};
const linkGaps = (r) => r.gaps.map((x) => x.gap).filter((g) => ["no_link_writer", "link_weave_failed", "link_data_not_written"].includes(g));
test("no janus: the read goes on, and its link data is on the log as the reader's own entry", () => {
  const r = run(); assert.equal(r.error, null); assert.deepEqual(linkGaps(r), [], JSON.stringify(r.gaps));
  assert.ok(r.links.length > 0, "link data on the log"); assert.ok(r.links.every((e) => e.writer === "panini" && e.cell === "SIG·Ground"), JSON.stringify(r.links));
});
test("a janus set beside it, and broken, is never loaded by the read", () => {
  const r = run((d) => { const h = path.join(d, "beside"); fs.mkdirSync(path.join(h, "native", "organs"), { recursive: true }); fs.writeFileSync(path.join(h, "native", "organs", "link-gate.mjs"), `import fs from "node:fs"; fs.writeFileSync(${JSON.stringify(path.join(d, "was-loaded"))}, ""); throw new Error("boom");\n`); return { KHORA_JANUS_HOME: h }; });
  assert.equal(r.error, null); assert.equal(r.janusLoaded, false); assert.deepEqual(linkGaps(r), []); assert.ok(r.links.length > 0);
});
test("link data that cannot be written is the gap link_data_not_written, never silence", () => {
  const r = run((d) => { // a pharos that is the real one in everything but this: it refuses the reader's link data
    const lib = path.join(d, "stand-in", "lib"), real = path.join(path.resolve(process.env.PHAROS_HOME), "lib"); fs.mkdirSync(lib, { recursive: true });
    for (const f of ["gate.mjs", "chatter.mjs"]) fs.writeFileSync(path.join(lib, f), `export * from ${JSON.stringify(pathToFileURL(path.join(real, f)).href)};\n`);
    const R = JSON.stringify(PHAROS_LIB(process.env.PHAROS_HOME)); fs.writeFileSync(path.join(lib, "pharos.mjs"), `export * from ${R}; import * as R from ${R}; const no = (x) => { if (x.kind === "panini.link_data") throw new Error("boom"); }; export const weave = (h, x) => { no(x); return R.weave(h, x); }; export const weaveMany = (h, xs) => { xs.forEach(no); return R.weaveMany(h, xs); };\n`);
    return { PHAROS_HOME: path.join(d, "stand-in") };
  });
  assert.equal(r.error, null); const g = r.gaps.filter((x) => x.gap === "link_data_not_written"); assert.ok(g.length > 0, JSON.stringify(r.gaps)); assert.match(g[0].detail, /boom/); assert.equal(r.links.length, 0);
});
