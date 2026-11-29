// the-fold/ocr-reread.mjs: READING UNRELIABLE OCR WITHOUT LOSING THE INITIAL READING (the owner, 2026-11-28).
// An OCR text layer is a first reading of pixels by another instrument, and some of it is wrong ("Clenranc..: Agree-ment"). The house rule (CLAUDE.md, the design): reading is causal; when clearer evidence arrives we
// REVISE, record the delta and KEEP the earlier mistake. So this organ never edits the text. It writes a REREADING beside it: for each token the codec does not know, the forms it could have been, with the evidence;
// a proposal where one form clearly wins; `contested` where two do; `unknown` where none does. The initial token and its offsets stay in every row, and the initial text is rebuilt exactly from the rereading (tested).
//
// LEVEL: this is the SIGNAL level, below the reader: characters of one token against the codec's attested forms (the POS prior's `forms`, with its giver) through a channel of character confusions. It is not matching,
// ranking or reasoning on language: no sentence, name or relation is read here. What it proposes is then read by the one door like any text. A language with no form prior is the typed gap `no_form_prior`, never English.
// THE CHANNEL is measured, not written by hand: counts of character rewrites seen between an OCR engine's output and a known text (eval/ocr-reread). With no channel every single-character edit costs the same and the
// rereading says `channel: "uniform (unmeasured)"`. THE DIALS (`floor`, `margin`) are fitted on development pages and recorded with the run that fitted them; the defaults here are that run's.
// Pure: no I/O, no regex. `weaveRereading` (below) is the only part that touches the pharos.
import { priorJson } from "./prior-source.mjs";
import { sha16, canon, pharosLib, writeReading, TEXT_KIND } from "./pharos-reading.mjs";
import { pathToFileURL } from "node:url";
import { undecided, collapse } from "../kernel/undecided.js";

export const REREADING_KIND = "text-rereading", REREADING_CELL = "INS·Figure", SCHEMA = "OcrRereading@1";
export const DEFAULT_DIALS = Object.freeze({ floor: -14, margin: 2, docKnown: 2, maxEdits: 2, beam: 300 });   // replaced by the fitted values of eval/ocr-reread (see FREEZE there)
const isLetter = (c) => c.toLowerCase() !== c.toUpperCase(), isDigit = (c) => c >= "0" && c <= "9", isWord = (c) => isLetter(c) || isDigit(c);
const SPACE = new Set([" ", "\n", "\t", "\r", "\f", " "]), APOS = new Map([["’", "'"], ["‘", "'"], ["`", "'"]]);
const norm = (s) => [...s].map((c) => APOS.get(c) ?? c).join("").toLowerCase();

