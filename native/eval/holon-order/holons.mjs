// holons.mjs — EXPLORATORY DISCOVERY. Derives, from each UD dependency tree, the holons (every node with its
// subtree) and their LEVEL OF COMPLEXITY = the subtree's height (a leaf is 0; a node is 1 + its tallest child).
// Nothing is hand-labelled: the level is read off the tree. For every head->dependent edge it counts
// (head height, dependent height, base relation, side of the head, dependent word class).
// usage: node holons.mjs <half: 0|1> <cap sentences per language> <out.json>
// The languages are split by the md5 of the language name: half 0 is the DISCOVERY half, half 1 is kept for confirmation.
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import crypto from "node:crypto";

const [HALF, CAP, OUT] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
const ROOT = process.env.UD_TREEBANKS || "ud-treebanks";
const inv = fs.readFileSync(path.join(ROOT, "INVENTORY.tsv"), "utf8").trim().split("\n").map((l) => l.split("\t"));
const head = inv.shift(); const col = Object.fromEntries(head.map((h, i) => [h, i]));
const halfOf = (lang) => parseInt(crypto.createHash("md5").update(lang).digest("hex").slice(0, 8), 16) % 2;

const byLang = new Map();
for (const r of inv) {
  const lang = r[col.language];
  if (halfOf(lang) !== HALF) continue;
  if (!byLang.has(lang)) byLang.set(lang, { repos: [], sentences: 0 });
  byLang.get(lang).repos.push(r[col.repo]); byLang.get(lang).sentences += Number(r[col.sentences]);
}
const HMAX = 12;
const out = { half: HALF, cap: CAP, languages: {} };

for (const [lang, info] of byLang) {
  const stride = Math.max(1, Math.ceil(info.sentences / CAP));
  const heightCount = new Array(HMAX + 1).fill(0);
  const edges = new Map();
  let seen = 0, used = 0, skipped = 0;
  for (const repo of info.repos) {
    const dir = path.join(ROOT, repo);
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".conllu")).sort()) {
      const rl = readline.createInterface({ input: fs.createReadStream(path.join(dir, f)), crlfDelay: Infinity });
      let rows = [];
      const flush = () => {
        if (!rows.length) return;
        seen++;
        if ((seen - 1) % stride === 0) {
          if (processSentence(rows)) used++; else skipped++;
        }
        rows = [];
      };
      for await (const line of rl) {
        if (!line) { flush(); continue; }
        if (line[0] === "#") continue;
        const c = line.split("\t");
        if (c.length < 8 || c[0].includes("-") || c[0].includes(".")) continue;
        rows.push(c);
      }
      flush();
    }
  }
  function processSentence(rs) {
    const n = rs.length; if (n < 1) return false;
    const idx = new Map(rs.map((r, i) => [r[0], i]));
    const headOf = new Array(n), kids = Array.from({ length: n }, () => []);
    let roots = 0;
    for (let i = 0; i < n; i++) {
      const h = rs[i][6];
      if (h === "0") { headOf[i] = -1; roots++; continue; }
      const j = idx.get(h); if (j === undefined || j === i) return false;
      headOf[i] = j; kids[j].push(i);
    }
    if (roots !== 1) return false;
    const height = new Array(n).fill(-1);
    const order = []; const stack = [rs.findIndex((_, i) => headOf[i] === -1)];
    const seenN = new Set();
    while (stack.length) { const v = stack.pop(); if (seenN.has(v)) return false; seenN.add(v); order.push(v); for (const k of kids[v]) stack.push(k); }
    if (order.length !== n) return false; // a cycle or a detached piece
    for (let t = order.length - 1; t >= 0; t--) { const v = order[t]; let h = 0; for (const k of kids[v]) h = Math.max(h, height[k] + 1); height[v] = h; }
    for (let v = 0; v < n; v++) {
      heightCount[Math.min(HMAX, height[v])]++;
      for (const k of kids[v]) {
        const rel = rs[k][7].split(":")[0];
        const key = `${Math.min(HMAX, height[v])}|${Math.min(HMAX, height[k])}|${rel}|${k < v ? "L" : "R"}|${rs[k][3]}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
    return true;
  }
  out.languages[lang] = { sentencesTotal: info.sentences, used, skipped, stride, heightCount, edges: Object.fromEntries(edges) };
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`half ${HALF}: ${Object.keys(out.languages).length} languages`);
