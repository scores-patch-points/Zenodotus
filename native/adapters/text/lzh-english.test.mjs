// lzh-english.test.mjs — a Classical Chinese clause as English through the EOT record, on SYNTHETIC rows, a stand-in glosser and a small English grammar: numbers composed and written (words up to ten,
// digits above; plural unless one), a possessive marker retyped so the possessor comes first, a gloss phrase reduced to its head word and lemmatized by the English form table, a NUL that names the
// givers asked. No character of the held-out line is used.
import { test } from "node:test";
import assert from "node:assert/strict";
import { englishOfClause, englishOfClauses, lemmaFinder, closedClassOf, NUMBER_WORD_MAX, subtypeName, EXISTENTIAL_SENSES } from "./lzh-english.mjs";
import { setPriorSource } from "../../the-fold/prior-source.mjs";

const row = (id, form, upos, head, deprel, panini = "aniścita") => ({ id, form, lemma: form, upos, head, deprel, panini, feats: "_" });
const FORMS = new Map([["NOUN|horse|Number=Sing", "horse"], ["NOUN|horse|Number=Plur", "horses"], ["NOUN|spoke|Number=Sing", "spoke"], ["NOUN|spoke|Number=Plur", "spokes"], ["PART|'s|", "'s"], ["VERB|run|", "run"], ["VERB|be|Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin", "is"], ["VERB|be|Mood=Ind|Number=Plur|Person=3|Tense=Pres|VerbForm=Fin", "are"], ["PRON|there|PronType=Dem", "there"], ["DET|no|PronType=Neg", "no"]]);
const B = (before, l = -1, r = 1) => ({ before, meanLeft: l, meanRight: r, n: 100 });
const PARAMS = { nummod: B(1), nsubj: B(1), nmod: B(0.07), case: B(1), "case|PART": B(0), root: B(0.5) };
const SUBTYPES = { "nmod_poss|NOUN": B(1), nmod_poss: B(1) };
const cand = (gloss, giver = "kyoto-gloss", extra = {}) => ({ gloss, giver, sense: 0, rank: 0, ...extra });
const G = (table) => ({ glossOf: (form, upos) => { const c = table[`${form}|${upos}`] ?? table[form]; return c ? { form, upos, candidates: [].concat(c), asked: [], nul: false } : { form, upos, candidates: [], nul: true, asked: [{ giver: "kyoto-gloss", outcome: "none" }, { giver: "unihan", outcome: "none" }] }; } });
const VAL = { "二": 2, "百": 100, "五": 5 }, numericOf = (c) => VAL[c] ?? null;
const run = (rows, g, extra = {}) => englishOfClause(rows, { glosser: G(g), numericOf, forms: FORMS, params: PARAMS, subtypeOrder: SUBTYPES, ...extra });

test("a counted noun: the numeral run is one number, written as the giver's word up to ten and as digits above, and the noun is plural unless the number is one", () => {
  const two = [row(1, "二", "NUM", 2, "nummod"), row(2, "馬", "NOUN", 3, "nsubj", "kartṛ"), row(3, "走", "VERB", 0, "root")];
  const g = { "二|NUM": cand("two"), "馬|NOUN": cand("horse"), "走|VERB": cand("run") };
  assert.equal(run(two, g).text, "Two horses run.");
  const big = [row(1, "二", "NUM", 4, "nummod"), row(2, "百", "NUM", 4, "nummod"), row(3, "五", "NUM", 2, "conj"), row(4, "馬", "NOUN", 5, "nsubj", "kartṛ"), row(5, "走", "VERB", 0, "root")];
  const r = run(big, g); assert.equal(r.text, "205 horses run.", "above ten: digits, whatever the character parser drew among the numerals"); assert.equal(r.ledger.find((l) => l.kind === "numeral").value, 205);
  assert.equal(NUMBER_WORD_MAX, 10);
  const one = [row(1, "壹", "NUM", 2, "nummod"), row(2, "馬", "NOUN", 3, "nsubj", "kartṛ"), row(3, "走", "VERB", 0, "root")];
  assert.equal(englishOfClause(one, { glosser: G({ ...g, "壹|NUM": cand("one") }), numericOf: (c) => (c === "壹" ? 1 : null), forms: FORMS, params: PARAMS, subtypeOrder: SUBTYPES }).text, "One horse run.", "one is singular (the verb's agreement is a later step)");
});

