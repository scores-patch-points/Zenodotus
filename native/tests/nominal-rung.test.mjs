// nominal-rung.test.mjs — the noun-phrase rung of the read (admitNominals: "link"): features from the reader's own marks, a being split where a later mention is not a mention of the same entity, typed gaps when the
// weights or the parse rows are missing, English only, and the shipped weights' provenance (trained only on corpora that are not non-commercial, each with its sha256, measured on dev).
import test from "node:test"; import assert from "node:assert/strict";
import { featuresOf, headRowOfSpan, makeNominalLinker, splitNominalBeings, loadNominalWeights, FEATURE_NAMES } from "../adapters/text/nominal-link.js";
const row = (id, form, upos, head, deprel, feats = "", start = 0) => ({ id, form, upos, head, deprel, feats, start, end: start + form.length });
const W = (over = {}) => { const w = new Array(FEATURE_NAMES.length).fill(0); w[0] = -1; w[4] = 2; w[3] = -2; w[7] = -3; Object.assign(w, over); return w; };   // bias -1, earlier mentions +2, a post-modifier -2, "a/an" -3
const L = makeNominalLinker({ table: { schema: "NominalLink@1", weights: W() } });
test("the determiner class and the post-modifier come from the reader's marks, not a word list", () => {
  const the = [row(1, "The", "DET", 2, "det", "Definite=Def|PronType=Art"), row(2, "door", "NOUN", 3, "nsubj", "", 4), row(3, "opened", "VERB", 0, "root", "", 9)], a = [row(1, "A", "DET", 2, "det", "Definite=Ind|PronType=Art"), row(2, "door", "NOUN", 3, "nsubj", "", 2), row(3, "opened", "VERB", 0, "root", "", 7)];
  const dem = [row(1, "This", "DET", 2, "det", "PronType=Dem"), row(2, "door", "NOUN", 3, "nsubj"), row(3, "opened", "VERB", 0, "root")], bare = [row(1, "Doors", "NOUN", 2, "nsubj"), row(2, "opened", "VERB", 0, "root")], post = [row(1, "The", "DET", 2, "det", "Definite=Def"), row(2, "door", "NOUN", 0, "root"), row(3, "of", "ADP", 5, "case"), row(4, "the", "DET", 5, "det", "Definite=Def"), row(5, "house", "NOUN", 2, "nmod")];
  assert.equal(featuresOf({ rows: the, head: the[1], sentence: 0 }).dc, 1); assert.equal(featuresOf({ rows: a, head: a[1], sentence: 0 }).dc, 2); assert.equal(featuresOf({ rows: dem, head: dem[1], sentence: 0 }).dc, 3); assert.equal(featuresOf({ rows: bare, head: bare[0], sentence: 0 }).dc, 0);
  assert.equal(featuresOf({ rows: post, head: post[1], sentence: 0 }).x[3], 1, "a post-modifier"); assert.equal(featuresOf({ rows: the, head: the[1], sentence: 0 }).x[3], 0);
  const f = featuresOf({ rows: the, head: the[1], sentence: 3, prev: { sentence: 1, dc: 2 }, k: 2 }); assert.equal(f.x.length, FEATURE_NAMES.length); assert.equal(f.x[2], 1, "the last mention was indefinite"); assert.ok(Math.abs(f.x[1] - Math.log(3)) < 1e-9);
});
test("the head row of a mention is found by its surface, nearest its offset, tolerating the sentence's own period a cast span can carry", () => {
  const rows = [row(1, "The", "DET", 2, "det", "", 0), row(2, "door", "NOUN", 3, "nsubj", "", 4), row(3, "opened", "VERB", 0, "root", "", 9), row(4, "the", "DET", 5, "det", "", 16), row(5, "door", "NOUN", 3, "obj", "", 20)];
  assert.equal(headRowOfSpan(rows, 20, "door.").id, 5); assert.equal(headRowOfSpan(rows, 4, "Door").id, 2); assert.equal(headRowOfSpan(rows, 4, "window"), null);
});
// a text of three sentences: "A door creaked. The door opened. The door of the house shut." and a being "door" with three mentions
const text = "A door creaked. The door opened. The door of the house shut.";
const sentences = [{ text: "A door creaked.", offset: 0, order: 0 }, { text: "The door opened.", offset: 16, order: 1 }, { text: "The door of the house shut.", offset: 33, order: 2 }];
const parsed = [{ order: 0, rows: [row(1, "A", "DET", 2, "det", "Definite=Ind|PronType=Art", 0), row(2, "door", "NOUN", 3, "nsubj", "", 2), row(3, "creaked", "VERB", 0, "root", "", 7)] },
  { order: 1, rows: [row(1, "The", "DET", 2, "det", "Definite=Def|PronType=Art", 0), row(2, "door", "NOUN", 3, "nsubj", "", 4), row(3, "opened", "VERB", 0, "root", "", 9)] },
  { order: 2, rows: [row(1, "The", "DET", 2, "det", "Definite=Def|PronType=Art", 0), row(2, "door", "NOUN", 6, "nsubj", "", 4), row(3, "of", "ADP", 5, "case", "", 9), row(4, "the", "DET", 5, "det", "Definite=Def|PronType=Art", 12), row(5, "house", "NOUN", 2, "nmod", "", 16), row(6, "shut", "VERB", 0, "root", "", 22)] }];
