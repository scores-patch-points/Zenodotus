// eval/english-codec/hyphen-policy.mjs — tokenizer variants for hyphens, judged on the words OUTSIDE hyphenated compounds (so neither
// variant is rewarded just for matching the treebank's cut). node native/eval/english-codec/hyphen-policy.mjs <file.conllu>…
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { parseConllu } = await import(`${R}/kernel/eot-rich.js`), G = await import(`${R}/adapters/text/grammar-ud.js`), U = await import(`${R}/adapters/text/ud-parser.js`), T = await import(`${R}/adapters/text/ud-tokenize.js`);
const { priorsHome } = await import(`${R}/the-fold/prior-source.mjs`), home = priorsHome().dir, g0 = await G.loadGrammar("en"), model = U.loadModel(await U.readJsonMaybeGz(g0.parser.file), { lex: await U.loadLexiconFile(path.join(home, "unimorph-eng-pos.json.gz")), morphology: await U.readJsonMaybeGz(path.join(home, "morphology-eng.json")) });
const base = await U.readJsonMaybeGz(g0.parser.tokenizer);
const V = { cut: { ...base, splitHyphens: true }, whole: { ...base, splitHyphens: false } };
const gram = Object.fromEntries(Object.entries(V).map(([k, j]) => [k, G.makeGrammar("en", { model, tokenizer: T.loadTokenizer(j) })]));
const goldRows = (s) => { let at = 0; return s.tokens.map((t) => { const i = s.text.indexOf(t.form, at), start = i >= 0 ? i : at, end = i >= 0 ? i + t.form.length : at; if (i >= 0) at = end; return { id: t.id, form: t.form, lemma: t.lemma, upos: t.upos, feats: t.feats || "_", head: t.head, deprel: t.deprel, start, end }; }); };
// claims compared by relation and end heads, a head read as the whole hyphenated word it is part of, so both variants can meet the gold tree
const wordAt = (text, rows, e) => { if (!e || e.hid == null) return e?.head ?? null; const r = rows.find((x) => x.id === e.hid); if (!r) return e.head; let a = r.start, b = r.end; while (a > 0 && !/\s/.test(text[a - 1]) && (text[a - 1] === "-" || text[a] === "-" || /[\p{L}\p{N}]/u.test(text[a - 1]))) a--; while (b < text.length && !/\s/.test(text[b]) && (text[b] === "-" || text[b - 1] === "-" || /[\p{L}\p{N}]/u.test(text[b]))) b++; const w = text.slice(a, b); return w.includes("-") ? w.toLowerCase() : e.head; };
for (const file of process.argv.slice(2)) {
  const sents = parseConllu(fs.readFileSync(file, "utf8")).filter((s) => s.text && s.tokens.length && s.tokens.every((t) => t.head !== null));
  const out = {};
  for (const k of Object.keys(V)) out[k] = { sentencesWithCompound: 0, outside: 0, upos: 0, uas: 0, las: 0, claimsHit: 0, claimsPred: 0, claimsGold: 0 };
  for (const s of sents) {
    const gr = goldRows(s), glued = (x, y) => x && y && x.end === y.start;
    const inC = new Set(); gr.forEach((r, i) => { if (r.form === "-" && glued(gr[i - 1], r) && glued(r, gr[i + 1])) { inC.add(r.id); inC.add(gr[i - 1].id); inC.add(gr[i + 1].id); } });
    if (!inC.size) continue;
    for (const k of Object.keys(V)) {
      const rows = gram[k].rowsOf(s.text), o = out[k]; o.sentencesWithCompound++;
      for (const t of gr) { if (inC.has(t.id) || t.upos === "PUNCT") continue; o.outside++; const p = rows.find((r) => r.start === t.start && r.end === t.end); if (!p) continue; if (p.upos === t.upos) o.upos++;
        const h = t.head === 0 ? null : gr.find((x) => x.id === t.head), ph = p.head === 0 ? null : rows.find((r) => r.id === p.head);
        if (t.head === 0 ? p.head === 0 : ph && ph.start <= h.start && h.end <= ph.end) { o.uas++; if (p.deprel === t.deprel) o.las++; } }
      const key = (rs, c) => JSON.stringify([c.rel, wordAt(s.text, rs, c.ARG0), wordAt(s.text, rs, c.ARG1)]);
      const ref = gram.cut.claimsOf(s.text, gr).filter((c) => c.rel !== "fig").map((c) => key(gr, c)), pred = gram[k].claimsOf(s.text, rows).filter((c) => c.rel !== "fig").map((c) => key(rows, c));
      const m = new Map(); for (const x of ref) m.set(x, (m.get(x) ?? 0) + 1); for (const x of pred) if (m.get(x) > 0) { m.set(x, m.get(x) - 1); o.claimsHit++; } o.claimsPred += pred.length; o.claimsGold += ref.length;
    }
  }
  console.log(file.split("/").pop(), "(sentences holding a hyphenated compound; words outside the compounds)"); console.table(out);
}
