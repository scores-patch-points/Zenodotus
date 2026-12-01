#!/usr/bin/env node
// scripts/build-english-pronoun3.mjs — THE ENGLISH THIRD-PERSON PRONOUN, BY AGREEMENT CLASS AND SYNTACTIC CONTEXT, MEASURED FROM AN ENGLISH TREEBANK'S TRAIN SPLIT (brief of 2026-11-25, Fix 4).
//
//   node native/scripts/build-english-pronoun3.mjs --ud=<dir holding UD_English-EWT> --dir=UD_English-EWT --out=<dir>
//
// The brief: realize a bound third-person pronoun by the antecedent's NUMBER from the English form table ("it" or "they"). What is MEASURED here, on the train split only, over the personal,
// non-reflexive third-person pronouns (PronType=Prs, Person=3, no Reflex):
//   classes    each agreement class (Gender and Number as the treebank writes them: "Neut|Sing", "|Plur", "Masc|Sing", "Fem|Sing") with its token count
//   contexts   for each class, the commonest (lemma, feature string) in each of three syntactic contexts: SUBJECT (nsubj, csubj), POSSESSIVE (the treebank's own Poss=Yes) and OBLIQUE (every other use)
//   default    the number an English pronoun has when the source does not mark the antecedent's number: the commoner of the two classes the brief names, the neuter singular and the plural
// DECLARED, not measured: which two classes the brief's "it or they" are (the neuter singular and the plural: animacy is not read from a Classical Chinese noun, so a person is not told from a thing,
// and the pronoun is the one that does not ask), and the three contexts (the three places English changes the form of a pronoun: subject, possessive, anything else).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { parseConllu } from "../kernel/eot-rich.js";

const base = (d) => String(d ?? "").split(":")[0];
const featOf = (feats, k) => String(feats ?? "").split("|").find((x) => x.startsWith(`${k}=`))?.slice(k.length + 1) ?? null;
const bump = (m, k) => m.set(k, (m.get(k) ?? 0) + 1);
export const CLASS_KEYS = Object.freeze({ singular: "Neut|Sing", plural: "|Plur" });   // the brief's "it" and "they": DECLARED

export function buildPronoun3({ udDir, dir, out, builtAt = new Date().toISOString() }) {
  const trainFile = fs.readdirSync(path.join(udDir, dir)).find((f) => f.endsWith("-ud-train.conllu")); if (!trainFile) throw new Error(`no train split in ${dir}`);
  const raw = fs.readFileSync(path.join(udDir, dir, trainFile)), sents = parseConllu(raw.toString("utf8"));
  const classes = new Map(), ctx = new Map();
  for (const s of sents) for (const t of s.tokens) {
    if (t.upos !== "PRON" || featOf(t.feats, "Person") !== "3" || featOf(t.feats, "PronType") !== "Prs" || featOf(t.feats, "Reflex") === "Yes") continue;
    const cls = `${featOf(t.feats, "Gender") ?? ""}|${featOf(t.feats, "Number") ?? ""}`; bump(classes, cls);
    const context = featOf(t.feats, "Poss") === "Yes" ? "possessive" : base(t.deprel) === "nsubj" || base(t.deprel) === "csubj" ? "subject" : "oblique";
    const k = `${cls}#${context}`, m = ctx.get(k) ?? new Map(); bump(m, `${t.lemma.toLowerCase()}\t${t.feats}`); ctx.set(k, m);
  }
  const contexts = {};
  for (const [k, m] of ctx) { const [cls, context] = k.split("#"), [[best, n]] = [...m.entries()].sort((a, b) => b[1] - a[1]), [lemma, feats] = best.split("\t"); (contexts[cls] ??= {})[context] = { lemma, feats, n, of: [...m.values()].reduce((a, b) => a + b, 0) }; }
  const nSing = classes.get(CLASS_KEYS.singular) ?? 0, nPlur = classes.get(CLASS_KEYS.plural) ?? 0;
  const lic = fs.existsSync(path.join(udDir, dir, "LICENSE.txt")) ? fs.readFileSync(path.join(udDir, dir, "LICENSE.txt"), "utf8").split("\n").find((l) => l.includes("Attribution")) ?? "licence file not read" : "licence file not found";
  const obj = { schema: "EnglishPronoun3@1", declared: CLASS_KEYS, classes: Object.fromEntries([...classes].sort((a, b) => b[1] - a[1])), contexts,
    default: { number: nSing >= nPlur ? "Sing" : "Plur", counts: { Sing: nSing, Plur: nPlur }, why: "the commoner of the two named classes among the treebank's third-person personal pronouns; used when the source leaves the antecedent's number unmarked" },
    provenance: { giver: `${dir}, train split: personal, non-reflexive third-person pronouns, their agreement class and the form each takes as subject, possessive and elsewhere; measured on the train split only`, license: lic.trim(), source: `https://github.com/UniversalDependencies/${dir}`, source_file: trainFile, source_sha256: crypto.createHash("sha256").update(raw).digest("hex"), sentences: sents.length, builder: "native/scripts/build-english-pronoun3.mjs", built_at: builtAt } };
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/english-pronoun3.json`, JSON.stringify(obj, null, 1) + "\n");
  return obj;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  if (!arg("ud") || !arg("dir") || !arg("out")) { console.error("--ud= --dir= --out= are required"); process.exit(2); }
  const o = buildPronoun3({ udDir: arg("ud"), dir: arg("dir"), out: arg("out") });
  console.log(`classes ${JSON.stringify(o.classes)}; default ${o.default.number} ${JSON.stringify(o.default.counts)}`);
  for (const c of Object.values(CLASS_KEYS)) for (const [k, v] of Object.entries(o.contexts[c] ?? {})) console.log(`  ${c.padEnd(10)} ${k.padEnd(11)} ${v.lemma.padEnd(6)} ${v.feats}  (${v.n} of ${v.of})`);
}
