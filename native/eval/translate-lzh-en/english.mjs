// native/eval/translate-lzh-en/english.mjs — Classical Chinese -> English through the EOT record (lzh-english.mjs), and the measurement of Fix 6 (the possessive).
//
//   KHORA_NO_PHAROS_GATE=1 KHORA_PRIORS_DIR=<janus priors dir> node native/eval/translate-lzh-en/english.mjs --parser=<ud-parser-lzh-*.json.gz> [--ledger] "<text>"
//   KHORA_NO_PHAROS_GATE=1 KHORA_PRIORS_DIR=<janus priors dir> node native/eval/translate-lzh-en/english.mjs --parser=F --kyoto=<UD_Classical_Chinese-Kyoto dir> --measure-possessive [--out=FILE] [--parsed-max=N]
//
// THE MEASUREMENT (preregistered here, before the run; the priors it reads were built from the TRAIN split only, so DEV is held out from both):
//   A. the learned marker table, on the DEV gold:   precision = of the dev tokens (case/mark) whose form the table calls possessive, the share the treebank glosses "'s";
//                                                   recall    = of the dev case/mark tokens glossed "'s", the share whose form the table lists.
//   B. the realized order of every possessive phrase (a noun P with a possessive marker, an nmod of a noun X), the sentence realized with Fix 6 ON and OFF:
//      the share in which P comes BEFORE X. The target is the English treebank's own majority order for nmod:poss (english-order-subtypes.json, UD_English-EWT train): possessor first.
//      Run on the GOLD rows (isolates Fix 6 from the parser) and on the PARSER's rows over the same sentences' characters. P and X are given unique stand-in glosses so their places in the
//      English text are read exactly; a phrase whose two places cannot be read exactly (a word dropped, or P and X the same character) is counted as unscored, never as a hit.
import fs from "node:fs";
import crypto from "node:crypto";
import { openModelFile, analyse } from "../../adapters/text/ud-parser.js";
import { karakaRows, markerTableFor } from "../../adapters/text/karaka-total.mjs";
import { parseConllu } from "../../kernel/eot-rich.js";
import { openGlossGivers } from "../../adapters/text/gloss-givers.mjs";
import { englishOfClause, englishOfClauses } from "../../adapters/text/lzh-english.mjs";
import { priorsHome } from "../../the-fold/prior-source.mjs";
import zlib from "node:zlib";

const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const has = (k) => process.argv.includes(`--${k}`);
const TEXT = process.argv.filter((a) => !a.startsWith("--")).slice(2).join(" ");
const PARSER = arg("parser"), KYOTO = arg("kyoto"), MEASURE = has("measure-possessive"), OUT = arg("out"), PARSED_MAX = Number(arg("parsed-max", "0")) || Infinity;
if (!PARSER || (!TEXT && !MEASURE) || (MEASURE && !KYOTO)) { console.error('usage: node english.mjs --parser=F [--ledger] "text"   |   --parser=F --kyoto=DIR --measure-possessive [--out=FILE]'); process.exit(2); }

const home = priorsHome()?.dir; if (!home) { console.error("no priors home (set KHORA_PRIORS_DIR)"); process.exit(2); }
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
const grammar = JSON.parse(zlib.gunzipSync(fs.readFileSync(`${home}/ud-grammar-eng.json.gz`)).toString("utf8"));
const forms = new Map(Object.entries(grammar.forms ?? {})), params = grammar.order;
const subtypeOrder = JSON.parse(fs.readFileSync(`${home}/english-order-subtypes.json`, "utf8")).order;
const existential = fs.existsSync(`${home}/english-existential.json`) ? JSON.parse(fs.readFileSync(`${home}/english-existential.json`, "utf8")) : null;   // Fix 5; the possessive measurement below does not pass it, so its protocol is unchanged
const pronoun3 = fs.existsSync(`${home}/english-pronoun3.json`) ? JSON.parse(fs.readFileSync(`${home}/english-pronoun3.json`, "utf8")) : null;   // Fix 4
const G = openGlossGivers({ dir: home }), model = (await openModelFile(PARSER)).load({});
const base = (d) => String(d ?? "").split(":")[0];
const SENTENCE_END = "。", clauseMarks = new Set(["，", "；", "、"]);   // the print marks that end a clause; the parser was trained on a treebank with no punctuation tokens

if (!MEASURE) {
  // the clauses of the text, in reading order, each with the sentence it belongs to (the pronoun is bound across the clauses of a sentence, then the sentence before it)
  const units = []; let sid = 0, cur = "";
  const flush = () => { if (cur) { units.push({ sid: `s${sid}`, doc: "text", text: cur, rows: karakaRows(analyse(model, [...cur]), { stem: "lzh" }) }); cur = ""; } };
  for (const ch of TEXT) { if (ch === SENTENCE_END) { flush(); sid++; } else if (clauseMarks.has(ch)) flush(); else cur += ch; }
  flush();
  const done = englishOfClauses(units, { glosser: G, numericOf: G.numericOf, forms, params, subtypeOrder, existential, pronoun3 });
  console.log(done.results.map((r) => r.text).join(" "));
  if (has("ledger")) for (const [i, r] of done.results.entries()) { console.log(`\n# ${units[i].text}`); for (const e of r.ledger) console.log("  " + JSON.stringify(e)); }
  process.exit(0);
}

