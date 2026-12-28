// fold.mjs — ONE BINARY WIKTIONARY (owner, 2026-12-22). The changes since a pack was made are folded into it: the result is again one pack (Zenodotus scripts/wiktionary/pack-slim.mjs: compressed blocks, then an index), current
// through its date, asked in place. A word costs one read of one block; nothing is unpacked and no list of changes is kept beside it.
// Blocks are a quarter of a megabyte, and the words stand in the order the reader searches by (UTF-16). The builder's sort is by UTF-8 bytes, which differs above U+D7FF: there the reader looked in the wrong block.
import fs from "node:fs"; import zlib from "node:zlib"; import os from "node:os"; import crypto from "node:crypto"; import { promisify } from "node:util";
const br = promisify(zlib.brotliCompress), BLOCK = 262144, FOOT = 0x57534c31, HIGH = /[\ud800-\uffff]/, C = zlib.constants, asc = (a, b) => (a.w < b.w ? -1 : a.w > b.w ? 1 : 0);

/** dict: an open Dictionary (lookup.mjs) · changes: Map word → entries ([] = the word has none now) · out: the new pack · through: the last day folded in */
export async function fold({ dict, changes, out, through }) {
  if (dict.manifest.order === "utf-16") return patch({ dict, changes, out, through });
  const lineOf = (w, e) => JSON.stringify({ w, e }), wordOf = (l) => JSON.parse(l.slice(5, l.indexOf(',"e":'))), high = [], fresh = [];
  for (const [w, e] of changes) if (e.length) (HIGH.test(w) ? high : fresh).push({ w, l: lineOf(w, e) });
  for (const c of dict.manifest.chunks) if (HIGH.test(c.first) || HIGH.test(c.last) || c.last >= "\u3000") for (const l of dict.loadChunk(c)) { const w = wordOf(l); if (HIGH.test(w) && !changes.has(w)) high.push({ w, l }); }
  fresh.sort(asc); high.sort(asc);
  function* old() { for (const c of dict.manifest.chunks) for (const l of dict.loadChunk(c)) { const w = wordOf(l); if (HIGH.test(w)) { if (!changes.has(w)) seen++; continue; } if (!changes.has(w)) yield { w, l }; } }
  let seen = 0; const sources = [old(), fresh[Symbol.iterator](), high[Symbol.iterator]()], head = sources.map((s) => s.next()), next = () => { let k = -1; for (let i = 0; i < 3; i++) if (!head[i].done && (k < 0 || head[i].value.w < head[k].value.w)) k = i; if (k < 0) return null; const v = head[k].value; head[k] = sources[k].next(); return v; };
  const tmp = `${out}.tmp`, fd = fs.openSync(tmp, "w"), chunks = [], jobs = [], par = Math.max(4, Math.min(8, os.cpus().length)); let off = 0, words = 0, last = null; const put = (b) => { fs.writeSync(fd, b); off += b.length; }; put(Buffer.from("WSLMPACK"));
  const settle = async () => { const j = jobs.shift(), z = await j.z; chunks.push({ first: j.first, last: j.last, sha256: crypto.createHash("sha256").update(z).digest("hex"), bytes: z.length, rawBytes: j.raw, words: j.words, off }); put(z); };
  let block = [], size = 0; const cut = async () => { if (!block.length) return; const body = Buffer.from(block.map((x) => x.l).join("\n") + "\n"); jobs.push({ first: block[0].w, last: block.at(-1).w, words: block.length, raw: body.length, z: br(body, { params: { [C.BROTLI_PARAM_QUALITY]: 9, [C.BROTLI_PARAM_LGWIN]: 18, [C.BROTLI_PARAM_SIZE_HINT]: body.length } }) }); block = []; size = 0; if (jobs.length >= par) await settle(); };
  for (let v; (v = next()); ) { if (last !== null && v.w <= last) throw new Error(`out of order: ${last} then ${v.w}`); last = v.w; block.push(v); size += v.l.length; words++; if (size >= BLOCK) await cut(); } await cut(); while (jobs.length) await settle();
  if (seen > high.length) throw new Error(`${seen} words above U+D7FF in the old pack, ${high.length} carried over`);
  const { chunks: _c, ...rest } = dict.manifest, index = Buffer.from(JSON.stringify({ ...rest, snapshot: through, built: new Date().toISOString(), order: "utf-16", words, chunks })), foot = Buffer.alloc(8); foot.writeUInt32LE(index.length, 0); foot.writeUInt32LE(FOOT, 4); put(index); put(foot); fs.closeSync(fd); fs.renameSync(tmp, out); return { words, blocks: chunks.length, bytes: off };
}

