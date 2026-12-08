// adapters/text/wiktionary-definition.mjs — ONE WORD'S ENTRY FROM THE LOCAL PACK (owner 2026-12-07: the binary Wiktionary downloaded from Zenodotus, never the
// Wiktionary API, as the standard). It answers in the shape the API's /page/definition gave ({ en: [{ partOfSpeech, definitions: [{ definition, of? }] }] }), so
// its callers read it unchanged. Nothing is sent anywhere. The pack names a form-of sense by its target (`of`) and not by the kind of form (spelling, plural,
// short form), so `of` is passed on as it stands and no kind is made up.
import { wiktionaryAsk } from "./wiktionary-pack.js";

const HEADING = Object.freeze({ noun: "Noun", verb: "Verb", adj: "Adjective", adv: "Adverb", pron: "Pronoun", prep: "Preposition", det: "Determiner", conj: "Conjunction",
  intj: "Interjection", phrase: "Phrase", contraction: "Contraction", name: "Proper noun", num: "Numeral", particle: "Particle", article: "Article", character: "Letter" });

/** definitionOf(word) -> { en: [...] } | null when the pack has no English entry. Throws when there is no pack: unreadable is not "no definition". */
export async function definitionOf(word, { ask = wiktionaryAsk } = {}) {
  const r = await ask([word], "en");
  if (r.gap) throw new Error(`no_wiktionary_pack: ${r.gap}`);
  const en = (r.results[word] ?? []).map((e) => ({
    partOfSpeech: HEADING[e.pos] ?? e.pos,
    definitions: e.senses.map((s) => ({ definition: s.gloss ?? (s.of ? `form of ${s.of}` : null), ...(s.of ? { of: s.of } : {}) })).filter((d) => d.definition),
  })).filter((p) => p.definitions.length);
  return en.length ? { en } : null;
}