/** tokensOf(text) -> [{ at:[a,b], token, core, pre, post }]: whitespace tokens with offsets; `core` is the token without its edge punctuation (kept in pre/post) */
export function tokensOf(text) {
  const out = []; let i = 0; const n = text.length;
  while (i < n) { while (i < n && SPACE.has(text[i])) i++; if (i >= n) break; let j = i; while (j < n && !SPACE.has(text[j])) j++;
    const token = text.slice(i, j); let a = 0, b = token.length; while (a < b && !isWord(token[a])) a++; while (b > a && !isWord(token[b - 1])) b--;
    out.push({ at: [i, j], token, pre: token.slice(0, a), core: token.slice(a, b), post: token.slice(b) }); i = j; }
  return out;
}
/** formsOf(language) -> { forms: Map(lower form -> count), giver } | { gap } : the codec's attested forms, from the POS prior through the prior door */
export function formsOf(language = "eng") {
  const p = priorJson(`pos-${language}.json`); if (!p?.forms) return { gap: "no_form_prior", why: `no pos-${language}.json with forms in the priors home: the codec has no attested forms to reread against` };
  const forms = new Map(); for (const [f, tags] of Object.entries(p.forms)) { const k = norm(f), c = Object.values(tags).reduce((a, b) => a + b, 0); forms.set(k, (forms.get(k) ?? 0) + c); }
  return { forms, giver: `pos-${language}.json forms (${p.provenance?.giver ?? "giver not stated"})` };
}
// candidates: every form reachable from the token by at most `maxEdits` channel operations. An operation rewrites a 0-2 character piece of what the OCR wrote into the 0-2 characters the page had.
function oneStep(s, ops, alphabet) {
  const out = new Map(), put = (t, w) => { if (t !== s && (out.get(t) ?? -Infinity) < w) out.set(t, w); };
  if (ops) { for (let i = 0; i <= s.length; i++) for (let L = 0; L <= 2 && i + L <= s.length; L++) { const m = ops.get(s.slice(i, i + L)); if (m) for (const [to, w] of m) put(s.slice(0, i) + to + s.slice(i + L), w); } }
  else { const w = Math.log(1 / (alphabet.length * 3)); for (let i = 0; i <= s.length; i++) { if (i < s.length) { put(s.slice(0, i) + s.slice(i + 1), w); for (const c of alphabet) put(s.slice(0, i) + c + s.slice(i + 1), w); } for (const c of alphabet) put(s.slice(0, i) + c + s.slice(i), w); } }
  return out;
}
/** channelOf(json) -> Map(ocr piece -> [[page piece, log weight]]) from a measured channel { ops: { "ocr>page": count }, errors } ; null in, null out (uniform) */
export function channelOf(json) {
  if (!json?.ops) return null; const total = Object.values(json.ops).reduce((a, b) => a + b, 0), m = new Map();
  for (const [k, c] of Object.entries(json.ops)) { const cut = k.indexOf(">"), from = k.slice(0, cut), to = k.slice(cut + 1); if (!m.has(from)) m.set(from, []); m.get(from).push([to, Math.log(c / total)]); }
  return m;
}
// REACH, bounded and remembered: the attested forms within maxEdits operations of a token. The second step expands only the `beam` best first-step strings (a declared bound on work, not on meaning: 300);
// results are cached per (forms, channel, maxEdits, token) because a page repeats its misreadings.
const REACH = new WeakMap(), UNIFORM = {}, OPMAP = new WeakMap();
function vocabReach(k, channel, forms, d) {
  let byCh = REACH.get(forms); if (!byCh) REACH.set(forms, byCh = new WeakMap()); const key = channel ?? UNIFORM; let m = byCh.get(key); if (!m) byCh.set(key, m = new Map());
  const id = `${d.maxEdits}|${k}`; if (m.has(id)) return m.get(id);
  const best = new Map(), take = (f, w) => { if (f !== k && forms.has(f) && (best.get(f) ?? -Infinity) < w) best.set(f, w); }, s1 = oneStep(k, channel, ALPHABET); for (const [f, w] of s1) take(f, w);
  if (d.maxEdits >= 2 && k.length >= 4) for (const [f, w] of [...s1].sort((a, b) => b[1] - a[1]).slice(0, d.beam ?? 300)) for (const [f2, w2] of oneStep(f, channel, ALPHABET)) take(f2, w + w2);
  const out = [...best]; m.set(id, out); return out;
}
function opMap(channel) { let m = OPMAP.get(channel); if (!m) { m = new Map(); for (const [from, tos] of channel) m.set(from, new Map(tos)); OPMAP.set(channel, m); } return m; }
function pathWeight(k, f, channel, maxOps) {   // best log weight of rewriting k into f with at most maxOps operations; -Infinity when out of reach
  const ops = channel ? opMap(channel) : null, w0 = Math.log(1 / (ALPHABET.length * 3)), n = k.length, m = f.length, D = Array.from({ length: maxOps + 1 }, () => Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(-Infinity))); D[0][0][0] = 0;
  for (let u = 0; u <= maxOps; u++) for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const cur = D[u][i][j]; if (cur === -Infinity) continue;
    if (i < n && j < m && k[i] === f[j] && D[u][i + 1][j + 1] < cur) D[u][i + 1][j + 1] = cur;
    if (u === maxOps) continue;
    for (let L = 0; L <= 2 && i + L <= n; L++) for (let M = 0; M <= 2 && j + M <= m; M++) { if (!L && !M) continue; const w = ops ? ops.get(k.slice(i, i + L))?.get(f.slice(j, j + M)) : (L <= 1 && M <= 1 ? w0 : undefined); if (w === undefined) continue; if (D[u + 1][i + L][j + M] < cur + w) D[u + 1][i + L][j + M] = cur + w; } }
  let best = -Infinity; for (let u = 1; u <= maxOps; u++) best = Math.max(best, D[u][n][m]); return best;
}
const ALPHABET = [..."abcdefghijklmnopqrstuvwxyz'"];
const recase = (cand, core) => { const L = [...core].filter(isLetter); if (L.length > 1 && L.every((c) => c === c.toUpperCase())) return cand.toUpperCase(); if (L.length && core[0] === core[0].toUpperCase() && isLetter(core[0])) return cand[0].toUpperCase() + cand.slice(1); return cand; };

