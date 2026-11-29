// pharos-fold.test.mjs — the fold on the trail (the-fold/pharos-fold.mjs, 2026-11-28). Claims, each with its falsifier:
// (1) writeFoldReferents reads the text, cuts and reading entries from the log and leaves one text-referents entry in the canonical shape
//     (referents with spans, the held spectrum, faces), citing the three entries it read; (2) a second pass over the unchanged log writes
//     nothing (the trace is reused); (3) the pronouns are bound by khora's own presence rung: with the reading entry's rows the fold's
//     bindings equal a direct call of resolvePronounsByPresence on the same mentions and sentences with the canonical options;
// (4) a log with no reading for a text gives the typed gap no_rows and writes nothing; (5) no reader door runs: the fold of a text whose
//     rows were CHANGED in the log follows the log, not the text (a name the rows no longer tag as a name is no being).
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const PRI = process.env.KHORA_PRIORS_DIR ?? path.join(os.homedir(), "Documents", "janus", "priors"); const HAVE = fs.existsSync(PRI) && fs.readdirSync(PRI).some((f) => f.startsWith("ud-parser-eng-")); if (HAVE) process.env.KHORA_PRIORS_DIR ??= PRI;
const PH = [process.env.PHAROS_HOME, path.resolve(new URL("../../../pharos", import.meta.url).pathname)].filter(Boolean).map((p) => path.join(p, "lib", "pharos.mjs")).find((f) => fs.existsSync(f)); const OK = HAVE && !!PH && typeof (await import(PH)).latestOf === "function";   // the fold asks pharos latestOf: with an older pharos these skip
const T = "Anna Petrova walked to the market on Monday. She bought bread there, and Boris met her at the gate.\n\nThe market was crowded. It closed at noon, and Petrova went home with her bread. Maria Silva saw Boris, and he waved.";
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "pharos-fold-"));
test("1-3. the fold leaves text-referents from the log, reuses its trace, and binds by the presence rung", { skip: !OK }, async () => {
  const { writeReading, sha16 } = await import("../the-fold/pharos-reading.mjs"); const { writeFoldReferents, foldReferents } = await import("../the-fold/pharos-fold.mjs"); const P = await import(PH);
  const dir = tmp(); const w = await writeReading(T, { language: "eng", log: "t", dir });
  const pick = ({ texts, written, reused, gaps }) => ({ texts, written, reused, gaps });
  assert.deepEqual(pick(await writeFoldReferents({ log: "t", dir })), { texts: 1, written: 1, reused: 0, gaps: [] });
  assert.deepEqual(pick(await writeFoldReferents({ log: "t", dir })), { texts: 1, written: 0, reused: 1, gaps: [] });
  const h = P.open("t", { dir, writer: "reader" }), e = P.fold(h, { kind: "text-referents" }).entries.at(-1);
  assert.equal(e.addr, `referents:${sha16(T)}`); assert.equal(e.cell, "INS·Figure"); assert.deepEqual([...e.of].sort(), [w.text, w.reading, w.cuts].sort());
  const anna = e.body.referents.find((r) => r.face === "Anna Petrova"); assert.ok(anna && anna.spans.length === 2, "Petrova is Anna Petrova");
  for (const r of e.body.referents) for (const [a, b] of r.spans) assert.ok(T.slice(a, b).length > 0);
  assert.ok(e.body.held.length >= 3 && e.body.held.every((x) => Array.isArray(x.at) && Array.isArray(x.cands)), "the held spectrum is kept");
  assert.ok(e.body.guess.length >= e.body.referents.reduce((n, r) => n + r.pronouns.length, 0), "the guess answers at least what the default rung bound");
  // (3) the same rung, called directly on the same inputs
  const { resolvePronounsByPresence } = await import("../adapters/text/pronouns.js"); const { canonicalReaderOptions } = await import("../the-fold/read-process.mjs"); const { beingsFromRows } = await import("../the-fold/fold-coref.mjs");
  const rows = P.fold(h, { kind: "text-reading" }).entries.at(-1).body.rows, cuts = P.fold(h, { kind: "text-cuts" }).entries.at(-1).body.cuts, B = beingsFromRows(rows), O = canonicalReaderOptions(), pp = O.pronounPresence("eng");
  const { keyOfRef: K0 } = await import("../the-fold/pharos-fold.mjs"); const cast = e.body.referents.map((r) => ({ ref: K0(r.ref, sha16(T)), surface: r.face, mentionSpans: r.spans })); const np = [...(O.namePersonhood("eng")?.({ text: T, cast }) ?? [])]; const pg = O.genderPrior("eng")?.({ text: T, cast });
  const direct = resolvePronounsByPresence(cuts.map(([a, b]) => ({ text: T.slice(a, b), offset: a })), B.mentions.map((m) => ({ ref: m.being, start: m.at, end: m.end })), { ...pp, nonPersonal: np, nonPersonalSoft: pp.nonPersonalSoft ?? true, ...(pg?.size ? { priorGender: pg } : {}) });
  const { keyOfRef } = await import("../the-fold/pharos-fold.mjs"); const scope = sha16(T); assert.equal(e.body.scope, scope); assert.ok(e.body.referents.every((r) => r.ref.startsWith(`ref:${scope}:`)), "every referent id is scoped to its text");
  const mine = e.body.referents.flatMap((r) => r.pronouns.map(([a]) => `${a}:${keyOfRef(r.ref, scope)}`)).sort(); assert.deepEqual(mine, direct.bindings.map((b) => `${b.offset}:${b.referentId}`).sort());
  assert.deepEqual(foldReferents({ text: T, rows, cuts, language: "eng", scope }).body, e.body, "pure: the same entries give the same body");
});
test("4-5. no rows is a typed gap; the fold follows the log's rows, not the text", { skip: !OK }, async () => {
  const { writeReading, sha16 } = await import("../the-fold/pharos-reading.mjs"); const { writeFoldReferents } = await import("../the-fold/pharos-fold.mjs"); const P = await import(PH);
  const d1 = tmp(), h1 = P.open("t", { dir: d1, writer: "khora" }); for (const [k, c] of [["text", "INS·Ground"], ["text-reading", "INS·Figure"], ["text-cuts", "SEG·Figure"]]) P.weave(h1, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell: c, schema: { latest: "descent" } } }); P.weave(h1, { cell: "INS·Ground", kind: "text", addr: `text:${sha16(T)}`, body: { text: T, language: "eng" } });
  const r1 = await writeFoldReferents({ log: "t", dir: d1 }); assert.equal(r1.written, 0); assert.deepEqual(r1.gaps, [{ text: sha16(T), gap: "no_rows" }]);
  const d2 = tmp(); await writeReading(T, { language: "eng", log: "t", dir: d2 }); const h2 = P.open("t", { dir: d2, writer: "other" }), rd = P.fold(h2, { kind: "text-reading" }).entries.at(-1);
  P.weave(h2, { cell: "INS·Figure", kind: "text-reading", addr: rd.addr, body: { rows: rd.body.rows.map((r) => (r.form === "Boris" ? { ...r, upos: "NOUN" } : r)) }, of: rd.of });   // a later entry at the address: the rows no longer tag Boris as a name
  await writeFoldReferents({ log: "t", dir: d2 }); const e = P.fold(h2, { kind: "text-referents" }).entries.at(-1);
  assert.equal(e.body.referents.some((r) => r.face === "Boris"), false, "Boris is still in the text but not a name in the log's rows: the fold must not find him");
});

