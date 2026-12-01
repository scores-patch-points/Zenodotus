#!/usr/bin/env node
// build.mjs — build an Ancient Greek codec on this machine from pinned sources, with Zenodotus's own trainer. The codec is a derived prior
// and lives here; a codec whose sources do not allow redistribution is never committed: it is built into the local codec cache, with a receipt.
//   node derived-priors/ud-codecs/grc/build.mjs [--variant=combined|proiel|pedalion] [--data=<dir>] [--cache=<dir>]
//        [--local=<sourceId>=<dir>]...  (take that source's files from a folder instead of fetching)  [--convert-only]
// cache: --cache, else $FOLD_UD_CODECS, else ~/.fold/ud-codecs. combined writes at the top of the cache (the default Greek codec); the other
// variants write to <cache>/grc-<variant>/ (the cacheDir that ../codec-sources.json names).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { openCodecPharos } from "../pharos.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../../..");
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const VARIANT = arg("variant", "combined");
const VARIANTS = {
  combined: { dir: "UD_Ancient_Greek-Combined", prefix: "grc_combined", needs: ["ud-proiel", "ud-perseus", "pedalion", "euthyphro"], train: ["proiel:train", "perseus:train", "converted:pedalion-train.conllu"], dev: ["proiel:dev"], test: ["perseus:test"], sub: "" },
  pedalion: { dir: "UD_Ancient_Greek-Pedalion", prefix: "grc_pedalion", needs: ["ud-proiel", "ud-perseus", "pedalion", "euthyphro"], train: ["converted:pedalion-train-clean.conllu"], dev: ["perseus:dev"], test: ["perseus:test"], sub: "grc-pedalion" },
  proiel: { dir: "UD_Ancient_Greek-PROIEL", prefix: "grc_proiel", needs: ["ud-proiel"], train: null, sub: "grc-proiel" },
};
const V = VARIANTS[VARIANT];
if (!V) { console.error(`--variant must be one of ${Object.keys(VARIANTS).join(", ")}`); process.exit(2); }
const CACHE = arg("cache", process.env.FOLD_UD_CODECS || path.join(os.homedir(), ".fold", "ud-codecs"));
const DATA = path.resolve(arg("data", path.join(CACHE, "build-data", "grc")));
const OUT = V.sub ? path.join(CACHE, V.sub) : CACHE;
const LOCAL = Object.fromEntries(process.argv.filter((a) => a.startsWith("--local=")).map((a) => a.slice(8).split("=")));
const spec = JSON.parse(fs.readFileSync(path.join(HERE, "sources.json"), "utf8"));
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const run = (args, cwd) => { const r = spawnSync(process.execPath, ["--max-old-space-size=8192", ...args], { cwd, stdio: "inherit" }); if (r.status !== 0) { console.error(`failed: node ${args.join(" ")}`); process.exit(1); } };

const PHAROS = await openCodecPharos();   // refused here, before anything is fetched, if the act cannot be recorded
const DOOR = "derived-priors/ud-codecs/grc/build.mjs";
// 1. sources: fetched at the pinned ref (or copied from --local), each file's hash compared and any drift written into the receipt
const received = [];
for (const s of spec.sources.filter((x) => V.needs.includes(x.id))) {
  const dir = path.join(DATA, s.dir); fs.mkdirSync(dir, { recursive: true });
  for (const f of s.files) {
    const to = path.join(dir, f.name);
    if (!fs.existsSync(to)) {
      if (LOCAL[s.id]) fs.copyFileSync(path.join(LOCAL[s.id], f.name), to);
      else { const url = `https://raw.githubusercontent.com/${s.repo}/${s.ref}/${f.path}`; const r = await fetch(url); if (!r.ok) { console.error(`${url}: HTTP ${r.status}`); process.exit(1); } fs.writeFileSync(to, Buffer.from(await r.arrayBuffer())); }
    }
    const got = sha(to), drift = got !== f.sha256;
    if (drift && s.ref !== "master") { console.error(`${f.name}: hash differs from the pinned one at a pinned commit; not building`); process.exit(1); }
    received.push({ source: s.id, file: f.name, sha256: got, pinMatches: !drift, licence: s.licence });
  }
}
PHAROS.act({ door: DOOR, addr: `codec:grc:${VARIANT}:sources`, body: { sources: received }, capacities: ["pinned-sources", "hash-check"] });
// 2. the AGDT treebanks, converted to UD (needed by every variant that learns from them); the outputs are compared with the ones recorded
const outputs = [];
if (V.needs.includes("pedalion")) {
  run([path.join(HERE, "convert", "agdt2ud.mjs"), `--data=${DATA}`], DATA);
  for (const [name, want] of Object.entries(spec.expectedOutputs)) { const got = sha(path.join(DATA, "converted", name)); outputs.push({ file: name, sha256: got, matchesRecorded: got === want }); console.log(`${name}: ${got === want ? "identical to the recorded conversion" : "DIFFERS from the recorded conversion"}`); }
}
if (outputs.length) PHAROS.act({ door: DOOR, addr: `codec:grc:${VARIANT}:conversion`, body: { outputs }, capacities: ["converter", "output-comparison"] });
if (process.argv.includes("--convert-only")) process.exit(outputs.every((o) => o.matchesRecorded) ? 0 : 1);
// 3. one UD-shaped folder for the trainer
const SPLITFILE = (key) => { const [src, what] = key.split(":"); return src === "converted" ? path.join(DATA, "converted", what) : path.join(DATA, "ud", src === "proiel" ? "UD_Ancient_Greek-PROIEL" : "UD_Ancient_Greek-Perseus", `grc_${src}-ud-${what}.conllu`); };
let udRoot = path.join(DATA, "ud");
if (V.train) {
  udRoot = path.join(DATA, "assembled"); const dir = path.join(udRoot, V.dir); fs.mkdirSync(dir, { recursive: true });
  for (const [split, keys] of [["train", V.train], ["dev", V.dev], ["test", V.test]]) fs.writeFileSync(path.join(dir, `${V.prefix}-ud-${split}.conllu`), keys.map((k) => fs.readFileSync(SPLITFILE(k), "utf8").replace(/\n*$/, "\n\n")).join(""));
}
// 4. Zenodotus's trainer writes the parser, the tokenizer, the grammar and the summary; no cap on sentences
fs.mkdirSync(OUT, { recursive: true });
run([path.join(ROOT, "native", "scripts", "train-ud-language.mjs"), "--code=grc", `--dir=${V.dir}`, `--ud=${udRoot}`, `--out=${OUT}`, "--cap=1000000"], DATA);
const files = fs.readdirSync(OUT).filter((f) => /^ud-(parser|tokenizer|grammar|summary)-grc[.-]/.test(f)).map((f) => ({ file: f, sha256: sha(path.join(OUT, f)) }));   // regex-ok: codec file names
fs.writeFileSync(path.join(OUT, "vendored-grc.json"), JSON.stringify({ schema: "UDCodecVendored@1", code: "grc", variant: VARIANT, builder: "derived-priors/ud-codecs/grc/build.mjs", builtAt: new Date().toISOString(), sources: received, converted: outputs, files }, null, 1) + "\n");
const summary = JSON.parse(fs.readFileSync(path.join(OUT, "ud-summary-grc.json"), "utf8"));
PHAROS.act({ door: DOOR, addr: `codec:grc:${VARIANT}:build`, body: { files, scores: summary.parser, split: summary.split, trainedOn: summary.trainedOn }, capacities: ["trainer", "held-out-score", "receipt"] });
console.log(`built ${VARIANT} into ${OUT}`);