test("a number the rule cannot compose is a gap in the text and the ledger, never a guess", () => {
  const rows = [row(1, "二", "NUM", 2, "nummod"), row(2, "馬", "NOUN", 3, "nsubj", "kartṛ"), row(3, "走", "VERB", 0, "root")];
  const r = englishOfClause(rows, { glosser: G({ "馬|NOUN": cand("horse"), "走|VERB": cand("run") }), numericOf: () => null, forms: FORMS, params: PARAMS, subtypeOrder: SUBTYPES });
  assert.match(r.text, /⟨二: numeral_value_unknown⟩/u); assert.equal(r.ledger.find((l) => l.kind === "numeral_gap").gap, "numeral_value_unknown");   // regex-ok: a test reading printed text, not language
});

const poss = [row(1, "鳥", "NOUN", 3, "nmod", "sambandha"), row(2, "氏", "SCONJ", 1, "case", "vibhakti"), row(3, "飛", "NOUN", 0, "root")];
const pg = { "鳥|NOUN": cand("bird"), "氏|SCONJ": cand("'s"), "飛|NOUN": cand("flight") };
const LEARNED = { schema: "KarakaMarkers@1", table: "zh", case: { "氏": ["sambandha"] }, mark: {}, evidence: { "氏": { gloss: "'s", deprel: "case", upos: "SCONJ", n: 4, possessive: true } } };

test("the possessive: a marker the treebank's own glosses read as 's is retyped nmod:poss and the measured order puts the possessor first (the particle after it); without that evidence nothing is retyped", () => {
  setPriorSource({ read: (n) => (n === "karaka-markers-zh.json" ? LEARNED : null), list: () => [] });
  const r = run(poss, pg); assert.equal(r.text, "Bird's flight."); const l = r.ledger.find((x) => x.kind === "possessive"); assert.equal(l.marker, "氏"); assert.equal(l.evidence, 4);
  assert.ok(r.ledger.some((x) => x.kind === "marker_class" && x.to === "PART"), "the particle class comes from the English form table, not from the source");
  assert.equal(run(poss, pg, { subtypeOrder: null }).ledger.some((x) => x.kind === "possessive_no_order"), true, "with no measured order for the subtype the arc is left as it was and the ledger says so");
  setPriorSource({ read: () => null, list: () => [] });
  const n = run(poss, pg); assert.ok(!n.ledger.some((x) => x.kind === "possessive")); assert.notEqual(n.text, "Bird's flight.", "no learned entry: no retype");
  setPriorSource(null);
});

test("a gloss that is a description is reduced to its head word and lemmatized by the English form table; a NUL names every giver asked", () => {
  const rows = [row(1, "二", "NUM", 2, "nummod"), row(2, "輪", "NOUN", 3, "nsubj", "kartṛ"), row(3, "走", "VERB", 0, "root")];
  const r = run(rows, { "二|NUM": cand("two"), "輪|NOUN": cand("spokes of wheel", "unihan"), "走|VERB": cand("run") }); assert.equal(r.text, "Two spokes run.");
  const e = r.ledger.find((l) => l.kind === "gloss" && l.form === "輪"); assert.equal(e.giver, "unihan"); assert.match(e.how, /head of the gloss/u);   // regex-ok: a test reading a ledger note, not language
  const nul = run([row(1, "糸", "NOUN", 0, "root")], {}); assert.match(nul.text, /⟨糸: no gloss⟩/u);   // regex-ok: as above
  assert.deepEqual(nul.ledger.find((l) => l.kind === "nul").asked.map((a) => a.giver), ["kyoto-gloss", "unihan"]);
});

test("the English form table is the lemmatizer and the class-giver: spokes -> spoke; the possessive clitic is a particle; a word it does not know is itself", () => {
  const f = lemmaFinder(FORMS); assert.equal(f("NOUN", "spokes"), "spoke"); assert.equal(f("NOUN", "spoke"), "spoke"); assert.equal(f("NOUN", "unseen"), "unseen");
  assert.equal(closedClassOf(FORMS, "'s"), "PART"); assert.equal(closedClassOf(FORMS, "nothing"), null); assert.equal(subtypeName("nmod:poss"), "nmod_poss"); assert.equal(subtypeName("nsubj"), "nsubj");
});