// ── the measurement ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const dev = fs.readdirSync(KYOTO).find((f) => f.endsWith("-ud-dev.conllu")); if (!dev) { console.error(`no dev split in ${KYOTO}`); process.exit(2); }
const devFile = `${KYOTO}/${dev}`, sents = parseConllu(fs.readFileSync(devFile, "utf8"));
const table = markerTableFor("lzh"), possessiveForms = new Set(Object.entries(table?.learned?.evidence ?? {}).filter(([, e]) => e.possessive).map(([f]) => f));
if (!possessiveForms.size) { console.error("the learned marker table lists no possessive form: the prior karaka-markers-zh.json was not found in the priors home"); process.exit(2); }
const glossOfMisc = (misc) => String(misc ?? "").split("|").find((x) => x.startsWith("Gloss="))?.slice(6) ?? null;

// A. the table on DEV gold
let listedTok = 0, listedAndGlossed = 0, glossedTok = 0, glossedAndListed = 0, caseMarkTok = 0;
for (const s of sents) for (const t of s.tokens) {
  const rel = base(t.deprel); if (rel !== "case" && rel !== "mark") continue; caseMarkTok++;
  const g = glossOfMisc(t.misc), listed = possessiveForms.has(t.form);
  if (listed) { listedTok++; if (g === "'s") listedAndGlossed++; }
  if (g === "'s") { glossedTok++; if (listed) glossedAndListed++; }
}
const A = { split: "DEV (Kyoto dev, held out: both priors are built from the train split only)", sentences: sents.length, caseMarkTokens: caseMarkTok, listedForms: [...possessiveForms],
  precision: { listedTokens: listedTok, glossedS: listedAndGlossed, value: listedTok ? listedAndGlossed / listedTok : null }, recall: { glossedTokens: glossedTok, listed: glossedAndListed, value: glossedTok ? glossedAndListed / glossedTok : null } };

