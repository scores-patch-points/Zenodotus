// native/eval/translate-lzh-en/pronouns.mjs — the measurement of Fix 4 (the third-person pronoun) on the Kyoto DEV split.
//
//   KHORA_NO_PHAROS_GATE=1 KHORA_PRIORS_DIR=<janus priors dir> node native/eval/translate-lzh-en/pronouns.mjs --kyoto=<UD_Classical_Chinese-Kyoto dir> [--corefud=<CorefUD data dir>] [--out=FILE] [--sample=20]
//
// PROTOCOL (written before the run). NO GOLD COREFERENCE EXISTS FOR CLASSICAL CHINESE: the Kyoto treebank annotates none, and the CorefUD release on this machine holds no Classical Chinese treebank
// (checked at run time below). So this is NOT an accuracy. It is what the brief asks when there is no gold: how often the rule decides, how often it leaves the antecedent contested, how often it
// finds none. Every dev sentence is one unit, taken from its GOLD rows (isolating the binding from the parser), in file order, the previous sentence being the previous one of the same document
// (`# newdoc`). The pronouns are those the reader's own feats mark personal, non-reflexive, third person (lzh-pronouns.mjs isThirdPerson). Reported:
//   status    bound (the only candidate; or the nearest candidate that is also the latest subject), contested (every candidate carried), unbound (none in the sentence or the one before it), not_referring (expl)
//   scope     whether the candidates came from the sentence or the sentence before it
//   number    of the bound and contested ones, how many get an English pronoun (the antecedents agree in number, or the source leaves it unmarked: the English default, and none is a named person: the treebank's NameType Sur/Giv, whose he/she/they needs a gender the source lacks) and how many stay a label
//   control   the same rule over the SAME sentences with the sentence order shuffled inside each document (seeded): a rule whose decisions follow the discourse should not decide at the same rates
//   sample    20 bound pronouns, evenly spaced, realized in English beside their antecedent, for a person to judge: NOT YET JUDGED
import fs from "node:fs";
import crypto from "node:crypto";
import { karakaRows } from "../../adapters/text/karaka-total.mjs";
import { parseConllu } from "../../kernel/eot-rich.js";
import { openGlossGivers } from "../../adapters/text/gloss-givers.mjs";
import { englishOfClauses } from "../../adapters/text/lzh-english.mjs";
import { bindPronouns } from "../../adapters/text/lzh-pronouns.mjs";
import { priorsHome } from "../../the-fold/prior-source.mjs";
import zlib from "node:zlib";

