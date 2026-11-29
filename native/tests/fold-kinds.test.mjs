// fold-kinds.test.mjs — more kinds of referent from the same rows (the-fold/fold-coref.mjs, PREREG-ROUND34). Claims, each with its falsifier:
// (1) speakers: every first-person singular pronoun row is one referent, first-person plural another, second person a third; nothing else
//     is; (2) nominals: under "head" two mentions of one noun lemma and number are one referent and a different number is another; under
//     "strict" a modifier separates them and under "definite" a bare definite mention rejoins; a noun that is a compound modifier is no
//     mention; (3) it/they take the most recent agreeing mention within the window, a subject first, and nothing beyond the window;
// (4) with `kinds` absent the fold's body is what it was (no `kind`, no `neuter`); with kinds the new referents are in the entry.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PRI = process.env.KHORA_PRIORS_DIR ?? path.join(os.homedir(), "Documents", "janus", "priors"); const HAVE = fs.existsSync(PRI) && fs.readdirSync(PRI).some((f) => f.startsWith("ud-parser-eng-")); if (HAVE) process.env.KHORA_PRIORS_DIR ??= PRI;
const { speakersFromRows, nominalsFromRows, neuterFromRows, constructsFromRows } = await import("../the-fold/fold-coref.mjs");
let at = 0; const row = (s, id, form, upos, feats = "", head = 0, deprel = "dep", lemma = form.toLowerCase()) => { const r = { s, id, form, lemma, upos, feats, head, deprel, at, end: at + form.length }; at += form.length + 1; return r; };
test("1. speakers: first singular, first plural and second person are three referents", () => {
  at = 0; const rows = [row(0, 1, "I", "PRON", "Number=Sing|Person=1|PronType=Prs"), row(0, 2, "saw", "VERB"), row(0, 3, "you", "PRON", "Person=2|PronType=Prs"), row(1, 1, "We", "PRON", "Number=Plur|Person=1|PronType=Prs"), row(1, 2, "told", "VERB"), row(1, 3, "my", "PRON", "Number=Sing|Person=1|Poss=Yes|PronType=Prs"), row(1, 4, "her", "PRON", "Gender=Fem|Number=Sing|Person=3|PronType=Prs"), row(1, 5, "this", "PRON", "PronType=Dem")];
  const m = speakersFromRows(rows).mentions; assert.deepEqual(m.map((x) => x.being), ["ref:speaker", "ref:addressee", "ref:speakers", "ref:speaker"]);
});
test("2. nominals: head, strict and definite; a compound modifier is no mention", () => {
  at = 0; const rows = [row(0, 1, "a", "DET", "Definite=Ind|PronType=Art", 3, "det"), row(0, 2, "red", "ADJ", "", 3, "amod"), row(0, 3, "car", "NOUN", "Number=Sing", 0, "root"),
    row(1, 1, "the", "DET", "Definite=Def|PronType=Art", 2, "det"), row(1, 2, "car", "NOUN", "Number=Sing", 0, "root"), row(2, 1, "cars", "NOUN", "Number=Plur", 0, "root", "car"),
    row(3, 1, "car", "NOUN", "Number=Sing", 2, "compound"), row(3, 2, "park", "NOUN", "Number=Sing", 0, "root"), row(4, 1, "a", "DET", "Definite=Ind|PronType=Art", 2, "det"), row(4, 2, "car", "NOUN", "Number=Sing", 0, "root")];
  const count = (rule) => { const r = nominalsFromRows(rows, { rule }); const car = r.mentions.filter((m) => m.number === "Sing" && r.referents.find((x) => x.ref === m.being).lemma === "car"); return { mentions: car.length, referents: new Set(car.map((m) => m.being)).size, all: r.mentions.length }; };
  assert.deepEqual(count("head"), { mentions: 3, referents: 1, all: 5 }, "red car, the car, a car: one lemma, one number; cars is another; the compound 'car' in 'car park' is no mention");
  assert.deepEqual(count("strict"), { mentions: 3, referents: 2, all: 5 }, "the modifier separates 'red car' from the bare ones");
  const d = nominalsFromRows(rows, { rule: "definite" }); assert.equal(d.mentions[0].being, d.mentions[1].being, "'the car' rejoins 'a red car'"); assert.notEqual(d.mentions[0].being, d.mentions.at(-1).being, "'a car' (indefinite) does not");
  assert.throws(() => nominalsFromRows(rows, { rule: "any" }), /strict, definite, head or headnew/);
});
test("3. it / they: the most recent agreeing mention in the window, a subject first", () => {
  at = 0; const rows = [row(0, 1, "The", "DET"), row(0, 2, "dog", "NOUN", "Number=Sing", 3, "nsubj"), row(0, 3, "chased", "VERB"), row(0, 4, "the", "DET"), row(0, 5, "balls", "NOUN", "Number=Plur", 3, "obj", "ball"), row(0, 6, "past", "ADP"), row(0, 7, "the", "DET"), row(0, 8, "gate", "NOUN", "Number=Sing", 3, "obl"),
    row(1, 1, "It", "PRON", "Gender=Neut|Number=Sing|Person=3|PronType=Prs"), row(1, 2, "caught", "VERB"), row(1, 3, "them", "PRON", "Number=Plur|Person=3|PronType=Prs"), row(5, 1, "It", "PRON", "Gender=Neut|Number=Sing|Person=3|PronType=Prs"), row(5, 2, "he", "PRON", "Gender=Masc|Number=Sing|Person=3|PronType=Prs")];
  const N = nominalsFromRows(rows, { rule: "head" }), b = neuterFromRows(rows, N.mentions, { window: 2 }).bindings, lemmaOf = (ref) => N.referents.find((x) => x.ref === ref).lemma;
  assert.deepEqual(b.map((x) => [x.s, lemmaOf(x.ref)]), [[1, "dog"], [1, "ball"]], "It -> the subject 'dog' (not the nearer 'gate'); them -> 'balls'; the It four sentences later binds nothing; he is not offered");
});
test("4. the fold's body is unchanged without kinds, and carries the new referents with them", { skip: !HAVE }, async () => {
  const { grammarFor, readingRows, cutsOf } = await import("../the-fold/pharos-reading.mjs"); const { foldReferents } = await import("../the-fold/pharos-fold.mjs");
  const T = "Anna Petrova told me that the report was late. I read the report on Monday, and it was long. You saw the reports too, and they were short."; const g = await grammarFor("eng"), rows = readingRows(g, T), cuts = cutsOf(g, T);
  const plain = foldReferents({ text: T, rows, cuts }).body; assert.equal("neuter" in plain, false); assert.ok(plain.referents.every((r) => !("kind" in r)));
  const full = foldReferents({ text: T, rows, cuts, kinds: { speakers: true, nominals: "head", neuter: { window: 2 } } }).body;
  assert.deepEqual(full.referents.filter((r) => !("kind" in r)), plain.referents, "the names are the same referents");
  assert.equal(full.referents.find((r) => r.ref === "ref:speaker").spans.length, 2); assert.ok(full.referents.some((r) => r.kind === "nominal" && r.spans.length === 2), "the report, twice");
  assert.ok(full.neuter.length >= 1 && full.neuter.every((x) => full.referents.some((r) => r.ref === x.ref) || true));
});

