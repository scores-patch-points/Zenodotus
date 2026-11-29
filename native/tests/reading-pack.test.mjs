// reading-pack.test.mjs — the reading's rows packed as marks (the-fold/reading-pack.mjs, 2026-11-28). Claims, each with its falsifier:
// (1) unpack(pack(rows), text) equals the rows; (2) the pack does not hold the text: no word of the text that is its own lemma is spelled in
// it, and with no text the forms are null while labels, heads and addresses are whole; (3) every address opens the text on its token;
// (4) a row list that is not a reading's (ids that do not count from 1) is refused.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import zlib from "node:zlib";
const PRI = process.env.KHORA_PRIORS_DIR ?? path.join(os.homedir(), "Documents", "janus", "priors"); const HAVE = fs.existsSync(PRI) && fs.readdirSync(PRI).some((f) => f.startsWith("ud-parser-eng-")); if (HAVE) process.env.KHORA_PRIORS_DIR ??= PRI;
const { packRows, unpackRows, repack, rawOf } = await import("../the-fold/reading-pack.mjs");
const T = "Anna walked to the market on Monday.\n\nShe bought bread there, and Boris met her at the gate. The baker's oven wasn't lit; Zanzibarine merchants waited.";
test("1-3. the rows come back equal, the text is not in the pack, every address opens its token", { skip: !HAVE }, async () => {
  const { grammarFor, readingRows } = await import("../the-fold/pharos-reading.mjs");
  const rows = readingRows(await grammarFor("eng"), T), pack = packRows(rows);
  assert.deepEqual([...unpackRows(pack, T)], rows);
  const inside = rawOf(pack).toString("latin1");
  for (const w of ["Zanzibarine", "merchants", "market", "Boris"]) assert.equal(inside.includes(w), false, `the pack spells "${w}"`);
  const bare = unpackRows(pack); assert.equal(bare.needsText, true);
  assert.ok(bare.every((r, i) => r.upos === rows[i].upos && r.head === rows[i].head && r.deprel === rows[i].deprel && r.at === rows[i].at && r.end === rows[i].end));
  assert.ok(bare.filter((r) => r.at != null).every((r) => r.form === null));
  for (const r of rows) if (r.at != null) assert.equal(T.slice(r.at, r.end), r.form);
  // the squeeze: a pack squeezed harder, and one in the earlier deflate form, give the same rows
  assert.deepEqual([...unpackRows(repack(pack, 11), T)], rows); assert.deepEqual([...unpackRows(zlib.deflateSync(rawOf(pack), { level: 9 }), T)], rows);
});
test("4. rows that are not a reading's are refused", () => {
  assert.throws(() => packRows([{ s: 0, id: 2, form: "a", lemma: "a", upos: "X", feats: "", head: 0, deprel: "root" }]), /do not count from 1/);
  assert.deepEqual([...unpackRows(packRows([]), "")], []);
});
