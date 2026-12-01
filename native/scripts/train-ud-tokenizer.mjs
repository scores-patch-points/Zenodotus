#!/usr/bin/env node
// scripts/train-ud-tokenizer.mjs — ONE language's UDTokenizer@1 prior from its treebank's training split (adapters/text/ud-tokenize.js
// trainTokenizer), with what taught it written into the file: the treebank, the exact file and its sha256, the licence, the giver, and the
// score on the treebank's dev split (sentences it never trained on).
//   node native/scripts/train-ud-tokenizer.mjs --code=eng --dir=<…/UD_English-EWT> --licence="CC BY-SA 4.0" [--out=native/priors-shipped]
//        [--keep-hyphens="<the measurement that decided it>"]
// --keep-hyphens: write hyphenated words whole although the treebank cuts them, for a parser measured to read their sentences better so; the
// reason is required and is written into the file.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { parseConllu } from "../kernel/eot-rich.js";
import { trainTokenizer, loadTokenizer, tokenizeWith } from "../adapters/text/ud-tokenize.js";

const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const CODE = arg("code"), DIR = arg("dir"), LICENCE = arg("licence"), OUT = path.resolve(arg("out", "native/priors-shipped"));
if (!CODE || !DIR || !LICENCE) { console.error("--code, --dir and --licence are required (a prior without its licence is not written)"); process.exit(2); }
const files = fs.readdirSync(DIR), pick = (s) => files.find((f) => f.endsWith(`-ud-${s}.conllu`)) ?? null;
const trainFile = pick("train"), devFile = pick("dev");
if (!trainFile) { console.error(`${DIR} has no train split`); process.exit(1); }
const bytes = fs.readFileSync(path.join(DIR, trainFile)), sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
const sents = parseConllu(bytes.toString("utf8")).filter((s) => s.tokens.length);
const tok = trainTokenizer(sents), treebank = path.basename(path.resolve(DIR));
const KEEP = arg("keep-hyphens"); if (KEEP) { tok.splitHyphens = false; tok.hyphenPolicy = { splitHyphens: false, overrides: "the treebank's own cut", measured: KEEP }; }
tok.source = { treebank, file: trainFile, sha256, licence: LICENCE, giver: `Universal Dependencies ${treebank} (github.com/UniversalDependencies/${treebank})`, builder: "native/scripts/train-ud-tokenizer.mjs", builtAt: new Date().toISOString() };
if (devFile) {
  // token F1 on the dev split's raw text: the longest common subsequence of word forms
  const T = loadTokenizer(tok); let gold = 0, pred = 0, hit = 0, exact = 0, n = 0;
  for (const s of parseConllu(fs.readFileSync(path.join(DIR, devFile), "utf8")).filter((x) => x.text)) {
    const a = s.tokens.map((t) => t.form.toLowerCase()), b = tokenizeWith(T, s.text).map((t) => t.form.toLowerCase());
    let prev = new Int32Array(b.length + 1);
    for (let i = 0; i < a.length; i++) { const cur = new Int32Array(b.length + 1); for (let j = 0; j < b.length; j++) cur[j + 1] = a[i] === b[j] ? prev[j] + 1 : Math.max(prev[j + 1], cur[j]); prev = cur; }
    n++; gold += a.length; pred += b.length; hit += prev[b.length]; if (prev[b.length] === a.length && a.length === b.length) exact++;
  }
  tok.source.scores = { heldOut: devFile, sentences: n, tokenF1: Number((200 * hit / (gold + pred)).toFixed(2)), sentencesExact: Number((100 * exact / n).toFixed(2)) };
}
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, `ud-tokenizer-${CODE}.json.gz`);
fs.writeFileSync(file, zlib.gzipSync(JSON.stringify(tok), { level: 9 }));
console.log(JSON.stringify({ file, bytes: fs.statSync(file).size, mwt: Object.keys(tok.mwt).length, abbrev: tok.abbrev.length, suffixClitics: tok.suffixClitics, splitHyphens: tok.splitHyphens, source: tok.source }));
