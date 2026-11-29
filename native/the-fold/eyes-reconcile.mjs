// the-fold/eyes-reconcile.mjs: SEVERAL READINGS OF ONE PAGE, RECONCILED TOKEN BY TOKEN INTO AGREEMENT AND NAMED DISSENT (the owner, 2026-11-28: read unreliable OCR without losing the first reading; "Check out Alhazen").
// Alhazen makes the eyes (the same pixels seen several ways, each read by an outside OCR engine: Alhazen eval/eyes-ocr.cjs) and does not read text. Reading the texts against each other is khora's, and it is this file.
// The house rule it applies is hard-read.js's: A READING IS ACCEPTED ONLY WHEN TWO DIFFERENT SENSES AGREE. And kernel/undecided.js's: nothing is chosen at read time.
//   base     one reading is the first reading (named by the caller). Its text is never changed, and every slot keeps its token and offsets.
//   aligned  each other eye's tokens are aligned in order to the base's (longest common run of equal tokens; tokens are compared without edge punctuation, typographic apostrophes folded, case kept).
//            Where an eye split or merged tokens it has no one-to-one token there and ABSTAINS at that place: it is not counted as dissent.
//   slot     a base token that at least one aligned eye read differently: an EOUndecided@1 slot whose candidate 0 is the base's reading; every candidate carries WHICH eyes read it.
//   collapse `pluralityRule`: the form read by strictly more eyes than any other, and by at least two, is chosen; otherwise contested. A named rule; another reader may collapse the same slots another way.
// LEVEL: the signal level, like ocr-reread.mjs: tokens of several machine readings of one image are compared for equality. No language is read here and no word list is used.
// THE EYES ARE NOT INDEPENDENT WITNESSES: they are the same pixels and the same engine. Agreement between them is weaker evidence than two instruments, and the body says so (`independent: false`).
// Pure: no I/O, no regex.
import { tokensOf } from "./ocr-reread.mjs"; import { sha16 } from "./pharos-reading.mjs"; import { undecided, collapse } from "../kernel/undecided.js";
export const EYES_SCHEMA = "EyesReconcile@1", EYES_QUESTION = "token-form-across-eyes";
const APOS = new Map([["’", "'"], ["‘", "'"], ["`", "'"]]), fold = (s) => [...s].map((c) => APOS.get(c) ?? c).join("");
// one-to-one pairs [i in a, j in b] from the longest common subsequence, plus equal-length runs between anchors (substitutions); unequal runs are left unpaired (segmentation)
function pairs(a, b) { const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0, ri = 0, rj = 0; const flush = () => { if (i - ri === j - rj) for (let k = 0; k < i - ri; k++) out.push([ri + k, rj + k]); };
  while (i < n && j < m) { if (a[i] === b[j]) { flush(); out.push([i, j]); i++; j++; ri = i; rj = j; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  i = n; j = m; flush(); return out; }
/** reconcileEyes(readings, { base }) -> { schema, base, eyes, initial, tokens: [{ at, initial, readings: [[form, [eyes]]], abstained: [eyes] }], counts } | { gap }
 *  readings: { eyeName: text }. tokens lists ONLY the base tokens some aligned eye read differently; agreed and unwitnessed tokens are counted. */
export function reconcileEyes(readings, { base } = {}) {
  const names = Object.keys(readings ?? {}); if (!base || !names.includes(base)) return { gap: "no_base_eye", why: `name the first reading among ${names.join(", ") || "(no readings)"}` };
  if (names.length < 2) return { gap: "one_eye", why: "one reading has nothing to be reconciled with: a second sense is needed" };
  const text = String(readings[base]), B = tokensOf(text), bk = B.map((t) => fold(t.core)), seen = B.map(() => new Map()), absent = B.map(() => []);
  for (const name of names) { if (name === base) continue; const T = tokensOf(String(readings[name])), tk = T.map((t) => fold(t.core)), got = new Map(pairs(bk, tk));
    for (let i = 0; i < B.length; i++) { if (!got.has(i)) { absent[i].push(name); continue; } const f = tk[got.get(i)]; if (!seen[i].has(f)) seen[i].set(f, []); seen[i].get(f).push(name); } }
  const rows = [], counts = { tokens: B.length, agreed: 0, unwitnessed: 0, dissent: 0 };
  for (let i = 0; i < B.length; i++) { const s = seen[i]; if (!s.size) { counts.unwitnessed++; continue; } if (s.size === 1 && s.has(bk[i])) { counts.agreed++; continue; }
    const own = [bk[i], [base, ...(s.get(bk[i]) ?? [])]], others = [...s].filter(([f]) => f !== bk[i]).sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1));
    rows.push({ at: B[i].at, initial: B[i].token, pre: B[i].pre, post: B[i].post, readings: [own, ...others], abstained: absent[i] }); counts.dissent++; }
  return { schema: EYES_SCHEMA, base, eyes: names, independent: false, initial: { sha16: sha16(text), length: text.length }, tokens: rows, counts };
}
/** slotsOf(reconciled) -> [EOUndecided@1]: candidate 0 is the base's reading; each candidate's features say which eyes read it */
export const slotsOf = (rc) => rc.tokens.map((r) => undecided({ question: EYES_QUESTION, slot: `text:${rc.initial.sha16}@${r.at[0]}-${r.at[1]}`, cursor: r.at[0], at: { at: r.at }, giver: `eyes-reconcile.mjs over eyes ${rc.eyes.join(", ")} (base ${rc.base}; not independent witnesses)`,
  candidates: r.readings.map(([form, eyes], i) => ({ value: r.pre + form + r.post, via: i === 0 ? "first reading (the base eye)" : "another eye", features: { eyes: eyes.length, by: eyes.join("+") } })) }));
/** pluralityRule: the form read by strictly more eyes than any other, and by at least two; else contested */
export const pluralityRule = Object.freeze({ name: "eyes-plurality", giver: "hard-read.js: a reading is accepted only when two senses agree", params: { min: 2 },
  decide(cs) { const top = [...cs].sort((a, b) => b.features.eyes - a.features.eyes); if (top[0].features.eyes >= 2 && (top.length === 1 || top[0].features.eyes > top[1].features.eyes)) return { chosen: top[0].index, reason: "more eyes than any other reading, and at least two" }; return { contested: cs.map((c) => c.index), reason: "no reading has two eyes and a lead" }; } });
export const collapseEyes = (slot, { forWhom, rule = pluralityRule } = {}) => collapse(slot, { forWhom, rule });
/** revisedByPlurality(text, reconciled) -> the base text with each slot the plurality rule CHOOSES replaced (a choice of the base's own reading changes nothing); the base text is `text` itself */
export function revisedByPlurality(text, rc) { let out = "", at = 0; const slots = slotsOf(rc);
  rc.tokens.forEach((r, i) => { const c = collapseEyes(slots[i], { forWhom: { id: "eyes-plurality" } }); if (c.verdict !== "chosen" || c.chosen.index === 0) return; out += text.slice(at, r.at[0]) + c.chosen.value; at = r.at[1]; }); return out + text.slice(at); }
