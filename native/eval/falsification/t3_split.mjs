// t3_split.mjs — POST-HOC (AMENDMENTS-3 A3-2, after seeing the Part A result): is the tagger-gold agreement inflated because Stanza trained on these treebanks' training files? Agreement by the split of the file each sentence came from.
import fs from "node:fs";
import readline from "node:readline";
import { featureFamilies } from "./lib/ud.mjs";
import { loadKernel } from "./lib/model.mjs";
const { addr } = await loadKernel();
const rd = async (p) => { const o = []; for await (const l of readline.createInterface({ input: fs.createReadStream(p) })) o.push(JSON.parse(l)); return o; };
const gold = await rd("data/sample3a.jsonl"), tag = await rd("data/sample3a_tag.jsonl");
const feats = (toks) => featureFamilies(toks.map((t, i) => ({ id: i + 1, form: t[0], lemma: t[1], upos: t[2], feats: t[3], head: t[4], deprel: t[5] })), addr);
const splitOf = (doc) => (/-train\b|_train\b|train\.conllu/.test(doc) ? "train" : /-dev\b|_dev\b|dev\.conllu/.test(doc) ? "dev" : /-test\b|_test\b|test\.conllu/.test(doc) ? "test" : "other");
const agg = {}; const tbs = {};
gold.forEach((g, i) => { const sp = splitOf(g.doc); const tb = g.doc.split("|")[0]; tbs[`${g.lang}:${tb}`] = (tbs[`${g.lang}:${tb}`] || 0) + 1; const a = feats(g.goldToks), b = feats(tag[i].toks); const o = (agg[sp] ??= { n: 0, tp: 0, fp: 0, fn: 0, tAgree: 0, root: 0 }); o.n++; for (const x of b.G) if (a.G.has(x)) o.tp++; else o.fp++; for (const x of a.G) if (!b.G.has(x)) o.fn++; if (a.T === b.T) o.tAgree++; const gr = (g.goldToks.find((t) => t[5] === "root") || [""])[0].toLowerCase(), tr = (tag[i].toks.find((t) => t[5] === "root") || [""])[0].toLowerCase(); if (gr === tr) o.root++; });
const out = Object.fromEntries(Object.entries(agg).map(([k, o]) => [k, { n: o.n, itemF1: +(2 * o.tp / (2 * o.tp + o.fp + o.fn)).toFixed(3), tAgreement: +(o.tAgree / o.n).toFixed(3), rootAgreement: +(o.root / o.n).toFixed(3) }]));
fs.writeFileSync("results/r3-split.json", JSON.stringify({ bySplit: out, treebanks: tbs }, null, 1)); console.log(JSON.stringify(out)); console.log(JSON.stringify(tbs));
