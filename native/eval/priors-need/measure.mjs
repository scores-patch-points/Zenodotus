// measure.mjs — reading quality against Universal Dependencies gold, by what the reader is given. Read-only over the reader and the priors.
//   node measure.mjs <arm> [args]      one arm per process (the priors home is fixed when the reader loads); one JSON line per test set
//     counts                      the word-counts guess
//     train <N|all> <lex|nolex>   a parser trained here on N sentences
//     shipped                     ud-parser-eng-ewt + unimorph, no repairs
//     system                      the reader's English rows (grammar-ud.js loadGrammar), the priors in KHORA_PRIORS_DIR. REPORT.md's "system"
//                                 rows were measured at 4c1eebc8 with the English adapter since retired (grammar-en.js): a run now is a new row
//     reader <label>              reading.js readDocument edges, the priors in KHORA_PRIORS_DIR
//     lang <code> <testfile>      the codec on this machine for a language
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
const Z = process.env.ZENODOTUS_NATIVE || decodeURIComponent(new URL("../..", import.meta.url).pathname).replace(/\/$/, "");
const HOME = process.env.JANUS_PRIORS || `${process.env.HOME}/janus-main/priors`;
const UD = process.env.UD_TREEBANKS || "ud-treebanks";
const SETS = { "EWT-test": `${UD}/UD_English-EWT/en_ewt-ud-test.conllu`, PUD: `${UD}/UD_English-PUD/en_pud-ud-test.conllu` };
const at = (f) => import(path.join(Z, f));
const [arm, ...args] = process.argv.slice(2);

