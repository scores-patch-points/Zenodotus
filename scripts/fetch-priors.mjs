#!/usr/bin/env node
// scripts/fetch-priors.mjs: THE ONE COMMAND THAT PUTS THE READER'S PRIORS ON A MACHINE.
//
//   node scripts/fetch-priors.mjs                      the core set (what the default reader opens)
//   node scripts/fetch-priors.mjs --all                every shared file
//   node scripts/fetch-priors.mjs --from <dir>         install from asset files already on disk (no network)
//   node scripts/fetch-priors.mjs --overwrite          replace files that are already there and differ
//
// Where they go: KHORA_PRIORS_DIR when set, else the sibling janus/priors beside this repo (the home the reader's prior door
// reads first: native/the-fold/prior-source.mjs).
//
// What is trusted: scripts/priors-manifest.json, committed here. It pins every release asset by sha256 and size, and every file
// inside it by sha256, size, licence and giver. An asset is hashed before it is opened; every file in it is hashed against its
// own row; an entry the manifest does not name, a missing one, or a different byte refuses the whole install, and nothing is
// written into the priors home until every file of every asset has passed. A file already there with other bytes is never
// replaced without --overwrite. A refusal is typed: PriorsRefusal.code says which, `refused: <code>: <detail>` on stderr, exit 2.
//
// The release holds only files whose licence allows sharing. What was left out, and why, is the release's EXCLUDED.md; a reader
// that needs one of those still reports its own typed gap. No dependencies: node's own fetch, zlib, crypto and a ustar reader.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(HERE, "..");
export const MANIFEST_PATH = path.join(HERE, "priors-manifest.json");
export const SCHEMA = "PriorsRelease@1";
export const COMMAND = "node scripts/fetch-priors.mjs";

export class PriorsRefusal extends Error {
  constructor(code, detail) { super(`${code}: ${detail}`); this.name = "PriorsRefusal"; this.code = code; this.detail = detail; }
}
const refuse = (code, detail) => { throw new PriorsRefusal(code, detail); };

/** Where the priors go: KHORA_PRIORS_DIR, else janus/priors beside the repo. */
export const targetDir = (env = process.env, root = REPO_ROOT) => path.resolve(env.KHORA_PRIORS_DIR || path.join(root, "..", "janus", "priors"));

const HEX = /^[0-9a-f]{64}$/; // regex-ok: the shape of a sha256 digest, not language
/** A path the manifest may name: relative, forward slashes, no empty, "." or ".." segment. */
export const safePath = (p) => typeof p === "string" && p.length > 0 && !p.includes("\\") && !p.includes("\0") && p.split("/").every((s) => s !== "" && s !== "." && s !== "..");

