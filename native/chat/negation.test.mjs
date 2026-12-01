// native/chat/negation.test.mjs — a negated sentence is never answered as if it were affirmed, whichever of the reader's negation marks carries it, and an opening "No," negates nothing.
//   node --test native/chat/negation.test.mjs
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { makeThread } from "./thread.mjs";
import { clauseNegated } from "./engine.mjs";

const row = (id, form, head, deprel, feats = "_") => ({ id, form, head, deprel, feats });
const ask = async (...turns) => { const th = await makeThread({ hl: "http://127.0.0.1:1", know: null }); let r; for (const t of turns) r = await th.turn(t); return r; };

test("the marks: a negative particle, adverb, pronoun or argument determiner negates; an interjection and an adjunct's determiner do not", () => {
  const verb = row(2, "called", 0, "root");
  assert.ok(clauseNegated(2, [verb, row(1, "never", 2, "advmod", "PronType=Neg")]));
  assert.ok(clauseNegated(2, [verb, row(1, "not", 2, "advmod", "Polarity=Neg")]));
  assert.ok(clauseNegated(2, [verb, row(1, "Nobody", 2, "nsubj", "Number=Sing|PronType=Neg")]));
  assert.ok(clauseNegated(2, [verb, row(4, "book", 2, "obj"), row(3, "no", 4, "det", "PronType=Neg")]));
  assert.ok(!clauseNegated(2, [verb, row(1, "No", 2, "discourse", "Polarity=Neg")]));
  assert.ok(!clauseNegated(2, [verb, row(4, "fuss", 2, "obl"), row(3, "no", 4, "det", "PronType=Neg")]));
});

for (const [told, q] of [["Wren never called Emric.", "Who did Wren call?"], ["No, Wren never called Emric.", "Who did Wren call?"], ["Bastian never visited Lisbon.", "Who visited Lisbon?"]]) {
  test(`“${told}” is not answered as affirmed`, async () => {
    const r = await ask(told, q);
    assert.ok(r.handled === false || String(r.text).startsWith("Not "), String(r.text));
  });
}

test("a negative subject is itself the answer, not “Not Nobody”", async () => {
  const r = await ask("Nobody called Emric.", "Who called Emric?");
  assert.ok(String(r.text).startsWith("Nobody:"), String(r.text));
});

test("an opening “No,” corrects the turn before and still asserts its own clause", async () => {
  assert.equal((await ask("No, Mina gave Lucy a book.", "Who gave Lucy a book?")).text, "Mina.");
});

test("a correction takes back the claim before it, and leaves others standing", async () => {
  assert.equal((await ask("Kofi bought a lantern.", "No, Kofi bought a kettle.", "What did Kofi buy?")).text, "A kettle.");
  assert.equal((await ask("Hana borrowed a drill.", "No, Kofi bought a kettle.", "Who borrowed the drill?")).text, "Hana.");
});

test("who has a thing is who the last told transfer gave it to", async () => {
  assert.equal((await ask("Mina gave Jonathan a book.", "Jonathan gave Lucy the book.", "Who has the book?")).text, "Lucy.");
  assert.equal((await ask("Mina gave Jonathan a book.", "Jonathan gave the book away.", "Who has the book?")).handled, false);
});

test("nearness never answers: with an embedder up, a sentence the thread denies is still not told as affirmed", async (t) => {
  // a stand-in embedder that finds every text equally near, so an answer taken from the nearest sentence would take the denied one
  const real = globalThis.fetch, dir = fs.mkdtempSync(path.join(os.tmpdir(), "chat-near-")), was = process.env.KHORA_VECTORS_DIR; process.env.KHORA_VECTORS_DIR = dir;
  globalThis.fetch = async (url, o) => { const u = String(url);
    if (u.endsWith("/api/tags")) return Response.json({ models: [{ name: "nomic-embed-text:latest", digest: "stand-in" }] });
    if (u.endsWith("/api/embed")) return Response.json({ embeddings: JSON.parse(o.body).input.map(() => [1, 0, 0]) });
    return real(url, o); };
  t.after(() => { globalThis.fetch = real; if (was === undefined) delete process.env.KHORA_VECTORS_DIR; else process.env.KHORA_VECTORS_DIR = was; fs.rmSync(dir, { recursive: true, force: true }); });
  for (const [told, q] of [["Wren never called Emric on Sunday.", "Who did Wren call?"], ["Bastian never visited Lisbon in 1998.", "Who visited Lisbon?"], ["Mina did not give Jonathan the lantern.", "Who gave Jonathan the lantern?"]]) {
    const r = await ask(told, q);
    assert.ok(r.handled === false || String(r.text).startsWith("Not "), `${told} -> ${r.text}`);
  }
});
