#!/usr/bin/env node
// grow-negators — THE DECLARATION TEACHES A LANGUAGE ITS "NO". For each codec that did not pass the examination, from the pinned editions alone:
// the teachers are the codecs that DID pass on their own marks; word alignment inside matching paragraphs (IBM Model 1, both directions must agree) says which
// words of the language each teacher's negating words fall on. A form is learned when negating words are at least SHARE of the teacher words linked to it AND
// at least AGREE of the teachers put one on it. No dictionary, no model, no word list. Written to <codec cache>/grown/<code>.json with the core's fingerprint.
//   node scripts/grow-negators.mjs [code ...]        (no code: every codec that failed)
// DIALS, frozen on 12 development languages before the held-out judgement (2026-12-07): see the-fold/negation-marks.mjs for what it measured.
import fs from "node:fs";
import path from "node:path";
import { assertCore } from "../native/the-fold/core.mjs";
import { codecCache, loadGrammar } from "../native/adapters/text/grammar-ud.js";
import { GROWN_METHOD } from "../native/the-fold/negation-marks.mjs";
import { priorFiles } from "./grow-codes.mjs";
import { segmentEdition, TEMPLATE } from "./udhr-core/segment.mjs";

const SHARE = 0.2, AGREE = 0.5, ROUNDS = 8;
const core = assertCore(), cache = codecCache();
const words = new Intl.Segmenter(undefined, { granularity: "word" });
const EDITION = { deu: "deu_1996", cmn: "cmn_hans", ron: "ron_2006", ell: "ell_monotonic", pes: "pes_1", por: "por_BR", srp: "srp_latn", bos: "bos_latn", uig: "uig_arab", hat: "hat_kreyol", hau: "hau_NG", gsw: "gsw1", sms: "061" };

// an edition as words in regions: paragraph where the count matches the template, else the article
function edition(code) {
  let text; try { text = core.text(`udhr-${EDITION[code] ?? code}.txt`); } catch { return null; }
  const seg = segmentEdition(text); if (seg.gap) return null;
  const bytes = Buffer.from(text, "utf8"), out = { words: [], regions: new Map(), paragraphs: [] };
  for (const u of seg.units) {
    const n = u.unit === "preamble" ? 0 : TEMPLATE[Number(u.unit.slice(8)) - 1];
    u.paragraphs.forEach(([a, b], k) => {
      const region = u.paragraphs.length === n ? `${u.unit}:${k}` : u.unit, body = bytes.subarray(a, b).toString("utf8");
      out.paragraphs.push({ body, from: out.words.length });
      for (const x of words.segment(body)) {
        if (!x.isWordLike) continue;
        (out.regions.get(region) ?? out.regions.set(region, []).get(region)).push(out.words.length);
        out.words.push({ form: x.segment.toLowerCase(), at: x.index, end: x.index + x.segment.length });
      }
      out.paragraphs.at(-1).to = out.words.length;
    });
  }
  return out;
}
// the words of a teacher's edition its own marks call negating
function negating(E, grammar) {
  const set = new Set();
  for (const p of E.paragraphs) for (const r of grammar.rowsOf(p.body)) {
    if (r.deprel === "discourse" || !String(r.feats ?? "").split("|").some((f) => f === "Polarity=Neg" || f === "PronType=Neg")) continue;
    for (let i = p.from; i < p.to; i++) if (E.words[i].at < r.end && E.words[i].end > r.start) set.add(i);
  }
  return set;
}
function shared(A, B) {
  const unit = (r) => (r.startsWith("preamble") ? "preamble" : r.split(":").slice(0, 2).join(":"));
  const coarse = new Set([...A.regions.keys(), ...B.regions.keys()].filter((r) => !(A.regions.has(r) && B.regions.has(r))).map(unit));
  const roll = (E) => { const m = new Map(); for (const [r, ids] of E.regions) { const k = coarse.has(unit(r)) ? unit(r) : r; m.set(k, [...(m.get(k) ?? []), ...ids]); } return m; };
  const a = roll(A), b = roll(B);
  return [...a.keys()].filter((k) => b.has(k)).map((k) => [a.get(k), b.get(k)]);
}
function model1(src, tgt, regions) {
  const ids = (ws) => { const m = new Map(); return [ws.map((w) => m.get(w.form) ?? m.set(w.form, m.size).get(w.form)), m.size]; };
  const [se, E] = ids(src.words), [tf, F] = ids(tgt.words), cell = new Map(), cellE = [], rows = [];
  for (const [es, fs_] of regions) for (const j of fs_) {
    const row = new Int32Array(es.length);
    es.forEach((i, k) => { const key = se[i] * F + tf[j]; let c = cell.get(key); if (c === undefined) { c = cellE.length; cell.set(key, c); cellE.push(se[i]); } row[k] = c; });
    rows.push([j, es, row]);
  }
  const t = new Float64Array(cellE.length).fill(1), count = new Float64Array(cellE.length), total = new Float64Array(E);
  for (let round = 0; round < ROUNDS; round++) {
    count.fill(0); total.fill(0);
    for (const [, , row] of rows) { let z = 0; for (const c of row) z += t[c]; if (!z) continue; for (const c of row) { const d = t[c] / z; count[c] += d; total[cellE[c]] += d; } }
    for (let c = 0; c < t.length; c++) t[c] = count[c] / total[cellE[c]];
  }
  const best = new Map();
  for (const [j, es, row] of rows) { let top = null, s = 0; for (let k = 0; k < row.length; k++) if (t[row[k]] > s) { s = t[row[k]]; top = es[k]; } if (top !== null) best.set(j, top); }
  return best;
}
const align = (A, B, regions) => { const ab = model1(A, B, regions), ba = model1(B, A, regions.map(([a, b]) => [b, a])); return [...ab].filter(([j, i]) => ba.get(i) === j).map(([j, i]) => [i, j]); };

