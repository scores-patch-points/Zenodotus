// karaka-attune-run.mjs — learn a language's marker-to-kāraka table from parallel treebanks (native/chat/karaka-attune.mjs) and print what emerged and how it scores on held-out pairs.
//   FOLD_UD_CODECS=<cache> node eval/language-gate-short/karaka-attune-run.mjs spa fra ita [--out <dir>]
// EXPLORATORY: one run per language, PUD (CC BY-SA 3.0; the Italian one CC BY-NC-SA) read locally, nothing fetched. The giver is the English reader's own roles, so the score is "the role English also holds in that sentence", not a gold alignment.
process.env.KHORA_NO_PHAROS_GATE ??= "1";
import fs from "node:fs"; import path from "node:path";
const ROOT = new URL("../../../", import.meta.url).pathname, WS = path.resolve(ROOT, ".."), outI = process.argv.indexOf("--out"), langs = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && all[i - 1] !== "--out");
const READING = await import(ROOT + "native/reading.js"), A = await import(ROOT + "../the-fold/chat/karaka-attune.mjs"), { codecCache } = await import(ROOT + "native/adapters/text/grammar-ud.js");
const PUD = { eng: "UD_English-PUD/en_pud-ud-test.conllu", spa: "UD_Spanish-PUD/es_pud-ud-test.conllu", fra: "UD_French-PUD/fr_pud-ud-test.conllu", ita: "UD_Italian-PUD/it_pud-ud-test.conllu", por: "UD_Portuguese-PUD/pt_pud-ud-test.conllu" };
const en = await READING.rowsOfFor("eng"); const results = {};
for (const code of langs) {
  const p = await READING.rowsOfFor(code); if (p.gap || !p.rowsOf) { console.log(code, "no parser:", String(p.gap).slice(0, 100)); results[code] = { gap: "no_codec", why: p.gap }; continue; }
  const t0 = Date.now(), a = A.learnAttune({ code, foreignFile: `${WS}/ud-treebanks/${PUD[code]}`, englishFile: `${WS}/ud-treebanks/${PUD.eng}`, foreignRowsOf: (t) => p.rowsOf(t), englishRowsOf: (t) => en.rowsOf(t) });
  results[code] = { ms: Date.now() - t0, pairs: a.giver.pairs, nullThreshold: a.nullThreshold, tried: a.tried, evaluation: a.evaluation, markers: Object.fromEntries(Object.entries(a.markers).map(([m, rs]) => [m, Object.entries(rs).map(([r, s]) => `${r} p=${s.p} n=${s.n} lift=${s.lift}`)])) };
  if (outI > 0) A.saveAttune(a, process.argv[outI + 1]);
  console.log(`\n== ${code}: ${a.giver.pairs} pairs, ${Date.now() - t0} ms, null threshold (max lift, 95%) ${a.nullThreshold}, ${a.tried} marker-role pairs tried`);
  console.log("held out:", JSON.stringify(a.evaluation));
  for (const [m, rs] of Object.entries(results[code].markers)) console.log(`   ${m.padEnd(8)} ${rs.join(" | ")}`);
}
if (outI > 0) fs.writeFileSync(path.join(process.argv[outI + 1], "karaka-attune-run.json"), JSON.stringify(results, null, 1) + "\n");
process.exit(0);