// (6) BACKWARD, ONE TEXT: in a binary log of many texts, folding the text written last touches a small share of the log's bytes, and the answer is the same entry the
//     whole-log fold writes; (7) the kind's rule is asked, not assumed: a log whose text-reading kind never declared what latest means is the typed gap no_latest_rule;
//     (8) two writers who each wrote rows for one text without seeing the other leave a contested address: the fold refuses to pick.
test("6-8. one text is asked backward and touches little; no declared rule and rival heads are typed gaps", { skip: !OK }, async () => {
  const { writeReading, sha16 } = await import("../the-fold/pharos-reading.mjs"); const { writeFoldReferents } = await import("../the-fold/pharos-fold.mjs"); const P = await import(PH);
  const was = process.env.PHAROS_FORMAT; process.env.PHAROS_FORMAT = "phb";
  try {
    const dir = tmp(), texts = Array.from({ length: 24 }, (_, i) => `${T} Report ${i} was filed by Clara Jensen. She signed it.`);
    for (const x of texts) await writeReading(x, { language: "eng", log: "t", dir });
    const one = await writeFoldReferents({ log: "t", dir, only: [sha16(texts.at(-1))] });
    assert.equal(one.written, 1); assert.ok(one.touched / one.total < 0.5, `asked one text and read ${(100 * one.touched / one.total).toFixed(1)}% of the bytes its four questions could have read`);
    const h = P.open("t", { dir, writer: "reader" }), e1 = P.latestOf(h, { kind: "text-referents", addr: `referents:${sha16(texts.at(-1))}` }).entries[0];
    const all = await writeFoldReferents({ log: "t", dir }); assert.equal(all.written, 23); assert.equal(all.reused, 1);
    assert.equal(P.latestOf(h, { kind: "text-referents", addr: `referents:${sha16(texts.at(-1))}` }).entries[0].id, e1.id, "the batch reused the trace the one-text ask left");
    // (7)
    const d7 = tmp(), h7 = P.open("t", { dir: d7, writer: "khora" }); P.weave(h7, { cell: "DEF·Figure", kind: "kind", addr: "kind:text", body: { name: "text", cell: "INS·Ground", schema: { latest: "descent" } } }); P.weave(h7, { cell: "DEF·Figure", kind: "kind", addr: "kind:text-reading", body: { name: "text-reading", cell: "INS·Figure" } });
    P.weave(h7, { cell: "INS·Ground", kind: "text", addr: `text:${sha16(T)}`, body: { text: T, language: "eng" } });
    assert.deepEqual((await writeFoldReferents({ log: "t", dir: d7, only: [sha16(T)] })).gaps, [{ text: sha16(T), gap: "no_latest_rule", of: "reading" }]);
    // (8)
    const d8 = tmp(); await writeReading(T, { language: "eng", log: "t", dir: d8 }); const fork = (w) => { const d = tmp(); fs.cpSync(d8, d, { recursive: true }); return P.open("t", { dir: d, writer: w, frame: false }); };
    const base = P.open("t", { dir: d8, writer: "khora" }), rd = P.latestOf(base, { kind: "text-reading", addr: `reading:${sha16(T)}` }).entries[0], FA = fork("fa"), FB = fork("fb");
    P.weave(FA, { cell: "INS·Figure", kind: "text-reading", addr: rd.addr, body: { rows: rd.body.rows.slice(0, -1) }, of: rd.of }); P.weave(FB, { cell: "INS·Figure", kind: "text-reading", addr: rd.addr, body: { rows: rd.body.rows.slice(0, -2) }, of: rd.of });
    P.merge(base, FA); P.merge(base, FB);
    const g = (await writeFoldReferents({ log: "t", dir: d8, only: [sha16(T)] })).gaps; assert.equal(g.length, 1); assert.equal(g[0].gap, "contested"); assert.equal(g[0].of, "reading"); assert.equal(g[0].heads.length, 2);
  } finally { if (was === undefined) delete process.env.PHAROS_FORMAT; else process.env.PHAROS_FORMAT = was; }
});