/** A pack this file made, with few changes: a block no change falls in is copied byte for byte; only the others are opened. */
async function patch({ dict, changes, out, through }) {
  const cs = dict.manifest.chunks, list = [...changes].map(([w, e]) => ({ w, e })).sort(asc), tmp = `${out}.tmp`, fd = fs.openSync(tmp, "w"), chunks = []; let off = 0, words = 0, at = 0, opened = 0; const put = (b) => { fs.writeSync(fd, b); off += b.length; }; put(Buffer.from("WSLMPACK"));
  const pack = async (rows) => { const body = Buffer.from(rows.map((x) => x.l).join("\n") + "\n"), z = await br(body, { params: { [C.BROTLI_PARAM_QUALITY]: 9, [C.BROTLI_PARAM_LGWIN]: 18, [C.BROTLI_PARAM_SIZE_HINT]: body.length } }); return { z, first: rows[0].w, last: rows.at(-1).w, words: rows.length, rawBytes: body.length }; };
  // each block with the changes that fall in it: up to where the next block begins
  const work = cs.map((c, i) => { const mine = []; while (at < list.length && (i === cs.length - 1 || list[at].w < cs[i + 1].first)) mine.push(list[at++]); return { c, mine }; });
  const make = async ({ c, mine }) => { const raw = Buffer.alloc(c.bytes); fs.readSync(dict.fd, raw, 0, c.bytes, c.off); if (!mine.length) return [{ z: raw, first: c.first, last: c.last, words: c.words, rawBytes: c.rawBytes, sha256: c.sha256 }];
    opened++; const m = new Map(zlib.brotliDecompressSync(raw).toString("utf8").split("\n").filter(Boolean).map((l) => [JSON.parse(l.slice(5, l.indexOf(',"e":'))), l])); for (const { w, e } of mine) e.length ? m.set(w, JSON.stringify({ w, e })) : m.delete(w);
    const rows = [...m].map(([w, l]) => ({ w, l })).sort(asc), parts = []; let cur = [], size = 0; for (const r of rows) { cur.push(r); size += r.l.length; if (size >= BLOCK * 1.5) { parts.push(await pack(cur)); cur = []; size = 0; } } if (cur.length) parts.push(await pack(cur)); return parts; };
  for (let i = 0; i < work.length; i += 16) for (const parts of await Promise.all(work.slice(i, i + 16).map(make))) for (const p of parts) { chunks.push({ first: p.first, last: p.last, sha256: p.sha256 ?? crypto.createHash("sha256").update(p.z).digest("hex"), bytes: p.z.length, rawBytes: p.rawBytes, words: p.words, off }); put(p.z); words += p.words; }
  for (let i = 1; i < chunks.length; i++) if (chunks[i].first <= chunks[i - 1].last) throw new Error(`out of order at block ${i}`);
  const { chunks: _c, ...rest } = dict.manifest, index = Buffer.from(JSON.stringify({ ...rest, snapshot: through, built: new Date().toISOString(), words, chunks })), foot = Buffer.alloc(8); foot.writeUInt32LE(index.length, 0); foot.writeUInt32LE(FOOT, 4); put(index); put(foot); fs.closeSync(fd); fs.renameSync(tmp, out); return { words, blocks: chunks.length, bytes: off, opened };
}
