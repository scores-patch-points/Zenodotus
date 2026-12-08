// native/scripts/reader-corrections.mjs <out.conllu> — LOOP 2'S READ SIDE: write the layered reader's logged corrections (a sentence, and the neural parse that beat
// ours) as CoNLL-U, for train-ud-parser.mjs EXTRA=<out.conllu>. Run by hand; nothing trains on its own.
// THE FILE CARRIES THE TEXT THAT WAS READ, in the clear, and a model trained on it carries those words. So it is refused inside a git working tree (this repo is
// public), and the trainer will not write such a model over a shipped one.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
import { assertPharos, readerCorrections } from "../the-fold/pharos-gate.mjs";

const out = process.argv[2];
if (!out) { console.error("usage: node native/scripts/reader-corrections.mjs <out.conllu>"); process.exit(2); }
for (let d = path.dirname(path.resolve(out)); ; d = path.dirname(d)) {
  if (fs.existsSync(path.join(d, ".git"))) { console.error(`refused: ${path.resolve(out)} is inside the git working tree at ${d}; these sentences may be private, write them outside any repository`); process.exit(2); }
  if (d === path.dirname(d)) break;
}
assertPharos();

const cell = (v) => (v === undefined || v === null || v === "" ? "_" : String(v).split("\t").join(" ").split("\n").join(" "));
const blocks = [], skipped = [];
for (const c of readerCorrections()) {
  const rows = [...c.rows].sort((a, b) => a.id - b.id), id = crypto.createHash("sha256").update(c.text).digest("hex").slice(0, 16);
  // a training sentence is a whole tree: ids 1..n, each head one of them or the root
  if (!rows.every((r, i) => r.id === i + 1 && Number.isInteger(r.head) && r.head >= 0 && r.head <= rows.length && r.form && r.deprel)) { skipped.push(id); continue; }
  blocks.push([`# sent_id = correction-${id}`, `# text = ${cell(c.text)}`, `# parser = ${cell(c.parser)}`,
    ...rows.map((r) => [r.id, r.form, r.lemma, r.upos, r.xpos, r.feats, r.head, r.deprel, "_", "_"].map(cell).join("\t"))].join("\n"));
}
fs.writeFileSync(out, blocks.length ? `${blocks.join("\n\n")}\n\n` : "", { mode: 0o600 });
console.log(JSON.stringify({ written: blocks.length, skippedNotATree: skipped.length, out: path.resolve(out), private: "holds the text that was read" }));
