#!/usr/bin/env node
// scripts/build-gloss-givers.mjs — the GLOSS GIVERS for Classical Chinese, as priors with provenance (the brief of 2026-11-25, Fix 1; the law: no hand lists, every gloss from a named giver).
//
//   node native/scripts/build-gloss-givers.mjs --kyoto=<UD_Classical_Chinese-Kyoto dir> --unihan=<dir holding Unihan_*.txt> --cedict=<cedict_ts.u8> --out=<dir> [--fetched=2026-11-25]
//
// Writes into --out (janus/priors):
//   gloss-kyoto-lzh.json   the Kyoto treebank's own Gloss= per (form, UPOS) and per form, counted over the TRAIN split only (so a dev/test score is honest)
//   gloss-unihan.json      Unihan kDefinition (a character's definition), kPrimaryNumeric / kOtherNumeric (its numeric value), kTraditionalVariant (simplified -> traditional)
//   gloss-cedict.json      CC-CEDICT, by traditional headword (and simplified -> traditional), each line's pinyin and its definitions
//   gloss-givers-manifest.json   what each giver is, where it came from, its licence, the sha256 of the source file and of the file made from it, the date it was fetched
// Nothing is typed here as a gloss. Every file says DECLARED in its provenance: a lexical resource is a giver, not a measurement; how often each answers is measured elsewhere
// (eval/translate-lzh-en/gloss-coverage.mjs), on text the givers were not built from.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const lines = (f) => fs.readFileSync(f, "utf8").split("\n").map((l) => (l.endsWith("\r") ? l.slice(0, -1) : l));   // a file's own line ending
const cp = (u) => String.fromCodePoint(parseInt(u.slice(2), 16));
const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);
const writeJson = (file, obj) => { fs.writeFileSync(file, JSON.stringify(obj)); return { file: path.basename(file), sha256: sha(file), bytes: fs.statSync(file).size }; };

