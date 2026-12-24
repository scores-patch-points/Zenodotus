// judge.mjs: does a difference between two hearings make a difference to the reading?
//
//   node judge.mjs < {language, text, places: [{start, end, other}]}  > [{differs, why}]
//
// The whole text is read once as hearing a has it, then once more for each place with only that place put as hearing b has it, both through
// the reader's full door. If the reading comes out the same, the difference makes none. Nothing here compares words or lists of words.
// PANINI_READER says where the reader is and is set by the caller. The readings are of texts nobody said, so the caller must point PHAROS
// at a log that is thrown away, never at an instance's own.
import fs from "node:fs";
const need = (k) => { if (!process.env[k]) { console.error(`${k} is not set`); process.exit(2); } return process.env[k]; };
need("PHAROS"); const { readFull } = await import(need("PANINI_READER") + "/reading-full.js");
const { language, text, places } = JSON.parse(fs.readFileSync(0, "utf8"));

const one = (p) => p && { is: p.keys?.length ? [...p.keys].sort() : p.heads?.length ? p.heads : [p.head], names: p.names, figs: p.figs, quant: p.quant, of: p.nmods };
const strip = (x) => JSON.parse(JSON.stringify(x, (k, v) => (["ids", "hid", "at", "vid", "start", "end", "ref", "text"].includes(k) ? undefined : typeof v === "string" ? v.toLowerCase() : v)));
/** what a reading holds: every claim (what was done, by and to whom, denied or not, stated or not, when), and who is in it */
function holds(r) {
  const out = new Map(), add = (k) => out.set(k, (out.get(k) ?? 0) + 1);
  for (const c of r.claims) add(JSON.stringify(strip({ rel: c.rel, a0: one(c.ARG0), a1: one(c.ARG1), a2: one(c.ARG2), obl: c.OBL.map(one), polarity: c.polarity, asserted: c.asserted, tense: c.tense, time: c.time })));
  for (const x of r.entry.cast ?? []) add("who:" + x.surface.toLowerCase());
  return out;
}
/** words that carry something (the reader's open classes) at the place that the reading gave no part to: there it cannot tell, and says so */
const unheard = (r, from, to) => r.units.filter((u) => u.start < to && u.end > from && u.open && !u.placed && u.upos !== "INTJ").map((u) => u.form);
const read = (t) => readFull(t, { language, lexicon: "hyperlexicon" });

const base = await read(text), was = holds(base), out = [];
for (const p of places) {
  const r = await read(text.slice(0, p.start) + p.other + text.slice(p.end)), now = holds(r);
  const changed = [...new Set([...was.keys(), ...now.keys()])].filter((k) => was.get(k) !== now.get(k));
  const lost = [...unheard(base, p.start, p.end), ...unheard(r, p.start, p.start + p.other.length)];
  out.push(changed.length ? { differs: true, why: "changes the reading" } : lost.length ? { differs: true, why: "the reader gives these words no part, so it cannot say", words: lost } : { differs: false, why: "the reading is the same" });
}
fs.writeSync(1, "\n@@" + JSON.stringify(out));
