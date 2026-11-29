// the-fold/fold-assertions.mjs: WHAT THE TEXT SAYS OF A REFERENT, TYPED BY THE KĀRAKAS (2026-11-28; exploratory, not in the canonical fold).
// The owner: "It's about how much changes our understanding of a given referent ... When we say someone is a doctor, but we thought they were a pharmacist, this, in a particular frame, is very surprising. And in
// another frame, is not that surprising." and: "The kārakas should be able to encode this. Type the slots, so 'tired' after 'hungry' is a state changing and 'doctor' after 'pharmacist' is a kind being contradicted."
// adapters/text/karaka-total.mjs gives every row exactly one Pāṇinian relation. The TYPE of what is said of a referent is read off that relation and the class of the word it relates to, never off a word:
//   kind       the referent is the kartṛ of a predication (kriyā) that is a NOUN or PROPN held up by a copula (a sahāyaka child): "Maria is a pharmacist"; or a NOUN stands to it as samānādhikaraṇa (same referent, another
//              description): "Maria, a doctor". What a thing IS. Within one frame a thing has one kind at a grain: a second, different value is a kind CONTRADICTED.
//   state      the referent is the kartṛ of a predication that is an ADJ held up by a copula: "I am hungry". How a thing IS NOW. A different value later is a state CHANGING, not a contradiction.
//   quality    an ADJ stands to the referent's own noun as viśeṣaṇa: "the tired doctor". Said in passing of it.
//   acts / undergoes / receives / source / instrument   the referent is the kartṛ / karman / sampradāna / apādāna / karaṇa of a VERB predication; the value is the verb's lemma.
//   of         the referent's noun stands in sambandha to another noun (a possessor, a part): the value is the other noun's lemma.
// THE FRAME of an assertion is what the same predication says of WHEN, WHERE and WHY it holds: its adhikaraṇa, kāla and hetu participants (their lemmas) and the tense its verb or copula carries. Two kind assertions with
// different frames ("In 2010 she was a pharmacist. Now she is a doctor.") are not one slot: the kind changed across frames. With the same frame they are one slot, and the second moves it.
//   assertionsFromRows(rows, refAt, { stem }) -> [{ ref, type, value, frame, frameKey, s, at }]     refAt: Map token address -> referent id (the fold's)
//   movementOf(assertions)                    -> per referent, in order: each assertion with the bits it moved that referent's slot (kernel/bayes-surprise.js, one holograph per referent) and, for kind and state,
//                                                the verdict: first | same | contradicted (kind, same frame, another value) | changed-across-frames (kind, another frame) | changed (state, another value)
// Nothing is decided about the world: these are the READER's movements. The grain of a kind (doctor and pharmacist are both health workers) needs a kind giver and is NOT here: a typed gap, `grain: "lemma"`.
import { karakaRows } from "../adapters/text/karaka-total.mjs";
import { createHolograph, admit } from "../kernel/bayes-surprise.js";
const feat = (r, k) => { for (const p of String(r?.feats ?? "").split("|")) { const i = p.indexOf("="); if (i > 0 && p.slice(0, i) === k) return p.slice(i + 1); } return null; };
const ROLE = { "kartṛ": "acts", "karman": "undergoes", "sampradāna": "receives", "apādāna": "source", "karaṇa": "instrument" }, FRAME = new Set([]);   /* kāla and hetu are WITHDRAWN from the frame (2026-11-28, a measurement by another session on 40 English texts, consistency only, no gold roles): 58-63% of kāla is the marker "as" (a table bug: "as" is in ENG_MARK and missing from ENG_CASE) and 64% of hetu is "if" (a condition, not a cause); adhikaraṇa (in/at/on) is 86% contested and is withdrawn as well (2026-11-28, later: a second measurement, a masked-subtree probe on 24,319 holes, recovers it from the context only 18% of the time; its operator pairing also failed on a fresh set). Until the table separates its contested markers from the uncontested ones, the frame is the TENSE ALONE. */
export function assertionsFromRows(rows, refAt, { stem = "eng" } = {}) {
  const out = []; let i = 0;   // the kārakas are read one sentence at a time (a row's head is in its own sentence)
  while (i < rows.length) { let j = i; while (j < rows.length && rows[j].s === rows[i].s) j++; const S = karakaRows(rows.slice(i, j), { stem }); i = j; const byId = new Map(S.map((r) => [r.id, r])), kids = (id) => S.filter((r) => r.head === id);
    const frameOf = (pred) => { const ks = kids(pred.id), aux = ks.find((k) => k.panini === "sahāyaka"), tense = feat(pred, "Tense") ?? feat(aux, "Tense") ?? null, parts = ks.filter((k) => FRAME.has(k.panini)).map((k) => `${k.panini}:${k.lemma}`).sort(); const frame = { tense, when_where_why: parts }; return { frame, frameKey: `${tense ?? "-"}|${parts.join(",")}` }; };
    for (const r of S) { if (r.at == null) continue; const ref = refAt.get(r.at), head = byId.get(r.head);
      if (ref && head && head.panini === "kriyā" && r.panini === "kartṛ" && kids(head.id).some((k) => k.deprel === "cop")) { const type = head.upos === "NOUN" || head.upos === "PROPN" ? "kind" : head.upos === "ADJ" ? "state" : null; if (type) { out.push({ ref, type, value: String(head.lemma), ...frameOf(head), s: r.s, at: r.at }); continue; } }
      if (ref && head && (head.upos === "VERB") && ROLE[r.panini]) out.push({ ref, type: ROLE[r.panini], value: String(head.lemma), ...frameOf(head), s: r.s, at: r.at });
      if (r.panini === "samānādhikaraṇa" && r.upos === "NOUN" && head && refAt.get(head.at)) { const pred = byId.get(head.head); out.push({ ref: refAt.get(head.at), type: "kind", value: String(r.lemma), ...(pred ? frameOf(pred) : { frame: { tense: null, when_where_why: [] }, frameKey: "-|" }), s: r.s, at: r.at }); }
      if (r.panini === "viśeṣaṇa" && r.upos === "ADJ" && head && refAt.get(head.at)) out.push({ ref: refAt.get(head.at), type: "quality", value: String(r.lemma), frame: { tense: null, when_where_why: [] }, frameKey: "-|", s: r.s, at: r.at });
      if (ref && r.panini === "sambandha" && head && (head.upos === "NOUN" || head.upos === "PROPN")) out.push({ ref, type: "of", value: String(head.lemma), frame: { tense: null, when_where_why: [] }, frameKey: "-|", s: r.s, at: r.at }); } }
  return out;
}
export function movementOf(assertions, { alpha = 1 } = {}) {
  const per = new Map(), held = new Map(), out = [];
  for (const a of [...assertions].sort((x, y) => x.at - y.at)) { const h = per.get(a.ref) ?? per.set(a.ref, createHolograph({ alpha })).get(a.ref), slot = a.type === "kind" ? `kind@${a.frameKey}` : a.type, m = admit(h, { [slot]: a.value }).perSlot[slot]; let verdict = null;
    if (a.type === "kind" || a.type === "state") { const k = `${a.ref}\\u0000${a.type}`, prev = held.get(k) ?? []; const sameFrame = prev.filter((p) => p.frameKey === a.frameKey);
      verdict = !prev.length ? "first" : prev.some((p) => p.value === a.value && (a.type === "state" || p.frameKey === a.frameKey)) ? "same" : a.type === "state" ? "changed" : sameFrame.length ? "contradicted" : prev.some((p) => p.value === a.value) ? "same" : "changed-across-frames"; held.set(k, [...prev, a]); }
    out.push({ ...a, bits: +m.bayes.toFixed(3), surprisal: +m.surprisal.toFixed(3), ...(verdict ? { verdict } : {}), grain: "lemma" }); }
  return out;
}
/** factsOfReferents(rows, body, { scope, stem }) -> Map ref -> { ref, key, kind, gender: [..], number: [..], assertions: [{ type, value, frameKey }], sameKeys: [..] }
 *  WHAT ONE TEXT HOLDS ABOUT EACH OF ITS REFERENTS, as facts another shift can compare without the text (the audience, 2026-11-28): the referent's key inside its own text (the-fold/pharos-fold.mjs keyOfRef: the id with
 *  its text's scope taken off; a key is NOT an identity), the Gender and Number its own mentions and the pronouns bound to it carry in their rows, every typed assertion (above), and the keys of referents the parse
 *  states are the same thing (an apposition). Read off rows and the fold's body only. */
