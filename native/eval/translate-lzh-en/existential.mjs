// native/eval/translate-lzh-en/existential.mjs — the measurement of Fix 5 (the existential) on the Kyoto DEV split.
//
//   KHORA_NO_PHAROS_GATE=1 KHORA_PRIORS_DIR=<janus priors dir> node native/eval/translate-lzh-en/existential.mjs --kyoto=<UD_Classical_Chinese-Kyoto dir> [--out=FILE] [--sample=20]
//
// PROTOCOL (written before the run; the glosses and the existential prior were built from the TRAIN splits only, so DEV is held out from both). Every dev sentence is realized from its GOLD rows
// (this isolates Fix 5 from the parser) with the real gloss chain and the English grammar. THE CHECK SET is what the brief names ("every root have/exist predicate with no nsubj"), found by the
// treebank's own gold Gloss=, never by a character: a VERB whose dev gold gloss is one of have / exist / not-have / not-exist, with no nsubj or csubj child. For each:
//   applied      the English record carries the existential (there + be, the thing that exists its subject)
//   not applied  and why (the ledger's own reason; or: the gloss chain's FIRST candidate was another sense, which is Fix 2's work, not Fix 5's)
// And the other direction, over EVERY verb of the dev split: existentials applied where the gold gloss is not one of those four (wrongly applied: the sense came out of the first candidate).
// The root ones are the brief's test; the non-root ones are reported beside them. A sample (evenly spaced over the applied roots) is written for human review; nobody has judged it yet.
import fs from "node:fs";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { karakaRows } from "../../adapters/text/karaka-total.mjs";
import { parseConllu } from "../../kernel/eot-rich.js";
import { openGlossGivers } from "../../adapters/text/gloss-givers.mjs";
import { englishOfClause } from "../../adapters/text/lzh-english.mjs";
import { priorsHome } from "../../the-fold/prior-source.mjs";