/** rereadOcr(text, { language, channel, dials, forms }) -> { schema, language, initial: { sha16, length }, tokens: [...], counts, channel, dials, vocabulary } | { gap }
 *  tokens lists ONLY the tokens the codec did not know: { at, initial, status: "proposed"|"contested"|"unknown", proposed?, cands: [[form, score]] }. Every other token is `kept` and is counted, not listed. */
export function rereadOcr(text, { language = "eng", channel = null, dials = DEFAULT_DIALS, forms = null } = {}) {
  const V = forms ? { forms, giver: "given" } : formsOf(language); if (V.gap) return V;
  const d = { ...DEFAULT_DIALS, ...dials }, toks = tokensOf(String(text)), seen = new Map(); for (const t of toks) { const k = norm(t.core); if (k) seen.set(k, (seen.get(k) ?? 0) + 1); }
  // KNOWN: a form the codec attests, a token with no letter (a number, a mark), or (dial docKnown) a form this text itself uses at least that many times: the text's own recurring evidence stands (a name the giver never heard)
  const known = (k) => V.forms.has(k) || ![...k].some(isLetter) || (d.docKnown > 0 && (seen.get(k) ?? 0) >= d.docKnown), freq = (k) => Math.log((V.forms.get(k) ?? 0) + (seen.get(k) ?? 0) + 1);
  const rows = [], counts = { tokens: toks.length, kept: 0, proposed: 0, contested: 0, unknown: 0 }, memo = new Map();
  for (const t of toks) {
    const k = norm(t.core); if (!k || known(k)) { counts.kept++; continue; }
    let cands = memo.get(k);
    if (!cands) { const best = new Map(); for (const [f, w] of vocabReach(k, channel, V.forms, d)) best.set(f, w + freq(f));
      // the text's own recurring forms (names the giver never heard) are tried one by one: the best path of at most maxEdits channel operations from the token to the form
      if (d.docKnown > 0) for (const [f, c] of seen) { if (c < d.docKnown || f === k || V.forms.has(f) || Math.abs(f.length - k.length) > 2 * d.maxEdits) continue; const w = pathWeight(k, f, channel, d.maxEdits); if (w > -Infinity) best.set(f, w + freq(f)); }
      cands = [...best].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3).map(([f, sc]) => [f, Math.round(sc * 100) / 100]); memo.set(k, cands); }
    const row = { at: t.at, initial: t.token, cands: cands.map(([f, sc]) => [t.pre + recase(f, t.core) + t.post, sc]) };
    if (!cands.length) { row.status = "unknown"; counts.unknown++; }
    else if (cands[0][1] >= d.floor && (cands.length === 1 || cands[0][1] - cands[1][1] >= d.margin)) { row.status = "proposed"; row.proposed = row.cands[0][0]; counts.proposed++; }
    else { row.status = "contested"; counts.contested++; }
    rows.push(row);
  }
  return { schema: SCHEMA, language, initial: { sha16: sha16(text), length: text.length }, tokens: rows, counts, channel: channel ? "measured" : "uniform (unmeasured)", dials: d, vocabulary: V.giver };
}
/** revisedText(text, rereading) -> the text with every PROPOSED token replaced (contested and unknown stay as first read). The initial text is `text` itself: nothing is lost. */
export function revisedText(text, rr) { let out = "", at = 0; for (const r of rr.tokens) { if (r.status !== "proposed") continue; out += text.slice(at, r.at[0]) + r.proposed; at = r.at[1]; } return out + text.slice(at); }
/** initialText(revised, rereading) -> the first reading back from the revised text and the rereading alone (the proof that nothing is lost) */
export function initialText(revised, rr) { let out = "", at = 0, shift = 0; for (const r of rr.tokens) { if (r.status !== "proposed") continue; const a = r.at[0] + shift; out += revised.slice(at, a) + r.initial; at = a + r.proposed.length; shift += r.proposed.length - r.initial.length; } return out + revised.slice(at); }

