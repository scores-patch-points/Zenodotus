// eot-formula.test.mjs — a parsed clause becomes ONE nested formula whose every operator carries its grain decal (− Ground, + Figure, * Pattern). Synthetic sentences; no character of the held-out line is used.
import { test } from "node:test";
import assert from "node:assert/strict";
import { formulaOfClauses, GRAIN } from "./eot-formula.mjs";
import { parseMark } from "./eot-notation.mjs";

const row = (id, form, upos, head, deprel, panini = "aniścita") => ({ id, form, upos, head, deprel, panini });
const VAL = { "二": 2, "百": 100, "五": 5 }, numericOf = (c) => VAL[c] ?? null;
// 馬食草: a horse eats grass
const eat = [row(1, "馬", "NOUN", 2, "nsubj", "kartṛ"), row(2, "食", "VERB", 0, "root", "kriyā"), row(3, "草", "NOUN", 2, "obj", "karman")];
// 人知水流: a person knows that water flows
const know = [row(1, "人", "NOUN", 2, "nsubj", "kartṛ"), row(2, "知", "VERB", 0, "root", "kriyā"), row(3, "水", "NOUN", 4, "nsubj", "kartṛ"), row(4, "流", "VERB", 2, "ccomp", "karman")];

test("a transitive clause is a Ground frame over Figure role bindings, inside the Pattern line: =*△(en, −△(pred, +⋈(agent, x), +⋈(patient, y)))", () => {
  const f = formulaOfClauses([eat]);
  assert.equal(f.text, "=*△(en, −△(食, +⋈(agent, 馬), +⋈(patient, 草)))");
  assert.deepEqual(f.gaps, []);
});

test("a predicate that fills a role is an embedded Figure frame: the clause inside a clause", () => {
  const f = formulaOfClauses([know]);
  assert.equal(f.text, "=*△(en, −△(知, +⋈(agent, 人), +⋈(patient, +△(流, +⋈(agent, 水)))))");
});

test("a numeral on a noun is composed from Unihan's values and written ×N, flat or nested; what cannot be composed is ×⟨gap⟩ and listed", () => {
  const flat = [row(1, "二", "NUM", 4, "nummod"), row(2, "百", "NUM", 4, "nummod"), row(3, "五", "NUM", 4, "nummod"), row(4, "馬", "NOUN", 5, "nsubj", "kartṛ"), row(5, "食", "VERB", 0, "root", "kriyā")];
  assert.match(formulaOfClauses([flat], { numericOf }).text, /\+⋈\(agent, 馬×205\)/u);   // regex-ok: a test reading a printed formula, not language
  const nested = [row(1, "二", "NUM", 2, "nummod"), row(2, "百", "NUM", 3, "nummod"), row(3, "馬", "NOUN", 4, "nsubj", "kartṛ"), row(4, "食", "VERB", 0, "root", "kriyā")];
  assert.match(formulaOfClauses([nested], { numericOf }).text, /agent, 馬×200\)/u);   // regex-ok: as above
  const bad = [row(1, "糸", "NUM", 2, "nummod"), row(2, "馬", "NOUN", 3, "nsubj", "kartṛ"), row(3, "食", "VERB", 0, "root", "kriyā")];
  const g = formulaOfClauses([bad], { numericOf }); assert.match(g.text, /馬×⟨numeral_value_unknown⟩/u); assert.equal(g.gaps[0].gap, "numeral_value_unknown");   // regex-ok: as above
  assert.equal(formulaOfClauses([flat]).gaps[0].gap, "no_numeric_giver", "without Unihan's values a numeral is a gap, not a guess");
});

test("a numeral the parser split across characters is still one number: the run of adjacent numeral characters, whatever relations were drawn among them", () => {
  // 二百五 馬食: the parser hangs 二 on the noun, 百 on the noun, and 五 on 百 by conj
  const split = [row(1, "二", "NUM", 4, "nummod"), row(2, "百", "NUM", 4, "nummod"), row(3, "五", "NUM", 2, "conj"), row(4, "馬", "NOUN", 5, "nsubj", "kartṛ"), row(5, "食", "VERB", 0, "root", "kriyā")];
  assert.match(formulaOfClauses([split], { numericOf }).text, /agent, 馬\u00d7205\)/u);   // regex-ok: a test reading a printed formula, not language
  // two numerals that are not one run (a noun between them) are not merged
  const apart = [row(1, "二", "NUM", 2, "nummod"), row(2, "馬", "NOUN", 4, "nsubj", "kartṛ"), row(3, "五", "NUM", 4, "nummod"), row(4, "食", "VERB", 0, "root", "kriyā")];
  assert.match(formulaOfClauses([apart], { numericOf }).text, /agent, 馬\u00d72\)/u);   // regex-ok: as above
});

test("punctuation and the absorbed markers are not arguments; a role with no label is undetermined; a generic participant is a participant", () => {
  const rows = [row(1, "馬", "NOUN", 3, "nsubj", "kartṛ"), row(2, "，", "PUNCT", 3, "punct", "virāma"), row(3, "食", "VERB", 0, "root", "kriyā"), row(4, "於", "ADP", 5, "case", "vibhakti"), row(5, "草", "NOUN", 3, "obl"), row(6, "水", "NOUN", 3, "obj", "kāraka")];
  assert.equal(formulaOfClauses([rows]).text, "=*△(en, −△(食, +⋈(agent, 馬), +⋈(undetermined, 草), +⋈(participant, 水)))");
});

test("several clauses are one line: the Pattern operator over them in order; every operator written is a placed cell and carries its decal; the grains are the owner's four", () => {
  const f = formulaOfClauses([eat, know]);
  assert.equal(f.text.split("−△(").length - 1, 2, "two Ground clause frames"); assert.ok(f.text.startsWith("=*△(en, "));
  assert.equal(f.pretty, "=*△(en,\n    " + f.text.slice("=*△(en, ".length, -1).replace(/(?<=\)\)), (?=−)/u, ",\n    ") + ")");   // regex-ok: splitting printed clauses, not language
  for (const o of f.ops) { const p = parseMark(o.mark); assert.ok(p, `${o.kind}: ${o.mark} parses`); assert.equal(`${p.op}·${p.grain}`, o.cell); assert.deepEqual([...GRAIN[o.kind]], [p.op, p.grain]); }
  assert.deepEqual({ ...GRAIN }, { line: ["SYN", "Pattern"], clause: ["SYN", "Ground"], embedded: ["SYN", "Figure"], role: ["CON", "Figure"] });
});

test("a clause with no root is a typed gap, never an invented frame", () => {
  const f = formulaOfClauses([[row(1, "馬", "NOUN", 2, "nsubj", "kartṛ")]]); assert.equal(f.gaps[0].gap, "no_root"); assert.equal(f.text, "=*△(en, )");
});
