// p3_build.mjs — turns the tagged fresh sentences into data/joined3.jsonl (the run-1 schema, tb "stanza"; documents = blocks of 100 sentences per language in the raw file's order).
import fs from "node:fs";
import readline from "node:readline";
const out = fs.createWriteStream("data/joined3.jsonl"); let n = 0, dropped = 0; const droppedBy = {};
for await (const line of readline.createInterface({ input: fs.createReadStream("data/fresh_tagged.jsonl") })) {
  const d = JSON.parse(line); if (!d.toks.length) { dropped++; droppedBy[d.lang] = (droppedBy[d.lang] || 0) + 1; continue; }
  out.write(JSON.stringify({ id: d.id, lang: d.lang, raters: d.raters, cons: d.cons, consFile: d.consFile, tb: "stanza", doc: `${d.lang}|b${Math.floor(d.idx / 100)}`, sentId: d.id, nTb: 1, toks: d.toks }) + "\n"); n++;
}
out.end(); console.log("joined3 sentences", n, "dropped (no model or empty)", dropped, JSON.stringify(droppedBy));
