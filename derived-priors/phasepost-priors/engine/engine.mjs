import fs from "node:fs";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

const KHORA = "/Users/mlacy/Documents/claude code/khora";
const PP = "/Users/mlacy/Documents/claude code/eo-frontier/Zenodotus/derived-priors/phasepost-priors";
const { rowsOfFor } = await import(pathToFileURL(KHORA + "/native/reading.js").href);
const { algebraAddresses } = await import(pathToFileURL(KHORA + "/native/kernel/cube.js").href);

export const CUBE = algebraAddresses().map((c) => ({ cell: `${c.op}·${c.grain}`, op: c.op, grain: c.grain, mode: c.mode, domain: c.domain, terrain: c.terrain, stance: c.stance }));
export const CELLS = new Set(CUBE.map((c) => c.cell));

// ---- feature placement registry (nothing on the table) ----
const AUTO = PP + "/feature-placement-auto-v1.json";
const REG = JSON.parse(fs.readFileSync(fs.existsSync(AUTO) ? AUTO : (PP + "/feature-placement-v1.json"), "utf8"));
const P_FEAT = {}, P_DEP = {}, P_UPOS = {}, P_UNI = {};
for (const p of REG.placements) {
  if (p.source === "ud-feat") P_FEAT[p.id] = p.place;
  else if (p.source === "ud-deprel") P_DEP[p.id] = p.place;
  else if (p.source === "ud-upos") P_UPOS[p.id] = p.place;
  else if (p.source === "unimorph") P_UNI[p.id.toLowerCase()] = p.place;
}
for (const [key, cell] of Object.entries(REG.overrides || {})) {
  const [id, source] = key.split("|"); const place = { phasepost: cell, level: "word" };
  if (source === "ud-feat") P_FEAT[id] = place; else if (source === "ud-deprel") P_DEP[id] = place; else if (source === "ud-upos") P_UPOS[id] = place; else if (source === "unimorph") P_UNI[id.toLowerCase()] = place;
}
export function featureGuard(feature) { return P_FEAT[feature] || P_UNI[String(feature).toLowerCase()] || null; }
export function unplacedFeatures() { return REG.unplaced || []; }

export function snip(file, anchor, { mode = "line", before = 0, after = 0 } = {}) {
  const b = fs.readFileSync(file); const i = b.indexOf(Buffer.from(anchor, "utf8"));
  if (i < 0) return null;
  let s, e;
  if (mode === "sutra") { s = b.lastIndexOf("||", i); s = s >= 0 ? s : i; e = b.indexOf("||", i + anchor.length); e = e >= 0 ? e + 2 : i + anchor.length + 80; }
  else if (mode === "line") { s = b.lastIndexOf(0x0a, 0, i) + 1; e = b.indexOf(0x0a, i + anchor.length); e = e < 0 ? b.length : e; }
  else { s = Math.max(0, i - before); e = Math.min(b.length, i + anchor.length + after); }
  const raw = b.subarray(s, e);
  return { file, addr: `${file}/text@0#b${s}-${e}`, byteStart: s, byteEnd: e, sha256: crypto.createHash("sha256").update(raw).digest("hex"), text: raw.toString("utf8") };
}
export function verify(snap) { const raw = fs.readFileSync(snap.file).subarray(snap.byteStart, snap.byteEnd); return crypto.createHash("sha256").update(raw).digest("hex") === snap.sha256; }

export function station(rec) {
  if (!CELLS.has(rec.phasepost)) throw new Error("not in the cube: " + rec.phasepost);
  return Object.freeze({ phasepost: rec.phasepost, level: rec.level, function: rec.function, sign: rec.sign, sign_type: rec.sign_type || "symbol", object: rec.object, interpretant: rec.interpretant || "DEF", stage: rec.stage, form: rec.form, deprel: rec.deprel, source: rec.source, id: rec.id, value: rec.value, evidence: rec.evidence || null });
}

const ROLE = { nsubj: "kartṛ", obj: "karman", "nsubj:pass": "karman", "obl:agent": "kartṛ", "obl:patient": "karman", iobj: "sampradāna", obl: "adhikaraṇa", "obl:goal": "prayojana", nmod: "śeṣa", root: "kriyā" };
async function reader(stem) { const p = await rowsOfFor(stem); return p.rowsOf ? (t) => p.rowsOf(t, { known: new Set() }) || [] : null; }

export async function decode(stem, text) {
  const read = await reader(stem); if (!read) return { stem, rows: [], stations: [], gaps: [{ code: "no_decoder", reason: `no decoder for ${stem}` }] };
  const rows = read(text); const stations = []; const gaps = [];
  const passive = rows.some((r) => /Voice=Pass/.test(r.feats || "") || r.deprel === "nsubj:pass" || r.deprel === "aux:pass");
  const caseRole = (cv) => cv === "Nom" ? (passive ? "karman" : "kartṛ") : cv === "Acc" ? "karman" : cv === "Ins" ? "karaṇa" : cv === "Dat" ? "sampradāna" : cv === "Abl" ? "apādāna" : cv === "Loc" ? "adhikaraṇa" : cv === "Gen" ? "śeṣa" : null;
  for (const r of rows) {
    const feats = Object.fromEntries((r.feats || "").split("|").filter(Boolean).map((x) => x.split("=")));
    const role = r.deprel === "root" ? "kriyā" : (caseRole(feats.Case) || ROLE[r.deprel] || null);
    const rel = P_DEP[r.deprel] || { phasepost: r.deprel === "root" ? "SYN·Figure" : "CON·Figure", level: "clause" };
    stations.push({ phasepost: rel.phasepost, level: rel.level, function: "relation", sign: feats.Case ? feats.Case : r.deprel, object: role, stage: stem, form: r.form, deprel: r.deprel, source: "ud-deprel", id: r.deprel });
    if (r.upos) {
      const u = P_UPOS[r.upos];
      if (u) stations.push({ phasepost: u.phasepost, level: u.level, function: "upos", sign: r.upos, object: r.upos, stage: stem, form: r.form, deprel: r.deprel, source: "ud-upos", id: r.upos });
      else gaps.push({ code: "unplaced_upos", reason: `unplaced UPOS ${r.upos}`, form: r.form });
    }
    for (const fv of (r.feats || "").split("|").filter(Boolean)) {
      const [feature, value] = fv.split("=");
      const place = featureGuard(feature);
      if (!place) { gaps.push({ code: "unplaced_feature", reason: `unplaced feature ${feature}=${value}`, form: r.form }); continue; }
      stations.push({ phasepost: place.phasepost, level: place.level, function: feature, sign: value, object: feature, stage: stem, form: r.form, deprel: r.deprel, source: "ud-feat", id: feature, value });
    }
  }
  stations.push({ phasepost: "SYN·Pattern", level: "sentence", function: "utterance", sign: "(clause)", object: "sentence", stage: stem, form: text, deprel: "sentence", source: "sentence", id: "sentence" });
  return { stem, rows, stations, gaps };
}

