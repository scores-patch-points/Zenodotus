// gloss-givers.mjs — ENGLISH GLOSSES FOR A CLASSICAL CHINESE WORD, from a CHAIN OF NAMED GIVERS asked in a declared order (brief of 2026-11-25, Fix 1).
//
//   glossOf(form, upos, { lang: "lzh" }) -> { form, upos, candidates: [{ gloss, sense, giver, rank, ... }], asked: [{ giver, outcome, ... }], nul: boolean }
//
// The givers, in the order they are asked (each is a prior with provenance, built by native/scripts/build-gloss-givers.mjs; none is typed here):
//   1. kyoto-gloss  the Kyoto treebank's own Gloss=, by (form, part of speech) then by form, counted over its TRAIN split only
//   2. unihan       Unihan kDefinition, split on ";" and "," into senses; a simplified form finds its traditional one through Unihan's own variant table
//   3. cc-cedict    CC-CEDICT by traditional headword (a simplified form through the dictionary's own simplified column), each line's definitions
//   4. wiktionary   English Wiktionary through organs/wikt-slim.js, Chinese entries only (the slim pack of 2026-10-01 has none: asked, and says so)
//   5. shuowen      optional, later (Xu Shen, read through the same codec): reported as "not built", never skipped silently
//
// THE LAWS THIS FILE KEEPS: a gloss always carries the giver that gave it; a word nothing answers is a NUL that names every giver asked and what each said; several senses
// are all carried (the sense is chosen elsewhere, from the frame, and a tie stays contested); a language no giver serves is a typed gap, never Chinese by default.
import fs from "node:fs";
import { priorsHome } from "../../the-fold/prior-source.mjs";

export const GIVER_ORDER = Object.freeze(["kyoto-gloss", "unihan", "cc-cedict", "wiktionary", "shuowen"]);
export const SERVED = Object.freeze(["lzh"]);
const WIKT_LANGS = ["lzh", "och", "zh", "cmn"];
const FILES = { "kyoto-gloss": "gloss-kyoto-lzh.json", unihan: "gloss-unihan.json", "cc-cedict": "gloss-cedict.json" };
// Unihan's definitions run senses together with ";" and ","; CC-CEDICT marks its own cross-references, which are notes about other entries and not senses
const CEDICT_NOTES = Object.freeze(["used in ", "variant of ", "old variant of ", "see ", "also written ", "abbr. for ", "surname ", "CL:"]);

const readPrior = (dir, file) => { try { return JSON.parse(fs.readFileSync(`${dir}/${file}`, "utf8")); } catch { return null; } };

/** openGlossGivers({ dir, wiktionary }) -> { glossOf, numericOf, traditionalsOf, manifest, status }
 *  dir         the folder holding gloss-*.json (default: the priors home, i.e. janus/priors)
 *  wiktionary  an opened slim pack ({ entries(lang, word) }) or null; null is reported as "unavailable", an empty answer as "none" */
