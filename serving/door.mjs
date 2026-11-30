// door.mjs — serve the ingested Zenodotus corpus over HTTP, by address, without
// shipping the 4.4 GB of source bytes.
//
// Two tiers:
//   source tier — ingest-checkpoint.jsonl (sha256, path, words) + the language
//                 inference manifest (path -> language). Never the text.
//   read tier   — model-*/zenodotus-activation.phb: per document the admitted
//                 referents with byte spans (activation), the notes the kernel
//                 heard (deposit), and the reader's surprise. Text never travels
//                 here either; a client asks for the exact bytes it needs.
//
// So a client queries and pulls only the cited slices (GET /slice) and never
// downloads the corpus. Read-only: nothing is written.
//
// env:
//   ZENODOTUS_SRC    corpus root (default: repo root, one level up from serving/)
//   ZENODOTUS_STORE  store dir (default: <repo>/../zenodotus-pharos)
//   PHAROS_HOME      pharos checkout (default: ~/nexus/pharos)
//   ZENODOTUS_HOST   bind host (default 127.0.0.1 — localhost only)
//   ZENODOTUS_PORT   port (default 8477)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..");
const SRC = path.resolve(process.env.ZENODOTUS_SRC || REPO);
const STORE = path.resolve(process.env.ZENODOTUS_STORE || path.join(REPO, "..", "zenodotus-pharos"));
const PHAROS = path.resolve(process.env.PHAROS_HOME || path.join(process.env.HOME || "", "nexus", "pharos"));
const HOST = process.env.ZENODOTUS_HOST || "127.0.0.1";
const PORT = Number(process.env.ZENODOTUS_PORT || 8477);
const VERSION = "ZenodotusDoor@1";

const { open, fold } = await import(pathToFileURL(path.join(PHAROS, "lib", "pharos.mjs")).href);
const handle = (dir, writer) => {
  const file = path.join(dir, writer + ".phb");
  if (!fs.existsSync(file)) return null;
  return open(writer, { dir, writer, format: "phb", frame: false });
};
const allDirs = fs.existsSync(STORE) ? fs.readdirSync(STORE).filter((d) => /^model-.*of\d+$/.test(d)).sort() : [];
const want = process.env.ZENODOTUS_SHARDS ? new Set(process.env.ZENODOTUS_SHARDS.split(",").map((x) => x.trim())) : null;
const pick = want ? allDirs.filter((d) => want.has(d)) : (allDirs.some((d) => /of4$/.test(d)) ? allDirs.filter((d) => /of4$/.test(d)) : allDirs);
const shards = pick.map((d) => ({ name: d, act: handle(path.join(STORE, d), "zenodotus-activation") }));

// ---- source tier: checkpoint (fast) + language manifest ----------------------
let SOURCES = null, BY_SHA = null, LANG = null, LANG_BASIS = null;
const loadSources = () => {
  if (SOURCES) return;
  SOURCES = []; BY_SHA = new Map(); LANG = new Map(); LANG_BASIS = new Map();
  // full source cache, if build-index.mjs has produced one (has title/license/bytes)
  const cache = path.join(STORE, "zenodotus-door-sources.json");
  if (fs.existsSync(cache)) {
    SOURCES = JSON.parse(fs.readFileSync(cache, "utf8"));
    for (const r of SOURCES) { BY_SHA.set(r.sha, r); if (r.language) { LANG.set(r.sha, r.language); LANG_BASIS.set(r.sha, r.language_basis || "given"); } }
    return;
  }
  const cp = path.join(STORE, "ingest-checkpoint.jsonl");
  if (fs.existsSync(cp)) for (const line of fs.readFileSync(cp, "utf8").split("\n")) {
    if (!line) continue; const d = JSON.parse(line);
    SOURCES.push({ sha: d.sha256, path: d.path, words: d.words });
  }
  BY_SHA = new Map(SOURCES.map((r) => [r.sha, r]));
  const mf = path.join(REPO, "manifests", "corpus-language-inference.json");
  if (fs.existsSync(mf)) {
    const j = JSON.parse(fs.readFileSync(mf, "utf8")); const rows = Array.isArray(j) ? j : (j.rows || []);
    const byPath = new Map(); for (const r of rows) if (r.language) byPath.set(r.path, r.language);
    for (const r of SOURCES) if (byPath.has(r.path)) { LANG.set(r.sha, byPath.get(r.path)); LANG_BASIS.set(r.sha, "inferred-by-reader"); }
  }
};

// ---- read tier: cached from the shard dirs (they hold no 51 MB file) ---------
let READ = null, REFS = null, readSig = "", readAt = 0;
const actSig = () => shards.map((s) => { try { return fs.statSync(s.act.file).size; } catch { return 0; } }).join(",");
const loadRead = (force = false) => {
  const sizes = shards.map((s) => { try { return fs.statSync(s.act.file).size; } catch { return 0; } });
  const s = sizes.join(",");
  if (READ && !force && s === readSig && Date.now() - readAt < 300000) return;
  readSig = s; readAt = Date.now();
  const bySha = new Map(); const refs = [];
  shards.forEach((sh, i) => {
    if (!sh.act || !sizes[i]) return;
    if (!sh._h || sh._sig !== sizes[i]) {
      try { sh._h = open("activation", { dir: path.dirname(sh.act.file), writer: "zenodotus-activation", format: "phb", frame: false }); sh._sig = sizes[i]; } catch { return; }
    }
    let es; try { es = fold(sh._h, {}).entries; } catch { return; }
    for (const e of es) {
      if (e.kind !== "activation" && e.kind !== "deposit" && e.kind !== "surprise") continue;
      const sha = String(e.body?.source || "").replace(/^doc:/, ""); if (!sha) continue;
      const slot = bySha.get(sha) || {}; slot[e.kind] ??= { shard: sh.name, body: e.body, basis: e.basis, at: e.at, id: e.id };
      bySha.set(sha, slot);
      if (e.kind === "activation") for (const [ref, spans] of e.body.beings || []) refs.push({ ref, sha, spans });
    }
  });
  READ = bySha; REFS = refs;
};

