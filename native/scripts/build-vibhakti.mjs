// build-vibhakti.mjs — THE VIBHAKTI SLOT, for any language: (marker, the Case of the word it governs) -> the roles it can carry. In Pāṇini the marker
// and the case together are the vibhakti; a table keyed by the marker alone merges Latin "in" + ablative ("in") with "in" + accusative ("into"),
// Greek περί + genitive ("about") with περί + accusative ("around").
//
// Source, for every language alike: the English Wiktionary extract of that language (wiktextract JSONL, kaikki.org, CC BY-SA 4.0). It files an
// adposition's senses under the governed case ("[with genitive]" heads the sense, or the sense carries exactly one "with-<case>" tag) and glosses
// them in English. NOMINATION: each part of a gloss is looked up in karaka-total's declared English marker table; a sense the dictionary itself
// labels "of time", "of cause" or "of the agent" takes that role.
// ("of place" is NOT a role: a spatial sense may be a source, a goal or a seat, so the gloss decides. Taking it as location made Greek ἐκ "out of" a place, 2026-12-02.) Candidates stand in the order the dictionary's senses first nominate
// them (a dictionary lists the primary sense first). Ranking by HOW MANY senses nominate a role was tried first: it measures how finely the dictionary
// splits a use, not how common it is, and put "time" first for Greek ἐκ "out of" (2026-12-02). The counts are kept as evidence. No word of the language is typed here. NOTHING HERE IS SCORED AGAINST GOLD
// ROLES: an entry is a nomination through English, and says how many senses stand behind each role.
//
//   node native/scripts/build-vibhakti.mjs --lang grc --extract kaikki.org-dictionary-AncientGreek.jsonl --out vibhakti-grc.json
// An input made another way (scripts/fetch-adposition-glosses.py) says who gave it: --giver "<name, licence>".
import { createReadStream, writeFileSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { createHash } from "node:crypto";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";
import { MARKER_TABLES } from "../adapters/text/karaka-total.mjs";

const CASES = { nominative: "Nom", accusative: "Acc", genitive: "Gen", dative: "Dat", instrumental: "Ins", locative: "Loc", prepositional: "Loc", ablative: "Abl", partitive: "Par" };
// regex-ok throughout: the dictionary's own metalanguage (case headers, tags, labels) and the punctuation of its English glosses, never the language read
const HEADER = /^\s*[\[(]?\s*(?:with|\+)\s*(?:the\s+)?([a-z]+)(?:\s+case)?\s*[\])]?\s*$/i;
// the dictionary's labels for a sense that names the DOER: "indicating agency", "of the agent", "of cause or agency"
const AGENCY = /\b(?:indicating|denoting|expressing|of|of the|of cause or)\s+(?:agency|(?:the )?agent)\b/i;
const saidOf = (sense) => [...(sense.raw_tags ?? []), (sense.glosses ?? []).filter((g) => !HEADER.test(g)).at(-1) ?? ""].join(" ; ");
export const isAgency = (sense) => AGENCY.test(saidOf(sense));
const LABELS = [[AGENCY, "kartṛ"], [/\bof time\b|\(time\)|\btemporal\b/i, "kāla"], [/\bof cause\b|\bcausal\b|\(cause\)/i, "hetu"]];

export function caseOf(sense) {
  for (const g of sense.glosses ?? []) { const m = HEADER.exec(g); if (m && CASES[m[1].toLowerCase()]) return CASES[m[1].toLowerCase()]; }
  const t = [...new Set((sense.tags ?? []).filter((x) => x.startsWith("with-")).map((x) => CASES[x.slice(5)]).filter(Boolean))];
  return t.length === 1 ? t[0] : null;
}
/** one sense -> the role candidates it nominates, in order */
export function rolesOf(sense) {
  const gloss = (sense.glosses ?? []).filter((g) => !HEADER.test(g)).at(-1);
  if (!gloss) return [];
  const said = saidOf(sense);
  const labelled = LABELS.filter(([re]) => re.test(said)).map(([, r]) => r);
  if (labelled.length) return labelled;
  const eng = MARKER_TABLES.eng;
  for (const part of gloss.replace(/\([^)]*\)/g, " ").split(/[;,]|\bor\b/)) {
    const w = part.toLowerCase().match(/\p{L}+/gu) ?? [];
    for (let n = Math.min(3, w.length); n > 0; n--) { const k = w.slice(0, n).join(" "), c = eng.case[k] ?? eng.mark[k]; if (c) return c; }
  }
  return [];
}
const lemmaKey = (w) => w.normalize("NFD").replace(/[̄̆]/g, "").normalize("NFC").toLowerCase();

/** entries (wiktextract objects) -> { case: { "marker|Case": roles, "marker": roles }, evidence } */
export function vibhaktiTable(entries) {
  const votes = new Map(), agents = new Set(); let senses = 0, cased = 0, silent = 0;
  const vote = (key, roles) => { let m = votes.get(key); if (!m) votes.set(key, (m = new Map())); roles.forEach((r, i) => { const v = m.get(r) ?? { first: 0, all: 0, order: m.size }; v.all++; if (!i) v.first++; m.set(r, v); }); };
  for (const e of entries) {
    if (e.pos !== "prep" && e.pos !== "postp") continue;
    for (const s of e.senses ?? []) {
      if (s.form_of || s.alt_of) continue;
      const roles = rolesOf(s); if (!(s.glosses ?? []).some((g) => !HEADER.test(g))) continue;
      senses++; if (!roles.length) { silent++; continue; }
      const k = lemmaKey(e.word), c = caseOf(s);
      vote(k, roles); if (c) { cased++; vote(`${k}|${c}`, roles); }
      if (isAgency(s)) agents.add(c ? `${k}|${c}` : k);
    }
  }
  const table = {}, evidence = {};
  for (const [k, m] of [...votes].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const r = [...m].sort((a, b) => a[1].order - b[1].order);
    table[k] = r.map(([role]) => role); evidence[k] = Object.fromEntries(r.map(([role, v]) => [role, [v.first, v.all]]));
  }
  return { case: table, evidence, agents: [...agents].sort(), counts: { senses, nominating: senses - silent, underACase: cased, silent } };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? null : process.argv[i + 1]; };
  const lang = arg("lang"), extract = arg("extract"), out = arg("out");
  if (!lang || !extract || !out) throw new Error("--lang <stem> --extract <wiktextract jsonl> --out <file>");
  const entries = [];
  for await (const line of createInterface({ input: createReadStream(extract, "utf8"), crlfDelay: Infinity })) if (line.includes('"prep"') || line.includes('"postp"')) { const e = JSON.parse(line); if (e.pos === "prep" || e.pos === "postp") entries.push(e); }
  const t = vibhaktiTable(entries);
  writeFileSync(out, JSON.stringify({ schema: "Vibhakti@1", language: lang, slot: "(marker | Case of the governed word) -> roles, most nominated first", standing: "candidate: nominated through English glosses; not scored against gold roles; not ratified",
    giver: arg("giver") ?? "English Wiktionary extract (wiktextract, kaikki.org), CC BY-SA 4.0; roles by karaka-total's declared English marker table and the dictionary's own labels", source: { file: basename(extract), sha256: createHash("sha256").update(readFileSync(extract)).digest("hex") }, counts: t.counts, case: t.case, mark: {}, agents: t.agents, evidence: t.evidence }) + "\n");
  console.log(JSON.stringify({ agents: t.agents, markers: Object.keys(t.case).filter((k) => !k.includes("|")).length, markerAndCase: Object.keys(t.case).filter((k) => k.includes("|")).length, ...t.counts }));
}