export function openGlossGivers({ dir = priorsHome()?.dir, wiktionary = null } = {}) {
  const G = {}, status = {};
  for (const [id, file] of Object.entries(FILES)) { G[id] = dir ? readPrior(dir, file) : null; status[id] = G[id] ? "loaded" : `missing ${file}${dir ? ` in ${dir}` : " (no priors home)"}`; }
  const manifest = dir ? readPrior(dir, "gloss-givers-manifest.json") : null;
  const U = G.unihan, C = G["cc-cedict"], K = G["kyoto-gloss"];
  const tradsOf = (ch) => [ch, ...((U?.traditional?.[ch] ?? []).filter((t) => t !== ch))];   // the character itself first, then Unihan's traditional variants of it

  /** the senses of one Unihan definition: split on ";" and "," */
  const senses = (d) => String(d).split(";").flatMap((x) => x.split(",")).map((s) => s.trim()).filter(Boolean);

  function glossOf(form, upos = null, { lang = "lzh" } = {}) {
    if (!SERVED.includes(lang)) return { form, upos, candidates: [], asked: [], nul: true, gap: "language_not_served", detail: `no gloss giver serves "${lang}" (served: ${SERVED.join(", ")})` };
    const candidates = [], asked = []; let rank = 0;
    const add = (c) => candidates.push({ ...c, rank: rank++ });
    // 1. the Kyoto treebank
    if (!K) asked.push({ giver: "kyoto-gloss", outcome: "unavailable", detail: status["kyoto-gloss"] });
    else {
      const byPos = upos ? K.byFormPos?.[`${form}|${upos}`] : null, byForm = K.byForm?.[form] ?? null, list = byPos ?? byForm, by = byPos ? `form and part of speech ${upos}` : "form (another part of speech)";
      if (list?.length) { list.forEach(([g, n], i) => add({ gloss: g, sense: i, giver: "kyoto-gloss", count: n, by, label: g.startsWith("[") })); asked.push({ giver: "kyoto-gloss", outcome: "answered", senses: list.length }); }
      else asked.push({ giver: "kyoto-gloss", outcome: "none" });
    }
    // 2. Unihan kDefinition (the character itself, else a traditional variant of it)
    if (!U) asked.push({ giver: "unihan", outcome: "unavailable", detail: status.unihan });
    else {
      const hit = tradsOf(form).find((c) => U.definition?.[c]);
      if (hit) { const ss = senses(U.definition[hit]); ss.forEach((s, i) => add({ gloss: s, sense: i, giver: "unihan", codepoint: `U+${hit.codePointAt(0).toString(16).toUpperCase()}`, ...(hit !== form ? { via: `traditional variant ${hit}` } : {}) })); asked.push({ giver: "unihan", outcome: "answered", senses: ss.length }); }
      else asked.push({ giver: "unihan", outcome: "none" });
    }
    // 3. CC-CEDICT
    if (!C) asked.push({ giver: "cc-cedict", outcome: "unavailable", detail: status["cc-cedict"] });
    else {
      const heads = [...new Set([form, ...(C.simplifiedToTraditional?.[form] ?? []), ...tradsOf(form)])].filter((h) => C.byTraditional?.[h]);
      const lines = heads.flatMap((h) => C.byTraditional[h].map((l) => ({ h, ...l }))), defs = [];
      for (const l of lines) for (const d of l.d) if (!CEDICT_NOTES.some((n) => d.startsWith(n))) defs.push({ d, p: l.p, h: l.h });
      if (defs.length) { defs.forEach((x, i) => add({ gloss: x.d, sense: i, giver: "cc-cedict", pinyin: x.p, ...(x.h !== form ? { via: `headword ${x.h}` } : {}) })); asked.push({ giver: "cc-cedict", outcome: "answered", senses: defs.length }); }
      else asked.push({ giver: "cc-cedict", outcome: "none" });
    }
    // 4. English Wiktionary, Chinese entries only
    if (!wiktionary) asked.push({ giver: "wiktionary", outcome: "unavailable", detail: "no Wiktionary pack was handed in" });
    else {
      const got = [];
      for (const lang2 of WIKT_LANGS) { let es = []; try { es = wiktionary.entries(lang2, form) ?? []; } catch { es = []; } for (const e of es) if (!e.redirect) for (const s of e.s ?? []) for (const g of s.g ?? []) got.push({ g, lang2 }); }
      if (got.length) { got.forEach((x, i) => add({ gloss: x.g, sense: i, giver: "wiktionary", language: x.lang2 })); asked.push({ giver: "wiktionary", outcome: "answered", senses: got.length }); }
      else asked.push({ giver: "wiktionary", outcome: "none", detail: `no ${WIKT_LANGS.join("/")} entry` });
    }
    // 5. the Shuowen: optional, later
    asked.push({ giver: "shuowen", outcome: "not_built", detail: "optional, later (the brief): the definition read recursively through the same codec" });
    return { form, upos, candidates, asked, nul: candidates.length === 0 };
  }

  /** numeric value of one character from Unihan: kPrimaryNumeric, else kOtherNumeric; null when Unihan holds none (a typed absence, not a guess) */
  const numericOf = (ch) => { const n = U?.numeric?.[ch]; return n ? (n.primary ?? n.other ?? null) : null; };
  return { glossOf, numericOf, traditionalsOf: tradsOf, manifest, status };
}
