// lzh-pronouns.mjs — BINDING A THIRD-PERSON PRONOUN TO ITS ANTECEDENT IN CLASSICAL CHINESE (brief of 2026-11-25, Fix 4).
//
//   bindPronouns(units, { numericOf, defaultNumber }) -> { bindings: Map("<unit>.<row id>" -> binding), summary }
//   units   the clauses in reading order: { sid, doc, rows } (kāraka rows: id, form, upos, feats, head, deprel); `sid` names the sentence a clause belongs to, `doc` the document it is in
//   binding { status: "bound" | "contested" | "unbound" | "not_referring", scope, antecedents: [{ unit, id, form, role, number, votes }], number, why, rule }
//
// WHAT THE EXISTING MACHINERY CAN AND CANNOT DO HERE. referents-in-order.mjs and pronoun-close.js / pronoun-chase.js bind he/she/it by the pronoun's gender and number class (feats Gender,
// Number), which an English pronoun carries and a Classical Chinese one does not (Person=3 PronType=Prs, nothing else), so they skip these pronouns outright; and their referents are named beings.
// What is KEPT from them, by reference and not by copy: the order of the search (causal, nothing after the pronoun is read; the sentence, then the sentence before it), the exclusion of a
// co-argument of the pronoun's own predicate (pronoun-close.js: disjoint reference), the rule that a decision needs at least K independent voices (pronoun-chase.js K_VOICES = 2, declared there
// as the structural minimum), and "contested, with every candidate carried" when the voices do not agree.
//
// THE VOICES (two, both read off the trees, none typed): RECENT, the nearest candidate before the pronoun; SUBJECT, the latest candidate that is a subject (nsubj). A candidate that has both is
// the antecedent; the only candidate there is, is the antecedent (a single candidate has nothing to disagree with); anything else is CONTESTED and every candidate is carried. No candidate in the
// sentence or the sentence before it: UNBOUND, said so. A pronoun the treebank labels an expletive (`expl`) is NOT_REFERRING: it refers to nothing and is not bound.
// WHAT IS NOT READ: personhood, gender, animacy (a Classical Chinese noun carries none), and a pronoun's reach beyond the previous sentence. NOT MEASURED: whether any binding is right; no gold
// coreference exists for Classical Chinese (CorefUD 1.3 has no such treebank), so the result is the rate at which the rule decides, not an accuracy.
import { K_VOICES } from "./pronoun-chase.js";
import { numeralRunner, numeralOfChars } from "./numerals-lzh.mjs";

export { K_VOICES };
const base = (d) => String(d ?? "").split(":")[0];
const featOf = (feats, k) => String(feats ?? "").split("|").find((x) => x.startsWith(`${k}=`))?.slice(k.length + 1) ?? null;
const NAME_PART = new Set(["flat", "compound", "fixed"]);
const COARG = new Set(["nsubj", "csubj", "obj", "iobj", "obl"]);   // the core argument relations of a predicate (UD): the pronoun's co-arguments are these
/** the treebank's own NameType values that name a PERSON (UD: Sur surname, Giv given name; the others name places, peoples, companies, products). The English pronoun for a person depends on a gender the
 *  source does not carry, so a pronoun whose antecedent is such a name is bound but not given an English form (a typed gap, lzh-english.mjs). DECLARED, with this reason. */
export const PERSON_NAME = new Set(["Sur", "Giv"]);
/** a personal, non-reflexive third-person pronoun, by the reader's own feats (no character is named) */
export const isThirdPerson = (r) => r.upos === "PRON" && featOf(r.feats, "Person") === "3" && featOf(r.feats, "PronType") === "Prs" && featOf(r.feats, "Reflex") !== "Yes";

