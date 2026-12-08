// measure-attune-main.mjs: the where/when sets (set-H-*.json) through main's per-language thread (thread-lang.mjs): right / wrong / gap per question (PREREG-MAIN.md, the kāraka arm).
//   node native/eval/language-gate-short/measure-attune-main.mjs      (FOLD_UD_CODECS names the codec cache: with or without karaka-<code>.json)
import fs from "node:fs";
const HERE = new URL(".", import.meta.url).pathname;
const { makeLangThread } = await import("../../../../the-fold/chat/thread-lang.mjs");
const bare = (s) => String(s ?? "").trim().toLowerCase().replace(/[.!¡¿?]+$/g, "").replace(/^[¡¿]+/g, "");   // regex-ok: sentence punctuation at the ends of a reply, not a reading of language
const total = { right: 0, wrong: 0, gap: 0 };
for (const lang of ["spa", "fra", "ita"]) {
  const set = JSON.parse(fs.readFileSync(`${HERE}set-H-${lang}.json`, "utf8")), t = { right: 0, wrong: 0, gap: 0 }, notes = [];
  for (const th of set.threads) {
    const lt = await makeLangThread({ lang }); if (lt.gap) { console.log(lang, "no parser", JSON.stringify(lt.gap)); break; }
    for (const turn of th.turns) {
      if (turn.say) { await lt.say(turn.say); continue; }
      const r = await lt.ask(turn.ask), v = r.type !== "answer" ? "gap" : turn.expect.some((e) => bare(e) === bare(r.text)) ? "right" : "wrong";
      t[v]++; total[v]++; if (v !== "right") notes.push(`${v} ${th.id}: ${turn.ask} -> ${r.type === "answer" ? r.text : r.gap}`);
    }
  }
  console.log(lang, JSON.stringify(t)); for (const n of notes) console.log("  " + n);
}
console.log("total", JSON.stringify(total));
process.exit(0);
