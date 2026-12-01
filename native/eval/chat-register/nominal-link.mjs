// EXPLORATORY (the features, the model and the one-half decision level were fixed before the run; fitted on the TRAIN files of CorefUD 1.3 English LitBank + GUM, scored once on their DEV files). THE NEXT RUNG, third try: noun phrases, every common-noun mention (not only definites), with the determiner class as features.
// nominal-heads.mjs found that linking every definite description to the most recent same-head mention is right only 57% (LitBank dev) and 52% (GUM dev) of the time: about half the definites introduce something new or mean another
// entity with the same noun. The question is ANAPHORICITY: given a definite NP with an earlier mention of the same head noun, is it a mention of that entity? Generic features, nothing about a word list:
//   distance in sentences to the last same-head mention (log), whether that mention was indefinite ("a man" then "the man"), whether the NP has a post-modifier (nmod / acl: "the president of France" is rarely anaphoric),
//   how many earlier mentions share the head (log), and whether exactly one entity has that head. A logistic model fitted on the train files; a link is made when its probability is above one half. Scored by link precision,
//   the links it makes, and what fraction of the string rung's right links it keeps. (Features use the gold parse of the evaluation file: an upper bound for a system that must read them from its own rows.)
//   node eval/chat-register/nominal-link.mjs
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { execSync } from "node:child_process";
import { readerStamp } from "./reader-stamp.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..", "..", "..");
const DATA = process.env.COREFUD_DIR ?? `${process.env.WORKSPACE_DIR ?? `${process.env.HOME}/workspace`}/corefud/CorefUD-1.3-public/data`;
const SETS = { LitBank: ["en_litbank", "CorefUD_English-LitBank"], GUM: ["en_gum", "CorefUD_English-GUM"] };
const wilson = (k, n) => { if (!n) return null; const z = 1.96, p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [+((c - m) / d).toFixed(2), +((c + m) / d).toFixed(2)]; };
function parse(file) {
  const docs = []; let doc = null, sent = null;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (line.startsWith("# newdoc")) { doc = { sents: [] }; docs.push(doc); continue; } if (line === "") { sent = null; continue; } if (line.startsWith("#")) continue;
    const c = line.split("\t"); if (!/^\d+(\.\d+)?$/.test(c[0])) continue;   // regex-ok: a CoNLL-U token id, not language
    if (!sent) { sent = { toks: [], mentions: [], stack: [] }; (doc ?? (doc = { sents: [] }, docs.push(doc))).sents.push(sent); }
    const zero = c[0].includes("."), t = { i: sent.toks.length, id: c[0], form: c[1], lemma: c[2], upos: c[3], head: c[6], deprel: zero ? "" : c[7], zero }; sent.toks.push(t);
    const ent = (c[9].split("|").find((x) => x.startsWith("Entity=")) ?? "").slice(7);
    for (let k = 0; k < ent.length;) { if (ent[k] === "(") { let j = k + 1; while (j < ent.length && ent[j] !== "(" && ent[j] !== ")") j++; sent.stack.push({ id: ent.slice(k + 1, j).split("-")[0], start: t.i }); k = j; } else if (ent[k] === ")") { const m = sent.stack.pop(); if (m) sent.mentions.push({ ...m, end: t.i }); k++; } else k++; }
  }
  return docs;
}
const headOf = (s, m) => { const toks = s.toks.slice(m.start, m.end + 1), ids = new Set(toks.map((x) => x.id)); return toks.find((x) => !ids.has(x.head)) ?? toks[0]; };
const detOf = (s, m) => { const hd = headOf(s, m), d = s.toks.find((t) => t.head === hd.id && /^(det|nmod:poss)$/.test(t.deprel) && (t.upos === "DET" || t.upos === "PRON" || t.upos === "PROPN")); return d ? d.form.toLowerCase() : ""; };   // regex-ok: UD relation labels
const detClass = (d) => (d === "the" ? 1 : /^an?$/.test(d) ? 2 : /^(this|that|these|those)$/.test(d) ? 3 : d ? 4 : 0);   // 1 the, 2 a/an, 3 demonstrative, 4 other (possessive and the rest), 0 bare   // regex-ok: English determiners as token forms
const NF = 10;
function cases(docs) {
  const out = [];
  for (const d of docs) { const prior = new Map();
    for (let si = 0; si < d.sents.length; si++) { const s = d.sents[si];
      for (const m of [...s.mentions].sort((a, b) => a.start - b.start)) { const h = headOf(s, m), first = s.toks[m.start], isDef = !first.zero && /^the$/i.test(first.form) && first.upos === "DET" && m.end > m.start && h.upos === "NOUN";   // regex-ok: the English article as a token form
        const lemma = h.lemma.toLowerCase();
        if (h.upos === "NOUN") { const cands = [...prior].map(([id, ms]) => ({ id, ms: ms.filter((x) => x.lemma === lemma) })).filter((c) => c.ms.length);
          if (cands.length) { const best = cands.map((c) => ({ id: c.id, last: c.ms.reduce((a, x) => (x.si * 100000 + x.at > a.si * 100000 + a.at ? x : a)), n: c.ms.length })).sort((a, b) => (b.last.si * 100000 + b.last.at) - (a.last.si * 100000 + a.last.at))[0];
            const post = s.toks.some((t) => t.head === h.id && t.i > h.i && /^(nmod|acl)/.test(t.deprel)), dc = detClass(detOf(s, m)), x = [1, Math.log(1 + (si - best.last.si)), /^an?$/.test(best.last.det) ? 1 : 0, post ? 1 : 0, Math.log(1 + best.n), cands.length === 1 ? 1 : 0, dc === 1 ? 1 : 0, dc === 2 ? 1 : 0, dc === 3 ? 1 : 0, dc === 4 ? 1 : 0];   // regex-ok: a UD relation label and English articles as token forms
            out.push({ x, y: best.id === m.id ? 1 : 0, dc }); } }
        (prior.get(m.id) ?? prior.set(m.id, []).get(m.id)).push({ si, at: m.start, lemma, det: detOf(s, m) }); } } }
  return out;
}
const load = (split) => Object.values(SETS).flatMap(([stem, dir]) => { const f = path.join(DATA, dir, `${stem}-corefud-${split}.conllu`); return fs.existsSync(f) ? cases(parse(f)) : []; });
const train = load("train"), dev = load("dev");
const sig = (z) => 1 / (1 + Math.exp(-z)), w = new Float64Array(NF);
for (let ep = 0; ep < 500; ep++) { const g = new Float64Array(NF); for (const c of train) { const p = sig(c.x.reduce((a, v, i) => a + v * w[i], 0)); for (let i = 0; i < NF; i++) g[i] += (c.y - p) * c.x[i]; } for (let i = 0; i < NF; i++) w[i] += 0.5 * (g[i] / train.length - 1e-3 * w[i]); }
const pOf = (c) => sig(c.x.reduce((a, v, i) => a + v * w[i], 0));
const all = { n: dev.length, right: dev.reduce((a, c) => a + c.y, 0) }, kept = dev.filter((c) => pOf(c) > 0.5), keptRight = kept.reduce((a, c) => a + c.y, 0), brier = dev.reduce((a, c) => a + (pOf(c) - c.y) ** 2, 0) / dev.length, base = all.right / all.n, brier0 = dev.reduce((a, c) => a + (base - c.y) ** 2, 0) / dev.length;
const bins = [0, 0.2, 0.4, 0.6, 0.8].map((lo) => { const b = dev.filter((c) => pOf(c) >= lo && pOf(c) < lo + 0.2 + (lo === 0.8 ? 1e-9 : 0)); return { bin: `${lo.toFixed(1)}-${(lo + 0.2).toFixed(1)}`, n: b.length, stated: b.length ? +(b.reduce((a, c) => a + pOf(c), 0) / b.length).toFixed(2) : null, right: b.length ? +(b.reduce((a, c) => a + c.y, 0) / b.length).toFixed(2) : null }; });
const res = { trainCases: train.length, devCases: dev.length, weights: Array.from(w, (v) => +v.toFixed(2)), featureNames: ["bias", "log(1 + sentences back)", "the last same-head mention was indefinite", "post-modifier (nmod / acl)", "log(1 + earlier same-head mentions)", "exactly one entity has this head", "determiner: the", "determiner: a / an", "determiner: this / that / these / those", "determiner: other (possessive and the rest); bare is the baseline"],
  stringRung: { links: all.n, right: all.right, precision: +(all.right / all.n).toFixed(2), wilson: wilson(all.right, all.n) }, learned: { links: kept.length, right: keptRight, precision: kept.length ? +(keptRight / kept.length).toFixed(2) : null, wilson: wilson(keptRight, kept.length), keepsOfTheRightLinks: +(keptRight / all.right).toFixed(2), dropsOfTheWrongLinks: +(((all.n - all.right) - (kept.length - keptRight)) / (all.n - all.right)).toFixed(2) }, brier: +brier.toFixed(3), brierConstant: +brier0.toFixed(3), calibration: bins };
