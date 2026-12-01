// eot-formula.mjs — A PARSED CLAUSE AS ONE NESTED EOT FORMULA, every operator carrying its grain decal (the notation of eot-notation.mjs, FORMULA style).
//
//   =*△(en,
//       −△(<predicate>, +⋈(agent, <noun>×<number>), +⋈(patient, <noun>)),
//       −△(<predicate>, +⋈(patient, +△(<predicate>, +⋈(agent, <noun>)))))
//
// This is the shape the owner gave as the working output (2026-11-25). The grains of the composed operators are THE OWNER'S, declared once in GRAIN below and nowhere else:
//   line      SYN at Pattern   the whole line, composed over its clauses                                (*△)
//   clause    SYN at Ground    a clause's main frame: its predicate with the roles it takes             (−△)
//   embedded  SYN at Figure    a predicate (or a noun with its own qualifiers) that fills a role        (+△)
//   role      CON at Figure    a participant bound to its predicate under a role ("an arrangement read from the material's own words", khora's own row default)   (+⋈)
// The role NAME is khora's own English name for the Pāṇinian label (karaka-total.mjs PANINI_LABELS: kartṛ agent, karman patient, ...); the label itself is the kāraka row's.
// A number on a noun is composed by numerals-lzh.mjs from Unihan's values (`馬×30` style: the noun, ×, the value); what cannot be composed is written ×⟨gap⟩ and listed. Nothing is
// guessed: a word with no role label is "undetermined", a pronoun is written as it stands until it is bound (that is Fix 4), and punctuation and the absorbed markers (case, det, aux,
// cop, mark, cc, clf: the same set eot-rich.js absorbs) are not arguments. DECLARED, not measured: the test of the whole pipeline is the round trip in eval/translate-lzh-en.
import { markOf, FORMULA } from "./eot-notation.mjs";
import { PANINI_LABELS } from "./karaka-total.mjs";
import { ABSORBED } from "../../kernel/eot-rich.js";
import { numeralOfChars, numeralRunner } from "./numerals-lzh.mjs";

export const GRAIN = Object.freeze({ line: ["SYN", "Pattern"], clause: ["SYN", "Ground"], embedded: ["SYN", "Figure"], role: ["CON", "Figure"] });
const base = (d) => String(d ?? "").split(":")[0];

/** formulaOfClauses(clauses, { numericOf, target }) -> { text, pretty, ops, gaps }
 *  clauses   one array of kāraka rows per clause ({ id, form, upos, head, deprel, panini })
 *  numericOf (char) -> number | null, from Unihan (gloss-givers.mjs); without it a numeral is a gap, not a guess
 *  target    the language the formula is realized into, the first argument of the line operator ("en") */
export function formulaOfClauses(clauses, { numericOf = null, target = "en" } = {}) {
  const gaps = [], ops = [];
  const mark = (k) => { const m = markOf(GRAIN[k][0], GRAIN[k][1], FORMULA); ops.push({ kind: k, cell: `${GRAIN[k][0]}·${GRAIN[k][1]}`, mark: m }); return m; };
  const frames = [];
  for (const [ci, rows] of clauses.entries()) {
    const kids = new Map(); for (const r of rows) (kids.get(r.head) ?? kids.set(r.head, []).get(r.head)).push(r);
    const punct = (r) => r.upos === "PUNCT" || base(r.deprel) === "punct";
    const kidsOf = (id) => (kids.get(id) ?? []).filter((k) => !punct(k)).sort((a, b) => a.id - b.id);
    const isPred = (r) => r.upos === "VERB" || r.upos === "AUX";
    const roleOf = (r) => PANINI_LABELS[r.panini] ?? r.panini ?? "undetermined";
    const argsOf = (r) => kidsOf(r.id).filter((k) => !ABSORBED.has(base(k.deprel)) && base(k.deprel) !== "nummod");
    const numeralChars = numeralRunner(rows);   // the numeral characters of a noun: the run of adjacent numeral characters (numerals-lzh.mjs)
    const leaf = (r) => {
      const nums = numeralChars(r); if (!nums.length) return r.form;
      if (!numericOf) { gaps.push({ gap: "no_numeric_giver", clause: ci, at: r.id, detail: "no Unihan numeric values were handed in" }); return `${r.form}×⟨no_numeric_giver⟩`; }
      const c = numeralOfChars(nums.map((n) => n.form), numericOf);
      if (c.gap) { gaps.push({ gap: c.gap, clause: ci, at: r.id, detail: c.detail }); return `${r.form}×⟨${c.gap}⟩`; }
      return `${r.form}×${c.value}`;
    };
    const role = (k) => `${mark("role")}(${roleOf(k)}, ${filler(k)})`;
    const frame = (r, kind) => { const a = argsOf(r).map(role); return `${mark(kind)}(${isPred(r) ? r.form : leaf(r)}${a.length ? ", " + a.join(", ") : ""})`; };
    const filler = (k) => (isPred(k) || argsOf(k).length ? frame(k, "embedded") : leaf(k));
    const roots = rows.filter((r) => r.head === 0 && !punct(r));
    if (!roots.length) { gaps.push({ gap: "no_root", clause: ci, detail: "the clause has no root row" }); continue; }
    for (const root of roots) frames.push(frame(root, "clause"));
  }
  const line = mark("line");
  return { text: `=${line}(${target}, ${frames.join(", ")})`, pretty: `=${line}(${target},\n    ${frames.join(",\n    ")})`, ops, gaps };
}
