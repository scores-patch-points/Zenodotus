// native/eval/translate-lzh-en/gloss-coverage.mjs — FIX 1's measurement: on the Kyoto DEV split (held out: the Kyoto giver is built from TRAIN only), the share of CONTENT words (NOUN, VERB, ADJ, ADV by the
// gold part of speech) with at least one gloss BEFORE the chain (the treebank's own gloss alone) and AFTER it (any giver), which giver answered first and at all, and the NULs, each of which
// must name every giver it asked. Coverage is not correctness: a gloss is a giver's, not a verified sense; whether the chosen sense is right is Fix 2's test.
//   KHORA_NO_PHAROS_GATE=1 node native/eval/translate-lzh-en/gloss-coverage.mjs --kyoto=<UD dir> --priors=<dir> [--wikt=<pack>] [--split=dev] [--out=gloss-coverage.json]
import fs from "node:fs";
import { execSync } from "node:child_process";
import { openGlossGivers, GIVER_ORDER } from "../../adapters/text/gloss-givers.mjs";
import { openSlim } from "../../organs/wikt-slim.js";

const arg = (k, d = null) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const KYOTO = arg("kyoto"), PRIORS = arg("priors"), WIKT = arg("wikt"), SPLIT = arg("split", "dev"), OUT = arg("out", new URL("./gloss-coverage.json", import.meta.url).pathname);
if (!KYOTO || !PRIORS) { console.error("--kyoto= --priors= are required"); process.exit(2); }
const file = fs.readdirSync(KYOTO).find((f) => f.endsWith(`-ud-${SPLIT}.conllu`));
const G = openGlossGivers({ dir: PRIORS, wiktionary: WIKT ? openSlim(WIKT) : null });
const CONTENT = new Set(["NOUN", "VERB", "ADJ", "ADV"]);
const tally = { words: 0, before: 0, after: 0, nul: 0, nulWithFullAsked: 0, firstBy: {}, answeredBy: {}, byUpos: {} }, types = new Map(), nulTypes = new Map(); let sentences = 0;
for (const line of fs.readFileSync(`${KYOTO}/${file}`, "utf8").split("\n")) {
  if (line.startsWith("# sent_id")) sentences++;
  if (!line || line[0] === "#") continue; const c = line.split("\t"); if (c.length !== 10 || c[0].includes("-") || c[0].includes(".") || !CONTENT.has(c[3])) continue;
  const r = G.glossOf(c[1], c[3]); tally.words++; const u = (tally.byUpos[c[3]] ??= { words: 0, after: 0 }); u.words++;
  const kyotoAnswered = r.asked.find((a) => a.giver === "kyoto-gloss")?.outcome === "answered"; if (kyotoAnswered) tally.before++;
  if (r.nul) { tally.nul++; if (r.asked.length === GIVER_ORDER.length && r.asked.every((a) => a.outcome)) tally.nulWithFullAsked++; nulTypes.set(c[1], (nulTypes.get(c[1]) ?? 0) + 1); }
  else { tally.after++; u.after++; const first = r.candidates[0].giver; tally.firstBy[first] = (tally.firstBy[first] ?? 0) + 1; }
  for (const a of r.asked) if (a.outcome === "answered") tally.answeredBy[a.giver] = (tally.answeredBy[a.giver] ?? 0) + 1;
  types.set(c[1], 1);
}
const pct = (a, b) => +(100 * a / Math.max(1, b)).toFixed(1);
const commit = (() => { try { return execSync("git rev-parse --short HEAD", { cwd: new URL("../..", import.meta.url).pathname }).toString().trim(); } catch { return "unknown"; } })();
const res = { stamp: { when: new Date().toISOString(), commit, split: `${SPLIT} (${file}: ${sentences} sentences; held out: the Kyoto giver is built from train only; gold part of speech)`, priors: PRIORS, wiktionary: WIKT ? "pack handed in" : "none handed in" },
  contentWords: tally.words, glossedBefore: { n: tally.before, pct: pct(tally.before, tally.words), note: "the treebank's own gloss alone (train-built)" }, glossedAfter: { n: tally.after, pct: pct(tally.after, tally.words), note: "any giver of the chain" },
  nul: { n: tally.nul, per100Words: +(100 * tally.nul / Math.max(1, tally.words)).toFixed(2), allNamedEveryGiverAsked: tally.nulWithFullAsked === tally.nul, distinctForms: nulTypes.size, mostFrequent: [...nulTypes].sort((a, b) => b[1] - a[1]).slice(0, 10) },
  firstToAnswer: Object.fromEntries(Object.entries(tally.firstBy).map(([k, v]) => [k, { n: v, pct: pct(v, tally.words) }])), answeredAtAll: Object.fromEntries(Object.entries(tally.answeredBy).map(([k, v]) => [k, { n: v, pct: pct(v, tally.words) }])),
  byUpos: Object.fromEntries(Object.entries(tally.byUpos).map(([k, v]) => [k, { words: v.words, glossedAfter: pct(v.after, v.words) }])),
  isNot: "Coverage is not correctness: a gloss is a giver's word for the character, not a verified sense in this sentence (Fix 2 tests the sense). The control (shuffled candidates) does not apply to coverage: shuffling does not change who answers." };
fs.writeFileSync(OUT, JSON.stringify(res, null, 1) + "\n");
console.log(`${file}: ${sentences} sentences, ${tally.words} content words\n  glossed BEFORE (treebank gloss alone): ${res.glossedBefore.n} (${res.glossedBefore.pct}%)\n  glossed AFTER  (the chain):            ${res.glossedAfter.n} (${res.glossedAfter.pct}%)\n  NUL: ${tally.nul} (${res.nul.per100Words} per 100 words), every NUL named every giver asked: ${res.nul.allNamedEveryGiverAsked}, ${nulTypes.size} distinct forms`);
console.log("  first to answer:", JSON.stringify(res.firstToAnswer)); console.log("  answered at all:", JSON.stringify(res.answeredAtAll)); console.log("  by part of speech:", JSON.stringify(res.byUpos)); console.log("  commonest NUL forms:", JSON.stringify(res.nul.mostFrequent));
