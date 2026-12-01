// run-cases.mjs: a told sentence and a question, one thread per case, through the chat's real turn(); judged as the frozen set is (the-fold e2e/held-out.mjs): right / wrong / gap.
//   node native/eval/merge-2026-11-30/run-cases.mjs <cases.json> [--root <repo root>] [--out file.json]   (CHAT_PHAROS_DIR to a scratch folder, CHAT_CORPUS=off)
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? null : process.argv[i + 1]; };
const HERE = new URL(".", import.meta.url).pathname, root = arg("root") ?? path.resolve(HERE, "..", "..", ".."), { cases } = JSON.parse(fs.readFileSync(path.resolve(HERE, process.argv[2]), "utf8"));
const { makeThread } = await import(pathToFileURL(path.join(root, "native", "chat", "thread.mjs")).href);
const rows = [];
for (const [told, ask, want] of cases) {
  const th = await makeThread({ hl: "http://127.0.0.1:1", know: null }); await th.turn(told); const r = await th.turn(ask);
  const text = String(r.text ?? ""), said = r.handled !== false;
  rows.push({ told, ask, want, verdict: want === null ? (said ? "wrong" : "right") : !said ? "gap" : text.toLowerCase().includes(want) ? "right" : "wrong", text: text.slice(0, 140) });
}
const n = (v) => rows.filter((r) => r.verdict === v).length;
console.log(`right ${n("right")}  wrong ${n("wrong")}  gap ${n("gap")}  of ${rows.length}`);
for (const r of rows.filter((x) => x.verdict !== "right")) console.log(`  ${r.verdict.padEnd(5)} ${r.told} / ${r.ask} -> ${r.text}`);
if (arg("out")) fs.writeFileSync(arg("out"), JSON.stringify({ rows }, null, 1));
process.exit(0);
