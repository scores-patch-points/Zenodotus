// null-main.mjs: how many messages of real English chat the placing rule newly treats as not English (PREREG-MAIN.md bar 3). Counts only: no message is printed or written.
//   node native/eval/language-gate-short/null-main.mjs <folder of corpus .txt files> [N]
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const [dir, nArg] = [process.argv[2], Number(process.argv[3] ?? 2500)];
const READING = await import("../../reading.js"), { classifyWord } = await import("../../adapters/text/wordclass.js"), place = await import("../../../../the-fold/chat/language-place.mjs"), { priorsFor } = await import("../../the-fold/read-core.mjs");
const eng = priorsFor("eng"), p0 = await READING.rowsOfFor("eng");
const known = (w) => { const c = classifyWord(String(w).toLowerCase(), { posPrior: eng.posPrior }); return !!c?.found && c.total > 0; };
const messages = () => { const out = new Set(); for (const f of fs.readdirSync(dir).sort()) { if (!f.endsWith(".txt")) continue; const parts = fs.readFileSync(path.join(dir, f), "utf8").split("\n---\n"), body = parts.length > 1 ? parts.slice(1).join("\n---\n") : parts[0]; for (const l of body.split("\n")) { const m = l.trim(); if (m.length >= 3 && m.length <= 240) out.add(m); } } return [...out]; };
const h = (s) => crypto.createHash("sha1").update(s).digest("hex"), all = messages(), sample = [...all].sort((a, b) => h(a).localeCompare(h(b))).slice(0, nArg);
const t = { sampled: sample.length, of_corpus: all.length, undecided: 0, count_rule_refused: 0, newly_not_english: 0, newly_placed_in_one_language: 0 };
for (const m of sample) {
  const g = await READING.readerFor(m, { thread: "eng" });
  if (!(g?.gap?.gap === "no_language" && g.gap.evidence === "detector")) continue;
  t.undecided++;
  const W = place.readableWords(p0.rowsOf(m) ?? []), unknown = W.filter((w) => !known(w)).length, old = unknown >= 3 && unknown * 2 > (g.gap.readable ?? 0), nw = place.placeByPriors(W, m, { declared: "eng", declaredKnows: known });
  if (old) t.count_rule_refused++; else if (nw) { t.newly_not_english++; if (nw.language) t.newly_placed_in_one_language++; }
}
console.log(JSON.stringify(t));
process.exit(0);