export function loadManifest(file = MANIFEST_PATH) {
  let m; try { m = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { refuse("priors_manifest_unreadable", `${file}: ${e.message}`); }
  return checkManifest(m);
}
export function checkManifest(m) {
  const bad = (why) => refuse("priors_manifest_invalid", why);
  if (m?.schema !== SCHEMA) bad(`schema is not ${SCHEMA}`);
  if (!m.release?.repo || !m.release?.tag || !Array.isArray(m.assets) || !m.assets.length || !Array.isArray(m.files)) bad("release, assets or files is missing");
  const assets = new Map();
  for (const a of m.assets) {
    if (!safePath(a?.name) || a.name.includes("/") || !HEX.test(a.sha256 ?? "") || !Number.isSafeInteger(a.bytes) || !a.set) bad(`bad asset row ${JSON.stringify(a?.name)}`);
    if (assets.has(a.name)) bad(`asset ${a.name} is listed twice`);
    assets.set(a.name, a);
  }
  const seen = new Set();
  for (const f of m.files) {
    if (!safePath(f?.path) || !HEX.test(f.sha256 ?? "") || !Number.isSafeInteger(f.bytes) || !assets.has(f.asset)) bad(`bad file row ${JSON.stringify(f?.path)}`);
    if (seen.has(f.path)) bad(`file ${f.path} is listed twice`);
    seen.add(f.path);
  }
  return m;
}

const sha256File = async (file) => { const h = crypto.createHash("sha256"); for await (const c of fs.createReadStream(file)) h.update(c); return h.digest("hex"); };

// ── a ustar reader: regular files only. Anything else in an archive is a refusal, never skipped. ─────────────────────────────
const text = (b) => { const z = b.indexOf(0); return b.toString("utf8", 0, z < 0 ? b.length : z); };
function octal(b, what) {
  const s = text(b).trim();
  const n = s === "" ? 0 : parseInt(s, 8);
  if (!Number.isSafeInteger(n) || n < 0 || [...s].some((c) => c < "0" || c > "7")) refuse("priors_archive_invalid", `unreadable ${what} field`);
  return n;
}
/** Walk a gzipped ustar stream; for each file call open(name, size) → { write(chunk), close() }. */
export async function readTarGz(file, open) {
  let buf = Buffer.alloc(0), cur = null, left = 0, pad = 0, ended = false;
  const feed = async (chunk) => {
    buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
    for (;;) {
      if (ended) { if (buf.some((x) => x !== 0)) refuse("priors_archive_invalid", "bytes after the end of the archive"); buf = Buffer.alloc(0); return; }
      if (cur) {
        const n = Math.min(left, buf.length);
        if (n) { await cur.write(buf.subarray(0, n)); buf = buf.subarray(n); left -= n; }
        if (left) return;
        await cur.close(); cur = null;
      }
      if (pad) { const n = Math.min(pad, buf.length); buf = buf.subarray(n); pad -= n; if (pad) return; }
      if (buf.length < 512) return;
      const head = buf.subarray(0, 512); buf = buf.subarray(512);
      if (head.every((x) => x === 0)) { ended = true; continue; }
      let sum = 0; for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : head[i];
      if (sum !== octal(head.subarray(148, 156), "checksum")) refuse("priors_archive_invalid", "a header's checksum does not match");
      const type = String.fromCharCode(head[156]);
      const prefix = text(head.subarray(345, 500)), base = text(head.subarray(0, 100)), name = prefix ? `${prefix}/${base}` : base;
      if (type !== "0" && type !== "\0") refuse("priors_archive_invalid", `${name}: not a regular file (tar type ${JSON.stringify(type)})`);
      left = octal(head.subarray(124, 136), "size"); pad = (512 - (left % 512)) % 512;
      cur = await open(name, left);
    }
  };
  // a failure inside the walk is kept: the stream's own abort would otherwise stand in front of it
  let failure = null;
  try {
    await pipeline(fs.createReadStream(file), zlib.createGunzip(), async (source) => { for await (const c of source) { try { await feed(c); } catch (e) { failure = e; throw e; } } });
  } catch (e) {
    cur?.abort?.();
    if (failure instanceof PriorsRefusal) throw failure;
    refuse("priors_archive_invalid", `${path.basename(file)}: ${(failure ?? e).message}`);
  }
  if (cur || !ended) refuse("priors_archive_invalid", `${path.basename(file)}: the archive ends early`);
}

async function download(url, to, fetchImpl) {
  let r; try { r = await fetchImpl(url, { redirect: "follow" }); } catch (e) { refuse("priors_download_failed", `${url}: ${e.cause?.message ?? e.message}`); }
  if (!r.ok || !r.body) refuse("priors_download_failed", `${url}: HTTP ${r.status}`);
  try { await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(to)); } catch (e) { refuse("priors_download_failed", `${url}: ${e.message}`); }
}

/** What stands at the target for each wanted file: absent, same (the manifest's bytes) or differs. */
async function standing(dir, files) {
  const same = [], absent = [], differs = [];
  for (const f of files) {
    const to = path.join(dir, f.path);
    let st = null; try { st = fs.lstatSync(to); } catch (e) { if (e.code !== "ENOENT") refuse("priors_target_unreadable", `${to}: ${e.message}`); }
    if (!st) absent.push(f);
    else if (st.isFile() && st.size === f.bytes && (await sha256File(to)) === f.sha256) same.push(f);
    else if (st.isDirectory()) refuse("priors_target_conflict", `${to} is a directory`);
    else differs.push(f);
  }
  return { same, absent, differs };
}

/**
 * installPriors({ dir, from, all, overwrite, manifest, fetchImpl, log }) → { dir, installed, unchanged, replaced, assets }
 * Throws PriorsRefusal. Nothing is written under `dir` unless every asset and every file in it has passed.
 */
