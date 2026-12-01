// eval/english-codec/ablate-repairs.mjs — what each repair of the retired grammar-en.js was worth, on raw treebank sentences: the old reader
// with every repair, against the old reader with ONE repair off (and with all off), scored token by token against gold. Needs the ablation
// copy of the old adapter (grammar-en.js with ablation.patch applied: each repair switchable by globalThis.OFF; the switches are REPAIRS below).
//   node native/eval/english-codec/ablate-repairs.mjs --old=<file grammar-en-ablate.js> --conllu=<file> [--examples=<repair>]
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { parseConllu } from "../../kernel/eot-rich.js";
const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const A = await import(pathToFileURL(arg("old")).href);
const REPAIRS = ["cardinal", "have", "hyphenVerb", "verbless", "relcl", "lemmaHyphen", "doubleObj", "reducedRelative", "superlative", "propnLemma"];
const sents = parseConllu(fs.readFileSync(arg("conllu"), "utf8")).filter((s) => s.text && s.tokens.length && s.tokens.every((t) => t.head !== null));
function align(x, y) {
  const n = x.length, m = y.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1)), eq = (i, j) => x[i].form.toLowerCase() === y[j].form.toLowerCase();
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = eq(i, j) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; for (let i = 0, j = 0; i < n && j < m;) { if (eq(i, j)) { out.push([i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  return out;
}
function score(gold, pred) {
  const pairs = align(gold, pred), g2p = new Map(pairs.map(([i, j]) => [gold[i].id, pred[j].id])), c = { upos: 0, lemma: 0, uas: 0, las: 0 };
  for (const [i, j] of pairs) { const g = gold[i], p = pred[j]; if (p.upos === g.upos) c.upos++; if (String(p.lemma).toLowerCase() === String(g.lemma).toLowerCase()) c.lemma++; if (g.upos === "PUNCT") continue; if (g.head === 0 ? p.head === 0 : g2p.get(g.head) === p.head) { c.uas++; if (p.deprel === g.deprel) c.las++; } }
  return c;
}
const run = (off, text) => { globalThis.OFF = new Set(off); return A.rowsOf(text); };
const goldRows = (s) => { let at = 0; return s.tokens.map((t) => { const i = s.text.indexOf(t.form, at), start = i >= 0 ? i : at, end = i >= 0 ? i + t.form.length : at; if (i >= 0) at = end; return { id: t.id, form: t.form, lemma: t.lemma, upos: t.upos, feats: t.feats || "_", head: t.head, deprel: t.deprel, start, end }; }); };
// claims met: how many of the claims made from the GOLD tree (relation and end heads; a figure by measure and base) the read rows also give, and how many it gives that the gold tree does not
const ck = (c) => JSON.stringify(c.rel === "fig" ? ["fig", c.ARG0?.head?.toLowerCase(), c.fig.measure, c.fig.base] : [c.rel, c.ARG0?.head?.toLowerCase() ?? null, c.ARG1?.head?.toLowerCase() ?? null, c.polarity]);
const met = (pred, ref) => { const m = new Map(); for (const c of ref) m.set(ck(c), (m.get(ck(c)) ?? 0) + 1); let hit = 0; for (const c of pred) { const k = ck(c); if (m.get(k) > 0) { m.set(k, m.get(k) - 1); hit++; } } return { hit, extra: pred.length - hit }; };
const sig = (rows) => JSON.stringify(rows.map((r) => [r.form, r.lemma, r.upos, r.head, r.deprel, r.feats]));
const table = {}; const want = arg("examples");
const configs = [...REPAIRS.map((r) => [r, [r]]), ["ALL repairs", REPAIRS]];
for (const [name] of configs) table[name] = { sentencesChanged: 0, upos: 0, lemma: 0, uas: 0, las: 0, better: 0, worse: 0, claimsMet: 0, claimsExtra: 0 };
let shown = 0;
for (const s of sents) {
  const full = run([], s.text), fs0 = sig(full), base = score(s.tokens, full), ref = A.claimsOf(s.text, goldRows(s)), baseC = met(A.claimsOf(s.text, full), ref);
  for (const [name, off] of configs) {
    const rows = run(off, s.text); if (sig(rows) === fs0) continue;
    const c = score(s.tokens, rows), T = table[name], cc = met(A.claimsOf(s.text, rows), ref); T.sentencesChanged++; T.claimsMet += baseC.hit - cc.hit; T.claimsExtra += baseC.extra - cc.extra;
    // the repair's WORTH: the score with it minus the score without it
    for (const k of ["upos", "lemma", "uas", "las"]) T[k] += base[k] - c[k];
    const d = base.upos + base.lemma + base.uas + base.las - c.upos - c.lemma - c.uas - c.las; if (d > 0) T.better++; else if (d < 0) T.worse++;
    if (want === name && shown++ < 8) console.log(s.text, "\n  with:   ", full.map((r) => `${r.form}/${r.upos}/${r.head}:${r.deprel}`).join(" "), "\n  without:", rows.map((r) => `${r.form}/${r.upos}/${r.head}:${r.deprel}`).join(" "), "\n  worth", d);
  }
}
console.log(`${arg("conllu").split("/").pop()}: ${sents.length} sentences; upos/lemma/uas/las: TOKENS the repair made right (+) or wrong (-); claimsMet: gold-tree claims it added (+) or lost (-); claimsExtra: unsupported claims it added (+) or removed (-)`);
console.table(table);
