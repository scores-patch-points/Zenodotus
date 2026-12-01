// holons2.mjs — EXPLORATORY (typing the positions). Same trees, same sampling as holons.mjs, but it keeps what each
// HOLON contains: for every node of height >= 1, the bag of child positions (relation, side) it holds.
// Per language and height it records, for each position: in how many holons it is present, how many children it has in
// all, the closed/open/other class of those children (UD's own closed-class set), how far below the tallest possible
// child they sit (the depth gap), and the children's heights. Pooled over languages it records which pairs of
// positions occur together in a holon (for rivalry and dependence).
// usage: node holons2.mjs <half: 0|1> <cap sentences per language> <out.json>
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import crypto from "node:crypto";

const [HALF, CAP, OUT] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
const ROOT = process.env.UD_TREEBANKS || "ud-treebanks";
const inv = fs.readFileSync(path.join(ROOT, "INVENTORY.tsv"), "utf8").trim().split("\n").map((l) => l.split("\t"));
const head = inv.shift(); const col = Object.fromEntries(head.map((h, i) => [h, i]));
const halfOf = (lang) => parseInt(crypto.createHash("md5").update(lang).digest("hex").slice(0, 8), 16) % 2;
const CLOSED = new Set(["ADP", "AUX", "CCONJ", "DET", "NUM", "PART", "PRON", "SCONJ"]); // UD's closed-class words
const OPEN = new Set(["ADJ", "ADV", "INTJ", "NOUN", "PROPN", "VERB"]);                  // UD's open-class words
const HMAX = 12;

const byLang = new Map();
for (const r of inv) {
  const lang = r[col.language]; if (halfOf(lang) !== HALF) continue;
  if (!byLang.has(lang)) byLang.set(lang, { repos: [], sentences: 0 });
  byLang.get(lang).repos.push(r[col.repo]); byLang.get(lang).sentences += Number(r[col.sentences]);
}
const out = { half: HALF, cap: CAP, languages: {}, pairs: {} };
const pairs = new Map();

for (const [lang, info] of byLang) {
  const stride = Math.max(1, Math.ceil(info.sentences / CAP));
  const holons = new Array(HMAX + 1).fill(0);
  const pos = Array.from({ length: HMAX + 1 }, () => new Map()); // h -> position -> [presence, children, closed, open, other, gapSum, depHeightSum]
  let seen = 0, used = 0, skipped = 0;
  const processSentence = (rs) => {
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
    const height = new Array(n).fill(-1), order = [], stack = [headOf.indexOf(-1)], seenN = new Set();
    while (stack.length) { const v = stack.pop(); if (seenN.has(v)) return false; seenN.add(v); order.push(v); for (const k of kids[v]) stack.push(k); }
    if (order.length !== n) return false;
    for (let t = order.length - 1; t >= 0; t--) { const v = order[t]; let h = 0; for (const k of kids[v]) h = Math.max(h, height[k] + 1); height[v] = h; }
    for (let v = 0; v < n; v++) {
      const hv = Math.min(HMAX, height[v]);
      if (hv < 1) continue;
      holons[hv]++;
      const here = new Map();
      for (const k of kids[v]) {
        const p = `${rs[k][7].split(":")[0]}/${k < v ? "L" : "R"}`;
        if (!here.has(p)) here.set(p, { c: 0, closed: 0, open: 0, other: 0, gap: 0, hd: 0 });
        const e = here.get(p); e.c++; const u = rs[k][3];
        if (CLOSED.has(u)) e.closed++; else if (OPEN.has(u)) e.open++; else e.other++;
        e.gap += (height[v] - 1 - height[k]); e.hd += Math.min(HMAX, height[k]);
      }
      const P = pos[hv];
      for (const [p, e] of here) {
        if (!P.has(p)) P.set(p, [0, 0, 0, 0, 0, 0, 0]);
        const a = P.get(p); a[0]++; a[1] += e.c; a[2] += e.closed; a[3] += e.open; a[4] += e.other; a[5] += e.gap; a[6] += e.hd;
      }
      const ps = [...here.keys()].sort();
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const key = `${hv}|${ps[i]}|${ps[j]}`; pairs.set(key, (pairs.get(key) ?? 0) + 1);
      }
    }
    return true;
  };
  for (const repo of info.repos) {
    const dir = path.join(ROOT, repo);
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".conllu")).sort()) {
      const rl = readline.createInterface({ input: fs.createReadStream(path.join(dir, f)), crlfDelay: Infinity });
      let rows = [];
      const flush = () => { if (!rows.length) return; seen++; if ((seen - 1) % stride === 0) { processSentence(rows) ? used++ : skipped++; } rows = []; };
      for await (const line of rl) {
        if (!line) { flush(); continue; }
        if (line[0] === "#") continue;
        const c = line.split("\t"); if (c.length < 8 || c[0].includes("-") || c[0].includes(".")) continue;
        rows.push(c);
      }
      flush();
    }
  }
  out.languages[lang] = { used, skipped, holons, pos: pos.map((m) => Object.fromEntries(m)) };
}
out.pairs = Object.fromEntries(pairs);
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`half ${HALF}: ${Object.keys(out.languages).length} languages, ${pairs.size} position pairs`);
