#!/usr/bin/env node
// scripts/build-english-existential.mjs — THE ENGLISH EXISTENTIAL FRAME, MEASURED FROM AN ENGLISH TREEBANK'S TRAIN SPLIT (brief of 2026-11-25, Fix 5).
//
//   node native/scripts/build-english-existential.mjs --ud=<dir holding UD_English-EWT> --dir=UD_English-EWT --out=<dir>
//
// English says "there is a cart" where a source says "have a cart" with no one who has it. UD's `expl` relation (https://universaldependencies.org/u/dep/expl.html) is the giver of the construction:
// the expletive "there" is an `expl` dependent of the verb "be", and the thing that exists is that verb's nominal subject. What is MEASURED here, on the train split only:
//   frame        how many `expl` tokens there are, how many are "there" on "be", how many of those have a nominal subject, and the part of speech of that "be" (the form table is keyed by it)
//   agreement    the commonest feature string of that "be" for each Number of its subject (so "is" for a singular, "are" for a plural), and over all subjects when the subject carries no number
//   negation     how a negated existential is written: "no" as a determiner on the subject, or "not" on "be" (the commoner way is the one used)
//   order        where the subject and the "there" fall against "be", measured with kernel/eot-rich.js measureOrder, the two relations written nsubj_expl and expl_there (the colon-free names the
//                base-keyed linearizer reads as relations of their own; the consumer renames the arcs the same way, lzh-english.mjs)
// DECLARED, not measured: the two words "no" and "not" as the ways of writing a negation (a closed class of two English function words, so the count is of a gold lemma, not of surface text).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { parseConllu, measureOrder } from "../kernel/eot-rich.js";

const base = (d) => String(d ?? "").split(":")[0];
const bump = (m, k) => m.set(k, (m.get(k) ?? 0) + 1);
const modal = (m) => [...m.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))[0] ?? null;
const numberOf = (feats) => String(feats ?? "").split("|").find((x) => x.startsWith("Number="))?.slice(7) ?? null;

export function buildExistential({ udDir, dir, out, builtAt = new Date().toISOString() }) {
  const trainFile = fs.readdirSync(path.join(udDir, dir)).find((f) => f.endsWith("-ud-train.conllu")); if (!trainFile) throw new Error(`no train split in ${dir}`);
  const file = path.join(udDir, dir, trainFile), raw = fs.readFileSync(file);
  const sents = parseConllu(raw.toString("utf8")).filter((s) => s.tokens.length && s.tokens.every((t) => t.head !== null));
  const exp = { expl: 0, there_on_be: 0, with_nominal_subject: 0 }, upos = new Map(), byNumber = { Sing: new Map(), Plur: new Map(), none: new Map() }, all = new Map(), neg = { frames: 0, det_no: 0, advmod_not: 0, both: 0 };
  const renamed = [];
  for (const s of sents) {
    const byId = new Map(s.tokens.map((t) => [t.id, t])), kids = new Map();
    for (const t of s.tokens) (kids.get(t.head) ?? kids.set(t.head, []).get(t.head)).push(t);
    const subjOfExistential = new Set(), thereArc = new Set();
    for (const t of s.tokens) {
      if (base(t.deprel) !== "expl") continue; exp.expl++;
      const h = byId.get(t.head); if (!h || t.lemma.toLowerCase() !== "there" || h.lemma !== "be") continue;
      exp.there_on_be++; bump(upos, h.upos); thereArc.add(t.id);
      const ks = kids.get(h.id) ?? [], subj = ks.find((k) => base(k.deprel) === "nsubj"); if (!subj) continue;
      exp.with_nominal_subject++; subjOfExistential.add(subj.id);
      const n = numberOf(subj.feats) ?? "none"; bump(byNumber[n === "Sing" || n === "Plur" ? n : "none"], `${h.upos}|${h.feats}`); bump(all, `${h.upos}|${h.feats}`);
      const detNo = (kids.get(subj.id) ?? []).some((k) => base(k.deprel) === "det" && k.lemma.toLowerCase() === "no"), advNot = ks.some((k) => base(k.deprel) === "advmod" && k.lemma.toLowerCase() === "not");
      neg.frames++; if (detNo && advNot) neg.both++; else if (detNo) neg.det_no++; else if (advNot) neg.advmod_not++;
    }
    renamed.push({ ...s, tokens: s.tokens.map((t) => (subjOfExistential.has(t.id) ? { ...t, deprel: "nsubj_expl" } : thereArc.has(t.id) ? { ...t, deprel: "expl_there" } : t)) });
  }
  const measured = measureOrder(renamed), order = {};
  for (const [k, v] of Object.entries(measured)) { const rel = k.split("|")[0]; if (rel === "nsubj_expl" || rel === "expl_there") order[k] = v; }
  const pick = (m, why) => { const top = modal(m); if (!top) return null; const i = top[0].indexOf("|"), u = top[0].slice(0, i), f = top[0].slice(i + 1); return { upos: u, feats: f, n: top[1], of: [...m.values()].reduce((a, b) => a + b, 0), chosen: why }; };
  const agreement = { Sing: pick(byNumber.Sing, "the commonest feature string of 'be' when its subject is singular"), Plur: pick(byNumber.Plur, "the commonest feature string of 'be' when its subject is plural"), default: pick(all, "the commonest feature string over all subjects: used when the subject carries no number") };
  const negated = neg.det_no + neg.advmod_not + neg.both, how = neg.det_no >= neg.advmod_not ? "det_no" : "advmod_not";
  const lic = fs.existsSync(path.join(udDir, dir, "LICENSE.txt")) ? fs.readFileSync(path.join(udDir, dir, "LICENSE.txt"), "utf8").split("\n").find((l) => l.includes("Attribution")) ?? "licence file not read" : "licence file not found";
  const obj = { schema: "EnglishExistential@1", frame: { ...exp, be_upos: Object.fromEntries(upos) }, agreement, negation: { ...neg, negated_frames: negated, written_as: how, note: `"no" as a determiner of the subject (${neg.det_no}) against "not" on "be" (${neg.advmod_not}), both (${neg.both}): the commoner is used` }, order,
    provenance: { giver: `${dir}, train split: the expl "there" on "be" and its nominal subject (UD documents expl as the existential construction's expletive); frame counts, agreement, negation and order are measured on the train split only`, license: lic.trim(), source: `https://github.com/UniversalDependencies/${dir}`, source_file: trainFile, source_sha256: crypto.createHash("sha256").update(raw).digest("hex"), sentences: sents.length, builder: "native/scripts/build-english-existential.mjs", built_at: builtAt } };
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/english-existential.json`, JSON.stringify(obj, null, 1) + "\n");
  return obj;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  if (!arg("ud") || !arg("dir") || !arg("out")) { console.error("--ud= --dir= --out= are required"); process.exit(2); }
  const o = buildExistential({ udDir: arg("ud"), dir: arg("dir"), out: arg("out") });
  console.log(`${o.provenance.sentences} sentences; expl ${o.frame.expl}, "there" on "be" ${o.frame.there_on_be}, with a nominal subject ${o.frame.with_nominal_subject}; be upos ${JSON.stringify(o.frame.be_upos)}`);
  for (const [k, v] of Object.entries(o.agreement)) console.log(`  agreement ${k.padEnd(8)} ${v ? `${v.upos}|${v.feats}  (${v.n} of ${v.of})` : "none"}`);
  console.log(`  negation: ${o.negation.note}`);
  for (const [k, v] of Object.entries(o.order)) console.log(`  order ${k.padEnd(14)} before ${v.before.toFixed(3)}  n=${v.n}`);
}
