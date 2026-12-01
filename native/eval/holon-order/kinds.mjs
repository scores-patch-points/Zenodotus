// kinds.mjs — EXPLORATORY. Kind induction over the POSITIONS found in the holons (discovery half only).
// An entity is a position-instance (head height h, base relation, side of the head). Its features are how it BEHAVES,
// never its name and never its height, so a kind can recur at several heights if the positions reset:
//   side, the two commonest dependent word classes, how far below the tallest child the dependent sits (quartile),
//   its probability (its share of the edges at that height, quartile), its reach (languages that show it, quartile).
// The inducer is the kernel's own (kernel/entity-kind-induction.js): stable basins in an affinity field, each with a
// random-subset binding-energy null. No number of kinds is chosen here.
// usage: node kinds.mjs <discovery.json> <min edges per entity> <out.json>
import fs from "node:fs";
import { induceEntityKindCandidates } from "../../kernel/entity-kind-induction.js";

const [IN, MIN, OUT] = [process.argv[2], Number(process.argv[3]), process.argv[4]];
const langs = JSON.parse(fs.readFileSync(IN, "utf8")).languages;

// pool edges: (h, rel, side) -> { n, upos: Counter, gapSum, langs:Set }
const pos = new Map(); const heightTotal = new Map();
for (const [lang, v] of Object.entries(langs)) {
  for (const [k, c] of Object.entries(v.edges)) {
    const [hh, hd, rel, side, up] = k.split("|"); const h = +hh, hdep = +hd;
    if (h < 1) continue;
    const key = `${h}|${rel}|${side}`;
    if (!pos.has(key)) pos.set(key, { h, rel, side, n: 0, upos: new Map(), gapSum: 0, langs: new Set() });
    const e = pos.get(key); e.n += c; e.upos.set(up, (e.upos.get(up) ?? 0) + c); e.gapSum += c * (h - 1 - hdep); e.langs.add(lang);
    heightTotal.set(h, (heightTotal.get(h) ?? 0) + c);
  }
}
const ONLY = process.env.HEIGHTS ? new Set(process.env.HEIGHTS.split(",").map(Number)) : null; // optional: induce within the given heights only
const ents = [...pos.values()].filter((e) => e.n >= MIN && (!ONLY || ONLY.has(e.h)));
const quart = (vals) => { const s = [...vals].sort((a, b) => a - b); return (x) => 1 + (x > s[Math.floor(s.length * 0.25)]) + (x > s[Math.floor(s.length * 0.5)]) + (x > s[Math.floor(s.length * 0.75)]); };
const qGap = quart(ents.map((e) => e.gapSum / e.n));
const qProb = quart(ents.map((e) => e.n / heightTotal.get(e.h)));
const qReach = quart(ents.map((e) => e.langs.size));

const features = new Map();
for (const e of ents) {
  const top = [...e.upos.entries()].sort((a, b) => b[1] - a[1]);
  const sig = new Map();
  const add = (fk, fv) => sig.set(`${fk}=${fv}`, { featureKey: fk, featureValue: fv, evidenceIds: new Set(e.langs), firstAt: 0, lastAt: 0 });
  add("side", e.side); add("dupos1", top[0][0]); if (top[1]) add("dupos2", top[1][0]);
  add("gap", "Q" + qGap(e.gapSum / e.n)); add("prob", "Q" + qProb(e.n / heightTotal.get(e.h))); add("reach", "Q" + qReach(e.langs.size));
  features.set(`h${e.h}|${e.rel}|${e.side}`, sig);
}
const res = induceEntityKindCandidates(features, { population: "holon-order:discovery:" + MIN + ":" + (process.env.HEIGHTS ?? "all") });
const kinds = res.candidates.map((c) => ({ stable: c.field.stable, fallback: !!c.fallbackNomination, members: c.memberRefs, signatures: c.structuralSignatures, p: c.cohesionNull.pValue, binding: c.field.bindingEnergy }));
const inKind = new Set(kinds.filter((k) => k.stable).flatMap((k) => k.members));
fs.writeFileSync(OUT, JSON.stringify({ entities: ents.length, diagnostics: res.diagnostics, kinds }, null, 1));
console.log(JSON.stringify({ entities: ents.length, diagnostics: res.diagnostics, stableKinds: kinds.filter((k) => k.stable).length, entitiesInStableKinds: inKind.size }));
for (const k of kinds) {
  const hs = [...new Set(k.members.map((m) => +m.split("|")[0].slice(1)))].sort((a, b) => a - b);
  const rels = [...new Set(k.members.map((m) => m.split("|").slice(1).join("/")))];
  console.log(`${k.stable ? "STABLE" : "fallback"} size ${k.members.length} p=${k.p.toFixed(3)} heights ${hs.join(",")} | ${k.signatures.join(" ")} | ${rels.slice(0, 12).join(" ")}${rels.length > 12 ? " …(" + rels.length + ")" : ""}`);
}
