#!/usr/bin/env node
// scripts/build-karaka-markers.mjs — MARKER ENTRIES FOR THE KĀRAKA TABLE, DERIVED FROM A TREEBANK'S OWN GLOSSES (brief of 2026-11-25, Fix 6).
//
//   node native/scripts/build-karaka-markers.mjs --kyoto=<UD_Classical_Chinese-Kyoto dir> --out=<dir> [--table=zh]
//
// karaka-total.mjs reads a noun's marker (a `case` or `mark` child) through a table; the Chinese table lists 的 and does not list the classical possessive, so a possessive on a noun reads as
// `marker_unlisted`. What is derived here: every form that, as a `case` or `mark` token of the TRAIN split, is glossed with the possessive "'s" MORE OFTEN than with any other gloss (plurality, no
// count threshold) is a possessive marker, and the possessive is the relation of one nominal to another: sambandha (Pāṇini 2.3.50, ṣaṣṭhī śeṣe, the label karaka-total.mjs already cites). The DATA decides
// which forms; the mapping gloss "'s" -> sambandha is DECLARED, and said so in the file. Writes karaka-markers-<table>.json with the evidence (the gloss, the relation, the part of speech, the count).
import fs from "node:fs";
import crypto from "node:crypto";

const POSSESSIVE_GLOSS = "'s";
export function buildMarkers({ kyotoDir, out, table = "zh", builtAt = new Date().toISOString() }) {
  const train = fs.readdirSync(kyotoDir).find((f) => f.endsWith("-ud-train.conllu")); if (!train) throw new Error(`no train split in ${kyotoDir}`);
  const byForm = new Map();   // form -> { glosses: Map(gloss -> n), upos: Map, deprel: Map }
  const text = fs.readFileSync(`${kyotoDir}/${train}`, "utf8");
  for (const line of text.split("\n")) {
    if (!line || line[0] === "#") continue; const c = line.split("\t"); if (c.length !== 10 || c[0].includes("-") || c[0].includes(".")) continue;
    const rel = c[7].split(":")[0]; if (rel !== "case" && rel !== "mark") continue;
    const g = c[9].split("|").find((x) => x.startsWith("Gloss="))?.slice(6); if (!g) continue;
    const e = byForm.get(c[1]) ?? { glosses: new Map(), upos: new Map(), deprel: new Map(), n: new Map() }; byForm.set(c[1], e);
    const bump = (m, k) => m.set(k, (m.get(k) ?? 0) + 1); bump(e.glosses, g); if (g === POSSESSIVE_GLOSS) { bump(e.upos, c[3]); bump(e.deprel, rel); }
  }
  const cased = {}, marked = {}, evidence = {};
  for (const [form, e] of byForm) {
    const top = [...e.glosses.entries()].sort((a, b) => b[1] - a[1])[0]; if (!top || top[0] !== POSSESSIVE_GLOSS) continue;
    const rel = [...e.deprel.entries()].sort((a, b) => b[1] - a[1])[0][0];
    (rel === "case" ? cased : marked)[form] = ["sambandha"];
    evidence[form] = { gloss: POSSESSIVE_GLOSS, deprel: rel, upos: [...e.upos.entries()].sort((a, b) => b[1] - a[1])[0][0], n: e.glosses.get(POSSESSIVE_GLOSS), allGlosses: [...e.glosses.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), possessive: true };
  }
  const lic = fs.readFileSync(`${kyotoDir}/LICENSE.txt`, "utf8").split("\n").find((l) => l.includes("Creative Commons")) ?? "licence file not read";
  const obj = { schema: "KarakaMarkers@1", table, case: cased, mark: marked, evidence,
    provenance: { giver: "Kyoto University, Classical Chinese UD treebank (UD_Classical_Chinese-Kyoto), the Gloss= of case and mark tokens; the entries are the forms glossed \"'s\" more often than anything else; the mapping possessive -> sambandha is DECLARED (Pāṇini 2.3.50); DECLARED, not measured", license: lic.trim().replace(/\.$/, ""), source: "https://github.com/UniversalDependencies/UD_Classical_Chinese-Kyoto", source_file: train, source_sha256: crypto.createHash("sha256").update(text).digest("hex"), split: "train only", applies_to_stems: table === "zh" ? ["lzh", "zh", "cmn", "zho"] : [table], builder: "khora native/scripts/build-karaka-markers.mjs", built_at: builtAt } };
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/karaka-markers-${table}.json`, JSON.stringify(obj, null, 1) + "\n");
  return obj;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  if (!arg("kyoto") || !arg("out")) { console.error("--kyoto= --out= are required"); process.exit(2); }
  const o = buildMarkers({ kyotoDir: arg("kyoto"), out: arg("out"), table: arg("table", "zh") });
  for (const [f, e] of Object.entries(o.evidence)) console.log(`${f}  ${e.deprel}/${e.upos}  glossed "${e.gloss}" ${e.n} times (all: ${JSON.stringify(e.allGlosses)})`);
}
