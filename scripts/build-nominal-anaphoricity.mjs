#!/usr/bin/env node
// build-nominal-anaphoricity.mjs — builds native/adapters/text/anaphoricity/nominal-weights.json (NominalLink@1) from gold coreference.
//   node scripts/build-nominal-anaphoricity.mjs [--allow-noncommercial] [--out file]        (COREFUD_DIR = the CorefUD 1.3 public data directory)
// WHAT IT LEARNS: a logistic model of ANAPHORICITY for a common-noun mention that has an earlier mention of the same head noun: is it a mention of the entity of that earlier mention (a link) or something new?
// The features come from the module itself (native/adapters/text/nominal-link.js featuresOf), computed here on the GOLD parse of the train files and, at read time, on the reader's own rows. THE LICENCE GATE: the licence of
// each corpus is read from its README ("License: ..."), never typed here; a corpus under a non-commercial licence is NOT trained on unless --allow-noncommercial is given (a weight file is a derived statistic; whether such a
// licence follows it is the owner's to settle). By default this trains on LitBank (CC BY 4.0) and measures on LitBank and GUM dev (GUM, CC BY-NC-SA 4.0, is evaluation-only). EXPLORATORY numbers (CorefUD DEV, read once per build).
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url"; import { execSync } from "node:child_process";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..");
const args = process.argv.slice(2), ALLOW_NC = args.includes("--allow-noncommercial"), OUT = args.includes("--out") ? args[args.indexOf("--out") + 1] : path.join(ROOT, "native", "adapters", "text", "anaphoricity", "nominal-weights.json");
const DATA = process.env.COREFUD_DIR ?? `${process.env.WORKSPACE_DIR ?? `${process.env.HOME}/workspace`}/corefud/CorefUD-1.3-public/data`;
const { featuresOf, makeNominalLinker, FEATURE_NAMES } = await import("file://" + ROOT + "/native/adapters/text/nominal-link.js");
const SETS = { "LitBank (English)": { dir: "CorefUD_English-LitBank", stem: "en_litbank-corefud" }, "GUM (English)": { dir: "CorefUD_English-GUM", stem: "en_gum-corefud" } };
const licenceOf = (dir) => { try { return (fs.readFileSync(path.join(DATA, dir, "README.md"), "utf8").match(/^License:\s*(.+)$/m) ?? [])[1]?.trim() ?? null; } catch { return null; } };   // regex-ok: the README's licence line
const isNC = (lic) => !lic || /NC/.test(lic);   // an unknown licence counts as non-commercial until it is read   // regex-ok: a licence name
const fileOf = (S, split) => path.join(DATA, S.dir, `${S.stem}-${split}.conllu`), sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
function parse(file) {
  const docs = []; let doc = null, sent = null;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (line.startsWith("# newdoc")) { doc = { sents: [] }; docs.push(doc); continue; } if (line === "") { sent = null; continue; } if (line.startsWith("#")) continue;
    const c = line.split("\t"); if (!/^\d+(\.\d+)?$/.test(c[0])) continue;   // regex-ok: a CoNLL-U token id, not language
    if (!sent) { sent = { rows: [], mentions: [], stack: [] }; (doc ?? (doc = { sents: [] }, docs.push(doc))).sents.push(sent); }
    const zero = c[0].includes("."); sent.rows.push({ id: zero ? -1 : +c[0], form: c[1], lemma: c[2], upos: c[3], feats: c[5] === "_" ? "" : c[5], head: zero ? -1 : +c[6], deprel: zero ? "" : c[7], zero }); const ent = (c[9].split("|").find((x) => x.startsWith("Entity=")) ?? "").slice(7), ix = sent.rows.length - 1;
    for (let k = 0; k < ent.length;) { if (ent[k] === "(") { let j = k + 1; while (j < ent.length && ent[j] !== "(" && ent[j] !== ")") j++; sent.stack.push({ id: ent.slice(k + 1, j).split("-")[0], start: ix }); k = j; } else if (ent[k] === ")") { const m = sent.stack.pop(); if (m) sent.mentions.push({ ...m, end: ix }); k++; } else k++; }
  }
  return docs;
}
const headOf = (s, m) => { const rows = s.rows.slice(m.start, m.end + 1), ids = new Set(rows.map((x) => x.id)); return rows.find((x) => !ids.has(x.head)) ?? rows[rows.length - 1]; };
/** the cases: every common-noun mention with an earlier mention of the same head lemma: { x, y }, y = the entity of the most recent same-head mention is this mention's entity; prev and k as the read will compute them for a string-clustered being */
function cases(docs) {
  const out = [];
  for (const d of docs) { const prior = new Map();   // entity -> [{ si, at, lemma, dc }]
    for (let si = 0; si < d.sents.length; si++) { const s = d.sents[si];
      for (const m of [...s.mentions].sort((a, b) => a.start - b.start)) { const h = headOf(s, m), lemma = String(h.lemma).toLowerCase();
        if (h.upos === "NOUN" && !h.zero) {
          const cands = [...prior].map(([id, ms]) => ({ id, ms: ms.filter((x) => x.lemma === lemma) })).filter((c) => c.ms.length);
          if (cands.length) { const best = cands.map((c) => ({ id: c.id, last: c.ms.reduce((a, x) => (x.si * 100000 + x.at > a.si * 100000 + a.at ? x : a)), n: c.ms.length })).sort((a, b) => (b.last.si * 100000 + b.last.at) - (a.last.si * 100000 + a.last.at))[0];
            const f = featuresOf({ rows: s.rows, head: h, sentence: si, prev: { sentence: best.last.si, dc: best.last.dc }, k: best.n }); out.push({ x: f.x, y: best.id === m.id ? 1 : 0 }); } }
        const f0 = h.upos === "NOUN" && !h.zero ? featuresOf({ rows: s.rows, head: h, sentence: si, prev: null, k: 0 }) : { dc: 0 };
        (prior.get(m.id) ?? prior.set(m.id, []).get(m.id)).push({ si, at: m.start, lemma, dc: f0.dc }); } } }
  return out;
}
const wilson = (k, n) => { if (!n) return null; const z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [+((c - m) / d).toFixed(2), +((c + m) / d).toFixed(2)]; };
const info = Object.fromEntries(Object.entries(SETS).map(([n, S]) => [n, { ...S, licence: licenceOf(S.dir) }])), trainSets = [], refused = [];
for (const [n, S] of Object.entries(info)) { if (isNC(S.licence) && !ALLOW_NC) refused.push({ name: n, licence: S.licence, reason: "non-commercial or unknown licence: evaluation only (use --allow-noncommercial to train on it)" }); else trainSets.push(n); }
const train = trainSets.flatMap((n) => cases(parse(fileOf(info[n], "train")))), sig = (z) => 1 / (1 + Math.exp(-z)), NF = FEATURE_NAMES.length, w = new Float64Array(NF);
for (let ep = 0; ep < 500; ep++) { const g = new Float64Array(NF); for (const c of train) { const p = sig(c.x.reduce((a, v, i) => a + v * w[i], 0)); for (let i = 0; i < NF; i++) g[i] += (c.y - p) * c.x[i]; } for (let i = 0; i < NF; i++) w[i] += 0.5 * (g[i] / train.length - 1e-3 * w[i]); }
const weights = Array.from(w, (v) => +v.toFixed(4)), linker = makeNominalLinker({ table: { schema: "NominalLink@1", weights } });
const devOf = (names) => names.flatMap((n) => cases(parse(fileOf(info[n], "dev")))), evaluate = (dev) => { const P = dev.map((c) => linker.probability(c.x)), kept = dev.filter((c, i) => P[i] > 0.5), keptRight = kept.reduce((a, c) => a + c.y, 0), all = dev.reduce((a, c) => a + c.y, 0), brier = dev.reduce((a, c, i) => a + (P[i] - c.y) ** 2, 0) / dev.length, base = all / dev.length, brier0 = dev.reduce((a, c) => a + (base - c.y) ** 2, 0) / dev.length;
  const bins = [0, 0.2, 0.4, 0.6, 0.8].map((lo) => { const idx = dev.map((c, i) => i).filter((i) => P[i] >= lo && P[i] < lo + 0.2 + (lo === 0.8 ? 1e-9 : 0)); return { bin: `${lo.toFixed(1)}-${(lo + 0.2).toFixed(1)}`, n: idx.length, stated: idx.length ? +(idx.reduce((a, i) => a + P[i], 0) / idx.length).toFixed(2) : null, right: idx.length ? +(idx.reduce((a, i) => a + dev[i].y, 0) / idx.length).toFixed(2) : null }; });
  return { cases: dev.length, stringRung: { links: dev.length, right: all, precision: +(all / dev.length).toFixed(2), wilson: wilson(all, dev.length) }, learned: { links: kept.length, right: keptRight, precision: kept.length ? +(keptRight / kept.length).toFixed(2) : null, wilson: wilson(keptRight, kept.length), keepsOfTheRightLinks: +(keptRight / all).toFixed(2), dropsOfTheWrongLinks: +(((dev.length - all) - (kept.length - keptRight)) / (dev.length - all)).toFixed(2) }, brier: +brier.toFixed(3), brierConstant: +brier0.toFixed(3), calibration: bins }; };