// ── Fix 5, the existential: a have/exist predicate with no subject is "there is ..." (UD's expl on "be"; the English frame is measured in english-existential.json)
const AG = (number) => ({ upos: "VERB", feats: `Mood=Ind|Number=${number}|Person=3|Tense=Pres|VerbForm=Fin`, n: 10, of: 12 });
const EXIST = { schema: "EnglishExistential@1", frame: { with_nominal_subject: 351 }, agreement: { Sing: AG("Sing"), Plur: AG("Plur"), default: AG("Sing") }, negation: { written_as: "det_no" },
  order: { "nsubj_expl|NOUN": B(0, -1, 1), nsubj_expl: B(0, -1, 1), "expl_there|PRON": B(1, -1, 1), expl_there: B(1, -1, 1) } };
const ex = (rows, g, extra = {}) => run(rows, g, { existential: EXIST, ...extra });
const hold = [row(1, "存", "VERB", 0, "root"), row(2, "馬", "NOUN", 1, "obj", "karman")];

test("a have-sense predicate with no subject is existential: 'be' with the expletive 'there', the thing that exists its subject, after the verb; the sense is read from the gloss, never from a character", () => {
  assert.deepEqual(EXISTENTIAL_SENSES, ["have", "exist"]);
  const r = ex(hold, { "存|VERB": cand("have"), "馬|NOUN": cand("horse") }); assert.equal(r.text, "There is horse.");
  const l = r.ledger.find((x) => x.kind === "existential"); assert.equal(l.pivot, "馬"); assert.equal(l.negated, false); assert.equal(l.agreement.of, 12); assert.equal(l.number, "unmarked");
  assert.equal(ex(hold, { "存|VERB": cand("exist"), "馬|NOUN": cand("horse") }).text, "There is horse.", "exist is the other declared sense");
  assert.equal(ex(hold, { "存|VERB": cand("run"), "馬|NOUN": cand("horse") }).ledger.some((x) => x.kind === "existential" || x.kind === "existential_not_applied"), false, "any other sense is left alone, silently");
});

test("'be' agrees with the number of the thing that exists (the counted noun is plural, so 'are')", () => {
  const rows = [row(1, "存", "VERB", 0, "root"), row(2, "二", "NUM", 3, "nummod"), row(3, "馬", "NOUN", 1, "obj", "karman")];
  assert.equal(ex(rows, { "存|VERB": cand("have"), "二|NUM": cand("two"), "馬|NOUN": cand("horse") }).text, "There are two horses.");
});

test("a negated sense (the gloss lexicon's not-X) is written with the determiner 'no' on the thing that exists, the way the English treebank mostly writes a negated existential", () => {
  const r = ex(hold, { "存|VERB": cand("not-have"), "馬|NOUN": cand("horse") }); assert.equal(r.text, "There is no horse."); assert.equal(r.ledger.find((x) => x.kind === "existential").negation, "det_no");
  const adv = englishOfClause(hold, { glosser: G({ "存|VERB": cand("not-have"), "馬|NOUN": cand("horse") }), numericOf, forms: FORMS, params: PARAMS, subtypeOrder: SUBTYPES, existential: { ...EXIST, negation: { written_as: "advmod_not" } } });
  assert.ok(adv.record.meaning.nodes.some((n) => n.lemma === "not" && n.upos === "PART"), "the treebank's other way is available when the prior says it is commoner");
});

test("not applied, and the ledger says why: a predicate that has a subject; no prior handed in; no nominal", () => {
  const withSubj = [row(1, "犬", "NOUN", 2, "nsubj", "kartṛ"), row(2, "存", "VERB", 0, "root"), row(3, "馬", "NOUN", 2, "obj", "karman")];
  const a = ex(withSubj, { "犬|NOUN": cand("dog"), "存|VERB": cand("have"), "馬|NOUN": cand("horse") }); assert.ok(!/there/i.test(a.text)); assert.equal(a.ledger.find((x) => x.kind === "existential_not_applied").why, "the predicate has a subject");   // regex-ok: a test reading printed text, not language
  assert.equal(run(hold, { "存|VERB": cand("have"), "馬|NOUN": cand("horse") }).ledger.find((x) => x.kind === "existential_not_applied").why, "no existential prior was handed in");
  assert.equal(ex([row(1, "存", "VERB", 0, "root")], { "存|VERB": cand("have") }).ledger.find((x) => x.kind === "existential_not_applied").why, "no nominal that could be the thing that exists");
});