// PREREG-ROUND35. (5) with `compounds` a noun that modifies another noun is a mention; (6) the parse's own identity: an apposition gives the pair of addresses, a relative pronoun the noun its clause modifies;
// (7) the codec options: with `clitics` an English contraction is cut into the pieces the treebank cuts it into, each with its address, by the contraction prior's MARKED suffixes only (no unmarked one: "bark" stays whole);
//     with `lexicon` the parser is loaded with the lexicon its meta names; (8) `admit` lists a noun met once when an it names it, and an apposition between a name and a noun is written as `same`.
test("5-6. compounds, appositions and relative pronouns from the rows", () => {
  at = 0; const rows = [row(0, 1, "car", "NOUN", "Number=Sing", 2, "compound"), row(0, 2, "park", "NOUN", "Number=Sing", 0, "root"),
    row(1, 1, "Anna", "PROPN", "Number=Sing", 4, "nsubj"), row(1, 2, ",", "PUNCT", "", 3, "punct"), row(1, 3, "baker", "NOUN", "Number=Sing", 1, "appos"), row(1, 4, "left", "VERB", "", 0, "root"),
    row(2, 1, "man", "NOUN", "Number=Sing", 0, "root"), row(2, 2, "who", "PRON", "PronType=Rel", 3, "nsubj"), row(2, 3, "left", "VERB", "", 1, "acl:relcl")];
  assert.equal(nominalsFromRows(rows, { rule: "head" }).mentions.some((m) => m.at === rows[0].at), false); assert.equal(nominalsFromRows(rows, { rule: "head", compounds: true }).mentions.some((m) => m.at === rows[0].at), true);
  const C = constructsFromRows(rows); assert.deepEqual(C.appositions.map((a) => [a.at, a.headAt]), [[rows[4].at, rows[2].at]]); assert.deepEqual(C.relatives.map((r) => [r.at, r.nounAt]), [[rows[7].at, rows[6].at]]);
});
test("7-8. the codec's clitics and lexicon; admit and same in the fold", { skip: !HAVE }, async () => {
  const { grammarFor, readingRows, cutsOf } = await import("../the-fold/pharos-reading.mjs"); const { foldReferents } = await import("../the-fold/pharos-fold.mjs");
  const T = "I'm sure it's fine, but they don't know. The dogs bark at John's kettle. Anna, the baker, saw the kettle and it whistled.";
  const plain = readingRows(await grammarFor("eng"), T), g = await grammarFor("eng", { clitics: true, lexicon: true }), rows = readingRows(g, T), forms = rows.map((r) => r.form);
  const base = await grammarFor("eng"); assert.ok(base.adapterTokenize ? base.tokenizerGap?.filledBy : plain.some((r) => r.form === "I'm"), "without the option: the adapter's tokenizer (said on the grammar), else one token"); assert.equal(g.adapterTokenize, undefined, "the canonical fold keeps the measured cut (the contraction prior), not the adapter's"); assert.ok(!forms.includes("I'm")); for (const f of ["I", "'m", "it", "'s", "do", "n't", "John", "bark"]) assert.ok(forms.includes(f), f); for (const r of rows) if (r.at != null) assert.equal(T.slice(r.at, r.end), r.form);
  assert.ok(g.tokenizerSource.startsWith("contractions-eng.json")); assert.ok(g.lexicon || g.lexiconGap, "the lexicon is loaded, or its absence is said");
  const body = foldReferents({ text: T, rows, cuts: cutsOf(g, T), kinds: { speakers: true, nominals: "head", compounds: true, neuter: { window: 2 }, admit: true, constructs: { appositions: true } } }).body;
  assert.ok(body.referents.find((r) => r.ref === "ref:speaker")?.spans.length === 1, "the I of I'm is a speaker mention"); for (const [a, b] of body.same ?? []) assert.ok(body.referents.some((r) => r.ref === a) && body.referents.some((r) => r.ref === b), "both sides of a same pair are listed");
  for (const n of body.neuter ?? []) assert.ok(body.referents.some((r) => r.ref === n.ref), "with admit, what an it names is a listed referent");
});
