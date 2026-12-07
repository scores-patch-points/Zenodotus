// negation-marks — ONE PLACE where a row comes to say it negates, before anything reads it (upstream: every reader of Polarity=Neg then sees the same).
//   written    the codec's own Polarity=Neg / PronType=Neg
//   PartType   some treebanks write a negating particle as PartType=Neg only: the same statement under another name
//   grown      a word the Declaration taught this language (scripts/udhr-core/grow-negators.mjs), held only for the core it was learned from AND only where
//              a hand reading of that edition confirmed it (unconfirmed ones include "may" for "not"). Marked Grown=Yes,
//              so nothing mistakes it for the codec's own. It may only DENY. MEASURED (2026-12-07, held-out, 12 languages against their own parsers' marks):
//              median precision 1.00, recall 0.52. NOT PROVEN by the bar set for it (Swahili hand readings: 7 of 16 denials, 8 needed; 0 of 91 false);
//              wired in for the "no" side only, on the owner's yes.
import { assertCore } from "./core.mjs";

const IS_NODE = typeof process !== "undefined" && !!process.versions?.node;
const N = IS_NODE ? { fs: (await import("node:fs")).default, path: (await import("node:path")).default } : null;

export const GROWN_METHOD = "share0.2-agree0.5@1";

const has = (r, f) => String(r.feats ?? "").split("|").includes(f);
const add = (r, ...fs) => ({ ...r, feats: [...(r.feats && r.feats !== "_" ? String(r.feats).split("|") : []), ...fs].join("|") });

/** grownFor(code, cacheDir) -> { words: Set, held } — the negators grown for this language against THIS core and examined, or none */
export function grownFor(code, cacheDir) {
  if (!IS_NODE || !cacheDir) return { words: new Set(), held: null };
  try {
    const g = JSON.parse(N.fs.readFileSync(N.path.join(cacheDir, "grown", `${code}.json`), "utf8"));
    if (g.core === assertCore().root && g.method === GROWN_METHOD && Array.isArray(g.words) && g.verified?.ok === true) return { words: new Set(g.words), held: g };
  } catch { /* nothing grown for this language */ }
  return { words: new Set(), held: null };
}

/** a claim's verb is denied by a grown word: on the verb, on its own dependent, or as the determiner of its subject or object (as chat/engine.mjs reads negation) */
export const deniesByGrown = (rows, vid) => {
  if (!vid) return false;
  const grown = (r) => has(r, "Grown=Yes") && r.deprel !== "discourse";
  return rows.some((r) => (r.id === vid || r.head === vid) && (grown(r) || (["nsubj", "nsubj:pass", "obj", "iobj"].includes(r.deprel) && rows.some((d) => d.head === r.id && d.deprel === "det" && grown(d)))));
};

/** marked(rows, grownWords) -> the rows, each negating word saying so */
export const marked = (rows, grown = new Set()) => rows.map((r) => {
  if (has(r, "Polarity=Neg") || has(r, "PronType=Neg")) return r;
  if (has(r, "PartType=Neg")) return add(r, "Polarity=Neg");
  if (grown.size && grown.has(String(r.form ?? "").toLowerCase())) return add(r, "Polarity=Neg", "Grown=Yes");
  return r;
});