const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const KYOTO = arg("kyoto"), OUT = arg("out"), SAMPLE = Number(arg("sample", "20")), COREFUD = arg("corefud", process.env.COREFUD_DATA_DIR ?? "corefud/CorefUD-1.3-public/data");
if (!KYOTO) { console.error("usage: node pronouns.mjs --kyoto=DIR [--corefud=DIR] [--out=FILE] [--sample=20]"); process.exit(2); }
const home = priorsHome()?.dir; if (!home) { console.error("no priors home (set KHORA_PRIORS_DIR)"); process.exit(2); }
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
const grammar = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${home}/ud-grammar-eng.json.gz`)).toString("utf8")), forms = new Map(Object.entries(grammar.forms ?? {})), params = grammar.order;
const subtypeOrder = JSON.parse(fs.readFileSync(`${home}/english-order-subtypes.json`, "utf8")).order, pronoun3 = JSON.parse(fs.readFileSync(`${home}/english-pronoun3.json`, "utf8"));
const G = openGlossGivers({ dir: home }), base = (d) => String(d ?? "").split(":")[0];
const dev = fs.readdirSync(KYOTO).find((f) => f.endsWith("-ud-dev.conllu")); if (!dev) { console.error(`no dev split in ${KYOTO}`); process.exit(2); }
const sents = parseConllu(fs.readFileSync(`${KYOTO}/${dev}`, "utf8"));
// the gold coreference that would let this be an accuracy: is there any treebank for the language in the CorefUD release on disk?
const corefudDirs = fs.existsSync(COREFUD) ? fs.readdirSync(COREFUD) : null;
const corefud = corefudDirs ? { dir: COREFUD, treebanks: corefudDirs.length, hasClassicalChinese: corefudDirs.some((d) => d.includes("Classical_Chinese") || d.includes("lzh")) } : { dir: COREFUD, treebanks: null, hasClassicalChinese: null, note: "CorefUD is not on disk here; the claim that it has no Classical Chinese treebank is then not checked" };

let doc = null; const units = [];
for (const s of sents) {
  const nd = s.comments.find((c) => c.startsWith("# newdoc id = ")); if (nd) doc = nd.slice("# newdoc id = ".length).trim();
  const rows = karakaRows(s.tokens.map((t) => ({ id: t.id, form: t.form, lemma: t.lemma, upos: t.upos, feats: t.feats, head: t.head, deprel: t.deprel })), { stem: "lzh" });
  units.push({ sid: s.sentId, doc, rows, text: s.text ?? s.tokens.map((t) => t.form).join("") });
}
const defaultNumber = pronoun3.default.number, opts = { numericOf: G.numericOf, defaultNumber };
const run = (us) => bindPronouns(us, opts);
const real = run(units);

// the control: shuffle the sentence order inside each document (seeded), then bind again
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rand = rng(20261125), byDoc = new Map(); for (const u of units) (byDoc.get(u.doc) ?? byDoc.set(u.doc, []).get(u.doc)).push(u);
const shuffled = []; for (const list of byDoc.values()) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } shuffled.push(...a); }
const ctl = run(shuffled);

const rate = (n, d) => (d ? n / d : null), pc = (x) => (x == null ? "n/a" : (100 * x).toFixed(1) + "%");
const stat = (r, list) => {
  const s = r.summary, referring = s.bound + s.contested + s.unbound; let numbered = 0; const byRelation = {};
  for (const [k, b] of r.bindings) {
    const [ui, id] = k.split(".").map(Number), rel = base(list[ui].rows.find((x) => x.id === id)?.deprel);
    (byRelation[rel] ??= { bound: 0, contested: 0, unbound: 0, not_referring: 0 })[b.status]++;
    if ((b.status === "bound" || b.status === "contested") && b.number && !b.person) numbered++;
  }
  return { ...s, shares: { bound: rate(s.bound, referring), contested: rate(s.contested, referring), unbound: rate(s.unbound, referring) }, referring, withAnEnglishPronoun: numbered, byRelation };
};
const A = stat(real, units), C = stat(ctl, shuffled);

// the sample: bound pronouns, evenly spaced, realized beside their antecedent
const boundKeys = [...real.bindings].filter(([, b]) => b.status === "bound").map(([k]) => k), step = Math.max(1, boundKeys.length / SAMPLE), picks = Array.from({ length: Math.min(SAMPLE, boundKeys.length) }, (_, i) => boundKeys[Math.floor(i * step)]);
const sample = picks.map((k) => {
  const ui = Number(k.split(".")[0]), b = real.bindings.get(k), ante = units[b.antecedents[0].unit], idxs = [...new Set([b.antecedents[0].unit, ui])].sort((a, c) => a - c), group = idxs.map((i) => units[i]);
  const out = englishOfClauses(group.map((u) => ({ ...u, sid: units[ui].sid === u.sid ? "now" : "before" })), { glosser: G, numericOf: G.numericOf, forms, params, subtypeOrder, pronoun3 });
  return { sentence: units[ui].sid, zh: group.map((u) => u.text), english: out.results.map((r) => r.text), antecedent: b.antecedents[0].form, scope: b.scope, how: b.why, wrote: out.results[out.results.length - 1].ledger.filter((l) => l.kind === "binding" && l.realized).map((l) => l.wrote) };
});

const result = { measure: "Fix 4, the third-person pronoun: how often the rule decides (no gold coreference exists to score it against)", split: "DEV (Kyoto dev, gold rows; one unit per sentence, the previous sentence of the same document as the second scope)", devFile: dev, goldCoreference: { available: false, reason: "the Kyoto treebank annotates no coreference", corefud }, defaultNumber,
  stamp: { khora: process.env.KHORA_STAMP ?? null, priors: { "english-pronoun3.json": sha(`${home}/english-pronoun3.json`), "english-order-subtypes.json": sha(`${home}/english-order-subtypes.json`), "ud-grammar-eng.json.gz": sha(`${home}/ud-grammar-eng.json.gz`) }, seed: 20261125 },
  real: A, shuffledControl: C, reviewSample: { note: "bound pronouns, evenly spaced; NOT YET JUDGED by a person", items: sample } };
console.log(`gold coreference: none (CorefUD on disk: ${corefud.treebanks ?? "not found"} treebanks, Classical Chinese among them: ${corefud.hasClassicalChinese})`);
console.log(`REAL     ${A.pronouns} third-person pronouns in ${units.length} dev sentences: bound ${A.bound} (${pc(A.shares.bound)} of the ${A.referring} that refer; only candidate ${A.how.only_candidate}, two voices ${A.how.two_voices}), contested ${A.contested} (${pc(A.shares.contested)}), unbound ${A.unbound} (${pc(A.shares.unbound)}), expletive ${A.not_referring}; scope sentence ${A.scope.sentence}, previous sentence ${A.scope.previous_sentence}; a named person is an antecedent of ${A.namedPersonAntecedent} (no English pronoun is chosen for these); an English pronoun is chosen for ${A.withAnEnglishPronoun}`);
console.log(`SHUFFLED ${C.pronouns} pronouns: bound ${C.bound} (${pc(C.shares.bound)}), contested ${C.contested} (${pc(C.shares.contested)}), unbound ${C.unbound} (${pc(C.shares.unbound)}); only candidate ${C.how.only_candidate}, two voices ${C.how.two_voices}; an English pronoun is chosen for ${C.withAnEnglishPronoun}`);
for (const x of sample.slice(0, 5)) console.log(`  ${x.zh.join(" | ")}  ->  ${x.english.join(" | ")}   [antecedent ${x.antecedent}, ${x.scope}, wrote ${x.wrote.join(",")}]`);
if (OUT) { fs.writeFileSync(OUT, JSON.stringify(result, null, 1) + "\n"); console.log(`wrote ${OUT}`); }
process.exit(0);
