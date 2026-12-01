// lzh-pronouns.test.mjs — Fix 4: a third-person pronoun bound to its antecedent across the clauses of a sentence and then the sentence before it, on SYNTHETIC rows (no character of the held-out line).
import { test } from "node:test";
import assert from "node:assert/strict";
import { bindPronouns, isThirdPerson, K_VOICES } from "./lzh-pronouns.mjs";

const P3 = "Person=3|PronType=Prs";
const row = (id, form, upos, head, deprel, feats = "_") => ({ id, form, lemma: form, upos, head, deprel, feats });
const unit = (rows, sid = "s1", doc = "d") => ({ sid, doc, rows });
const numericOf = (c) => ({ "二": 2, "壹": 1 }[c] ?? null);
const only = (r) => [...r.bindings.values()][0];

test("the voices are the repo's own dial (pronoun-chase K_VOICES) and a pronoun is recognized by its feats, never by a character", () => {
  assert.equal(K_VOICES, 2);
  assert.equal(isThirdPerson(row(1, "彼", "PRON", 2, "nsubj", P3)), true);
  assert.equal(isThirdPerson(row(1, "吾", "PRON", 2, "nsubj", "Person=1|PronType=Prs")), false);
  assert.equal(isThirdPerson(row(1, "己", "PRON", 2, "obj", `${P3}|Reflex=Yes`)), false);
  assert.equal(isThirdPerson(row(1, "君", "NOUN", 2, "nsubj", P3)), false, "only a PRON");
});

test("the only candidate is the antecedent; the nearest candidate that is also the latest subject is the antecedent (two voices); otherwise CONTESTED with every candidate carried", () => {
  const u1 = unit([row(1, "君", "NOUN", 2, "nsubj"), row(2, "立", "VERB", 0, "root")]), u2 = unit([row(1, "彼", "PRON", 2, "nsubj", P3), row(2, "走", "VERB", 0, "root")]);
  const one = only(bindPronouns([u1, u2])); assert.equal(one.status, "bound"); assert.equal(one.antecedents.length, 1); assert.match(one.why, /only candidate/u);   // regex-ok: a test reading a reason string
  // two candidates, the nearer one is a subject too: both voices point to it
  const a = unit([row(1, "臣", "NOUN", 2, "obj"), row(2, "見", "VERB", 0, "root"), row(3, "君", "NOUN", 2, "nsubj")]);
  const two = only(bindPronouns([a, u2])); assert.equal(two.status, "bound"); assert.equal(two.antecedents.find((x) => x.votes.length === 2).form, "君"); assert.match(two.why, /voices agree/u);   // regex-ok: as above
  // the nearer candidate is not a subject: RECENT says one, SUBJECT says another
  const c = unit([row(1, "君", "NOUN", 2, "nsubj"), row(2, "見", "VERB", 0, "root"), row(3, "臣", "NOUN", 2, "obj")]);
  const con = only(bindPronouns([c, u2])); assert.equal(con.status, "contested"); assert.deepEqual(con.antecedents.map((x) => x.form), ["君", "臣"]); assert.deepEqual(con.antecedents.map((x) => x.votes), [["SUBJECT"], ["RECENT"]]);
});

test("causal: a noun after the pronoun is not read; a co-argument of the pronoun's own predicate is not its antecedent; the host of a possessor is not either", () => {
  const after = unit([row(1, "彼", "PRON", 2, "nsubj", P3), row(2, "走", "VERB", 0, "root"), row(3, "馬", "NOUN", 2, "obl")]); assert.equal(only(bindPronouns([after])).status, "unbound");
  const coarg = unit([row(1, "君", "NOUN", 2, "nsubj"), row(2, "見", "VERB", 0, "root"), row(3, "彼", "PRON", 2, "obj", P3)]); const b = only(bindPronouns([coarg])); assert.equal(b.status, "unbound", "he saw him: not him"); assert.match(b.why, /no candidate/u);   // regex-ok: as above
  const poss = unit([row(1, "君", "NOUN", 2, "nsubj"), row(2, "見", "VERB", 0, "root"), row(3, "彼", "PRON", 4, "det", P3), row(4, "馬", "NOUN", 2, "obj")]);
  const p = only(bindPronouns([poss])); assert.equal(p.status, "bound"); assert.equal(p.antecedents[0].form, "君", "a possessor in the object may refer to the subject, never to the thing it belongs to");
});