export const STAGES = ["san-vedic", "san-epic", "san-classical", "san-later"];
export async function decodeStage(stage, text, { actualStage = stage } = {}) {
  if (stage !== actualStage) { const g = { code: "stage_mismatch", reason: `text is ${actualStage}, not ${stage}` }; return { stage, stations: [], gaps: [g], gap: g }; }
  const d = await decode("san", text);
  return { ...d, stage, stations: d.stations.map((s) => ({ ...s, stage })) };
}

export async function dmdTest(stem, { fn, base, perturbations }) {
  const read = await reader(stem); const get = (t, f) => { const r = read(t).find((x) => x.form === f); return r ? r.deprel : null; };
  const out = perturbations.map((c) => { const b = get(base, c.form); const a = get(c.text, c.formAfter || c.form); return { candidate: c.name, perturbed: c.text, baseline: b, after: a, moved: b !== a }; });
  return { function: fn, candidates: out, ground: out.filter((x) => !x.moved).map((x) => x.candidate), figure: out.filter((x) => x.moved).map((x) => x.candidate) };
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function encodeEng(stations, gloss = {}) {
  const g = (f) => gloss[f] || f;
  const find = (role) => stations.find((s) => s.source === "ud-deprel" && s.object === role);
  const S = find("kartṛ"), V = find("kriyā"), O = find("karman");
  const adjuncts = stations.filter((s) => s.source === "ud-deprel" && s.object === "śeṣa").map((s) => `for ${g(s.form)}`);
  const parts = []; const a = []; let voice = "none";
  if (S) {
    voice = "active";
    parts.push(cap(g(S.form))); a.push({ station: S.phasepost + " @ clause", source: S.form, role: S.object, target: g(S.form), target_role: "subject" });
    if (V) { parts.push(g(V.form)); a.push({ station: V.phasepost + " @ clause", source: V.form, role: V.object, target: g(V.form), target_role: "verb" }); }
    if (O) { parts.push(g(O.form)); a.push({ station: O.phasepost + " @ clause", source: O.form, role: O.object, target: g(O.form), target_role: "object" }); }
    parts.push(...adjuncts);
  } else if (O && V) {
    voice = "passive";
    parts.push(cap(g(O.form))); a.push({ station: O.phasepost + " @ clause", source: O.form, role: "karman (promoted)", target: g(O.form), target_role: "subject" });
    parts.push(g(V.form)); a.push({ station: V.phasepost + " @ clause", source: V.form, role: V.object, target: g(V.form), target_role: "passive verb" });
    parts.push(...adjuncts);
  }
  return { target: parts.join(" ").trim() + ".", alignments: a, voice };
}

export function encodeSan(stations, gloss = {}) {
  const g = (f) => gloss[f] || f;
  const find = (role) => stations.find((s) => s.source === "ud-deprel" && s.object === role);
  const S = find("kartṛ"), V = find("kriyā"), O = find("karman");
  const parts = []; if (S) parts.push(g(S.form)); if (O) parts.push(g(O.form)); if (V) parts.push(g(V.form));
  return { target: parts.join(" ").trim() + ".", alignments: [], voice: "active", gap: parts.length ? undefined : "no core roles to encode" };
}

export async function translate({ text, sourceStem, targetStem, gloss }) {
  const src = await decode(sourceStem, text);
  const enc = targetStem === "eng" ? encodeEng(src.stations, gloss || {}) : targetStem === "san" ? encodeSan(src.stations, gloss || {}) : { target: null, alignments: [], gap: `no encoder for ${targetStem}` };
  const gaps = [...(src.gaps || [])]; const notes = [];
  if (!src.stations.some((s) => s.source === "ud-deprel" && s.object === "kartṛ")) {
    if (enc.voice === "passive") notes.push({ code: "agent_unexpressed", reason: "passive: patient promoted, agent unexpressed (encoded)" });
    else gaps.push({ code: "no_agent", reason: "no agent station (passive or parse gap); target encoder does not handle voice" });
  }
  return { source: { text, codec: sourceStem, stations: src.stations }, target: { codec: targetStem, text: enc.target, alignments: enc.alignments, voice: enc.voice }, gaps, notes };
}

export function appendLog(entry) { fs.appendFileSync(PP + "/station-log.jsonl", JSON.stringify(entry) + "\n"); }
export function cubeGuard(cell) { try { station({ phasepost: cell, level: "clause", function: "x", sign: "x", object: "x", stage: "san" }); return true; } catch { return false; } }