// THE ONE SHAPE (kernel/undecided.js, the owner 2026-09-28: "putting things into a superposition until they collapse at a certain reading at a for whom"; "everywhere where it makes something better").
// The first version of this file invented its own statuses and did not use it (found the same day, 2026-11-28). A token the codec does not know is an OPEN SLOT: candidate 0 is ALWAYS the first reading, as read;
// the others are the forms it could have been, each with its evidence. Nothing is chosen at read time. `collapseToken` is the one act that chooses, FOR a for-whom, under a NAMED rule with its dials; it appends and
// never rewrites, so a later reader (a better scan, a second eye, a later page that uses the word) collapses the same slot again and both collapses stand: that is the re-entry.
export const OCR_QUESTION = "token-form";
/** undecidedOf(text, rereading) -> [EOUndecided@1]: one open slot per token the codec did not know; candidate 0 is the first reading */
export function undecidedOf(text, rr) {
  return rr.tokens.map((r) => undecided({ question: OCR_QUESTION, slot: `text:${rr.initial.sha16}@${r.at[0]}-${r.at[1]}`, cursor: r.at[0], at: { at: r.at }, giver: `ocr-reread.mjs over ${rr.vocabulary}; channel ${rr.channel}`,
    candidates: [{ value: r.initial, via: "first reading", features: { attested: false } }, ...r.cands.map(([form, score]) => ({ value: form, via: "codec form through the channel", features: { attested: true, score } }))] }));
}
/** floorMarginRule(dials) -> the named collapse rule this organ's `proposed` status is: the best attested form if it clears the floor and leads the next by the margin; two that do not separate are CONTESTED; none attested is NONE (the first reading stands unasserted) */
export const floorMarginRule = (dials = DEFAULT_DIALS) => ({ name: "ocr-floor-margin", giver: "eval/ocr-reread fitted-dials.json (development pages)", params: { floor: dials.floor, margin: dials.margin },
  decide(cs) { const alt = cs.filter((c) => c.features.attested).sort((a, b) => b.features.score - a.features.score); if (!alt.length) return { reason: "no attested form within reach" };
    if (alt[0].features.score >= dials.floor && (alt.length === 1 || alt[0].features.score - alt[1].features.score >= dials.margin)) return { chosen: alt[0].index, reason: "clears the floor and the margin" };
    return { contested: [0, ...alt.map((c) => c.index)], reason: "the forms do not separate" }; } });
/** collapseToken(record, { forWhom, dials, rule }) -> EOCollapse@1 */
export const collapseToken = (record, { forWhom, dials = DEFAULT_DIALS, rule = floorMarginRule(dials), cursor = null } = {}) => collapse(record, { forWhom, rule, cursor });

/** weaveRereading(text, opts) -> { written, skipped, initial, revised, rereading } | { gap }
 *  The initial text and its reading are written FIRST and are never rewritten (the pharos is append-only). Then the rereading (text-rereading, INS·Figure, reread:<sha16 of the initial text>, of the initial text and
 *  the revised text), and the revised text with its own reading at its own address. Two readings stand side by side; which is RIGHT is not khora's to say. */