const measured = { split: "EXPLORATORY (CorefUD 1.3 DEV; the one-half level declared before the first run; gold-parse features)", dev: { "LitBank + GUM": evaluate(devOf(["LitBank (English)", "GUM (English)"])), "LitBank": evaluate(devOf(["LitBank (English)"])), "GUM": evaluate(devOf(["GUM (English)"])) } };
const table = { schema: "NominalLink@1", language: "en", featureNames: FEATURE_NAMES, weights, level: 0.5, levelWhy: "a link is made when it is more likely than not: the one-half decision level, not a tuned number", optimiser: { passes: 500, step: 0.5, l2: 0.001, note: "fixed, not tuned" },
  provenance: { builtBy: "scripts/build-nominal-anaphoricity.mjs", when: new Date().toISOString(), commit: (() => { try { return execSync("git rev-parse --short HEAD", { cwd: ROOT }).toString().trim(); } catch { return "unknown"; } })(), allowNoncommercial: ALLOW_NC, trainedOn: trainSets.map((n) => ({ name: n, licence: info[n].licence, file: path.basename(fileOf(info[n], "train")), sha256: sha(fileOf(info[n], "train")) })), trainedCases: train.length, notTrainedOn: refused, credit: "CorefUD 1.3 (Nedoluzhko et al., LINDAT/CLARIAH-CZ); LitBank (Bamman et al.); each under the licence recorded above" }, measured };
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(table, null, 1) + "\n");
const f = (r) => `${r.cases} cases; string rung ${Math.round(100 * r.stringRung.precision)}%; learned links ${r.learned.links}, right ${Math.round(100 * (r.learned.precision ?? 0))}% ${JSON.stringify(r.learned.wilson)}, keeps ${Math.round(100 * r.learned.keepsOfTheRightLinks)}% of the right links, drops ${Math.round(100 * r.learned.dropsOfTheWrongLinks)}% of the wrong; Brier ${r.brier} against ${r.brierConstant}`;
console.log(`trained on ${trainSets.join(", ")} (${train.length} cases); evaluation-only: ${refused.map((r) => `${r.name} (${r.licence})`).join(", ") || "none"}\nDEV LitBank + GUM: ${f(measured.dev["LitBank + GUM"])}\nDEV LitBank: ${f(measured.dev.LitBank)}\nDEV GUM: ${f(measured.dev.GUM)}\nweights ${FEATURE_NAMES.map((n, i) => `${n} ${weights[i]}`).join("; ")}\nwrote ${OUT}`);