const spansOf = (t, word) => { const out = []; let i = -1; while ((i = t.indexOf(word, i + 1)) >= 0) out.push([i, i + word.length]); return out; };
const CAST = [{ ref: "r:door", surface: "door", allSurfaces: ["door"], mentionSpans: spansOf(text, "door"), standing: "referent" }, { ref: "r:Anna", surface: "Anna", allSurfaces: ["Anna"], mentionSpans: [[0, 4], [5, 9]], standing: "referent" }];
test("a nominal being is split where a later mention is not the same entity: an indefinite then a definite links, a definite with a post-modifier starts a new referent; names are left alone", () => {
  const r = splitNominalBeings({ cast: CAST, text, sentences, parsed, linker: L }); const doors = r.cast.filter((c) => c.ref.startsWith("r:door"));
  assert.equal(r.changed, 1); assert.equal(doors.length, 2, JSON.stringify(doors.map((d) => [d.ref, d.mentionSpans])));
  assert.deepEqual(doors[0].mentionSpans, spansOf(text, "door").slice(0, 2), "'A door' then 'The door': the second links to the first"); assert.deepEqual(doors[1].mentionSpans, spansOf(text, "door").slice(2), "'The door of the house' is a new referent"); assert.equal(doors[1].ref, "r:door#1");
  assert.deepEqual(r.cast.find((c) => c.ref === "r:Anna"), CAST[1], "a name is not touched");
});
test("a missing weight file, or no parse rows, is a typed gap and the beings stay string-clustered; a mention with no row for its head keeps the string link", () => {
  assert.equal(splitNominalBeings({ cast: CAST, text, sentences, parsed, linker: makeNominalLinker({ table: null }) }).gaps[0].gap, "nominal_link_no_weights");
  const noRows = splitNominalBeings({ cast: CAST, text, sentences, parsed: parsed.map((p) => ({ ...p, rows: null })), linker: L }); assert.equal(noRows.gaps[0].gap, "nominal_link_needs_rows"); assert.deepEqual(noRows.cast, CAST);
  const partial = splitNominalBeings({ cast: CAST, text, sentences, parsed: [parsed[0], { order: 1, rows: null }, parsed[2]], linker: L }); assert.ok(partial.gaps.some((g) => g.gap === "nominal_link_unparsed_mentions"));
});
const real = loadNominalWeights();
test("the shipped weights: trained only on corpora that are not non-commercial, each file with its sha256, measured on held-out dev (skipped if not built)", { skip: real ? false : "run scripts/build-nominal-anaphoricity.mjs" }, () => {
  assert.equal(real.provenance.allowNoncommercial, false); for (const t of real.provenance.trainedOn) { assert.ok(t.licence && !/NC/.test(t.licence), `${t.name}: ${t.licence}`); assert.match(t.sha256, /^[0-9a-f]{64}$/); }   // regex-ok: a licence name and a hash
  assert.ok(real.provenance.notTrainedOn.some((x) => /GUM/.test(x.name)), "GUM (non-commercial) is evaluation-only");   // regex-ok: a corpus name
  const dev = real.measured.dev["LitBank + GUM"]; assert.ok(dev.cases > 1000 && dev.learned.precision > dev.stringRung.precision + 0.15, "the model beats linking by string on held-out dev"); assert.equal(real.weights.length, FEATURE_NAMES.length);
});
test("the read: with a parser the nominal rung splits beings; without one it says so; another language is a typed gap (skipped without the priors)", { timeout: 300000, skip: !process.env.KHORA_PRIORS_DIR && !(await import("node:fs")).existsSync(`${process.env.HOME}/Documents/janus/priors/pos-eng.json`) }, async () => {
  process.env.KHORA_NO_PHAROS_GATE = "1"; process.env.KHORA_PRIORS_DIR ??= `${process.env.HOME}/Documents/janus/priors`;
  const { readToWeft } = await import("../the-fold/read-process.mjs"), { rowsOfFor } = await import("../reading.js"), P = await rowsOfFor("eng");
  const T = "The captain opened the door of the inn. The old sailor carried his chest into the parlour. The landlord watched the stranger from behind the counter. Then the captain put the chest on the table, and the landlord brought the rum. The sailor sat down at the table and the captain closed the door. A boy carried a chest upstairs, and another boy carried a chest down. The landlord locked the door and the sailor drank the rum.";
  const withRows = readToWeft(T, { language: "eng", address: "t:nominal-rung", allowDegraded: true, admitNominals: "link", rowsOf: P.rowsOf }), without = readToWeft(T, { language: "eng", address: "t:nominal-rung-2", allowDegraded: true, admitNominals: "link" }), plain = readToWeft(T, { language: "eng", address: "t:nominal-rung-3", allowDegraded: true });
  const surfaces = (w) => (w.cast ?? []).map((c) => c.surface).sort(); assert.deepEqual(surfaces(withRows), ["captain", "landlord", "sailor"], "the common nouns the reader's index holds are beings"); assert.deepEqual(surfaces(plain), [], "off by default: the cast is what it was");
  assert.ok(!(withRows.gaps ?? []).some((g) => g.gap === "nominal_link_needs_rows") && !(withRows.gaps ?? []).some((g) => g.gap === "nominal_link_no_weights"));
  assert.ok((without.gaps ?? []).some((g) => g.gap === "nominal_link_needs_rows"), "no parser handed in: said, not guessed"); assert.deepEqual(surfaces(without), ["captain", "landlord", "sailor"], "and the beings stay string-clustered");
  const fra = readToWeft("Le capitaine ouvrit la porte de l'auberge. Le vieux marin porta son coffre dans le salon. Le patron regarda l'étranger derrière le comptoir. Puis le capitaine posa le coffre sur la table, et le patron apporta le rhum.", { language: "fra", address: "t:nominal-rung-4", allowDegraded: true, admitNominals: "link", rowsOf: P.rowsOf }); if (!fra.skipped && !fra.error) assert.ok((fra.gaps ?? []).some((g) => g.gap === "nominal_link_english_only"), "another language: a typed gap, not English by default");
});
