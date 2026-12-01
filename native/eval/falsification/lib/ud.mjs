// lib/ud.mjs — CoNLL-U reading and the feature families of PREREG 2.3 (with AMENDMENTS A1).
// No pattern is ever applied to a surface string: only UD columns are read.
import fs from "node:fs";
import readline from "node:readline";

export async function* sentences(path) {
  const rl = readline.createInterface({ input: fs.createReadStream(path, { encoding: "utf8" }), crlfDelay: Infinity });
  let cur = null;
  for await (const line of rl) {
    if (line === "") { if (cur && cur.toks.length) yield cur; cur = null; continue; }
    if (!cur) cur = { sentId: null, text: null, newdoc: null, toks: [] };
    if (line[0] === "#") {
      if (line.startsWith("# text = ")) cur.text = line.slice(9);
      else if (line.startsWith("# sent_id = ")) cur.sentId = line.slice(12).trim();
      else if (line.startsWith("# newdoc")) cur.newdoc = (line.split("=")[1] || "").trim() || "1";
      continue;
    }
    const c = line.split("\t");
    if (c.length < 8) continue;
    if (c[0].includes("-") || c[0].includes(".")) continue; // multiword range / empty node
    cur.toks.push({ id: +c[0], form: c[1], lemma: c[2], upos: c[3], feats: c[5], head: +c[6], deprel: c[7] });
  }
  if (cur && cur.toks.length) yield cur;
}

export function parseFeats(f) {
  if (!f || f === "_") return [];
  const out = [];
  for (const kv of f.split("|")) {
    const i = kv.indexOf("="); if (i < 0) continue;
    const k = kv.slice(0, i); const base = k.replace(/\[[a-z0-9]+\]$/, "");
    for (const v of kv.slice(i + 1).split(",")) out.push([base, v, k]);
  }
  return out;
}

const P_DIMS = new Set(["Mood", "Voice", "Tense", "Aspect", "VerbForm", "Person", "Number", "Polarity", "Evident", "Reflex"]);
const ARG_REL = new Set(["nsubj", "obj", "iobj", "obl"]);
const baseRel = (d) => d.split(":")[0];

export const T_ORDER = ["Mood", "Voice", "Tense", "Aspect", "VerbForm", "Person", "Number", "Polarity", "Evident", "Reflex", "Case"];

/** Feature families for one sentence. `addr` = {addressOfFeature, addressOfRelation}. */
export function featureFamilies(toks, addr) {
  const n = toks.length;
  const root = toks.find((t) => t.deprel === "root") || toks.find((t) => t.head === 0) || toks[0];
  const kids = toks.filter((t) => t.head === root.id && t !== root);
  const P = [root, ...kids.filter((t) => ["cop", "aux"].includes(baseRel(t.deprel)))]; // AMENDMENTS A1
  const G = new Set(); const Gitems = []; // [dimIndexForTieBreak, "Dim=Val", dim, val]
  for (const t of P) for (const [dim, val] of parseFeats(t.feats)) if (P_DIMS.has(dim)) { const s = `${dim}=${val}`; if (!G.has(s)) { G.add(s); Gitems.push([dim, val]); } }
  for (const t of kids) if (ARG_REL.has(baseRel(t.deprel))) for (const [dim, val] of parseFeats(t.feats)) if (dim === "Case") { const s = `Case=${val}`; if (!G.has(s)) { G.add(s); Gitems.push([dim, val]); } }
  const R = new Set(toks.map((t) => baseRel(t.deprel)));
  const U = new Set(toks.map((t) => t.upos));
  const L = new Set(); for (const t of toks) if (t.upos !== "PUNCT" && t.lemma && t.lemma !== "_") L.add(t.lemma.toLowerCase());
  const ri = toks.indexOf(root);
  const rel = n > 1 ? ri / (n - 1) : 0;
  const O = new Set([`rootpos=${rel < 1 / 3 ? "T1" : rel < 2 / 3 ? "T2" : "T3"}`, `lastPUNCT=${toks[n - 1].upos === "PUNCT" ? 1 : 0}`]);
  // any-token sets for probes (sheet rows, test 9) and the marker search (test 7)
  const A = new Set();
  for (const t of toks) {
    A.add(`U:${t.upos}`); A.add(`R:${t.deprel}`); A.add(`R:${baseRel(t.deprel)}`);
    for (const [dim, val] of parseFeats(t.feats)) A.add(`F:${dim}=${val}`);
    if (t.upos === "PUNCT") A.add(`PUNCT:${t.form}`);
  }
  A.add(`rootUPOS:${root.upos}`); A.add(`rootREL:${root.deprel}`);
  // T, the table-derived clause cell (PREREG 2.3)
  const cellsOf = (items, withRel) => {
    const cnt = new Map();
    const bump = (cell, rank) => { if (!cnt.has(cell)) cnt.set(cell, { c: 0, rank }); const o = cnt.get(cell); o.c++; if (rank < o.rank) o.rank = rank; };
    for (const [dim, val] of items) { const a = addr.addressOfFeature(dim, val); if (a && a.cell) bump(a.cell, T_ORDER.indexOf(dim)); }
    if (withRel) for (const t of kids) { const a = addr.addressOfRelation(t.deprel); if (a && a.cell) bump(a.cell, 99); }
    let best = null;
    for (const [cell, o] of cnt) if (!best || o.c > best.c || (o.c === best.c && o.rank < best.rank)) best = { cell, ...o };
    return best ? best.cell : "none";
  };
  const T = cellsOf(Gitems, false);
  const T2 = cellsOf(Gitems.filter(([d]) => d !== "Case"), false);
  const T3 = cellsOf(Gitems, true);
  return { G, R, U, L, O, A, T, T2, T3, n, rootUpos: root.upos, nPunct: toks.filter((t) => t.upos === "PUNCT").length, rootIdx: ri };
}