// ---- views -------------------------------------------------------------------
const docView = (sha) => {
  loadSources(); loadRead();
  const src = BY_SHA.get(sha); if (!src) return null;
  const r = READ.get(sha) || {};
  const pack = (x) => x && { shard: x.shard, body: x.body, basis: x.basis, at: x.at, id: x.id };
  return { sha, address: `doc:${sha}`, path: src.path, title: src.title ?? null, author: src.author ?? null,
    collection: src.collection ?? null, language: LANG.get(sha) || src.language || null,
    language_basis: LANG.get(sha) ? LANG_BASIS.get(sha) : (src.language_basis ?? null),
    license: src.license ?? null, bytes: src.bytes ?? null, words: src.words ?? null, source_url: src.source_url ?? null,
    read: (r.activation || r.deposit || r.surprise) ? { activation: pack(r.activation), deposit: pack(r.deposit), surprise: pack(r.surprise) } : null };
};
const listView = (r) => ({ sha: r.sha, address: `doc:${r.sha}`, path: r.path, title: r.title ?? null, author: r.author ?? null,
  collection: r.collection ?? null, language: LANG.get(r.sha) || r.language || null, bytes: r.bytes ?? null, words: r.words ?? null, license: r.license ?? null });
const resolve = (q) => { loadSources(); if (q.get("sha")) return q.get("sha"); if (q.get("path")) { const p = q.get("path"); for (const [sha, r] of BY_SHA) if (r.path === p) return sha; } return null; };
const slice = (sha, start, end) => {
  loadSources(); const r = BY_SHA.get(sha); if (!r) return null;
  const buf = fs.readFileSync(path.join(SRC, r.path));
  const a = Math.max(0, Math.min(buf.length, Number.isFinite(start) ? start : 0));
  const b = Math.max(a, Math.min(buf.length, Number.isFinite(end) ? end : a + 2000));
  return { sha, start: a, end: b, text: buf.subarray(a, b).toString("utf8") };
};

// ---- http --------------------------------------------------------------------
const json = (res, code, obj) => { res.writeHead(code, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" }); res.end(JSON.stringify(obj, null, 1)); };
const ROUTES = {
  "/": () => ({ door: VERSION, corpus_root: SRC, store: STORE, shards: shards.map((s) => s.name), endpoints: {
    "/health": "GET — liveness + counts",
    "/docs?q=&limit=50&offset=0": "GET — the shelf (path, sha, words, language)",
    "/doc?sha= | ?path=": "GET — one document: provenance + read (activation/deposit/surprise)",
    "/slice?sha=|path=&start=&end=": "GET text/plain — the exact cited bytes",
    "/refs?q=&limit=50": "GET — the read's referents matching q, with byte spans",
    "/address?sha=": "GET — canonical address (doc:<sha>)",
    "/reindex": "GET — rebuild the read-tier cache (slow; usually unneeded)" } }),
  "/health": () => { loadSources(); return { ok: true, door: VERSION, source_docs: SOURCES.length, read_docs: READ ? READ.size : null, refs: REFS ? REFS.length : null, shards: shards.length, corpus_root: SRC, store: STORE }; },
  "/address": (q) => { const sha = resolve(q); return sha ? { sha, address: `doc:${sha}` } : { error: "not found" }; },
  "/doc": (q) => { const sha = resolve(q); return sha ? docView(sha) : { error: "not found" }; },
  "/docs": (q) => { loadSources(); const query = (q.get("q") || "").toLowerCase(); const limit = Math.min(500, Number(q.get("limit") || 50)); const offset = Math.max(0, Number(q.get("offset") || 0));
    let rows = SOURCES; if (query) rows = rows.filter((r) => [r.path, r.title, r.author].some((x) => x && String(x).toLowerCase().includes(query)));
    return { total: rows.length, offset, limit, rows: rows.slice(offset, offset + limit).map(listView) }; },
  "/slice": (q) => { const sha = resolve(q); if (!sha) return { error: "not found" }; return slice(sha, Number(q.get("start")), Number(q.get("end"))) || { error: "not found" }; },
  "/refs": (q) => { loadRead(); const query = (q.get("q") || "").toLowerCase(); const limit = Math.min(1000, Number(q.get("limit") || 50));
    const rows = []; for (const r of REFS) { if (query && !String(r.ref).toLowerCase().includes(query)) continue; rows.push(r); if (rows.length >= limit) break; }
    return { total: rows.length, rows }; },
  "/reindex": () => { loadRead(true); return { ok: true, read_docs: READ ? READ.size : 0, refs: REFS ? REFS.length : 0 }; },
};
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, `http://${HOST}:${PORT}`);
    const route = ROUTES[u.pathname];
    if (!route) return json(res, 404, { error: "no such endpoint", see: "/" });
    const out = route(u.searchParams);
    if (u.pathname === "/slice") {
      if (out.error) return json(res, 404, out);
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "x-address": `doc:${out.sha}`, "x-start": String(out.start), "x-end": String(out.end), "access-control-allow-origin": "*" });
      return res.end(out.text);
    }
    json(res, 200, out);
  } catch (e) { json(res, 500, { error: String(e.message || e) }); }
});
server.listen(PORT, HOST, () => console.log(`${VERSION} on http://${HOST}:${PORT}  corpus=${SRC}  store=${STORE}  shards=${shards.length}`));