export async function weaveRereading(text, { language = "eng", channel = null, dials, log = process.env.PHAROS_LOG ?? "fold", dir = process.env.PHAROS ?? null, writer = "khora" } = {}) {
  const lib = pharosLib(); if (!lib) return { gap: "no_pharos", why: "pharos was not found (set PHAROS_HOME)" };
  const rr = rereadOcr(text, { language, channel, dials }); if (rr.gap) return rr;
  const a = await writeReading(text, { language, log, dir, writer }); if (a.gap) return a;
  const revised = revisedText(text, rr), out = { written: [...a.written], skipped: [...a.skipped], initial: a.addr, revised: null, rereading: `reread:${sha16(text)}` };
  let b = null; if (revised !== text) { b = await writeReading(revised, { language, log, dir, writer }); if (b.gap) return b; out.written.push(...b.written); out.skipped.push(...b.skipped); out.revised = b.addr; }
  const P = await import(pathToFileURL(lib).href), h = P.open(log, { writer, ...(dir ? { dir } : {}) });
  if (!(P.fold(h, { kind: "kind" }).entries ?? []).some((e) => e.body?.name === REREADING_KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${REREADING_KIND}`, body: { name: REREADING_KIND, cell: REREADING_CELL, why: "a second reading of an unreliable text layer: per unknown token, the forms it could have been and the one proposed; the initial text and its reading stand unchanged beside it" } });
  const body = { ...rr, revised: b ? { text: b.addr.text, reading: b.addr.reading } : null, initialReading: a.addr.reading }, same = (P.fold(h, { kind: REREADING_KIND, addr: out.rereading }).entries ?? []).find((e) => canon(e.body) === canon(body));
  if (same) out.skipped.push(REREADING_KIND); else { P.weave(h, { cell: REREADING_CELL, kind: REREADING_KIND, addr: out.rereading, body, of: [a.text, ...(b ? [b.text] : [])], basis: { by: "khora", note: "an observation of what the first reader may have misread; a proposal, never a correction of the record" } }); out.written.push(REREADING_KIND); }
  return out;
}
export { TEXT_KIND };

// ── RUN 2: THE EVIDENCE THAT SHOULD DO THE COLLAPSING (the owner, 2026-11-28: "Rereading is where predictive processing and the regional priors and the hyperlexicon prove their worth") ──────────────
// Run 1 failed on mostly clean pages: its rule had no way to say "this unknown word is right as read", and its form list was one treebank's. `rereadOdds` is the same slots under a different measure:
//   KEEP     the first reading is itself a hypothesis and is scored: log(1 - perr) + log P(form | context). perr is the engine's measured token error rate (development pages), not a guess.
//   REGION   the forms (and what follows what) of the text's REGION: counts from other documents of the same register (a regional prior, given with its giver), beside the codec's own forms.
//   EXPECT   predictive processing: what the reader expects after the previous word. The base is kernel/bayes-surprise.js's predictive rule (counts, alpha, the novel bucket: the unseen stays possible);
//            the context sharpens it: P(x | prev) = (count(prev, x) + alpha * P(x)) / (count(prev) + alpha). The text's own earlier words count as it is read (causal: no lookahead).
//   REENTRY  after the whole text is read, every slot is collapsed AGAIN with the whole text's counts (its own occurrence left out): a word that looked unknown on page 1 and is used six times is known by the end.
//            Both collapses are kept (`first`, then the standing one); the earlier one is never erased.
//   HYPERLEXICON  janus's ledger of attested uses and givers' names, asked through its door (janus organs/hyperlexicon/door.mjs, `names` and `uses`). `lexicon` is injected as { attested(form) -> count };
//            with none, the rereading says `hyperlexicon: "not asked"`. On a machine without the log the arm is a typed gap, never a silent zero.
// A candidate is PROPOSED when its log odds against KEEP, and its lead over the next candidate, are at least `margin` (one dial, fitted on development pages per arm). Otherwise contested (odds above 0) or kept.
import { predict } from "../kernel/bayes-surprise.js";
// `vocab.reach` (optional): a larger form map the reach is computed over ONCE and then filtered to this vocabulary, so several vocabularies in one run share the search (same candidates, less work).
/** regionOf({ forms: {form: n}, pairs: {prev: {next: n}} }) / vocabFor(baseForms, region) -> { counts: Map, N, pairs: Map|null, giver } : built once per run, so the reach cache holds */
export function vocabFor(baseForms, region = null) {
  const counts = new Map(baseForms); if (region?.forms) for (const [f, c] of Object.entries(region.forms)) counts.set(f, (counts.get(f) ?? 0) + c);
  let N = 0; for (const c of counts.values()) N += c; const pairs = region?.pairs ? new Map(Object.entries(region.pairs).map(([p, m]) => [p, new Map(Object.entries(m))])) : null;
  return { counts, N, pairs, giver: region ? `codec forms + regional prior (${region.giver ?? "giver not stated"})` : "codec forms" };
}
export function rereadOdds(text, { language = "eng", vocab, channel = null, expect = false, reentry = false, lexicon = null, perr = 0.05, margin = 2, alpha = 1, maxEdits = 2, beam = 300 } = {}) {
  if (!vocab) { const V = formsOf(language); if (V.gap) return V; vocab = vocabFor(V.forms); }
  const toks = tokensOf(String(text)), keys = toks.map((t) => norm(t.core)), hasLetter = (k) => [...k].some(isLetter), d = { maxEdits, beam, docKnown: 0 }, lKeep = Math.log(1 - perr), lErr = Math.log(perr);
  const doc = new Map(), docPairs = new Map(); let docN = 0;
  // the predictive base: bayes-surprise's own rule over one slot holding the form counts (codec + region + the text so far), the novel bucket included
  const pUni = (x, minus = 0) => { const c = (vocab.counts.get(x) ?? 0) + (doc.get(x) ?? 0) - minus, Nn = vocab.N + docN - minus, K = vocab.counts.size + 2; return (Math.max(0, c) + alpha) / (Nn + alpha * K); };
  const pCtx = (x, prev, minus = 0) => { if (!expect || prev == null) return pUni(x, minus); const a = vocab.pairs?.get(prev), b = docPairs.get(prev); let cx = (a?.get(x) ?? 0) + (b?.get(x) ?? 0) - minus, n = -minus; if (a) for (const v of a.values()) n += v; if (b) for (const v of b.values()) n += v; return (Math.max(0, cx) + alpha * pUni(x, minus)) / (Math.max(0, n) + alpha); };
  const lexBonus = (x) => (lexicon ? Math.log(1 + (lexicon.attested(x) ?? 0)) : 0);
  const decide = (i, minus) => { const k = keys[i], prev = i > 0 && keys[i - 1] ? keys[i - 1] : null, keep = lKeep + Math.log(pCtx(k, prev, minus)) + lexBonus(k), alts = new Map();
    for (const [f, w] of vocabReach(k, channel, vocab.reach ?? vocab.counts, d)) if (vocab.counts.has(f)) alts.set(f, lErr + w + Math.log(pCtx(f, prev)) + lexBonus(f) - keep);
    for (const [f, c] of doc) { if (f === k || vocab.counts.has(f) || c < 1 || Math.abs(f.length - k.length) > 2 * maxEdits) continue; const w = pathWeight(k, f, channel, maxEdits); if (w > -Infinity) alts.set(f, lErr + w + Math.log(pCtx(f, prev)) + lexBonus(f) - keep); }
    const cands = [...alts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3).map(([f, o]) => [f, Math.round(o * 100) / 100]);
    const status = !cands.length ? "unknown" : cands[0][1] >= margin && (cands.length === 1 || cands[0][1] - cands[1][1] >= margin) ? "proposed" : cands[0][1] > 0 ? "contested" : "kept-as-read"; return { cands, status }; };
  const admit = (i) => { const k = keys[i]; if (!k) return; doc.set(k, (doc.get(k) ?? 0) + 1); docN++; const p = i > 0 ? keys[i - 1] : null; if (p) { if (!docPairs.has(p)) docPairs.set(p, new Map()); const m = docPairs.get(p); m.set(k, (m.get(k) ?? 0) + 1); } };
  const rows = [], slotAt = [];
  for (let i = 0; i < toks.length; i++) { const k = keys[i]; if (k && hasLetter(k) && !vocab.counts.has(k)) { const r = decide(i, 0); rows.push({ i, ...r }); slotAt.push(i); } admit(i); }   // causal: decided, THEN the text's own word is counted
  if (reentry) for (const r of rows) { const again = decide(r.i, 1); if (again.status !== r.status || again.cands[0]?.[0] !== r.cands[0]?.[0]) r.first = { status: r.status, cands: r.cands }; r.status = again.status; r.cands = again.cands; }
  const counts = { tokens: toks.length, kept: toks.length - rows.length, proposed: 0, contested: 0, unknown: 0, "kept-as-read": 0, reentered: rows.filter((r) => r.first).length };
  const out = rows.map((r) => { const t = toks[r.i]; counts[r.status]++; const cands = r.cands.map(([f, o]) => [t.pre + recase(f, t.core) + t.post, o]); return { at: t.at, initial: t.token, status: r.status, ...(r.status === "proposed" ? { proposed: cands[0][0] } : {}), cands, ...(r.first ? { first: r.first.status } : {}) }; });
  return { schema: SCHEMA, measure: "odds-against-keep", language, initial: { sha16: sha16(text), length: text.length }, tokens: out, counts, channel: channel ? "measured" : "uniform (unmeasured)", dials: { perr, margin, alpha, maxEdits, beam }, vocabulary: vocab.giver, expect, reentry, hyperlexicon: lexicon ? "asked" : "not asked" };
}
