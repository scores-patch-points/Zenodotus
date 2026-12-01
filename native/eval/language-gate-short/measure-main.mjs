// measure-main.mjs: run the labelled sets (set.json A_dev, B_fresh; set-C.json) through a thread's real turn(), one fresh thread per message, and class each reply (PREREG-MAIN.md).
//   node native/eval/language-gate-short/measure-main.mjs [--root <repo root holding the thread to measure>] [--out file.json]
// KHORA_PRIORS_DIR must name the priors home with the language identifier. Prints counts and the messages of the sets (developer-written).
process.env.CHAT_CORPUS ??= "off";
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const HERE = new URL(".", import.meta.url).pathname, arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? null : process.argv[i + 1]; };
const root = arg("root") ?? path.resolve(HERE, "..", "..", "..");
const { makeThread } = await import(pathToFileURL(path.join(root, "native", "chat", "thread.mjs")).href);
const set = JSON.parse(fs.readFileSync(HERE + "set.json", "utf8")).splits, C = JSON.parse(fs.readFileSync(HERE + "set-C.json", "utf8")).items;
const splits = { A_dev: set.A_dev.items, B_fresh: set.B_fresh.items, C_other: C };
const classOf = (r, lab) => {
  const step = (r?.trace ?? []).find((x) => x.step === "language"), named = r?.language ?? (r?.type === "unread" ? step?.language : null) ?? null;
  const gated = !!r?.language || (r?.type === "unread" && !!step);
  if (!gated) return "english";
  return named ? (named === lab ? "gold" : "other") : "unnamed";
};
const out = {};
for (const [name, items] of Object.entries(splits)) {
  const rows = [...(items.foreign ?? []).map(([t, lab]) => ({ t, kind: "foreign", lab })), ...(items.romanised ?? []).map(([t, lab]) => ({ t, kind: "romanised", lab })), ...(items.english ?? []).map((t) => ({ t, kind: "english", lab: "eng" })), ...(items.one_word ?? []).map((t) => ({ t, kind: "one_word", lab: "?" }))];
  for (const r of rows) { const th = await makeThread({ hl: "http://127.0.0.1:1", know: null, codeRouter: null }); const o = await th.turn(r.t); r.cls = classOf(o, r.lab); r.type = o?.type ?? null; r.gap = o?.gap ?? null; }
  const tally = {}; for (const r of rows) { tally[r.kind] ??= { n: 0, gold: 0, other: 0, unnamed: 0, english: 0 }; tally[r.kind].n++; tally[r.kind][r.cls]++; }
  out[name] = { tally, rows };
  console.log(name, JSON.stringify(tally));
}
if (arg("out")) fs.writeFileSync(arg("out"), JSON.stringify(out));
process.exit(0);