// ── Fix 4, the third-person pronoun: bound, it is "it"/"they" by the antecedent's number in the form of its place (subject, possessive, other), from english-pronoun3.json
// this file's `row` has no feats argument; a pronoun needs them (Person=3|PronType=Prs), so this section has its own
const prow = (id, form, upos, head, deprel, feats = "_", panini = "aniścita") => ({ id, form, lemma: form, upos, head, deprel, panini, feats });
const P3 = "Person=3|PronType=Prs", PERS = (c, extra) => ({ lemma: c, feats: extra });
const PRON3 = { schema: "EnglishPronoun3@1", declared: { singular: "Neut|Sing", plural: "|Plur" }, default: { number: "Sing" }, contexts: {
  "Neut|Sing": { subject: PERS("it", "Case=Nom|Gender=Neut|Number=Sing|Person=3|PronType=Prs"), oblique: PERS("it", "Case=Acc|Gender=Neut|Number=Sing|Person=3|PronType=Prs"), possessive: PERS("its", "Case=Gen|Gender=Neut|Number=Sing|Person=3|Poss=Yes|PronType=Prs") },
  "|Plur": { subject: PERS("they", "Case=Nom|Number=Plur|Person=3|PronType=Prs"), oblique: PERS("they", "Case=Acc|Number=Plur|Person=3|PronType=Prs"), possessive: PERS("their", "Case=Gen|Number=Plur|Person=3|Poss=Yes|PronType=Prs") } } };
const FORMS3 = new Map([...FORMS, ["PRON|it|Case=Nom|Gender=Neut|Number=Sing|Person=3|PronType=Prs", "it"], ["PRON|it|Case=Acc|Gender=Neut|Number=Sing|Person=3|PronType=Prs", "it"], ["PRON|its|Case=Gen|Gender=Neut|Number=Sing|Person=3|Poss=Yes|PronType=Prs", "its"],
  ["PRON|they|Case=Nom|Number=Plur|Person=3|PronType=Prs", "they"], ["PRON|they|Case=Acc|Number=Plur|Person=3|PronType=Prs", "them"], ["PRON|their|Case=Gen|Number=Plur|Person=3|Poss=Yes|PronType=Prs", "their"], ["VERB|see|", "see"], ["VERB|stand|", "stand"]]);
const GP = G({ "君|NOUN": cand("lord"), "臣|NOUN": cand("vassal"), "馬|NOUN": cand("horse"), "二|NUM": cand("two"), "立|VERB": cand("stand"), "走|VERB": cand("run"), "見|VERB": cand("see"), "彼|PRON": cand("[3PRON]", "kyoto-gloss", { label: true }) });
const texts = (units, extra = {}) => englishOfClauses(units, { glosser: GP, numericOf, forms: FORMS3, params: { ...PARAMS, obj: B(0) }, subtypeOrder: SUBTYPES, pronoun3: PRON3, ...extra });
const U = (rows, sid = "s", text = "") => ({ sid, doc: "d", rows, text });
const stand = (id0 = 1) => [prow(id0, "君", "NOUN", id0 + 1, "nsubj", "_", "kartṛ"), prow(id0 + 1, "立", "VERB", 0, "root")];

test("a pronoun bound to a noun is the English pronoun of its place: the subject form, the possessive form (the possessor first), the object form", () => {
  const subj = texts([U(stand()), U([prow(1, "彼", "PRON", 2, "nsubj", P3, "kartṛ"), prow(2, "走", "VERB", 0, "root")])]);
  assert.equal(subj.results[1].text, "It run."); const b = subj.results[1].ledger.find((l) => l.kind === "binding"); assert.equal(b.status, "bound"); assert.equal(b.realized, true); assert.equal(b.wrote, "it"); assert.equal(b.event.cell, "CON·Figure"); assert.equal(b.event.mark, "+⋈");
  const poss = texts([U(stand()), U([prow(1, "彼", "PRON", 2, "det", P3), prow(2, "馬", "NOUN", 3, "nsubj"), prow(3, "走", "VERB", 0, "root")])]);
  assert.equal(poss.results[1].text, "Its horse run.", "the possessor comes first because the arc is retyped nmod_poss");
  const obj = texts([U([prow(1, "臣", "NOUN", 2, "nsubj"), prow(2, "立", "VERB", 0, "root")]), U([prow(1, "君", "NOUN", 2, "nsubj"), prow(2, "見", "VERB", 0, "root"), prow(3, "彼", "PRON", 2, "obj", P3)])]);
  assert.equal(obj.results[1].text, "Lord see it.", "the subject of the same verb is not the antecedent: the object it is the vassal of the clause before");
  assert.equal(obj.results[1].ledger.find((l) => l.kind === "binding").antecedents[0].form, "臣");
});