test("the search goes to the sentence before only when the sentence has no candidate, and never across a document boundary", () => {
  const prev = unit([row(1, "君", "NOUN", 2, "nsubj"), row(2, "立", "VERB", 0, "root")], "s1"), next = unit([row(1, "彼", "PRON", 2, "nsubj", P3), row(2, "走", "VERB", 0, "root")], "s2");
  const b = only(bindPronouns([prev, next])); assert.equal(b.status, "bound"); assert.equal(b.scope, "previous_sentence");
  const here = unit([row(1, "馬", "NOUN", 2, "nsubj"), row(2, "立", "VERB", 0, "root")], "s2"), within = only(bindPronouns([prev, here, next])); assert.equal(within.scope, "sentence", "a candidate in the sentence is found first"); assert.equal(within.antecedents[0].form, "馬");
  assert.equal(only(bindPronouns([prev, { ...next, doc: "other" }])).status, "unbound", "another document: nothing carries over");
});

test("an expletive refers to nothing; the number of the antecedent is a counted noun's, else the English default, and candidates that differ in number choose no pronoun", () => {
  const e = unit([row(1, "君", "NOUN", 2, "nsubj"), row(2, "立", "VERB", 0, "root"), row(3, "彼", "PRON", 2, "expl", P3)]); assert.equal(only(bindPronouns([e])).status, "not_referring");
  const many = unit([row(1, "二", "NUM", 2, "nummod"), row(2, "馬", "NOUN", 3, "nsubj"), row(3, "走", "VERB", 0, "root")]), pr = unit([row(1, "彼", "PRON", 2, "nsubj", P3), row(2, "止", "VERB", 0, "root")]);
  const b = only(bindPronouns([many, pr], { numericOf })); assert.equal(b.number, "Plur"); assert.match(b.numberFrom, /counted noun/u);   // regex-ok: as above
  const d = only(bindPronouns([unit([row(1, "馬", "NOUN", 2, "nsubj"), row(2, "走", "VERB", 0, "root")]), pr], { numericOf, defaultNumber: "Sing" })); assert.equal(d.number, "Sing"); assert.match(d.numberFrom, /unmarked/u);   // regex-ok: as above
  const mixed = unit([row(1, "二", "NUM", 2, "nummod"), row(2, "馬", "NOUN", 4, "nsubj"), row(3, "犬", "NOUN", 4, "obj"), row(4, "見", "VERB", 0, "root")]);
  const m = only(bindPronouns([mixed, pr], { numericOf })); assert.equal(m.status, "contested"); assert.equal(m.number, null); assert.match(m.why, /differ in number/u);   // regex-ok: as above
  const r = bindPronouns([many, pr], { numericOf }).summary; assert.equal(r.pronouns, 1); assert.equal(r.bound, 1); assert.equal(r.how.only_candidate, 1);
});

test("a PROPN the treebank types as a surname or given name is a person: the binding says so", () => {
  const named = unit([row(1, "君", "PROPN", 2, "nsubj", "NameType=Sur"), row(2, "立", "VERB", 0, "root")]), pr = unit([row(1, "彼", "PRON", 2, "nsubj", P3), row(2, "走", "VERB", 0, "root")]);
  const b = bindPronouns([named, pr]); assert.equal(only(b).status, "bound"); assert.equal(only(b).person, true); assert.equal(b.summary.namedPersonAntecedent, 1);
  const place = unit([row(1, "君", "PROPN", 2, "nsubj", "NameType=Geo"), row(2, "立", "VERB", 0, "root")]); assert.equal(only(bindPronouns([place, pr])).person, false, "a place name is not a person");
});