fs.writeFileSync(path.join(HERE, "nominal-link.all.json"), JSON.stringify({ stamp: { reader: await readerStamp(), when: new Date().toISOString(), split: "EXPLORATORY (fitted on CorefUD 1.3 TRAIN English LitBank + GUM, scored once on DEV; gold parse features)", commit: (() => { try { return execSync("git rev-parse --short HEAD", { cwd: ROOT }).toString().trim(); } catch { return "unknown"; } })() }, ...res }, null, 1) + "\n");
console.log(`train ${train.length} dev ${dev.length}; string rung over every common-noun mention: links ${res.stringRung.links}, right ${res.stringRung.right} (${Math.round(100 * res.stringRung.precision)}% ${JSON.stringify(res.stringRung.wilson)}); learned anaphoricity (above one half): links ${res.learned.links}, right ${res.learned.right} (${Math.round(100 * res.learned.precision)}% ${JSON.stringify(res.learned.wilson)}); keeps ${Math.round(100 * res.learned.keepsOfTheRightLinks)}% of the right links and drops ${Math.round(100 * res.learned.dropsOfTheWrongLinks)}% of the wrong ones; Brier ${res.brier} against ${res.brierConstant}\n  weights ${res.featureNames.map((n, i) => `${n} ${res.weights[i]}`).join("; ")}\n  calibration ${JSON.stringify(res.calibration)}`);
