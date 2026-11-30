// eval/english-codec/others-unchanged.mjs — the languages that were already read by grammar-ud.js must read EXACTLY as before: the same raw
// sentences through the old and the new grammar-ud.js, rows and claims compared byte for byte.
//   node native/eval/english-codec/others-unchanged.mjs --old=<checkout> --ud=<treebanks dir> [--n=500]
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL, fileURLToPath } from "node:url";
import { parseConllu } from "../../kernel/eot-rich.js";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const A = await import(pathToFileURL(path.join(arg("old"), "native/adapters/text/grammar-ud.js")).href), B = await import(pathToFileURL(path.join(ROOT, "adapters/text/grammar-ud.js")).href);
const { priorsHome } = await import(pathToFileURL(path.join(ROOT, "the-fold/prior-source.mjs")).href);
const N = Number(arg("n", "500")), out = {};
for (const [lang, bank] of [["es", "UD_Spanish-PUD"], ["fr", "UD_French-PUD"], ["de", "UD_German-GSD"], ["ja", "UD_Japanese-PUD"]]) {
  const dir = path.join(arg("ud"), bank); if (!fs.existsSync(dir)) { out[lang] = { gap: `${bank} is not here` }; continue; }
  const f = fs.readdirSync(dir).find((x) => x.endsWith("-ud-dev.conllu")) ?? fs.readdirSync(dir).find((x) => x.endsWith("-ud-test.conllu"));
  const a = await A.loadGrammar(lang, { priors: priorsHome().dir }), b = await B.loadGrammar(lang); if (!a || !b) { out[lang] = { gap: `no codec (old ${!!a}, new ${!!b})` }; continue; }
  const sents = parseConllu(fs.readFileSync(path.join(dir, f), "utf8")).filter((s) => s.text).slice(0, N);
  let rows = 0, claims = 0, n = 0, prev = [], examples = [];
  for (const s of sents) {
    const ra = a.rowsOf(s.text), rb = b.rowsOf(s.text); if (JSON.stringify(ra) !== JSON.stringify(rb)) rows++;
    const ctx = { title: sents[0].text, previous: prev.slice(-1) };
    const ca = JSON.stringify([a.claimsOf(s.text, ra), a.claimsOf(s.text, { rows: ra, context: ctx })]), cb = JSON.stringify([b.claimsOf(s.text, rb), b.claimsOf(s.text, { rows: rb, context: ctx })]);
    n += a.claimsOf(s.text, ra).length; if (ca !== cb) { claims++; if (examples.length < 3) { let i = 0; while (ca[i] === cb[i]) i++; examples.push({ text: s.text, old: ca.slice(i - 60, i + 80), new: cb.slice(i - 60, i + 80) }); } }
    prev.push(s.text);
  }
  out[lang] = { file: f, sentences: sents.length, claimsRead: n, sentencesWithDifferentRows: rows, sentencesWithDifferentClaims: claims, ...(examples.length ? { examples } : {}) };
}
console.log(JSON.stringify(out, null, 1));