// (9) THE PACKED PATH leaves the same referents as the JSON path: writeMarks + writeFoldReferents({ textOf }) writes a text-referents body equal to the one folded from text, cuts and text-reading; the log holds no text
//     (no word of it), and a text whose source cannot be opened is the typed gap no_text_at_source.
test("9. the packed path: the same referents, no text in the log, a missing source is a typed gap", { skip: !OK }, async () => {
  const { writeReading, sha16 } = await import("../the-fold/pharos-reading.mjs"); const { writeFoldReferents, writeMarks } = await import("../the-fold/pharos-fold.mjs"); const P = await import(PH);
  const kinds = { speakers: true, nominals: "head", neuter: { window: 2 } }, T2 = T + " I saw the market, and it was busy. You saw the market too.";
  const dj = tmp(); await writeReading(T2, { language: "eng", log: "t", dir: dj }); await writeFoldReferents({ log: "t", dir: dj, kinds });
  const was = process.env.PHAROS_FORMAT; process.env.PHAROS_FORMAT = "phb";
  try {
    const dp = tmp(), m = await writeMarks(T2, { language: "eng", log: "t", dir: dp, source: "doc:test" }); assert.equal(m.written, true); assert.equal((await writeMarks(T2, { language: "eng", log: "t", dir: dp, source: "doc:test" })).written, false, "the same marks are not written twice");
    assert.deepEqual((await writeFoldReferents({ log: "t", dir: dp, only: [sha16(T2)], textOf: () => null, kinds })).gaps, [{ text: sha16(T2), gap: "no_text_at_source" }]);
    const r = await writeFoldReferents({ log: "t", dir: dp, only: [sha16(T2)], textOf: () => T2, kinds }); assert.equal(r.written, 1);
    const hj = P.open("t", { dir: dj, writer: "r" }), hp = P.open("t", { dir: dp, writer: "r" }), a = `referents:${sha16(T2)}`;
    assert.deepEqual(P.latestOf(hp, { kind: "text-referents", addr: a }).entries[0].body, P.latestOf(hj, { kind: "text-referents", addr: a }).entries[0].body);
    const bytes = Buffer.concat(fs.readdirSync(dp).map((f) => fs.readFileSync(path.join(dp, f)))).toString("latin1"); for (const w of ["crowded", "walked", "bought"]) assert.equal(bytes.includes(w), false, `the packed log spells "${w}"`);
    assert.equal((await writeFoldReferents({ log: "t", dir: dp, only: [sha16(T2)], textOf: () => T2, kinds })).reused, 1);
  } finally { if (was === undefined) delete process.env.PHAROS_FORMAT; else process.env.PHAROS_FORMAT = was; }
});