export function factsOfReferents(rows, body, { scope = body?.scope ?? null, stem = "eng" } = {}) {
  const keyOf = (ref) => (scope && typeof ref === "string" && ref.startsWith(`ref:${scope}:`) ? `ref:${ref.slice(5 + scope.length)}` : ref), rowAt = new Map(rows.filter((r) => r.at != null).map((r) => [r.at, r])), refAt = new Map(), out = new Map();
  const get = (r) => out.get(r.ref) ?? out.set(r.ref, { ref: r.ref, key: keyOf(r.ref), kind: r.kind ?? (String(keyOf(r.ref)).split(":")[1] ?? null), gender: new Set(), number: new Set(), assertions: [], sameKeys: new Set() }).get(r.ref);
  for (const r of body.referents ?? []) { const f = get(r); for (const [a, b] of r.spans ?? []) { refAt.set(a, r.ref); let last = null; for (const x of rows) if (x.at != null && x.at >= a && x.end <= b && (x.upos === "NOUN" || x.upos === "PROPN" || x.upos === "PRON")) last = x; const n = feat(last, "Number"); if (n) f.number.add(n); } }
  for (const x of [...(body.guess ?? []), ...(body.neuter ?? [])]) { refAt.set(x.at[0], x.ref); const f = out.get(x.ref), r = rowAt.get(x.at[0]); if (!f || !r) continue; const g = feat(r, "Gender"), n = feat(r, "Number"); if (g) f.gender.add(g); if (n) f.number.add(n); }
  for (const a of assertionsFromRows(rows, refAt, { stem })) out.get(a.ref)?.assertions.push({ type: a.type, value: a.value, frameKey: a.frameKey });
  for (const [p, q] of body.same ?? []) { out.get(p)?.sameKeys.add(keyOf(q)); out.get(q)?.sameKeys.add(keyOf(p)); }
  for (const f of out.values()) { f.gender = [...f.gender].sort(); f.number = [...f.number].sort(); f.sameKeys = [...f.sameKeys].sort(); }
  return out;
}