export function buildGivers({ kyotoDir, unihanDir, cedictFile, out, fetched = null, builtAt = new Date().toISOString() }) {
  fs.mkdirSync(out, { recursive: true });
  const manifest = { schema: "GlossGiversManifest@1", language: "lzh", built_at: builtAt, builder: "khora native/scripts/build-gloss-givers.mjs", givers: [] };

  // ── 1. the Kyoto treebank's Gloss=, TRAIN split only
  const train = fs.readdirSync(kyotoDir).find((f) => f.endsWith("-ud-train.conllu"));
  if (!train) throw new Error(`no train split in ${kyotoDir}`);
  const byFormPos = new Map(), byForm = new Map(); let sentences = 0, tokens = 0, glossed = 0;
  const bump = (m, k, g) => { const x = m.get(k) ?? new Map(); x.set(g, (x.get(g) ?? 0) + 1); m.set(k, x); };
  for (const line of lines(`${kyotoDir}/${train}`)) {
    if (line.startsWith("# sent_id")) sentences++;
    if (!line || line[0] === "#") continue; const c = line.split("\t"); if (c.length !== 10 || c[0].includes("-") || c[0].includes(".")) continue;
    tokens++; const g = c[9].split("|").find((x) => x.startsWith("Gloss="))?.slice(6); if (!g) continue;
    glossed++; bump(byFormPos, `${c[1]}|${c[3]}`, g); bump(byForm, c[1], g);
  }
  const lic = lines(`${kyotoDir}/LICENSE.txt`).find((l) => l.includes("Creative Commons")) ?? "licence file not read";
  const kyoto = writeJson(`${out}/gloss-kyoto-lzh.json`, {
    schema: "GlossGiver@1", giver: "kyoto-gloss", language: "lzh",
    provenance: { giver: "Kyoto University, Classical Chinese UD treebank (UD_Classical_Chinese-Kyoto), the Gloss= field of each token; DECLARED (a lexical resource; coverage is measured on held-out text, correctness is not)", license: lic.trim().replace(/\.$/, ""), source: "https://github.com/UniversalDependencies/UD_Classical_Chinese-Kyoto", source_file: train, source_sha256: sha(`${kyotoDir}/${train}`), split: "train only (dev and test excluded: a score on them is honest)", train_sentences: sentences, train_tokens: tokens, glossed_tokens: glossed, builder: "khora native/scripts/build-gloss-givers.mjs", built_at: builtAt },
    byFormPos: Object.fromEntries([...byFormPos].map(([k, m]) => [k, top(m, 6)])), byForm: Object.fromEntries([...byForm].map(([k, m]) => [k, top(m, 6)])),
  });
  manifest.givers.push({ id: "kyoto-gloss", order: 1, url: "https://github.com/UniversalDependencies/UD_Classical_Chinese-Kyoto", license: lic.trim(), fetched, source_file: train, source_sha256: sha(`${kyotoDir}/${train}`), derived: { ...kyoto, entries: byFormPos.size }, status: "declared" });

  // ── 2. Unihan: kDefinition, numeric values, traditional variants
  const def = {}, numeric = {}, trad = {};
  for (const line of lines(`${unihanDir}/Unihan_Readings.txt`)) { if (!line || line[0] === "#") continue; const p = line.split("\t"); if (p[1] === "kDefinition") def[cp(p[0])] = p[2]; }
  for (const line of lines(`${unihanDir}/Unihan_NumericValues.txt`)) { if (!line || line[0] === "#") continue; const p = line.split("\t"); if (p[1] === "kPrimaryNumeric" || p[1] === "kOtherNumeric") (numeric[cp(p[0])] ??= {})[p[1] === "kPrimaryNumeric" ? "primary" : "other"] = Number(p[2]); }
  for (const line of lines(`${unihanDir}/Unihan_Variants.txt`)) { if (!line || line[0] === "#") continue; const p = line.split("\t"); if (p[1] === "kTraditionalVariant") trad[cp(p[0])] = p[2].split(" ").map((u) => cp(u.slice(0, 6))); }
  const uSrc = ["Unihan_Readings.txt", "Unihan_NumericValues.txt", "Unihan_Variants.txt"].map((f) => ({ file: f, sha256: sha(`${unihanDir}/${f}`) }));
  const unihan = writeJson(`${out}/gloss-unihan.json`, {
    schema: "GlossGiver@1", giver: "unihan", language: "lzh",
    provenance: { giver: "Unicode Consortium, Unihan database (kDefinition, kPrimaryNumeric, kOtherNumeric, kTraditionalVariant); DECLARED", license: "Unicode Terms of Use, https://www.unicode.org/terms_of_use.html (stated in each file's header)", source: "https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip", source_files: uSrc, unicode_version: lines(`${unihanDir}/Unihan_Readings.txt`).find((l) => l.startsWith("# Unicode Version"))?.slice(2) ?? null, builder: "khora native/scripts/build-gloss-givers.mjs", built_at: builtAt },
    definition: def, numeric, traditional: trad,
  });
  manifest.givers.push({ id: "unihan", order: 2, url: "https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip", license: "Unicode Terms of Use (https://www.unicode.org/terms_of_use.html)", fetched, source_files: uSrc, derived: { ...unihan, entries: Object.keys(def).length }, status: "declared" });

  // ── 3. CC-CEDICT: "TRAD SIMP [pin1 yin1] /def/def/", '#' lines are the file's header
  const byTrad = {}, simpToTrad = {};
  for (const line of lines(cedictFile)) {
    if (!line || line[0] === "#") continue; const sp = line.indexOf(" "), sp2 = line.indexOf(" ", sp + 1), lb = line.indexOf("["), rb = line.indexOf("]"), sl = line.indexOf("/", rb);
    if (sp < 0 || lb < 0 || rb < 0 || sl < 0) continue;
    const t = line.slice(0, sp), s = line.slice(sp + 1, sp2), d = line.slice(sl + 1).split("/").map((x) => x.trim()).filter(Boolean);
    (byTrad[t] ??= []).push({ p: line.slice(lb + 1, rb), d }); if (s !== t) { const a = (simpToTrad[s] ??= []); if (!a.includes(t)) a.push(t); }
  }
  const cedict = writeJson(`${out}/gloss-cedict.json`, {
    schema: "GlossGiver@1", giver: "cc-cedict", language: "lzh",
    provenance: { giver: "CC-CEDICT, community-maintained Chinese-English dictionary, published by MDBG; DECLARED", license: "Creative Commons Attribution-ShareAlike 4.0 International (stated in the file's header)", source: "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.zip", source_file: path.basename(cedictFile), source_sha256: sha(cedictFile), builder: "khora native/scripts/build-gloss-givers.mjs", built_at: builtAt },
    byTraditional: byTrad, simplifiedToTraditional: simpToTrad,
  });
  manifest.givers.push({ id: "cc-cedict", order: 3, url: "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.zip", license: "CC BY-SA 4.0", fetched, source_file: path.basename(cedictFile), source_sha256: sha(cedictFile), derived: { ...cedict, entries: Object.keys(byTrad).length }, status: "declared" });

  // ── 4 and 5: asked, but not files of ours
  manifest.givers.push({ id: "wiktionary", order: 4, note: "English Wiktionary through native/organs/wikt-slim.js; the slim pack of 2026-10-01 holds no Chinese entries (checked for lzh, och, zh, cmn on 2026-11-25), so it is ASKED and answers nothing until a pack with Chinese is installed", status: "asked, empty" });
  manifest.givers.push({ id: "shuowen", order: 5, note: "optional, later: Xu Shen, Shuowen Jiezi (public domain), read recursively through the same codec; the corpus copy is in Zenodotus 11-multi-language/chinese-originals", status: "not built" });
  fs.writeFileSync(`${out}/gloss-givers-manifest.json`, JSON.stringify(manifest, null, 1) + "\n");
  return manifest;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  const [kyotoDir, unihanDir, cedictFile, out] = ["kyoto", "unihan", "cedict", "out"].map((k) => arg(k));
  if (!kyotoDir || !unihanDir || !cedictFile || !out) { console.error("--kyoto= --unihan= --cedict= --out= are required"); process.exit(2); }
  const m = buildGivers({ kyotoDir, unihanDir, cedictFile, out, fetched: arg("fetched") });
  for (const g of m.givers) console.log(`${g.id.padEnd(11)} ${g.derived ? `${g.derived.file} ${g.derived.entries} entries ${(g.derived.bytes / 1e6).toFixed(1)} MB` : g.status}`);
}
