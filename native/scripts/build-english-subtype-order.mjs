#!/usr/bin/env node
// scripts/build-english-subtype-order.mjs — THE MEASURED ORDER OF EVERY RELATION SUBTYPE, from an English treebank's train split (brief of 2026-11-25, Fix 6).
//
//   node native/scripts/build-english-subtype-order.mjs --ud=<dir holding UD_English-EWT> --dir=UD_English-EWT --out=<dir>
//
// kernel/eot-rich.js measureOrder keys its order table by the BASE relation (`nmod|NOUN`, `nmod`): a subtype such as nmod:poss is folded into nmod, so in the English grammar the possessor and the
// "of" phrase share one measured order (EWT: 0.07 of nmod|NOUN dependents come before the head) and a retyped possessive would be put where "of" phrases go. This measures each subtype on its own, with
// the SAME function (measureOrder), by writing the subtype's colon as an underscore (nmod:poss -> nmod_poss) so the base-keyed code sees it as a relation of its own. The consumer renames the arc the
// same way before linearizing (lzh-english.mjs); no kernel code is touched. Writes english-order-subtypes.json: { order: { "nmod_poss|NOUN": {before, meanLeft, meanRight, n}, ... }, provenance }.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { parseConllu, measureOrder } from "../kernel/eot-rich.js";
import { subtypeName } from "../adapters/text/lzh-english.mjs";   // the one definition of how a subtype is written for the linearizer

export function buildSubtypeOrder({ udDir, dir, out, builtAt = new Date().toISOString() }) {
  const trainFile = fs.readdirSync(path.join(udDir, dir)).find((f) => f.endsWith("-ud-train.conllu")); if (!trainFile) throw new Error(`no train split in ${dir}`);
  const text = fs.readFileSync(path.join(udDir, dir, trainFile), "utf8");
  const sents = parseConllu(text).filter((s) => s.tokens.length && s.tokens.every((t) => t.head !== null));
  const renamed = sents.map((s) => ({ ...s, tokens: s.tokens.map((t) => (String(t.deprel).includes(":") ? { ...t, deprel: subtypeName(t.deprel) } : t)) }));
  const all = measureOrder(renamed), order = {};
  for (const [k, v] of Object.entries(all)) { const rel = k.split("|")[0]; if (rel.includes("_")) order[k] = v; }   // only the subtypes (they now carry an underscore); the base relations are the grammar's own
  const lic = fs.existsSync(path.join(udDir, dir, "LICENSE.txt")) ? fs.readFileSync(path.join(udDir, dir, "LICENSE.txt"), "utf8").split("\n").find((l) => l.includes("Attribution")) ?? "licence file not read" : "licence file not found";
  const obj = { schema: "EnglishOrderSubtypes@1", order, provenance: { giver: `${dir}, train split: where a relation's subtype falls against its head, measured with kernel/eot-rich.js measureOrder; DECLARED as a table, measured on the train split only`, license: lic.trim(), source: `https://github.com/UniversalDependencies/${dir}`, source_file: trainFile, source_sha256: crypto.createHash("sha256").update(text).digest("hex"), sentences: sents.length, subtype_keys: Object.keys(order).length, naming: "the subtype's colon is written as an underscore (nmod:poss -> nmod_poss) so the base-keyed linearizer reads it as a relation of its own", builder: "khora native/scripts/build-english-subtype-order.mjs", built_at: builtAt } };
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/english-order-subtypes.json`, JSON.stringify(obj) + "\n");
  return obj;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  if (!arg("ud") || !arg("dir") || !arg("out")) { console.error("--ud= --dir= --out= are required"); process.exit(2); }
  const o = buildSubtypeOrder({ udDir: arg("ud"), dir: arg("dir"), out: arg("out") });
  console.log(`${o.provenance.sentences} sentences, ${o.provenance.subtype_keys} subtype keys`);
  for (const k of ["nmod_poss|NOUN", "nmod_poss|PROPN", "nmod_poss|PRON", "nmod_poss", "nmod_tmod", "nsubj_pass|NOUN"]) if (o.order[k]) console.log(`  ${k.padEnd(18)} before ${o.order[k].before.toFixed(3)}  n=${o.order[k].n}`);
}
