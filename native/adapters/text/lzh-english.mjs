// lzh-english.mjs — A CLASSICAL CHINESE CLAUSE AS ENGLISH, through the EOT record: parse rows -> toEot -> the English lemma for every word (the gloss chain) -> a composed number for a counted noun
// (Fix 3) -> a possessive marker retyped so English puts the possessor first (Fix 6) -> realizeRecord with the English grammar (order and forms: janus ud-grammar-eng, from UD_English-EWT).
// Fix 4 (a bound third-person pronoun, lzh-pronouns.mjs) is here as well: "it"/"they" by the antecedent's number, in the form of its place (subject, possessive, other), from english-pronoun3.json; one that is not bound keeps its label. Fix 5 (the existential) is here too: a have/exist predicate with no subject is realized "there is ..." from a prior measured on the English treebank (english-existential.json). Fix 2 (sense from the frame) is a separate step still to land; until they do a label gloss such as [3PRON] stays as the giver wrote it and the FIRST candidate is taken,
// said so in the ledger. Nothing is guessed: a word no giver answers is ⟨form: no gloss⟩ and its ledger entry lists every giver asked; a number the rule cannot compose is a gap.
//
//   englishOfClause(rows, { text, glosser, numericOf, forms, params, subtypeOrder, existential, pronouns, pronoun3, sentId }) -> { text, ledger }
//   englishOfClauses(units, { ...the same, pronoun3 }) binds the pronouns across the clauses first (units: { sid, doc, rows, text }), then realizes each
//   rows        one clause of kāraka rows ({ id, form, lemma, upos, feats, head, deprel, panini })
//   glosser     gloss-givers.mjs openGlossGivers(...): glossOf(form, upos) -> { candidates, asked, nul }
//   forms       the English grammar's form table as a Map ("UPOS|lemma|feats" -> form); params its order table; subtypeOrder english-order-subtypes.json's `order` (the measured order of nmod:poss ...); existential english-existential.json (null: the existential is not realized)
import { toEot } from "../../kernel/eot-rich.js";
import { realizeRecord } from "../../kernel/eot-realize.js";
import { addressOfRelation } from "../../kernel/universal-grammar.js";
import { headOfGloss } from "../../organs/wikt-gloss.js";
import { markerTableFor } from "./karaka-total.mjs";
import { numeralRunner, numeralOfChars } from "./numerals-lzh.mjs";
import { bindPronouns } from "./lzh-pronouns.mjs";
import { markOf, FORMULA } from "./eot-notation.mjs";

/** a relation subtype written so the base-keyed linearizer reads it as a relation of its own: nmod:poss -> nmod_poss (english-order-subtypes.json is keyed the same way) */
export const subtypeName = (deprel) => String(deprel ?? "").split(":").join("_");
/** A number is written as a WORD where the giver has one and the value is at most this, and as DIGITS above it. DECLARED dial with its reason: UD_English-EWT (train split, 4,126 numeral tokens) writes
 *  the small numbers as words (one 351, two 177, three 64, four 36, six 27, five 21, ten 16, nine 11 among its commonest) and every number above ten as digits (1,680 digit tokens of two or more
 *  characters, no spelled-out value above ten among its commonest number words). */
export const NUMBER_WORD_MAX = 10;
const POS_OF_UPOS = { VERB: "verb", AUX: "verb", NOUN: "noun", ADJ: "adj", ADV: "adv", NUM: "num" };   // the part-of-speech names headOfGloss reads (organs/wikt-gloss.js)
const base = (d) => String(d ?? "").split(":")[0];
/** The senses that make a subject-less predicate an EXISTENTIAL (the brief, Fix 5: "its sense is have or exist"), and the gloss giver's way of writing a negated sense: the Kyoto gloss lexicon writes
 *  a negated lexeme "not-X" (4 gloss types, 2,714 tokens in its train split). DECLARED, each with its reason; the sense is read from the chosen gloss, never from a character. */
export const EXISTENTIAL_SENSES = Object.freeze(["have", "exist"]);
export const NEGATED_SENSE_WORD = "not";
const featsOfString = (s) => String(s ?? "").split("|").filter(Boolean).map((kv) => { const i = kv.indexOf("="); return { name: kv.slice(0, i), dim: kv.slice(0, i), layer: null, value: kv.slice(i + 1), form: true }; });
const PLAIN_WORD = /^\p{L}[\p{L}'-]*$/u;   // regex-ok: a gloss that is a single plain word (a format check on the giver's string), not language reading

