import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..");
const KHORA = process.env.KHORA_HOME ? path.resolve(process.env.KHORA_HOME) : path.join(ROOT, "..", "khora");
const { languageOf } = await import(path.join(KHORA, "native/adapters/text/language-gate.mjs"));
const { identifyLanguage } = await import(path.join(KHORA, "native/the-fold/langid.mjs"));
const { classifyWord } = await import(path.join(KHORA, "native/adapters/text/wordclass.js"));
const { givenNames } = await import(path.join(KHORA, "native/adapters/text/recase.mjs"));
const { priorsFor } = await import(path.join(KHORA, "native/the-fold/read-core.mjs"));
const { stemOf } = await import(path.join(KHORA, "native/the-fold/language-grammar.js"));
const eng = priorsFor("eng");
const countOf = (w) => { const c = classifyWord(w, { posPrior: eng.posPrior }); return c?.found ? c.total : 0; };
const pcache = new Map();
const knownIn = (w, stem) => { if (!pcache.has(stem)) { let p = null; try { p = priorsFor(stem)?.posPrior ?? null; } catch {} pcache.set(stem, p); } const p = pcache.get(stem); if (!p) return null; const c = classifyWord(w, { posPrior: p }); return c?.found ? c.total : 0; };
const names = givenNames(); const isName = (w) => !!names?.has(w);
const src = JSON.parse(fs.readFileSync(process.argv[2] ?? "/tmp/zd-source.json", "utf8"));
const nl = (src.entries ?? []).filter((e) => !(e.body || {}).language);
const LIMIT = Number(process.argv[3] ?? 0) || nl.length;
const body = (t) => t.startsWith("---\n") ? (t.slice(4).split("\n---\n")[1] ?? t) : t;
const by = {}; let recovered = 0, gap = 0, noCodec = 0; const rows = [];
for (const e of nl.slice(0, LIMIT)) {
  const rel = e.body.path; let text = ""; try { text = fs.readFileSync(path.join(ROOT, rel), "utf8"); } catch { rows.push({ path: rel, gap: "unreadable" }); gap++; continue; }
  const probe = body(text).slice(0, 1500);
  const lang = languageOf(probe, { countOf, knownIn, isName, identify: (t, o) => identifyLanguage(t, o) });
  const stem = lang.language ? stemOf(lang.language) : null;
  const verdict = lang.language && stem ? "recovered" : lang.language ? "no_codec" : "undetected";
  if (verdict === "recovered") { recovered++; by[stem] = (by[stem] || 0) + 1; } else if (verdict === "no_codec") noCodec++; else gap++;
  rows.push({ path: rel, language: lang.language, stem, verdict, evidence: lang.evidence, detail: lang.detail, candidate: lang.candidate ?? null });
}
const out = { schema: "CorpusLanguageInference@1", built: new Date().toISOString(), considered: Math.min(LIMIT, nl.length), recovered, no_codec: noCodec, undetected: gap, by_stem: by, rows };
fs.writeFileSync(path.join(ROOT, "manifests", "corpus-language-inference.json"), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ considered: out.considered, recovered, no_codec: noCodec, undetected: gap, by_stem: by }, null, 1));
