// numerals-lzh.mjs — A RUN OF NUMERAL CHARACTERS AS ONE NUMBER (brief of 2026-11-25, Fix 3).
//
//   composeNumeral([2, 100, 5]) -> { value: 205 }          composeNumeral([5, 10000, 2, 1000]) -> { value: 52000 }          composeNumeral([2, 3]) -> { gap: "adjacent_digits", ... }
//
// The value of each CHARACTER is not here: it comes from Unihan (kPrimaryNumeric, else kOtherNumeric) through gloss-givers.mjs `numericOf`. What is declared here is the RULE, the standard Chinese
// numeral system: a digit (0-9) times a place (10, 100, 1000), the products summed; a place with no digit before it is times one; 10000 multiplies everything gathered before it in its section; a
// value that is itself a composite (20, 30: Unihan gives it to one character) is added as it stands; a zero is a placeholder. The rule is DECLARED, not measured on held-out text (that is the
// test in eval/translate-lzh-en); anything it cannot compose is a typed gap, never a guess: two digits side by side, a place out of order, a character Unihan has no value for.
const PLACES = new Set([10, 100, 1000]);

export const RULE = "the standard Chinese numeral system (digit x place, summed; 10000 multiplies its section); DECLARED";

export function composeNumeral(values) {
  if (!Array.isArray(values) || !values.length) return { gap: "empty", detail: "no numeral to compose" };
  for (const v of values) if (!Number.isInteger(v) || v < 0) return { gap: "not_a_numeral_value", detail: `value ${JSON.stringify(v)}` };
  let total = 0, section = 0, pending = null, lastPlace = Infinity, sawPlace = false;
  for (const v of values) {
    if (v < 10) { if (pending !== null && pending !== 0) return { gap: "adjacent_digits", detail: `${pending} then ${v} with no place between` }; pending = v; }
    else if (PLACES.has(v)) { if (v >= lastPlace) return { gap: "place_out_of_order", detail: `${v} after ${lastPlace}` }; section += (pending ?? 1) * v; pending = null; lastPlace = v; sawPlace = true; }
    else if (v === 10000) { section += pending ?? 0; total += (section || 1) * 10000; section = 0; pending = null; lastPlace = Infinity; sawPlace = true; }
    else { if (pending !== null && pending !== 0) return { gap: "adjacent_digits", detail: `${pending} then composite ${v}` }; section += v; pending = null; lastPlace = 10; sawPlace = true; }   // a composite such as 20 or 30
  }
  total += section + (pending ?? 0);
  if (!sawPlace && values.length > 1) return { gap: "digit_sequence_ambiguous", detail: "digits with no place: positional, a count or two numbers; not composed" };
  return { value: total, rule: RULE };
}

/** the characters of one numeral run to their Unihan values, then composed; a character Unihan holds no value for is a gap that names it */
export function numeralOfChars(chars, numericOf) {
  const values = [];
  for (const c of chars) { const v = numericOf(c); if (v == null) return { gap: "numeral_value_unknown", detail: `Unihan holds no numeric value for ${c}`, char: c }; values.push(v); }
  return composeNumeral(values);
}

/** numeralRunner(rows) -> (noun) => the NUM rows that count that noun, in surface order. Each numeral that modifies the noun (nummod) is extended to the whole RUN of adjacent numeral characters it sits in,
 *  whatever relations the character-level parser drew among them (it may hang the second character of a two-character numeral on the first by conj; the gold treebank writes the pair as one token). */
export function numeralRunner(rows) {
  const base = (d) => String(d ?? "").split(":")[0], byId = new Map(rows.map((r) => [r.id, r])), kids = new Map();
  for (const r of rows) (kids.get(r.head) ?? kids.set(r.head, []).get(r.head)).push(r);
  const kidsOf = (id) => (kids.get(id) ?? []).filter((k) => k.upos !== "PUNCT" && base(k.deprel) !== "punct").sort((a, b) => a.id - b.id);
  return (noun) => {
    const run = new Map(), addRun = (k) => { let i = k.id; while (byId.get(i - 1)?.upos === "NUM") i--; for (; byId.get(i)?.upos === "NUM"; i++) run.set(i, byId.get(i)); };
    const walk = (id) => { for (const k of kidsOf(id)) if (base(k.deprel) === "nummod") { if (k.upos === "NUM") addRun(k); walk(k.id); } };
    walk(noun.id); return [...run.values()].sort((a, b) => a.id - b.id);
  };
}