// B. the realized order of the possessive phrases
const phrasesOf = (rows) => {
  const byId = new Map(rows.map((r) => [r.id, r])), out = [];
  for (const m of rows) { if (!possessiveForms.has(m.form)) continue; const rel = base(m.deprel); if (rel !== "case" && rel !== "mark") continue;
    const P = byId.get(m.head); if (!P || base(P.deprel) !== "nmod") continue; const X = byId.get(P.head); if (!X) continue; out.push({ marker: m, P, X }); }
  return out;
};
const SP = "zzpossessorzz", SX = "zzheadzz";
// a realized token read back: lower-cased (the first word is capitalized), its closing print punctuation and the attached possessive clitic taken off
const PRINT_END = new Set([".", ",", ";", ":", "!", "?"]);
const bare = (tok) => { let w = tok.toLowerCase(); while (w.length && PRINT_END.has(w[w.length - 1])) w = w.slice(0, -1); return w.endsWith("'s") ? w.slice(0, -2) : w; };
// startsWith: a counted possessor is plural, and the stand-in takes the plural ending
const placeOf = (text) => { const w = text.split(" ").map(bare); const at = (s) => (w.filter((x) => x.startsWith(s)).length === 1 ? w.findIndex((x) => x.startsWith(s)) : -1); return { p: at(SP), x: at(SX) }; };
const standIn = (P, X) => ({ ...G, glossOf: (form, upos) => (form === P.form && upos === P.upos ? { form, upos, candidates: [{ gloss: SP, giver: "kyoto-gloss", sense: 0, rank: 0 }], asked: [], nul: false } : form === X.form && upos === X.upos ? { form, upos, candidates: [{ gloss: SX, giver: "kyoto-gloss", sense: 0, rank: 0 }], asked: [], nul: false } : G.glossOf(form, upos)) });
function orderOf(rows, sentText, { fix6 }) {
  const out = { phrases: 0, before: 0, after: 0, unscored: 0, retyped: 0, examples: [], why: {} }, why = (k) => { out.unscored++; out.why[k] = (out.why[k] ?? 0) + 1; };
  for (const ph of phrasesOf(rows)) {
    out.phrases++;
    if (ph.P.form === ph.X.form && ph.P.upos === ph.X.upos) { why("possessor_and_head_are_the_same_character"); continue; }
    const dup = (w) => rows.filter((r) => r.form === w.form && r.upos === w.upos).length > 1;
    if (dup(ph.P) || dup(ph.X)) { why("character_repeated_in_the_sentence_so_its_place_is_not_unique"); continue; }
    const r = englishOfClause(rows, { text: sentText, glosser: standIn(ph.P, ph.X), numericOf: G.numericOf, forms, params, subtypeOrder: fix6 ? subtypeOrder : null, sentId: "m" });
    if (r.ledger.some((l) => l.kind === "possessive" && l.marker === ph.marker.form)) out.retyped++;
    const { p, x } = placeOf(r.text); if (p < 0 || x < 0) { why(`${p < 0 ? "possessor" : "head"}_not_read_exactly_once_in_the_English`); continue; }
    if (p < x) out.before++; else out.after++;
    if (out.examples.length < 4) out.examples.push(r.text);
  }
  return out;
}
const add = (a, b) => { for (const k of ["phrases", "before", "after", "unscored", "retyped"]) a[k] += b[k]; for (const [k, v] of Object.entries(b.why)) a.why[k] = (a.why[k] ?? 0) + v; for (const e of b.examples) if (a.examples.length < 4) a.examples.push(e); return a; };
const zero = () => ({ phrases: 0, before: 0, after: 0, unscored: 0, retyped: 0, examples: [], why: {} });
const gold = { on: zero(), off: zero() }, parsed = { on: zero(), off: zero() }; let goldSents = 0, parsedSents = 0;
for (const s of sents) {
  const rows = karakaRows(s.tokens.map((t) => ({ id: t.id, form: t.form, lemma: t.lemma, upos: t.upos, feats: t.feats, head: t.head, deprel: t.deprel })), { stem: "lzh" });
  if (!phrasesOf(rows).length) continue; goldSents++;
  add(gold.on, orderOf(rows, s.text ?? "", { fix6: true })); add(gold.off, orderOf(rows, s.text ?? "", { fix6: false }));
  if (parsedSents < PARSED_MAX) { parsedSents++; const prow = karakaRows(analyse(model, s.tokens.map((t) => t.form)), { stem: "lzh" }); add(parsed.on, orderOf(prow, s.text ?? "", { fix6: true })); add(parsed.off, orderOf(prow, s.text ?? "", { fix6: false })); }
}
const rate = (o) => { const n = o.before + o.after; return { ...o, scored: n, possessorFirst: n ? o.before / n : null }; };
const result = { measure: "Fix 6, the possessive: the share of possessive phrases realized possessor-first", split: A.split, devFile: dev, stamp: { khora: process.env.KHORA_STAMP ?? null, priors: { "karaka-markers-zh.json": sha(`${home}/karaka-markers-zh.json`), "english-order-subtypes.json": sha(`${home}/english-order-subtypes.json`), "ud-grammar-eng.json.gz": sha(`${home}/ud-grammar-eng.json.gz`), "gloss-kyoto-lzh.json": sha(`${home}/gloss-kyoto-lzh.json`) }, parser: PARSER.split("/").pop(), parserSha: sha(PARSER) },
  target: { order: "nmod_poss before its head", english: JSON.parse(fs.readFileSync(`${home}/english-order-subtypes.json`, "utf8")).order["nmod_poss"] },
  A, B: { gold: { sentencesWithAPhrase: goldSents, fix6_on: rate(gold.on), fix6_off: rate(gold.off) }, parsed: { sentencesRun: parsedSents, fix6_on: rate(parsed.on), fix6_off: rate(parsed.off) } } };
const pc = (x) => (x == null ? "n/a" : (100 * x).toFixed(1) + "%");
console.log(`A  learned possessive forms ${JSON.stringify(A.listedForms)} on ${A.split}`);
console.log(`   precision ${pc(A.precision.value)} (${A.precision.glossedS} of ${A.precision.listedTokens} listed-form case/mark tokens are glossed "'s")   recall ${pc(A.recall.value)} (${A.recall.listed} of ${A.recall.glossedTokens} "'s"-glossed case/mark tokens are listed)`);
for (const [name, b] of [["gold rows", result.B.gold], ["parser rows", result.B.parsed]]) {
  console.log(`B  ${name}: ${b.fix6_on.phrases} phrases` + ` | Fix 6 OFF possessor-first ${pc(b.fix6_off.possessorFirst)} (${b.fix6_off.before}/${b.fix6_off.scored}, ${b.fix6_off.unscored} unscored)` + ` | Fix 6 ON ${pc(b.fix6_on.possessorFirst)} (${b.fix6_on.before}/${b.fix6_on.scored}, ${b.fix6_on.unscored} unscored, ${b.fix6_on.retyped} retyped)`);
}
for (const [name, b] of [["gold rows", result.B.gold], ["parser rows", result.B.parsed]]) console.log(`   unscored (${name}, Fix 6 ON): ${JSON.stringify(b.fix6_on.why)}`);
console.log(`   target (UD_English-EWT train, nmod_poss): before = ${result.target.english.before} over n = ${result.target.english.n}`);
if (OUT) { fs.writeFileSync(OUT, JSON.stringify(result, null, 1) + "\n"); console.log(`wrote ${OUT}`); }
process.exit(0);