// (10) THE REFERENTS, PACKED: packReferents / unpackReferents give back every referent, mention, pronoun, guess and it/they nomination of the body (the held spectrum is not kept), a ref named only by an it/they is carried without being
//      listed, and a compact entry opened by referentsOf equals the JSON entry's referents; the compact log is smaller than the JSON-bodied one.
test("10. packed referents give back the body without the held spectrum; referentsOf opens a compact entry", { skip: !OK }, async () => {
  const { grammarFor, readingRows, cutsOf, sha16 } = await import("../the-fold/pharos-reading.mjs"); const { foldReferents, packReferents, unpackReferents, referentsOf, writeMarks, writeFoldReferents } = await import("../the-fold/pharos-fold.mjs"); const P = await import(PH);
  const kinds = { speakers: true, nominals: "head", neuter: { window: 2 } }, T3 = T + " I saw the market, and it was busy. You saw the market too. The kettle was hot and it whistled. Boris said she was late, and he waited.";
  const g = await grammarFor("eng"), body = foldReferents({ text: T3, rows: readingRows(g, T3), cuts: cutsOf(g, T3), kinds }).body, back = unpackReferents(packReferents(body), T3);
  const srt = (a) => [...a].sort((x, y) => x.at[0] - y.at[0]), norm = (b) => ({ referents: b.referents.map((r) => ({ ...r, spans: [...r.spans].sort((x, y) => x[0] - y[0]), pronouns: [...r.pronouns].sort((x, y) => x[0] - y[0]) })), guess: srt(b.guess), neuter: srt(b.neuter), faces: b.faces });
  assert.deepEqual(norm(back), norm(body)); assert.equal("held" in back, false); assert.ok(body.held.length > 0, "the body did hold a spectrum, which the pack leaves out");
  assert.ok(body.neuter.some((n) => !body.referents.some((r) => r.ref === n.ref)), "this text has an it that names a nominal met once (the case the pack must carry without listing)");
  const was = process.env.PHAROS_FORMAT; process.env.PHAROS_FORMAT = "phb";
  try { const size = (d) => fs.readdirSync(d).reduce((n, f) => n + fs.statSync(path.join(d, f)).size, 0), mk = async (compact) => { const d = tmp(); await writeMarks(T3, { language: "eng", log: "t", dir: d }); await writeFoldReferents({ log: "t", dir: d, only: [sha16(T3)], textOf: () => T3, kinds, compact }); return d; };
    const dj = await mk(false), dc = await mk(true), e = (d) => { const h = P.open("t", { dir: d, writer: "r" }); return [h, P.latestOf(h, { kind: "text-referents", addr: `referents:${sha16(T3)}` }).entries[0]]; }, [hj, ej] = e(dj), [hc, ec] = e(dc);
    assert.equal(ec.body.pack, "Referents@1"); assert.deepEqual(norm(referentsOf(P, hc, ec, T3)), norm(referentsOf(P, hj, ej, T3))); assert.ok(size(dc) < size(dj), `compact ${size(dc)} bytes, JSON ${size(dj)}`);
    assert.equal((await writeFoldReferents({ log: "t", dir: dc, only: [sha16(T3)], textOf: () => T3, kinds, compact: true })).reused, 1);
  } finally { if (was === undefined) delete process.env.PHAROS_FORMAT; else process.env.PHAROS_FORMAT = was; }
});