// gold: sentences with their text and words placed in it by character position
function gold(file) {
  const out = [];
  for (const block of fs.readFileSync(file, "utf8").split("\n\n")) {
    const lines = block.split("\n"); const text = lines.find((l) => l.startsWith("# text = "))?.slice(9); if (!text) continue;
    const toks = []; let pos = 0; const ranges = [];
    for (const l of lines) {
      if (!l || l.startsWith("#")) continue; const c = l.split("\t");
      if (c[0].includes("-")) { const [a, b] = c[0].split("-").map(Number); const i = text.indexOf(c[1], pos); if (i >= 0) { ranges.push({ a, b, i, form: c[1] }); } continue; }
      if (c[0].includes(".")) continue;
      const id = +c[0], form = c[1]; const r = ranges.find((x) => id >= x.a && id <= x.b);
      let start;
      if (r) { const from = id === r.a ? r.i : toks.at(-1).end; const j = text.indexOf(form, from); start = j >= 0 && j < r.i + r.form.length ? j : from; pos = r.i + r.form.length; toks.push({ id, form, lemma: c[2], upos: c[3], head: +c[6], deprel: c[7], start, end: Math.min(r.i + r.form.length, start + form.length) }); continue; }
      start = text.indexOf(form, pos); if (start < 0) start = pos; pos = start + form.length;
      toks.push({ id, form, lemma: c[2], upos: c[3], head: +c[6], deprel: c[7], start, end: start + form.length });
    }
    if (toks.length) out.push({ text, toks });
  }
  return out;
}
const side = (rel) => (/^[nc]subj/.test(rel) ? "subj" : /^(obj|iobj)$/.test(rel) ? "obj" : null);
const key = (t) => `${t.start}:${t.end}`;
const low = (s) => String(s).toLowerCase();
const triples = (toks) => {
  const out = [];
  for (const v of toks) { const kids = toks.filter((t) => t.head === v.id);
    for (const s of kids.filter((k) => side(k.deprel ?? "") === "subj")) for (const o of kids.filter((k) => side(k.deprel ?? "") === "obj" || /^obl/.test(k.deprel ?? ""))) out.push([low(s.form), low(v.form), low(o.form)]); }
  return out;
};
const words = (s) => new Set(low(s).split(/[^\p{L}\p{N}']+/u).filter(Boolean));
const holds = (edge, [s, v, o]) => words(edge[0]).has(s) && words(edge[1]).has(v) && words(edge[2]).has(o);
const prf = (hit, pred, goldN) => { const p = pred ? hit.p / pred : 0, r = goldN ? hit.r / goldN : 0; return { P: +(100 * p).toFixed(1), R: +(100 * r).toFixed(1), F1: +(p + r ? (200 * p * r) / (p + r) : 0).toFixed(1) }; };

/** score rows (UD-shaped, with start/end) per sentence */
function score(sents, rowsFor, { tripleList = null } = {}) {
  let n = 0, upos = 0, lemma = 0, uas = 0, las = 0, nNP = 0;
  const pair = { p: 0, r: 0 }, tri = { p: 0, r: 0 }; let pairPred = 0, pairGold = 0, triPred = 0, triGold = 0;
  sents.forEach((s, si) => {
    const rows = rowsFor(s, si) ?? []; const byKey = new Map(rows.filter((r) => r.start != null).map((r) => [key(r), r])); const rowById = new Map(rows.map((r) => [r.id, r])); const goldById = new Map(s.toks.map((t) => [t.id, t]));
    for (const g of s.toks) { n++; const r = byKey.get(key(g)); if (g.upos !== "PUNCT") nNP++; if (!r) continue;
      if (r.upos === g.upos) upos++; if (low(r.lemma ?? "") === low(g.lemma)) lemma++;
      if (g.upos === "PUNCT") continue; const gh = g.head ? key(goldById.get(g.head)) : "root", rh = r.head === 0 ? "root" : rowById.get(r.head) ? key(rowById.get(r.head)) : "none";
      if (gh === rh) { uas++; if (r.deprel === g.deprel) las++; } }
    const pairs = (toks, ids) => toks.filter((t) => side(t.deprel ?? "") && t.head && ids.get(t.head)).map((t) => `${key(ids.get(t.head))}|${side(t.deprel)}|${key(t)}`);
    const G = new Set(pairs(s.toks, goldById)), R = new Set(pairs(rows.filter((r) => r.start != null), rowById));
    pairGold += G.size; pairPred += R.size; for (const x of R) if (G.has(x)) { pair.p++; pair.r++; }
    const GT = triples(s.toks), RT = tripleList ? tripleList(s, si) : triples(rows).map((t) => [t[0], t[1], t[2]]);
    triGold += GT.length; triPred += RT.length;
    for (const e of RT) if (GT.some((g) => holds(e, g))) tri.p++; for (const g of GT) if (RT.some((e) => holds(e, g))) tri.r++;
  });
  return { sentences: sents.length, words: n, upos: +(100 * upos / n).toFixed(1), lemma: +(100 * lemma / n).toFixed(1), uas: +(100 * uas / nNP).toFixed(1), las: +(100 * las / nNP).toFixed(1),
    whoDidWhat: prf(pair, pairPred, pairGold), triples: { ...prf(tri, triPred, triGold), found: triPred, gold: triGold } };
}
const report = (label, set, r, extra = {}) => console.log("@@" + JSON.stringify({ arm: label, set, ...r, ...extra }));

const P = await at("adapters/text/english-parser.js");
const withOffsets = (text, analyseForms) => { const tk = P.tokenize(text); if (!tk.length) return []; return analyseForms(tk.map((t) => t.form)).map((r, i) => ({ ...r, start: tk[i].start, end: tk[i].end })); };

if (arm === "counts") {
  const pos = JSON.parse(fs.readFileSync(`${HOME}/pos-eng.json`, "utf8")).forms;
  const tag = (w) => { const c = pos[low(w)]; if (c) return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; return /^\p{Lu}/u.test(w) ? "PROPN" : /^[\p{P}\p{S}]+$/u.test(w) ? "PUNCT" : "NOUN"; };
  for (const [set, file] of Object.entries(SETS)) report("word counts", set, score(gold(file), (s) => {
    const rows = withOffsets(s.text, (forms) => forms.map((form, i) => ({ id: i + 1, form, lemma: low(form), upos: tag(form), head: null, deprel: "_" })));
    const nom = (r) => /^(NOUN|PROPN|PRON)$/.test(r.upos);
    rows.forEach((v, i) => { if (v.upos !== "VERB") return; const subj = rows.slice(0, i).reverse().find(nom), obj = rows.slice(i + 1).find(nom);
      if (subj && subj.head == null) { subj.head = v.id; subj.deprel = "nsubj"; } if (obj && obj.head == null) { obj.head = v.id; obj.deprel = "obj"; } });
    return rows; }));
} else if (arm === "train" || arm === "shipped") {
  const U = await at("adapters/text/ud-parser.js"); const lexFile = `${HOME}/unimorph-eng-pos.json.gz`;
  let model, label, extra = {};
  if (arm === "shipped") { label = "shipped parser"; model = U.loadModel(await U.readJsonMaybeGz(`${HOME}/ud-parser-eng-ewt.json.gz`), { lex: await U.loadLexiconFile(lexFile) }); }
  else {
    const { parseConllu } = await at("kernel/eot-rich.js"); const all = parseConllu(fs.readFileSync(`${UD}/UD_English-EWT/en_ewt-ud-train.conllu`, "utf8")).filter((s) => s.tokens.length && s.tokens.every((t) => t.head !== null));
    const N = args[0] === "all" ? all.length : +args[0], withLex = args[1] === "lex"; label = `parser ${N} sentences${withLex ? " + lexicon" : ""}`;
    const lex = withLex ? await U.loadLexiconFile(lexFile) : null; const t0 = Date.now();
    const json = U.train(all.slice(0, N), { iterations: 10, seed: "priors-need", lex, lexSource: withLex ? "unimorph-eng" : null, log: () => {} });
    extra = { trainedOn: N, trainSeconds: Math.round((Date.now() - t0) / 1000) }; model = U.loadModel(json, { lex });
  }
  for (const [set, file] of Object.entries(SETS)) report(label, set, score(gold(file), (s) => withOffsets(s.text, (forms) => U.analyse(model, forms))), extra);
} else if (arm === "system") {
  const G = await (await at("adapters/text/grammar-ud.js")).loadGrammar("en");
  for (const [set, file] of Object.entries(SETS)) report("system parser (grammar-ud:en)", set, G ? score(gold(file), (s) => G.rowsOf(s.text)) : { failed: "no English codec" });
} else if (arm === "reader") {
  const R = await at("reading.js"); const label = args[0];
  for (const [set, file] of Object.entries(SETS)) {
    const sents = gold(file).slice(0, +(args[1] ?? 600)); let text = ""; const starts = [];
    for (const s of sents) { starts.push(text.length); text += s.text + "\n\n"; }
    try {
      const t0 = Date.now(); const w = await R.readDocument(text, { language: "eng", lexicon: false, allowDegraded: true });
      const per = sents.map(() => []); // an edge's start is counted from the passage its ref names ("material#a-b"), not from the text (found 2026-11-30)
      for (const e of w.edges ?? []) { const sp = e.spans?.[0]; if (!sp) continue; const at = Number(/#(\d+)-/.exec(sp.ref ?? "")?.[1] ?? 0) + sp.start; let i = starts.length - 1; while (i > 0 && starts[i] > at) i--; per[i].push([e.end1, e.label, e.end2]); }
      const r = score(sents, () => [], { tripleList: (s, i) => per[i] });
      report(`relation reader, ${label}`, set, { sentences: r.sentences, triples: r.triples }, { readSeconds: Math.round((Date.now() - t0) / 1000), referents: w.cast?.length ?? 0, gaps: [...new Set((w.gaps ?? []).map((g) => g.gap))] });
    } catch (e) { report(`relation reader, ${label}`, set, { failed: String(e.message).replace(/\s+/g, " ").slice(0, 200) }); }
  }
} else if (arm === "lang") {
  const [code, file] = args;
  const G = await at("adapters/text/grammar-ud.js"); const g = await G.loadGrammar(code, { priors: HOME });
  if (!g) report(`codec ${code}`, path.basename(file), { failed: "no codec" });
  else { const sents = gold(file).slice(0, 1000); report(`codec ${code}`, path.basename(file), score(sents, (s) => { const rows = g.rowsOf(s.text); let pos = 0; return rows.map((r) => { if (r.start != null) return r; const i = s.text.indexOf(r.form, pos); if (i < 0) return { ...r, start: null }; pos = i + r.form.length; return { ...r, start: i, end: pos }; }); })); }
}
process.exit(0);
