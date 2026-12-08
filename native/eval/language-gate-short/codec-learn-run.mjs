// codec-learn-run.mjs — the system learns codecs on topics it is only NAMED (native/chat/codec-learn.mjs): it finds the aligned pairs itself (Wikidata, read-only), lets the structure emerge against a shuffled null, tests the round trip and judges by the owner's codec test.
//   node eval/language-gate-short/codec-learn-run.mjs [--out file]    EXPLORATORY, one run, 500 pairs per topic at most, nothing downloaded beyond those queries; independent givers only CHECK the result.
import fs from "node:fs";
const ROOT = new URL("../../../", import.meta.url).pathname, outI = process.argv.indexOf("--out");
const L = await import(ROOT + "../the-fold/chat/codec-learn.mjs"), { priorJson } = await import(ROOT + "native/the-fold/prior-source.mjs");
const elements = priorJson("notation-chem_smiles-elements.json"), symbolSet = new Set(Array.isArray(elements?.symbols) ? elements.symbols : Object.keys(elements?.symbols ?? {}));
const icu = new Intl.DisplayNames(["en"], { type: "language" });
const GIVERS = { "element symbol": symbolSet.size ? { name: "janus's chem element prior (PubChem periodic table): is the learned symbol a real element symbol", check: (p) => symbolSet.has(p.b) } : null,
  "ISO 639-1 language code": { name: "ICU's English language names (Node): does the code name the same language", check: (p) => { try { const n = icu.of(p.b); return n && n !== p.b ? n.toLowerCase() === p.a.toLowerCase() || p.a.toLowerCase().includes(n.toLowerCase()) || n.toLowerCase().includes(p.a.toLowerCase()) : null; } catch { return null; } } } };
const TOPICS = ["element symbol", "IATA airport code", "ISO 639-1 language code", "ISO 4217 currency code", "ISO 3166-1 alpha-3 code", "metaphor", "money"], out = {};
for (const topic of TOPICS) {
  const t0 = Date.now(), l = await L.learnCodec({ topic, giver: GIVERS[topic] ?? null }); out[topic] = { ms: Date.now() - t0, status: l.status, gap: l.gap ?? null, why: l.why ?? null, source: l.source ?? null, pairs: l.pairs ?? 0, standing: l.test?.standing, testWhy: l.test?.why, roundTrip: l.test?.roundTrip?.loss ?? null, structure: l.structure, check: l.check, sample: (l.table ?? []).slice(0, 6) };
  if (topic === "element symbol" && l.status === "learned") { const have = new Set((l.table ?? []).map(([, b]) => b)); out[topic].elementCoverage = { independentTable: symbolSet.size, covered: [...symbolSet].filter((x) => have.has(x)).length, learnedExtras: (l.table ?? []).filter(([, b]) => !symbolSet.has(b)).length, extras: (l.table ?? []).filter(([, b]) => !symbolSet.has(b)).slice(0, 8).map(([a, b]) => `${a}=${b}`) }; }
  console.log(`\n== ${topic}: ${l.status}${l.gap ? " (" + l.gap + ")" : ""}  ${Date.now() - t0} ms`);
  if (l.status === "learned") { console.log(`   ${l.source.property} "${l.source.name}" — ${l.source.description}`); console.log(`   ${l.pairs} pairs; sample ${JSON.stringify(out[topic].sample)}`); console.log(`   round trip ${JSON.stringify(out[topic].roundTrip)}`); console.log(`   structure ${JSON.stringify(Object.fromEntries(Object.entries(l.structure.features).map(([k, v]) => [k, `${v.observed} vs null ${v.nullMean} (q ${v.nullQuantile})${v.admitted ? " ADMITTED" : ""}`])))}  format ${JSON.stringify(l.structure.format)}`); if (l.check) console.log(`   independent check: ${JSON.stringify(l.check)}`); if (out[topic].elementCoverage) console.log(`   coverage of the independent table: ${JSON.stringify(out[topic].elementCoverage)}`); console.log(`   codec test: ${l.test.standing}: ${l.test.why}`); }
  else console.log(`   ${l.why}; codec test: ${l.test?.standing}: ${l.test?.why}`);
}
if (outI > 0) fs.writeFileSync(process.argv[outI + 1], JSON.stringify({ at: new Date().toISOString(), split: "EXPLORATORY: one run, read-only Wikidata, 500 pairs at most", topics: out }, null, 1) + "\n");
process.exit(0);