export function bindPronouns(units, { numericOf = null, defaultNumber = "Sing" } = {}) {
  const sids = []; for (const u of units) if (!sids.length || sids[sids.length - 1].sid !== u.sid) sids.push({ sid: u.sid, doc: u.doc ?? null });
  const prevOf = new Map(sids.map((s, i) => [s.sid, i > 0 && sids[i - 1].doc === s.doc ? sids[i - 1].sid : null]));
  // every nominal mention, in reading order: a NOUN or PROPN that is not a part of a name
  const mentions = [];
  for (const [ui, u] of units.entries()) {
    const runOf = numeralRunner(u.rows);
    for (const r of u.rows) {
      if ((r.upos !== "NOUN" && r.upos !== "PROPN") || NAME_PART.has(base(r.deprel))) continue;
      const run = runOf(r); let number = null;
      if (run.length && numericOf) { const c = numeralOfChars(run.map((x) => x.form), numericOf); if (!c.gap) number = c.value === 1 ? "Sing" : "Plur"; }
      mentions.push({ unit: ui, id: r.id, sid: u.sid, form: r.form, role: base(r.deprel), number, person: PERSON_NAME.has(featOf(r.feats, "NameType")), row: r });
    }
  }
  const subtree = (rows, id) => { const out = new Set([id]); let grew = true; while (grew) { grew = false; for (const r of rows) if (!out.has(r.id) && out.has(r.head)) { out.add(r.id); grew = true; } } return out; };
  let person = 0;
  const bindings = new Map(), counts = { bound: 0, contested: 0, unbound: 0, not_referring: 0 }, scopeCount = { sentence: 0, previous_sentence: 0 }, how = { only_candidate: 0, two_voices: 0 };
  for (const [ui, u] of units.entries()) for (const p of u.rows) {
    if (!isThirdPerson(p)) continue;
    const put = (b) => { bindings.set(`${ui}.${p.id}`, b); counts[b.status]++; return b; };
    if (base(p.deprel) === "expl") { put({ status: "not_referring", antecedents: [], number: null, why: "the treebank labels this pronoun an expletive (expl): it refers to nothing", rule: "UD expl" }); continue; }
    // excluded from being its own antecedent: the pronoun's subtree; for a modifier (a possessor) its host and everything under it; for an argument its co-arguments
    const host = u.rows.find((r) => r.id === p.head), modifier = !COARG.has(base(p.deprel));
    const out = new Set([...subtree(u.rows, p.id)]);
    if (host && modifier) for (const id of subtree(u.rows, host.id)) out.add(id);
    if (host && !modifier) for (const r of u.rows) if (r.head === host.id && COARG.has(base(r.deprel))) for (const id of subtree(u.rows, r.id)) out.add(id);
    const causal = (m) => m.unit < ui || (m.unit === ui && m.id < p.id);
    const eligible = (sid) => mentions.filter((m) => m.sid === sid && causal(m) && !(m.unit === ui && out.has(m.id)));
    let cands = eligible(u.sid), scope = "sentence";
    if (!cands.length && prevOf.get(u.sid)) { cands = eligible(prevOf.get(u.sid)); scope = "previous_sentence"; }
    if (!cands.length) { put({ status: "unbound", antecedents: [], number: null, why: "no candidate nominal in the sentence before the pronoun or in the sentence before that", rule: `K=${K_VOICES}` }); continue; }
    const recent = cands[cands.length - 1], subj = [...cands].reverse().find((m) => m.role === "nsubj") ?? null;
    const carried = cands.map((m) => ({ unit: m.unit, id: m.id, form: m.form, role: m.role, number: m.number, person: m.person, votes: [m === recent ? "RECENT" : null, m === subj ? "SUBJECT" : null].filter(Boolean) }));
    const numbersOf = (list) => [...new Set(list.map((m) => m.number ?? defaultNumber))];
    let status, chosen, why;
    if (cands.length === 1) { status = "bound"; chosen = cands; how.only_candidate++; why = "the only candidate"; }
    else if (recent === subj) { status = "bound"; chosen = [recent]; how.two_voices++; why = `${K_VOICES} voices agree: the nearest candidate is also the latest subject`; }
    else { status = "contested"; chosen = cands; why = `${cands.length} candidates and the voices do not agree (RECENT ${recent.form}, SUBJECT ${subj ? subj.form : "none"})`; }
    scopeCount[scope]++;
    const nums = numbersOf(chosen), number = nums.length === 1 ? nums[0] : null;
    const named = chosen.some((m) => m.person); if (named) person++;
    put({ status, scope, person: named, antecedents: carried, chosen: chosen.map((m) => `${m.unit}.${m.id}`), number, numberFrom: nums.length === 1 ? (chosen.some((m) => m.number) ? "the antecedent (a counted noun)" : "the English default: the source leaves the number unmarked") : null,
      why: nums.length === 1 ? why : `${why}; the candidates differ in number, so no English pronoun is chosen`, rule: `K=${K_VOICES}; causal; ${scope}; co-arguments excluded` });
  }
  const total = counts.bound + counts.contested + counts.unbound + counts.not_referring;
  return { bindings, summary: { pronouns: total, ...counts, scope: scopeCount, how, namedPersonAntecedent: person } };
}
