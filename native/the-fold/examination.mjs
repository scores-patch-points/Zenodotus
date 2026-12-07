// examination — THE DECLARATION EXAMINES EVERY PARSER BEFORE IT MAY PARSE. (owner 2026-12-07: "the way the system knows how to read must be tied into it")
// A codec reads its own language's edition of the pinned Declaration (core.mjs). The Declaration is its own answer key, because article numbers hold across
// editions: eight articles prohibit, twelve state a right without a negator. The codec passes only if it marks negation (its own Polarity=Neg / PronType=Neg)
// on the prohibiting articles more often than on the others, beyond what dealing the same marks to articles at random would give (exact one-sided test).
// Every codec parses; one that does not pass may not assert (its claims are not asserted, and the gap carries the figures). No certificate is shipped: the examination is made from the text, and a result kept on this
// machine is keyed by the codec's bytes and the Declaration's fingerprint, so a changed codec or a changed core is examined again.
// DECLARED, typed in: the article numbers (read off the English text), and the 0.05 line of the test.
// WHAT IT DOES NOT SHOW: parsing accuracy; anything but negation. A language with no edition cannot be examined and does not pass.
import { assertCore } from "./core.mjs";
import { segmentEdition } from "../../scripts/udhr-core/segment.mjs";

export const PROHIBITS = Object.freeze([4, 5, 9, 11, 12, 15, 17, 20]), CONTRAST = Object.freeze([1, 3, 6, 8, 10, 14, 18, 19, 21, 22, 25, 27]);
export const LINE = 0.05, VERSION = 1;
// where a codec's code is not the edition's file name
const EDITION = Object.freeze({ deu: "deu_1996", cmn: "cmn_hans", ron: "ron_2006", ell: "ell_monotonic", pes: "pes_1", por: "por_BR", srp: "srp_latn", bos: "bos_latn", nob: "nob", uig: "uig_arab", hat: "hat_kreyol", hau: "hau_NG", gsw: "gsw1", sms: "061" });

const choose = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
/** the chance that `marked` marks dealt at random over both groups put at least `hit` on the prohibiting one */
export const byChance = (hit, nP, falseHit, nC) => { const marked = hit + falseHit; let p = 0; for (let x = hit; x <= Math.min(marked, nP); x++) p += choose(nP, x) * choose(nC, marked - x); return p / choose(nP + nC, marked); };

const negative = (r) => r.deprel !== "discourse" && String(r.feats ?? "").split("|").some((f) => f === "Polarity=Neg" || f === "PronType=Neg");

/** examine(code, rowsOf) -> { code, passed, why, core, edition, found, of, falseMarked, contrast, chance } */
export function examine(code, rowsOf) {
  const core = assertCore(), file = `udhr-${EDITION[code] ?? code}.txt`;
  const base = { code, core: core.root, edition: file, version: VERSION };
  let text; try { text = core.text(file); } catch { return { ...base, passed: false, why: `${code} cannot be examined: the Declaration has no edition ${file}` }; }
  const seg = segmentEdition(text);
  if (seg.gap) return { ...base, passed: false, why: `${code} cannot be examined: ${file} could not be cut into articles (${seg.gap})` };
  const bytes = Buffer.from(text, "utf8"), sentences = new Intl.Segmenter(undefined, { granularity: "sentence" });
  const marked = new Map();
  for (const u of seg.units) {
    if (!u.unit.startsWith("article:")) continue;
    const n = Number(u.unit.slice(8)); if (!PROHIBITS.includes(n) && !CONTRAST.includes(n)) continue;
    let hit = false;
    for (const [a, b] of u.paragraphs) for (const s of sentences.segment(bytes.subarray(a, b).toString("utf8"))) if (!hit) hit = (rowsOf(s.segment.trim()) ?? []).some(negative);
    marked.set(n, hit);
  }
  const P = PROHIBITS.filter((n) => marked.has(n)), C = CONTRAST.filter((n) => marked.has(n)), found = P.filter((n) => marked.get(n)).length, falseMarked = C.filter((n) => marked.get(n)).length;
  const chance = found ? byChance(found, P.length, falseMarked, C.length) : 1;
  const passed = chance <= LINE;
  return { ...base, passed, found, of: P.length, falseMarked, contrast: C.length, chance: Number(chance.toFixed(4)),
    why: passed ? null : `${code}'s parser did not pass the Declaration: it marked a negation in ${found} of ${P.length} prohibiting articles and ${falseMarked} of ${C.length} others` };
}

// a result already reached on this machine, for these codec bytes and this Declaration
const IS_NODE = typeof process !== "undefined" && !!process.versions?.node;
const N = IS_NODE ? { fs: (await import("node:fs")).default, path: (await import("node:path")).default, crypto: (await import("node:crypto")).default } : null;
const held = new Map();
/** examined(code, codecFile, rowsOf, cacheDir) -> the result, from memory or this machine when the same bytes were examined against the same core */
export function examined(code, codecFile, rowsOf, cacheDir) {
  if (!IS_NODE) return { code, passed: false, why: "a page cannot examine a codec", gap: "unexaminable_here" };
  const key = `${code}-${N.crypto.createHash("sha256").update(N.fs.readFileSync(codecFile)).update(assertCore().root).update(JSON.stringify([VERSION, EDITION[code] ?? code, PROHIBITS, CONTRAST, LINE, "own-marks"])).digest("hex").slice(0, 20)}`;
  if (held.has(key)) return held.get(key);
  const file = cacheDir ? N.path.join(cacheDir, "examinations", `${key}.json`) : null;
  let result = null;
  try { result = JSON.parse(N.fs.readFileSync(file, "utf8")); } catch { /* not examined yet */ }
  if (!result) {
    result = examine(code, rowsOf);
    try { N.fs.mkdirSync(N.path.dirname(file), { recursive: true }); N.fs.writeFileSync(file, JSON.stringify(result)); } catch { /* a read-only place: examined again next time */ }
  }
  held.set(key, result);
  return result;
}