/** the lemma an English word form belongs to, from the English form table itself ("spokes" with NOUN -> spoke); the word if it is its own lemma or the table does not know it */
export function lemmaFinder(forms) {
  const own = new Set(), inverse = new Map();
  for (const [k, form] of forms) { const [u, l] = k.split("|"); own.add(`${u}|${l}`); if (!inverse.has(`${u}|${form}`)) inverse.set(`${u}|${form}`, l); }
  return (upos, word) => (own.has(`${upos}|${word}`) ? word : inverse.get(`${upos}|${word}`) ?? word);
}
/** the part of speech the English form table gives an English function word ("'s" -> PART), among the closed classes; null when it lists none */
export function closedClassOf(forms, lemma) { for (const u of ["PART", "ADP", "SCONJ", "CCONJ", "DET", "PRON"]) if (forms.has(`${u}|${lemma}|`)) return u; return null; }

export function englishOfClause(rows, { text = "", glosser, numericOf = null, forms, params, subtypeOrder = null, existential = null, pronouns = null, pronoun3 = null, sentId = "c0" }) {
  const ledger = [], lemmaOf = lemmaFinder(forms);
  const rec = toEot({ tokens: rows, sentId, text, lines: [] }, { language: "lzh" });
  const keyOfId = rec.surface.keyOfId, rowOfKey = new Map(rows.map((r) => [keyOfId[r.id], r]));
  const nodeOf = new Map(rec.meaning.nodes.map((n) => [n.key, n]));

  // ── 1. numbers (Fix 3): a counted noun's run of numeral characters is one number; the first numeral node carries it, the others go; the noun is plural unless the number is one
  const runOf = numeralRunner(rows), gone = new Set();
  for (const noun of rows) {
    if (noun.upos === "NUM" || noun.upos === "PUNCT") continue;
    const run = runOf(noun).filter((r) => !gone.has(keyOfId[r.id])); if (!run.length) continue;
    const first = nodeOf.get(keyOfId[run[0].id]), nounNode = nodeOf.get(keyOfId[noun.id]); if (!first || !nounNode) continue;
    const c = numeralOfChars(run.map((r) => r.form), numericOf ?? (() => null)), chars = run.map((r) => r.form).join("");
    for (const r of run.slice(1)) gone.add(keyOfId[r.id]);
    if (c.gap) { first.lemma = `⟨${chars}: ${c.gap}⟩`; ledger.push({ kind: "numeral_gap", chars, gap: c.gap, detail: c.detail }); }
    else {
      const w = c.value >= 1 && c.value <= NUMBER_WORD_MAX ? glosser.glossOf(chars, "NUM").candidates.find((x) => x.giver === "kyoto-gloss" && PLAIN_WORD.test(x.gloss)) : null;
      first.lemma = w ? w.gloss : String(c.value); first.feats = [{ name: "NumType", dim: "NumType", layer: null, value: "Card", form: true }];
      nounNode.feats = [...nounNode.feats.filter((f) => f.name !== "Number"), { name: "Number", dim: "Number", layer: null, value: c.value === 1 ? "Sing" : "Plur", form: true }];
      ledger.push({ kind: "numeral", chars, value: c.value, wrote: first.lemma, as: w ? "word (the giver's, at most " + NUMBER_WORD_MAX + ")" : "digits", rule: c.rule });
    }
    for (const a of rec.meaning.arcs) if (a.to === first.key) { a.from = nounNode.key; a.rel = "nummod"; a.cell = addressOfRelation("nummod")?.cell ?? a.cell; }
    first.__numeral = true;
  }
  rec.meaning.nodes = rec.meaning.nodes.filter((n) => !gone.has(n.key)); rec.meaning.arcs = rec.meaning.arcs.filter((a) => !gone.has(a.to) && !gone.has(a.from));
  rec.meaning.markers = rec.meaning.markers.filter((m) => !gone.has(m.key) && !gone.has(m.attachedTo));

  // ── 2. the English lemma of every other word (Fix 1's chain; the first candidate until Fix 2 chooses the sense by frame)
  const english = (row) => {
    const g = glosser.glossOf(row.form, row.upos);
    if (g.nul) { ledger.push({ kind: "nul", form: row.form, upos: row.upos, asked: g.asked }); return { lemma: `⟨${row.form}: no gloss⟩` }; }
    const c = g.candidates[0]; let word = c.gloss, how = "as the giver wrote it";
    if (c.label) how = "label, kept until bound";
    else if (c.giver === "kyoto-gloss") { word = c.gloss.split("-").join(" "); how = "the treebank's gloss, its hyphens spaced"; }
    else if (!PLAIN_WORD.test(c.gloss)) { const h = POS_OF_UPOS[row.upos] ? headOfGloss(c.gloss, POS_OF_UPOS[row.upos]) : null; if (h) { word = h; how = `head of the gloss "${c.gloss}"`; } }
    const lemma = POS_OF_UPOS[row.upos] ? lemmaOf(row.upos === "AUX" ? "VERB" : row.upos, word) : word;
    ledger.push({ kind: "gloss", form: row.form, giver: c.giver, gloss: c.gloss, took: lemma, how, candidates: g.candidates.length, chosenBy: "first candidate (sense choice is Fix 2)" });
    return { lemma, word };
  };
  const senseOf = new Map();
  for (const n of rec.meaning.nodes) if (!n.__numeral) { const row = rowOfKey.get(n.key); if (row) { const e = english(row); n.lemma = e.lemma; if (e.word) senseOf.set(n.key, e.word); } }
  for (const m of rec.meaning.markers) { const row = rowOfKey.get(m.key); if (!row) continue; m.lemma = english(row).lemma; const u = closedClassOf(forms, m.lemma); if (u && u !== m.upos) { ledger.push({ kind: "marker_class", form: row.form, from: m.upos, to: u, why: `the English form table lists "${m.lemma}" as ${u}` }); m.upos = u; } }

  // ── 2b. a third-person pronoun (Fix 4): bound, it is the English pronoun of the antecedent's number in the form of its place; unbound or contested between numbers it keeps its label, and the ledger says why
  const placeOf = (row) => (["nsubj", "csubj"].includes(base(row.deprel)) ? "subject" : ["det", "nmod"].includes(base(row.deprel)) ? "possessive" : "oblique");
  for (const row of rows) {
    const b = pronouns?.get(row.id); if (!b) continue;
    const key = keyOfId[row.id], ent = nodeOf.get(key) ?? rec.meaning.markers.find((m) => m.key === key); if (!ent) continue;
    const entry = { kind: "binding", at: row.id, form: row.form, event: { cell: "CON·Figure", mark: markOf("CON", "Figure", FORMULA) }, status: b.status, scope: b.scope ?? null, antecedents: b.antecedents, why: b.why, rule: b.rule };
    if (b.number == null) { ledger.push({ ...entry, realized: false }); continue; }
    if (b.person) { ledger.push({ ...entry, realized: false, gap: "person_antecedent", detail: "the antecedent is a named person (the treebank's NameType Sur/Giv): he, she or they depends on a gender the source does not carry, so no English pronoun is chosen" }); continue; }
    const cls = b.number === "Sing" ? pronoun3?.declared?.singular : pronoun3?.declared?.plural, place = placeOf(row), form = pronoun3?.contexts?.[cls]?.[place];
    if (!form) { ledger.push({ ...entry, realized: false, gap: "no_pronoun_form", detail: `the English pronoun prior has no ${b.number} form for the ${place} place` }); continue; }
    ent.lemma = form.lemma; ent.upos = "PRON"; ent.feats = featsOfString(form.feats);
    if (place === "possessive") {
      if (!subtypeOrder?.["nmod_poss|PRON"] && !subtypeOrder?.nmod_poss) ledger.push({ kind: "possessive_no_order", detail: "no measured order for nmod:poss was handed in; the pronoun keeps the order of its source relation" });
      else if (rec.meaning.markers.includes(ent)) { ent.rel = subtypeName("nmod:poss"); }
      else { const arc = rec.meaning.arcs.find((a) => a.to === ent.key); if (arc) { arc.rel = subtypeName("nmod:poss"); arc.cell = addressOfRelation("nmod:poss")?.cell ?? arc.cell; } }
    }
    ledger.push({ ...entry, realized: true, wrote: form.lemma, number: b.number, numberFrom: b.numberFrom, place });
  }

  // ── 3. the possessive (Fix 6): a noun whose marker the learned kāraka table reads as the possessive is retyped nmod:poss (written nmod_poss for the linearizer), so English puts it first
  const table = markerTableFor("lzh"), possessive = (form) => table?.learned?.evidence?.[form]?.possessive === true;
  for (const m of rec.meaning.markers) {
    const row = rowOfKey.get(m.key); if (!row || !possessive(row.form)) continue;
    const arc = rec.meaning.arcs.find((a) => a.to === m.attachedTo && base(a.rel) === "nmod");
    if (!arc) { ledger.push({ kind: "possessive_unattached", form: row.form, detail: "a possessive marker on a word that is not an nmod dependent" }); continue; }
    if (!subtypeOrder?.["nmod_poss|NOUN"] && !subtypeOrder?.nmod_poss) { ledger.push({ kind: "possessive_no_order", detail: "no measured order for nmod:poss was handed in" }); continue; }
    arc.rel = subtypeName("nmod:poss"); arc.cell = addressOfRelation("nmod:poss")?.cell ?? arc.cell;
    ledger.push({ kind: "possessive", marker: row.form, evidence: table.learned.evidence[row.form].n, order: `nmod_poss measured before its head ${(subtypeOrder["nmod_poss|NOUN"] ?? subtypeOrder.nmod_poss).before}` });
  }

  // ── 4. the existential (Fix 5): a have/exist predicate with no subject is "there is ..." (UD's expl on "be", with the thing that exists as its nominal subject)
  let extra = 0; const newNode = (lemma, upos, feats) => ({ key: `x${extra++}_${sentId}`, lemma, upos, uposCell: null, feats: featsOfString(feats), markers: [] });
  const cellOf = (rel, fallback) => addressOfRelation(rel)?.cell ?? fallback;
  for (const n of [...rec.meaning.nodes]) {
    const row = rowOfKey.get(n.key), word = senseOf.get(n.key); if (!row || !word || (row.upos !== "VERB" && row.upos !== "AUX")) continue;
    const parts = word.split(" "), negated = parts.length === 2 && parts[0] === NEGATED_SENSE_WORD, sense = parts[parts.length - 1];
    if (!(parts.length === 1 || negated) || !EXISTENTIAL_SENSES.includes(sense)) continue;
    const skip = (why) => ledger.push({ kind: "existential_not_applied", at: row.id, form: row.form, sense: word, why });
    if (rows.some((r) => r.head === row.id && (base(r.deprel) === "nsubj" || base(r.deprel) === "csubj"))) { skip("the predicate has a subject"); continue; }
    if (!existential) { skip("no existential prior was handed in"); continue; }
    const pivots = rec.meaning.arcs.filter((a) => a.from === n.key && base(a.rel) === "obj").map((a) => ({ a, r: rowOfKey.get(a.to) })).filter((x) => x.r).sort((x, y) => x.r.id - y.r.id);
    if (!pivots.length) { skip("no nominal that could be the thing that exists"); continue; }
    const { a: arc, r: pivotRow } = pivots[0], pivotNode = nodeOf.get(arc.to) ?? rec.meaning.nodes.find((x) => x.key === arc.to);
    const number = pivotNode?.feats?.find((f) => f.name === "Number")?.value ?? null, ag = existential.agreement?.[number] ?? existential.agreement?.default;
    if (!ag) { skip("the existential prior has no agreement entry"); continue; }
    n.lemma = "be"; n.upos = ag.upos; n.feats = featsOfString(ag.feats);
    const there = newNode("there", "PRON", "PronType=Dem"); rec.meaning.nodes.push(there); rec.meaning.arcs.push({ from: n.key, to: there.key, rel: "expl_there", cell: cellOf("expl", arc.cell) });
    arc.rel = "nsubj_expl"; arc.cell = cellOf("nsubj", arc.cell);
    if (negated) {
      if (existential.negation?.written_as === "advmod_not") { const no = newNode("not", "PART", "Polarity=Neg"); rec.meaning.nodes.push(no); rec.meaning.arcs.push({ from: n.key, to: no.key, rel: "advmod", cell: cellOf("advmod", arc.cell) }); }
      else { const no = newNode("no", "DET", "PronType=Neg"); rec.meaning.nodes.push(no); rec.meaning.arcs.push({ from: arc.to, to: no.key, rel: "det", cell: cellOf("det", arc.cell) }); }
    }
    ledger.push({ kind: "existential", at: row.id, form: row.form, sense: word, negated, pivot: pivotRow.form, number: number ?? "unmarked", agreement: { feats: ag.feats, n: ag.n, of: ag.of }, negation: negated ? existential.negation?.written_as : null, evidence: { frames: existential.frame?.with_nominal_subject, order: Object.fromEntries(["nsubj_expl", "expl_there"].map((k) => [k, existential.order?.[k]?.before])) },
      rule: "no subject and a have/exist sense (Fix 5); a source that merely omits its possessor reads the same way, so the rule is a reading, not a proof" });
  }

  const realized = realizeRecord(rec, { forms, params: { ...params, ...(subtypeOrder ?? {}), ...(existential?.order ?? {}) }, punct: false });
  return { text: realized, ledger, record: rec };
}

/** englishOfClauses(units, opts) -> { results, summary, bindings }: bind the third-person pronouns across the clauses (the sentence, then the sentence before it), then realize each clause with its bindings */
export function englishOfClauses(units, { numericOf = null, pronoun3 = null, ...rest } = {}) {
  const { bindings, summary } = bindPronouns(units, { numericOf, defaultNumber: pronoun3?.default?.number ?? "Sing" });
  const results = units.map((u, ui) => {
    const mine = new Map(); for (const [k, v] of bindings) { const [a, id] = k.split("."); if (Number(a) === ui) mine.set(Number(id), v); }
    return englishOfClause(u.rows, { ...rest, text: u.text ?? "", numericOf, pronoun3, pronouns: mine, sentId: u.sentId ?? `c${ui}` });
  });
  return { results, summary, bindings };
}