// CHECKED BEFORE IT IS USED. Learned words are applied only where a hand reading of that edition confirms them: at least half its denials hold one, and at
// most a tenth of what it affirms does. Where there is no hand reading, the words are kept and NOT used (learned and wrong happens: "may" for "not").
function checked(code, E, learned) {
  const file = `udhr-${EDITION[code] ?? code}.txt`, gold = path.join(import.meta.dirname, "udhr-core", "gold", `udhr-${EDITION[code] ?? code}.spans.jsonl`);
  let hand; try { hand = fs.readFileSync(path.join(import.meta.dirname, "../06-government-legal/un-udhr", `${file}.hand.eot.jsonl`), "utf8"); } catch { return null; }
  if (!fs.existsSync(gold)) return null;
  const polarity = new Map(hand.split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.prop && x.polarity).map((x) => [x.prop, x.polarity]));
  const bytes = Buffer.from(core.text(file), "utf8"), starts = [];
  for (const u of segmentEdition(core.text(file)).units) for (const [a] of u.paragraphs) starts.push(a);
  const at = new Map(E.paragraphs.flatMap((p, k) => E.words.slice(p.from, p.to).map((w, i) => [p.from + i, [starts[k] + Buffer.byteLength(p.body.slice(0, w.at), "utf8"), starts[k] + Buffer.byteLength(p.body.slice(0, w.end), "utf8")]])));
  const set = new Set(learned), m = { found: 0, denials: 0, falseDenials: 0, affirmed: 0 };
  for (const line of fs.readFileSync(gold, "utf8").split("\n").filter(Boolean)) {
    const p = JSON.parse(line); if (p.kind !== "proposition") continue;
    const ranges = Object.values(p.slots).flatMap((v) => v.ranges ?? []); if (!ranges.length) continue;
    const denied = E.words.some((w, i) => set.has(w.form) && ranges.some(([a, b]) => at.get(i)[0] < b && at.get(i)[1] > a));
    if (polarity.get(p.prop) === "-") { m.denials++; if (denied) m.found++; } else { m.affirmed++; if (denied) m.falseDenials++; }
  }
  return bytes.length ? { ...m, ok: m.found * 2 >= m.denials && m.falseDenials * 10 <= m.affirmed } : null;
}

const codes = priorFiles(cache), grammars = new Map();
for (const code of codes) { const g = await loadGrammar(code); if (g) grammars.set(code, g); }
const teachers = [...grammars].filter(([, g]) => g.examination.passed).map(([code, g]) => { const E = edition(code); return E ? { code, E, neg: negating(E, g) } : null; }).filter((t) => t?.neg.size);
const targets = process.argv.slice(2).length ? process.argv.slice(2) : [...grammars].filter(([, g]) => !g.examination.passed).map(([code]) => code);
console.log(`${teachers.length} teachers; ${targets.length} languages to teach`);
fs.mkdirSync(path.join(cache, "grown"), { recursive: true });
for (const code of targets) {
  const T = edition(code); if (!T) { console.log(code, "no edition of the Declaration: nothing can be grown"); continue; }
  const forms = new Map(); for (const w of T.words) (forms.get(w.form) ?? forms.set(w.form, { neg: 0, all: 0, teachers: 0 }).get(w.form));
  let used = 0;
  for (const t of teachers) {
    if (t.code === code) continue; used++;
    const hit = new Set();
    for (const [i, j] of align(t.E, T, shared(t.E, T))) { const f = forms.get(T.words[j].form); f.all++; if (t.neg.has(i)) { f.neg++; hit.add(T.words[j].form); } }
    for (const k of hit) forms.get(k).teachers++;
  }
  const learned = [...forms].filter(([, f]) => f.all > 0 && f.neg / f.all >= SHARE && f.teachers / used >= AGREE).map(([w]) => w);
  const file = path.join(cache, "grown", `${code}.json`), verified = learned.length ? checked(code, T, learned) : null;
  if (learned.length) fs.writeFileSync(file, JSON.stringify({ core: core.root, method: GROWN_METHOD, code, words: learned, teachers: used, verified, built: new Date().toISOString() }, null, 1));
  else if (fs.existsSync(file)) fs.rmSync(file);
  console.log(code, learned.length ? `learned: ${learned.join(" ")} | ${verified ? (verified.ok ? "CONFIRMED" : "not confirmed") + ` by hand readings (${verified.found}/${verified.denials} denials, ${verified.falseDenials}/${verified.affirmed} false)` : "no hand reading: kept, not used"}` : "learned nothing");
}
process.exit(0);
