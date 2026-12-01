// eval/english-codec/parity.mjs — PARITY of English through the generic codec path (grammar-ud.js) against the retired English adapter
// (grammar-en.js, read from a frozen checkout), on raw treebank sentences. Rows: against each other and against gold. Claims: against each
// other and against the claims each extractor makes from the GOLD tree (two references, because each extractor is one reading of a tree).
//
//   node native/eval/english-codec/parity.mjs --old=<checkout with grammar-en.js> --conllu=<file.conllu> [--n=<max sentences>]
//        [--tok=<ud-tokenizer json.gz>] [--pack=empty] [--dump=<out.json>] [--examples=<k>]
// --tok builds the generic grammar from the priors home's English parser and that tokenizer (a candidate not yet filed);
// without it the generic grammar is what grammar-ud.js's loadGrammar("en") finds. --key names the claim key the examples differ on.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { parseConllu } from "../../kernel/eot-rich.js";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..", "..");
const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const imp = (p) => import(pathToFileURL(p).href);
const EXKEY = arg("key", "full"), OLD = arg("old"), FILE = arg("conllu"), N = Number(arg("n", "0")), TOK = arg("tok"), EX = Number(arg("examples", "0"));
if (!OLD || !FILE) { console.error("--old and --conllu are required"); process.exit(2); }

const A = await imp(path.join(OLD, "native/adapters/text/grammar-en.js"));
const UD = await imp(path.join(ROOT, "adapters/text/grammar-ud.js"));
const { priorsHome } = await imp(path.join(ROOT, "the-fold/prior-source.mjs"));
const home = priorsHome().dir; // the parser, its lexicon and (when not given as --tok) the rest of the codec
let B;
if (TOK) {
  const U = await imp(path.join(ROOT, "adapters/text/ud-parser.js")), T = await imp(path.join(ROOT, "adapters/text/ud-tokenize.js"));
  const lx = path.join(home, "unimorph-eng-pos.json.gz");
  const model = U.loadModel(await U.readJsonMaybeGz(path.join(home, "ud-parser-eng-ewt.json.gz")), { lex: fs.existsSync(lx) ? await U.loadLexiconFile(lx) : null });
  B = UD.makeGrammar("en", { model, tokenizer: T.loadTokenizer(await U.readJsonMaybeGz(TOK)) });
} else B = await UD.loadGrammar("en");
if (!B) { console.error("the generic path has no English grammar here (a codec file is missing)"); process.exit(1); }

let sents = parseConllu(fs.readFileSync(FILE, "utf8")).filter((s) => s.text && s.tokens.length && s.tokens.every((t) => t.head !== null));
if (N) sents = sents.slice(0, N);