const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const KYOTO = arg("kyoto"), OUT = arg("out"), SAMPLE = Number(arg("sample", "20"));
if (!KYOTO) { console.error("usage: node existential.mjs --kyoto=DIR [--out=FILE] [--sample=20]"); process.exit(2); }
const home = priorsHome()?.dir; if (!home) { console.error("no priors home (set KHORA_PRIORS_DIR)"); process.exit(2); }
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
const grammar = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${home}/ud-grammar-eng.json.gz`)).toString("utf8"));
const forms = new Map(Object.entries(grammar.forms ?? {})), params = grammar.order;
const subtypeOrder = JSON.parse(fs.readFileSync(`${home}/english-order-subtypes.json`, "utf8")).order, existential = JSON.parse(fs.readFileSync(`${home}/english-existential.json`, "utf8"));
const G = openGlossGivers({ dir: home }), base = (d) => String(d ?? "").split(":")[0];
const SENSES = new Set(["have", "exist", "not-have", "not-exist"]);   // the brief's have/exist senses and the gloss lexicon's negations of them (lzh-english.mjs EXISTENTIAL_SENSES, NEGATED_SENSE_WORD)
const CLAUSAL = ["ccomp", "xcomp", "parataxis", "advcl", "csubj"];   // the relations a clause takes under a verb (UD), used only to say why no noun was found
const glossOfMisc = (misc) => String(misc ?? "").split("|").find((x) => x.startsWith("Gloss="))?.slice(6) ?? null;
const dev = fs.readdirSync(KYOTO).find((f) => f.endsWith("-ud-dev.conllu")); if (!dev) { console.error(`no dev split in ${KYOTO}`); process.exit(2); }
const sents = parseConllu(fs.readFileSync(`${KYOTO}/${dev}`, "utf8"));

const tally = () => ({ n: 0, applied: 0, notApplied: {} });
const check = { root: tally(), nonroot: tally() }, wrong = { applied: 0, verbs: 0, byGold: {} }, applied = [];
for (const s of sents) {
  const gold = new Map(s.tokens.map((t) => [t.id, glossOfMisc(t.misc)]));
  const rows = karakaRows(s.tokens.map((t) => ({ id: t.id, form: t.form, lemma: t.lemma, upos: t.upos, feats: t.feats, head: t.head, deprel: t.deprel })), { stem: "lzh" });
  const r = englishOfClause(rows, { text: s.text ?? "", glosser: G, numericOf: G.numericOf, forms, params, subtypeOrder, existential, sentId: "m" });
  const done = new Map(r.ledger.filter((l) => l.kind === "existential").map((l) => [l.at, l])), skipped = new Map(r.ledger.filter((l) => l.kind === "existential_not_applied").map((l) => [l.at, l]));
  const firstSense = new Map(r.ledger.filter((l) => l.kind === "gloss").map((l) => [l.form, l.gloss]));
  for (const t of s.tokens) {
    if (t.upos !== "VERB" && t.upos !== "AUX") continue; wrong.verbs++;
    const g = gold.get(t.id), inSet = SENSES.has(g), subj = s.tokens.some((k) => k.head === t.id && (base(k.deprel) === "nsubj" || base(k.deprel) === "csubj"));
    if (done.has(t.id) && !inSet) { wrong.applied++; wrong.byGold[g ?? "(no gloss)"] = (wrong.byGold[g ?? "(no gloss)"] ?? 0) + 1; }
    if (!inSet || subj) continue;
    const bucket = check[base(t.deprel) === "root" ? "root" : "nonroot"]; bucket.n++;
    if (done.has(t.id)) { bucket.applied++; if (base(t.deprel) === "root") applied.push({ zh: s.tokens.map((x) => x.form).join(""), english: r.text, gold: g, sense: done.get(t.id).sense, sentence: s.sentId }); continue; }
    const why = skipped.get(t.id)?.why ?? `the first gloss candidate is not an existential sense (it is "${firstSense.get(t.form) ?? "none"}"; the gold sense is "${g}"): sense choice is Fix 2's`;
    let key = why.startsWith("the first gloss candidate") ? "the first gloss candidate is not an existential sense (Fix 2's)" : why;
    if (key.startsWith("no nominal")) key += CLAUSAL.some((c) => s.tokens.some((k) => k.head === t.id && base(k.deprel) === c)) ? ": a clausal complement stands where the noun would" : ": no clausal complement either (an oblique, a particle or nothing)";
    bucket.notApplied[key] = (bucket.notApplied[key] ?? 0) + 1;
  }
}
const step = Math.max(1, applied.length / SAMPLE), sample = applied.length ? Array.from({ length: Math.min(SAMPLE, applied.length) }, (_, i) => applied[Math.floor(i * step)]) : [];
const result = { measure: "Fix 5, the existential: every root have/exist verb with no subject, realized as 'there is ...'", split: "DEV (Kyoto dev, gold rows; the glosses and the existential prior are built from the train splits only)", devFile: dev,
  stamp: { khora: process.env.KHORA_STAMP ?? null, priors: { "english-existential.json": sha(`${home}/english-existential.json`), "english-order-subtypes.json": sha(`${home}/english-order-subtypes.json`), "ud-grammar-eng.json.gz": sha(`${home}/ud-grammar-eng.json.gz`), "gloss-kyoto-lzh.json": sha(`${home}/gloss-kyoto-lzh.json`) } },
  checkSet: check, existentialAppliedWhereTheGoldGlossIsAnotherSense: wrong, reviewSample: { note: "evenly spaced over the applied root predicates; NOT YET JUDGED by a person", items: sample } };
const pc = (a, b) => (b ? `${(100 * a / b).toFixed(1)}%` : "n/a");
for (const k of ["root", "nonroot"]) console.log(`${k.padEnd(8)} check set ${check[k].n}: applied ${check[k].applied} (${pc(check[k].applied, check[k].n)}); not applied ${JSON.stringify(check[k].notApplied)}`);
console.log(`over ${wrong.verbs} dev verbs: existential applied where the gold gloss is another sense ${wrong.applied} ${JSON.stringify(wrong.byGold)}`);
for (const x of sample.slice(0, 6)) console.log(`  ${x.zh}  ->  ${x.english}   [gold ${x.gold}]`);
if (OUT) { fs.writeFileSync(OUT, JSON.stringify(result, null, 1) + "\n"); console.log(`wrote ${OUT}`); }
process.exit(0);