test("a counted antecedent makes the pronoun plural (they, their); an unmarked one takes the English default", () => {
  const many = [prow(1, "二", "NUM", 2, "nummod"), prow(2, "馬", "NOUN", 3, "nsubj"), prow(3, "立", "VERB", 0, "root")];
  assert.equal(texts([U(many), U([prow(1, "彼", "PRON", 2, "nsubj", P3), prow(2, "走", "VERB", 0, "root")])]).results[1].text, "They run.");
  assert.equal(texts([U(many), U([prow(1, "彼", "PRON", 2, "det", P3), prow(2, "馬", "NOUN", 3, "nsubj"), prow(3, "走", "VERB", 0, "root")])]).results[1].text, "Their horse run.");
  assert.equal(texts([U(stand()), U([prow(1, "彼", "PRON", 2, "nsubj", P3), prow(2, "走", "VERB", 0, "root")])], { pronoun3: { ...PRON3, default: { number: "Plur" } } }).results[1].text, "They run.", "the default number is the prior's");
});

test("unbound, contested between numbers, or an expletive: the pronoun keeps its label and the ledger names why; nothing is guessed", () => {
  const lone = texts([U([prow(1, "彼", "PRON", 2, "nsubj", P3), prow(2, "走", "VERB", 0, "root")])]);
  assert.equal(lone.results[0].text, "[3PRON] run."); const l = lone.results[0].ledger.find((x) => x.kind === "binding"); assert.equal(l.status, "unbound"); assert.equal(l.realized, false);
  const mixed = texts([U([prow(1, "二", "NUM", 2, "nummod"), prow(2, "馬", "NOUN", 4, "nsubj"), prow(3, "臣", "NOUN", 4, "obj"), prow(4, "立", "VERB", 0, "root")]), U([prow(1, "彼", "PRON", 2, "nsubj", P3), prow(2, "走", "VERB", 0, "root")])]);
  assert.equal(mixed.results[1].text, "[3PRON] run."); assert.equal(mixed.results[1].ledger.find((x) => x.kind === "binding").status, "contested"); assert.equal(mixed.results[1].ledger.find((x) => x.kind === "binding").antecedents.length, 2);
  assert.equal(mixed.summary.contested, 1);
  const none = texts([U(stand()), U([prow(1, "彼", "PRON", 2, "expl", P3), prow(2, "走", "VERB", 0, "root")])]).results[1]; assert.equal(none.ledger.find((x) => x.kind === "binding").status, "not_referring");
  const noPrior = texts([U(stand()), U([prow(1, "彼", "PRON", 2, "nsubj", P3), prow(2, "走", "VERB", 0, "root")])], { pronoun3: { ...PRON3, contexts: {} } }).results[1]; assert.equal(noPrior.ledger.find((x) => x.kind === "binding").gap, "no_pronoun_form");
});

test("a bound pronoun whose antecedent is a named person gets no English pronoun (it would be wrong, he/she/they needs a gender the source lacks): the label stays and the gap says why", () => {
  const named = [prow(1, "君", "PROPN", 2, "nsubj", "NameType=Sur"), prow(2, "立", "VERB", 0, "root")];
  const r = texts([U(named), U([prow(1, "彼", "PRON", 2, "nsubj", P3), prow(2, "走", "VERB", 0, "root")])]).results[1];
  assert.equal(r.text, "[3PRON] run."); const b = r.ledger.find((x) => x.kind === "binding"); assert.equal(b.status, "bound"); assert.equal(b.gap, "person_antecedent"); assert.equal(b.realized, false);
});
