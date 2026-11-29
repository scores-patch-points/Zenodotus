#!/usr/bin/env node
// nominate-corpus.mjs — THE NIGHT ACROSS DOCUMENTS (2026-11-28): which referents of DIFFERENT documents might be one. It NOMINATES and never
// decides: sameness across documents is a judgement (penelope organs/equivalence.mjs, her audience), never an accident of an id. It replaces
// the `standing-being` count of consolidate-corpus.mjs, which read `activation` entries the fold no longer writes and took a shared id for
// identity. It reads no document through a reader and holds no rule of its own about language:
//   reads   every `text-referents` entry (the latest at each address, pharos latestOf) of the given marks directories (log `marks`, what
//           fold-corpus.mjs wrote), with the `text-marks` entry at the same text and the work's text at its source (only to open the packs)
//   facts   khora the-fold/pharos-fold.mjs referentsOf + reading-pack.mjs unpackRows + fold-assertions.mjs factsOfReferents: per referent its
//           key inside its own text, gender, number, typed assertions, same-thing keys
//   pairs   janus native/organs/referent-stops.mjs nominate (every pair of referents of two texts carrying one key) and candidateEntries (the
//           stop under each of janus's GROUNDS: key, agreement, kind, corroboration and, when this janus has it, token). The token ground
//           measures a fact's rarity in a RECORD: janus recordOf over ALL referents of all the documents of this run (the rivals are every
//           referent of the two texts, named or not). So that ground's stop depends on which documents the run holds: a run over more
//           documents is a new record and rewrites the candidates whose stops it moved. A janus without recordOf: typed in the summary.
//   writes  into the FIRST directory's `marks` log, writer zenodotus-night, in bulk (pharos weaveMany):
//           sameness-candidate  CON·Figure  addr candidate:<pid>  body { pid, a, b, key, stops }  of [the two text-referents entries]
//           sameness-group      CON·Figure  addr group:<key>      body { key, members: [{ text, ref }], documents, deferred }  (see the dial)
//
// THE DECLARED RULE: across documents only a NAME key nominates (a key whose kind segment is `name`, read off the id's own format, never
// off a word). A common noun's head ("people") is a key only inside its own text: every document has its "people" and they are not one
// referent by that. So `nominate` is handed the name-keyed facts only. Keys are hashes; only keys are compared, never a spelling.
// THE DECLARED DIAL: --max-group N (default 50). A key carried by n documents gives n(n-1)/2 pairs; the dial bounds one run's writes and is
// NOT a judgement of who is the same. A key carried by more than N documents gets ONE `sameness-group` entry listing its members, with no
// stops, counted as deferred; whoever takes it up later pairs it or judges it another way.
// A text whose source is not on disk, or whose packs cannot be opened, is a typed gap, counted, never skipped silently.
// A second run over an unchanged log writes nothing: each body is compared (canonical JSON, sorted keys) with the latest entry at its
// address (the kinds' declared rule, latest by `at`; read in one pass over the kind, since one latestOf per candidate rescans the log).
//
//   node scripts/nominate-corpus.mjs <marks dir>... [--max-group N]
//   env: KHORA_HOME (../khora), PHAROS_HOME (../pharos), JANUS_HOME (../janus), KHORA_PRIORS_DIR
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..");
const argv = process.argv.slice(2), gi = argv.indexOf("--max-group"), MAX_GROUP = gi >= 0 ? Number(argv[gi + 1]) : 50;
const dirs = argv.filter((a, i) => !a.startsWith("--") && !(gi >= 0 && i === gi + 1)).map((d) => path.resolve(d));
if (!dirs.length || !Number.isInteger(MAX_GROUP) || MAX_GROUP < 2) { console.error("usage: nominate-corpus.mjs <marks dir>... [--max-group N (an integer, 2 or more)]"); process.exit(2); }
const home = (r) => (process.env[`${r.toUpperCase()}_HOME`] ? path.resolve(process.env[`${r.toUpperCase()}_HOME`]) : path.join(ROOT, "..", r));
const KHORA = home("khora"), PHAROS = home("pharos"), JANUS = home("janus");
for (const [r, p] of [["khora", KHORA], ["pharos", PHAROS], ["janus", JANUS]]) if (!fs.existsSync(p)) { console.error(`${r}-absent: ${p} not found; clone scores-patch-points/${r} beside Zenodotus or set ${r.toUpperCase()}_HOME`); process.exit(3); }
process.env.PHAROS_HOME = PHAROS; process.env.PHAROS_FORMAT ??= "phb";
const imp = (...p) => import(pathToFileURL(path.join(...p)).href);
const F = await imp(KHORA, "native/the-fold/pharos-fold.mjs"), A = await imp(KHORA, "native/the-fold/fold-assertions.mjs"), { unpackRows } = await imp(KHORA, "native/the-fold/reading-pack.mjs");
const P = await imp(PHAROS, "lib", "pharos.mjs"), J = await imp(JANUS, "native", "organs", "referent-stops.mjs"), { bodyOf } = await import("./encode-corpus.mjs");
const LOG = "marks", WRITER = "zenodotus-night", GROUP_KIND = "sameness-group";
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(",")}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}` : JSON.stringify(v));
const sizeOf = (d) => fs.readdirSync(d).reduce((n, f) => { const s = fs.statSync(path.join(d, f)); return n + (s.isFile() && f !== "nominate-summary.json" ? s.size : 0); }, 0);
const ckpt = path.join(ROOT, "..", "zenodotus-pharos", "ingest-checkpoint.jsonl");
if (!fs.existsSync(ckpt)) { console.error(`no_ingest_checkpoint: ${ckpt} not found; rebuild it with node scripts/ingest-corpus.mjs --dir ../zenodotus-pharos`); process.exit(3); }
const paths = new Map(fs.readFileSync(ckpt, "utf8").split("\n").filter(Boolean).map((l) => { const d = JSON.parse(l); return [d.sha256, d.path]; }));
const textOf = (marks) => { const rel = paths.get(String(marks.body.source).slice(4)); return rel && fs.existsSync(path.join(ROOT, rel)) ? bodyOf(fs.readFileSync(path.join(ROOT, rel), "utf8")).body : null; };
const isNameKey = (key) => String(key ?? "").split(":")[1] === "name";   // the key's own format: ref:<kind>:<hash>

const t0 = Date.now(), bytes0 = sizeOf(dirs[0]), st = { documents: 0, referents: 0, name_keyed_referents: 0, gaps: {} }, gap = (g) => { st.gaps[g] = (st.gaps[g] ?? 0) + 1; };
const texts = [], factsBy = new Map(), entryOf = new Map(), seen = new Set();
for (const dir of dirs) {
  const h = P.open(LOG, { dir, writer: WRITER });
  for (const addr of new Set((P.fold(h, { kind: "text-referents" }).entries ?? []).map((e) => e.addr))) {
    const sha = addr.slice("referents:".length); if (seen.has(sha)) continue; seen.add(sha);
    const lr = P.latestOf(h, { kind: "text-referents", addr }), lm = P.latestOf(h, { kind: "text-marks", addr: `marks:${sha}` });
    if (lr.gap || lm.gap) { gap(lr.gap ?? lm.gap); continue; } const rf = lr.entries[0], mk = lm.entries[0];
    if (!rf || !mk) { gap("no_marks_for_referents"); continue; } if (lr.contested || lm.contested) { gap("contested_latest"); continue; }
    const text = textOf(mk); if (text == null) { gap("no_source_text"); continue; }
    const pack = mk.body.blob ? P.getBlob(h, mk.body.blob) : null, body = F.referentsOf(P, h, rf, text); if (!pack || !body) { gap("no_pack"); continue; }
    const rows = [...unpackRows(pack, text)], facts = [...A.factsOfReferents(rows, { ...body, same: rf.body.same ?? body.same }, { scope: rf.body.scope ?? body.scope ?? sha, stem: mk.body.language ?? "eng" }).values()];
    const named = facts.filter((f) => isNameKey(f.key)); st.documents++; st.referents += facts.length; st.name_keyed_referents += named.length;
    for (const f of named) factsBy.set(`${sha}/${f.ref}`, f); entryOf.set(sha, rf.id); texts.push({ text: sha, facts: named, all: facts });
  }
}
// which keys are carried by how many documents; the large groups are set apart before janus pairs anything
const docsOf = new Map(); for (const t of texts) for (const f of t.facts) (docsOf.get(f.key) ?? docsOf.set(f.key, new Map()).get(f.key)).set(`${t.text}/${f.ref}`, { text: t.text, ref: f.ref });
const nDocs = (m) => new Set([...m.values()].map((x) => x.text)).size, shared = [...docsOf].filter(([, m]) => nDocs(m) >= 2), big = new Map(shared.filter(([, m]) => nDocs(m) > MAX_GROUP));
const pairs = J.nominate(texts.map((t) => ({ text: t.text, facts: t.facts.filter((f) => !big.has(f.key)) })));
const record = typeof J.recordOf === "function" ? J.recordOf(texts.map((t) => ({ text: t.text, facts: t.all }))) : null;
const cands = J.candidateEntries(pairs, (x) => factsBy.get(`${x.text}/${x.ref}`), { record }).map((c) => ({ ...c, of: [entryOf.get(c.body.a.text), entryOf.get(c.body.b.text)] }));
const groups = [...big].map(([key, m]) => { const members = [...m.values()].sort((a, b) => (`${a.text}/${a.ref}` < `${b.text}/${b.ref}` ? -1 : 1)); return { cell: J.CELL, kind: GROUP_KIND, addr: `group:${key}`, body: { by: "zenodotus.nominate-corpus", schema: "SamenessGroup@1", key, documents: nDocs(m), members, deferred: { dial: "max-group", value: MAX_GROUP, why: "more documents carry this key than one run pairs; no pair written, no stop computed, nothing judged" } }, of: [...new Set(members.map((x) => entryOf.get(x.text)))] }; });

const h = P.open(LOG, { dir: dirs[0], writer: WRITER }), declared = new Set(P.ground(h).kinds.map((k) => k.name));
const declare = (name, why) => { if (!declared.has(name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell: J.CELL, why, schema: { latest: "at" } } }); };
const newer = (a, b) => (a.at === b.at ? a.id > b.id : a.at > b.at), latest = new Map();
for (const kind of [J.KIND, GROUP_KIND]) if (declared.has(kind)) for (const e of P.fold(h, { kind }).entries ?? []) { const p = latest.get(e.addr); if (!p || newer(e, p)) latest.set(e.addr, e); }
const fresh = (es) => es.filter((e) => { const p = latest.get(e.addr); return !(p && p.kind === e.kind && canon(p.body) === canon(e.body)); });
const wc = fresh(cands), wg = fresh(groups);
if (wc.length) declare(J.KIND, "janus's nomination: two referents of different texts that carry one key, with the stop under each ground; no choice made");
if (wg.length) declare(GROUP_KIND, "a name key carried by more documents than one run pairs (the --max-group dial): its members listed, no stops, deferred; no choice made");
if (wc.length + wg.length) P.weaveMany(h, [...wc, ...wg]);
const summary = { schema: "CorpusNominateRun@1", door: "khora referentsOf + factsOfReferents; janus referent-stops.mjs nominate + candidateEntries", rule: "across documents only a name key nominates", grounds: [...J.GROUNDS], token_record: record ? { referents: record.referents, facts: record.carrying.size } : { gap: "no_record", why: "this janus has no recordOf" }, max_group: MAX_GROUP, marks: dirs.map((d) => path.basename(d)), ...st,
  keys_carried_by_2plus_documents: shared.length, pairs_nominated: cands.length, candidates_written: wc.length, candidates_reused: cands.length - wc.length, groups_deferred: groups.length, groups_written: wg.length, groups_reused: groups.length - wg.length,
  seconds: Math.round((Date.now() - t0) / 1000), bytes_added: sizeOf(dirs[0]) - bytes0 };
fs.writeFileSync(path.join(dirs[0], "nominate-summary.json"), JSON.stringify(summary, null, 1)); console.log(JSON.stringify(summary));