// (11) AN ID BELONGS TO ITS TEXT: two different texts that both name Anna Petrova and both have a speaker give DIFFERENT referent ids for them (no id is shared between the two entries), while the KEY of the name is the same in
//      both (what a corpus-level reader may weigh); the ids inside one text are unchanged but for the scope; a packed entry gives the scoped ids back.
test("11. referent ids are scoped to their text; only the key is shared between texts", { skip: !OK }, async () => {
  const { grammarFor, readingRows, cutsOf, sha16 } = await import("../the-fold/pharos-reading.mjs"); const { foldReferents, keyOfRef, packReferents, unpackReferents } = await import("../the-fold/pharos-fold.mjs");
  const g = await grammarFor("eng"), kinds = { speakers: true, nominals: "head", neuter: { window: 2 } }, A = "Anna Petrova wrote the report. I read the report on Monday.", B = "I met Anna Petrova in Kazan. Anna Petrova sold the report, and I bought the report.";
  const fold = (t, scope) => foldReferents({ text: t, rows: readingRows(g, t), cuts: cutsOf(g, t), kinds, scope }).body, a = fold(A, sha16(A)), b = fold(B, sha16(B)), ids = (x) => new Set(x.referents.map((r) => r.ref));
  assert.equal([...ids(a)].filter((r) => ids(b).has(r)).length, 0, "no referent id is shared by the two texts");
  const keys = (x) => new Set(x.referents.map((r) => keyOfRef(r.ref, x.scope))); for (const k of ["ref:speaker", [...keys(a)].find((k) => k.startsWith("ref:name:"))]) assert.ok(keys(a).has(k) && keys(b).has(k), `the key ${k} is in both`);
  const local = fold(A, null); assert.deepEqual(a.referents.map((r) => keyOfRef(r.ref, a.scope)), local.referents.map((r) => r.ref)); assert.equal("scope" in local, false);
  const back = unpackReferents(packReferents(a), A); assert.equal(back.scope, a.scope); assert.deepEqual(back.referents.map((r) => r.ref).sort(), a.referents.map((r) => r.ref).sort());
});