export async function installPriors({ dir = targetDir(), from = null, all = false, overwrite = false, manifest = loadManifest(), fetchImpl = globalThis.fetch, log = () => {} } = {}) {
  checkManifest(manifest);
  const assets = manifest.assets.filter((a) => all || a.set === "core");
  if (!assets.length) refuse("priors_manifest_invalid", "the manifest names no core asset");
  const names = new Set(assets.map((a) => a.name)), wanted = manifest.files.filter((f) => names.has(f.asset));
  const before = await standing(dir, wanted);
  if (before.differs.length && !overwrite) refuse("priors_would_overwrite", `${before.differs.length} file(s) in ${dir} differ from the release and were left as they are (first: ${before.differs.slice(0, 5).map((f) => f.path).join(", ")}). Pass --overwrite to replace them, or point KHORA_PRIORS_DIR at another folder`);
  const todo = new Set([...before.absent, ...before.differs].map((f) => f.path));
  const result = { dir, installed: before.absent.length, unchanged: before.same.length, replaced: before.differs.length, assets: assets.map((a) => a.name) };
  if (!todo.size) return result;

  fs.mkdirSync(dir, { recursive: true });
  // the staging folder sits inside the target, so every move into place is a rename on one file system
  const staging = fs.mkdtempSync(path.join(dir, ".fetch-priors-"));
  try {
    for (const a of assets) {
      const rows = new Map(wanted.filter((f) => f.asset === a.name).map((f) => [f.path, f]));
      if (![...rows.keys()].some((p) => todo.has(p))) continue;
      let file;
      if (from) { file = path.resolve(from, a.name); if (!fs.existsSync(file)) refuse("priors_asset_missing", `${a.name} is not in ${path.resolve(from)}`); }
      else {
        file = path.join(staging, `.asset-${a.name}`);
        const url = `https://github.com/${manifest.release.repo}/releases/download/${encodeURIComponent(manifest.release.tag)}/${encodeURIComponent(a.name)}`;
        log(`downloading ${url} (${a.bytes} bytes)`);
        await download(url, file, fetchImpl);
      }
      const size = fs.statSync(file).size, got = await sha256File(file);
      if (size !== a.bytes || got !== a.sha256) refuse("priors_asset_mismatch", `${a.name}: ${size} bytes sha256 ${got}, the manifest pins ${a.bytes} bytes sha256 ${a.sha256}`);
      log(`${a.name}: sha256 verified, unpacking ${rows.size} files`);
      const seen = new Set();
      await readTarGz(file, async (name, bytes) => {
        const row = rows.get(name);
        if (!row) refuse("priors_file_unlisted", `${a.name} holds ${JSON.stringify(name)}, which the manifest does not list for it`);
        if (seen.has(name)) refuse("priors_archive_invalid", `${a.name} holds ${name} twice`);
        seen.add(name);
        if (bytes !== row.bytes) refuse("priors_file_mismatch", `${name}: ${bytes} bytes, the manifest pins ${row.bytes}`);
        const to = path.join(staging, "files", name);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        const h = crypto.createHash("sha256");
        let fd = fs.openSync(to, "wx");
        const shut = () => { if (fd !== null) { fs.closeSync(fd); fd = null; } };
        return {
          write: (c) => { h.update(c); for (let at = 0; at < c.length;) at += fs.writeSync(fd, c, at, c.length - at); },
          close: () => { shut(); const d = h.digest("hex"); if (d !== row.sha256) refuse("priors_file_mismatch", `${name}: sha256 ${d}, the manifest pins ${row.sha256}`); },
          abort: shut,
        };
      });
      const lacking = [...rows.keys()].filter((p) => !seen.has(p));
      if (lacking.length) refuse("priors_file_missing", `${a.name} lacks ${lacking.length} listed file(s), first ${lacking.slice(0, 5).join(", ")}`);
      if (!from) fs.rmSync(file);
    }
    // everything passed. Look again (a file may have appeared while downloading), then move into place.
    const now = await standing(dir, wanted);
    const late = now.differs.filter((f) => !before.differs.some((g) => g.path === f.path));
    if (late.length && !overwrite) refuse("priors_would_overwrite", `${late.map((f) => f.path).slice(0, 5).join(", ")} appeared in ${dir} during the fetch and differs from the release`);
    for (const f of [...now.absent, ...now.differs]) {
      const src = path.join(staging, "files", f.path), to = path.join(dir, f.path);
      if (!fs.existsSync(src)) refuse("priors_target_changed", `${f.path} changed in ${dir} during the fetch; run the command again`);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.renameSync(src, to);
    }
  } finally { fs.rmSync(staging, { recursive: true, force: true }); }
  return result;
}

const USAGE = `usage: ${COMMAND} [--all] [--from <dir>] [--overwrite]
  installs the reader's priors (release priors-v1 of scores-patch-points/Zenodotus) into KHORA_PRIORS_DIR, else ../janus/priors
  --all        every shared file, not only the core set the default reader opens
  --from <dir> read the release asset files from this folder instead of downloading them
  --overwrite  replace files already there whose bytes differ from the release`;

export function parseArgs(argv) {
  const o = { all: false, overwrite: false, from: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--all") o.all = true;
    else if (a === "--overwrite") o.overwrite = true;
    else if (a === "--help" || a === "-h") o.help = true;
    else if (a === "--from") { o.from = argv[++i]; if (!o.from || o.from.startsWith("--")) refuse("priors_usage", "--from needs a folder"); }
    else if (a.startsWith("--from=") && a.length > 7) o.from = a.slice(7);
    else refuse("priors_usage", `unknown argument ${JSON.stringify(a)}\n${USAGE}`);
  }
  return o;
}

export async function main(argv = process.argv.slice(2)) {
  try {
    const o = parseArgs(argv);
    if (o.help) { console.log(USAGE); return 0; }
    const r = await installPriors({ ...o, log: (m) => console.log(m) });
    console.log(`priors in ${r.dir}: ${r.installed} installed, ${r.replaced} replaced, ${r.unchanged} already there (${r.assets.join(", ")})`);
    if (!o.all) console.log(`core set only; ${COMMAND} --all installs every shared file`);
    return 0;
  } catch (e) {
    if (!(e instanceof PriorsRefusal)) throw e;
    console.error(`refused: ${e.message}`);
    return 2;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) process.exitCode = await main();
