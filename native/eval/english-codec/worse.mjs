// eval/english-codec/worse.mjs — counts of the two losses the new English path is known to carry, and the sentences left with no claim:
//   hyphenHeads   claim ends whose head word is one piece of a hyphenated word the tokenizer cut ("al-Qaeda" headed on "al")
//   noClaim       sentences the old reader gave a proposition and the new one gives none, and the reverse
//   node native/eval/english-codec/worse.mjs --old=<checkout with grammar-en.js> --conllu=<file>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL, fileURLToPath } from "node:url";
import { parseConllu } from "../../kernel/eot-rich.js";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const A = await import(pathToFileURL(path.join(arg("old"), "native/adapters/text/grammar-en.js")).href);
const B = await (await import(pathToFileURL(path.join(ROOT, "adapters/text/grammar-ud.js")).href)).loadGrammar("en");
const sents = parseConllu(fs.readFileSync(arg("conllu"), "utf8")).filter((s) => s.text && s.tokens.length);
const n = { sentences: sents.length, newEnds: 0, hyphenHeads: 0, onlyOldHasClaim: 0, onlyNewHasClaim: 0 };
for (const s of sents) {
  const rows = B.rowsOf(s.text), cb = B.claimsOf(s.text, rows).filter((c) => c.rel !== "fig"), ca = A.claimsOf(s.text).filter((c) => c.rel !== "fig");
  if (ca.length && !cb.length) n.onlyOldHasClaim++; if (cb.length && !ca.length) n.onlyNewHasClaim++;
  const at = (id) => rows.find((r) => r.id === id), glued = (x, y) => x && y && x.end === y.start;
  for (const c of cb) for (const e of [c.ARG0, c.ARG1, c.ARG2, ...(c.OBL ?? [])]) {
    if (!e || e.hid == null) continue; n.newEnds++;
    const h = at(e.hid), before = at(e.hid - 1), after = at(e.hid + 1);
    if ((before?.form === "-" && glued(before, h) && glued(at(e.hid - 2), before)) || (after?.form === "-" && glued(h, after) && glued(after, at(e.hid + 2)))) n.hyphenHeads++;
  }
}
console.log(path.basename(arg("conllu")), JSON.stringify(n));
