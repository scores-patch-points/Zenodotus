import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..");
const KHORA = process.env.KHORA_HOME ? path.resolve(process.env.KHORA_HOME) : path.join(ROOT, "..", "khora");
const { periodsIn, monthTable } = await import(path.join(KHORA, "native/adapters/text/figure-period.en.js"));
const { readFramed } = await import(path.join(KHORA, "native/the-fold/read-framed.mjs"));
const timePrior = JSON.parse(fs.readFileSync(process.env.KHORA_PRIORS_DIR + "/time-prior.json", "utf8"));
const months = monthTable(timePrior);
const cp = path.join(ROOT, "..", "zenodotus-pharos", "ingest-checkpoint.jsonl");
const docs = fs.readFileSync(cp, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const LIMIT = Number(process.argv[2] ?? 5);
const out = { schema: "CorpusTimeGate@1", built: new Date().toISOString(), docs: 0, frames: 0, explicit: 0, anaphoric: 0, unresolved: 0, gaps: {}, examples: [], rows: [] };
let n = 0;
for (const d of docs) {
  if (n >= LIMIT) break;
  const f = path.join(ROOT, d.path); let text; try { text = fs.readFileSync(f, "utf8").slice(0, 20000); } catch { continue; }
  if (!/ended |as of |\b(?:19|20)\d{2}\b/.test(text)) continue;      // a dated doc
  const periods = periodsIn(text, months, { gaps: [] });
  if (!periods.length) continue;
  let w; try { w = await readFramed(text, { language: "eng" }); } catch { continue; }
  const sents = w.sentences || []; const frames = (w.frames?.frames) || [];
  out.docs++; n++;
  for (const fr of frames) {
    out.frames++;
    const s = sents[fr.order]; if (!s) { out.unresolved++; continue; }
    const so = s.offset ?? 0, se = so + (s.text?.length ?? 0);
    const inSent = periods.filter((p) => p.a >= so && p.a < se);
    let t = null;
    if (inSent.length) { t = { basis: "explicit", end: inSent[0].end, kind: inSent[0].kind, months: inSent[0].months ?? null, span: [inSent[0].a, inSent[0].b], text: inSent[0].text }; out.explicit++; }
    else { const before = periods.filter((p) => p.b <= so); if (before.length) { const g = before[before.length - 1]; t = { basis: "anaphoric", end: g.end, kind: g.kind, months: g.months ?? null, span: [g.a, g.b], text: g.text }; out.anaphoric++; } else out.unresolved++; }
    if (t && out.examples.length < 5) out.examples.push({ kriya: fr.kriya, time: t.end, basis: t.basis, span: t.text });
    out.rows.push({ path: d.path, kriya: fr.kriya, time: t ? t.end : null, basis: t ? t.basis : null });
  }
}
fs.writeFileSync(path.join(ROOT, "manifests", "corpus-time-gate.json"), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ docs: out.docs, frames: out.frames, explicit: out.explicit, anaphoric: out.anaphoric, unresolved: out.unresolved, examples: out.examples }, null, 1));