// gold rows with byte spans, as a reader's rows are
const goldRows = (s) => { let at = 0; return s.tokens.map((t) => { const i = s.text.indexOf(t.form, at), start = i >= 0 ? i : at, end = i >= 0 ? i + t.form.length : at; if (i >= 0) at = end; return { id: t.id, form: t.form, lemma: t.lemma, upos: t.upos, feats: t.feats || "_", head: t.head, deprel: t.deprel, start, end }; }); };
// align two token sequences by their forms (longest common subsequence): [i in x, i in y]
function align(x, y) {
  const n = x.length, m = y.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  const eq = (i, j) => x[i].form.toLowerCase() === y[j].form.toLowerCase();
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = eq(i, j) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; for (let i = 0, j = 0; i < n && j < m;) { if (eq(i, j)) { out.push([i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  return out;
}
const rowScore = () => ({ gold: 0, pred: 0, hit: 0, upos: 0, lemma: 0, nNP: 0, uas: 0, las: 0, exactTok: 0, sents: 0 });
function scoreRows(S, gold, pred) {
  const pairs = align(gold, pred), g2p = new Map(pairs.map(([i, j]) => [gold[i].id, pred[j].id]));
  S.sents++; S.gold += gold.length; S.pred += pred.length; S.hit += pairs.length; if (pairs.length === gold.length && pred.length === gold.length) S.exactTok++;
  S.nNP += gold.filter((t) => t.upos !== "PUNCT").length;
  for (const [i, j] of pairs) { const g = gold[i], p = pred[j]; if (p.upos === g.upos) S.upos++; if (String(p.lemma).toLowerCase() === String(g.lemma).toLowerCase()) S.lemma++;
    if (g.upos === "PUNCT") continue; const head = g.head === 0 ? p.head === 0 : g2p.get(g.head) === p.head; if (head) { S.uas++; if (p.deprel === g.deprel) S.las++; } }
}
const pct = (a, b) => (b ? Number((100 * a / b).toFixed(2)) : null);
const rowSummary = (S) => ({ tokF1: pct(2 * S.hit, S.gold + S.pred), sentencesTokenizedExactly: pct(S.exactTok, S.sents), upos: pct(S.upos, S.gold), lemma: pct(S.lemma, S.gold), uas: pct(S.uas, S.nNP), las: pct(S.las, S.nNP) });

// claims, as the check compares them: relation and the head keys of its ends (core), then each further statement the claim makes
const h = (e) => String(e?.head ?? "").toLowerCase();
const KEYS = {
  core: (c) => (c.rel === "fig" ? null : [c.rel, h(c.ARG0), h(c.ARG1)]),
  full: (c) => (c.rel === "fig" ? null : [c.rel, h(c.ARG0), h(c.ARG1), h(c.ARG2), (c.OBL || []).map(h).sort().join(","), c.polarity, c.tense, c.asserted, !!c.main, !!c.asym, !!c.alias]),
  ends: (c) => (c.rel === "fig" ? null : [c.rel, c.ARG0?.text ?? "", c.ARG1?.text ?? "", (c.ARG0?.names || []).join(" "), (c.ARG1?.names || []).join(" "), c.ARG0?.quant ?? "", c.ARG1?.quant ?? "", c.ARG0?.sup ?? "", c.ARG1?.sup ?? "", (c.ARG0?.figs || []).map((f) => `${f.measure}=${f.base}`).join(), (c.ARG1?.figs || []).map((f) => `${f.measure}=${f.base}`).join()]),
  fullNoTense: (c) => (c.rel === "fig" ? null : [c.rel, h(c.ARG0), h(c.ARG1), h(c.ARG2), (c.OBL || []).map(h).sort().join(","), c.polarity, c.asserted, !!c.main, !!c.asym, !!c.alias]),
  figCore: (c) => (c.rel !== "fig" ? null : [h(c.ARG0), c.fig.measure, c.fig.base]),
  fig: (c) => (c.rel !== "fig" ? null : [h(c.ARG0), c.fig.measure, c.fig.base, c.polarity, c.tense, c.asserted, String(c.time ?? "")]),
  time: (c) => (c.rel === "fig" || !c.time ? null : [c.rel, h(c.ARG0), h(c.ARG1), String(c.time)]),
};
const bag = (claims, key) => { const m = new Map(); for (const c of claims) { const k = key(c); if (!k) continue; const s = JSON.stringify(k); m.set(s, (m.get(s) ?? 0) + 1); } return m; };
const overlap = (a, b) => { let n = 0; for (const [k, v] of a) n += Math.min(v, b.get(k) ?? 0); return n; };
const size = (a) => [...a.values()].reduce((x, y) => x + y, 0);
const claimCells = {}; const cell = (name) => (claimCells[name] ??= { hit: 0, pred: 0, ref: 0 });
const add = (name, pred, ref) => { for (const k of Object.keys(KEYS)) { const p = bag(pred, KEYS[k]), r = bag(ref, KEYS[k]), c = cell(`${name}.${k}`); c.hit += overlap(p, r); c.pred += size(p); c.ref += size(r); } };

const SA = rowScore(), SB = rowScore(), AB = rowScore(); const errors = { oldThrew: 0, newThrew: 0 }, examples = [];
const safe = (f, k) => { try { return f(); } catch (e) { errors[k]++; if (errors[k] < 4) console.error(k, String(e?.stack ?? e).slice(0, 400)); return []; } };
const t = { old: 0, new: 0 };
for (const s of sents) {
  const gold = goldRows(s);
  let t0 = performance.now(); const ra = safe(() => A.rowsOf(s.text), "oldThrew"), ca = safe(() => A.claimsOf(s.text, ra), "oldThrew"); t.old += performance.now() - t0;
  t0 = performance.now(); const rb = safe(() => B.rowsOf(s.text), "newThrew"), cb = safe(() => B.claimsOf(s.text, rb), "newThrew"); t.new += performance.now() - t0;
  scoreRows(SA, gold, ra); scoreRows(SB, gold, rb); scoreRows(AB, ra, rb);
  const refA = safe(() => A.claimsOf(s.text, goldRows(s)), "oldThrew"), refB = safe(() => B.claimsOf(s.text, goldRows(s)), "newThrew");
  add("new_vs_old", cb, ca); add("old_vs_goldOldReading", ca, refA); add("new_vs_goldOldReading", cb, refA); add("old_vs_goldNewReading", ca, refB); add("new_vs_goldNewReading", cb, refB); add("goldNew_vs_goldOld", refB, refA);
  if (EX && examples.length < EX) { const a = bag(ca, KEYS[EXKEY]), b = bag(cb, KEYS[EXKEY]); if (overlap(a, b) !== size(a) || size(a) !== size(b)) examples.push({ text: s.text, onlyOld: [...a.keys()].filter((k) => !b.has(k)), onlyNew: [...b.keys()].filter((k) => !a.has(k)) }); }
}
const claims = Object.fromEntries(Object.entries(claimCells).map(([k, c]) => [k, { P: pct(c.hit, c.pred), R: pct(c.hit, c.ref), F1: pct(2 * c.hit, c.pred + c.ref), pred: c.pred, ref: c.ref }]));
const out = { file: path.basename(FILE), sentences: sents.length, tokenizer: TOK ?? "the filed codec", rows: { old_vs_gold: rowSummary(SA), new_vs_gold: rowSummary(SB), new_vs_old: rowSummary(AB) }, claims, errors, msPerSentence: { old: Number((t.old / sents.length).toFixed(1)), new: Number((t.new / sents.length).toFixed(1)) } };
const dump = arg("dump"); if (dump) fs.writeFileSync(dump, JSON.stringify(EX ? { ...out, examples } : out, null, 1));
console.log(`${out.file}: ${out.sentences} sentences`);
console.table(out.rows);
console.table(Object.fromEntries(Object.entries(claims).map(([k, v]) => [k, v])));
console.log(JSON.stringify({ errors, msPerSentence: out.msPerSentence }));
