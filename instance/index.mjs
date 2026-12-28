#!/usr/bin/env node
// index.mjs — which of the library's texts hold a word (Zenodotus scripts/library/build.mjs), made here because it follows the texts this instance has. One for each state of the texts, about five minutes; a new version of the library with the same texts needs no new one. The one before is kept, to go back to.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { spawnSync, execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
// ROOT: the instance. The library indexed is this repo
const ROOT = process.env.INSTANCE_ROOT, HOME_ = path.dirname(path.dirname(fileURLToPath(import.meta.url))); if (!ROOT) throw new Error("refused: INSTANCE_ROOT is not set");
const listed = (lib) => execFileSync("git", ["-C", lib, "ls-tree", "-r", "HEAD"], { encoding: "utf8", maxBuffer: 1 << 28 }).split("\n").filter((l) => /\t"?\d\d-.*\.(txt|md|html?|tei|xml)"?$/i.test(l));
/** the texts the library lists that are not on this disk: a download cut short, or a copy made without its texts */
export const missing = (lib) => listed(lib).map((l) => l.slice(l.indexOf("\t") + 1)).map((p) => (p.startsWith('"') ? Buffer.from(p.slice(1, -1).replace(/\\(\d{3}|.)/g, (_, c) => (c.length === 3 ? String.fromCharCode(parseInt(c, 8)) : c)), "latin1").toString("utf8") : p)).filter((p) => !fs.existsSync(path.join(lib, p)));
/** where the index of the texts this library now has is, or would be */
export const indexOf = (lib) => { const L = listed(lib); return path.join(ROOT, "data/library-index", crypto.createHash("sha256").update(L.join("\n")).digest("hex").slice(0, 16)); };
if (process.argv[1] === fileURLToPath(import.meta.url)) { const to = indexOf(HOME_), all = path.dirname(to), coming = path.join(all, "coming"), build = path.join(HOME_, "scripts/library/build.mjs"); if (fs.existsSync(path.join(to, "texts.json"))) process.exit(0); if (!fs.existsSync(build)) { console.error("NOT INDEXED: this version of the library has no index maker"); process.exit(1); }
  const gone = missing(HOME_); if (gone.length) { console.error(`NOT INDEXED: ${gone.length} of the library's texts are not here (${gone.slice(0, 3).join(", ")}): the download was cut short; run this again`); process.exit(1); }
  fs.rmSync(coming, { recursive: true, force: true }); fs.mkdirSync(all, { recursive: true }); console.log("  indexing the library"); if (spawnSync(process.execPath, [build, HOME_, coming], { stdio: "inherit" }).status !== 0) { console.error("NOT INDEXED"); process.exit(1); } fs.renameSync(coming, to);
  const old = fs.readdirSync(all).map((n) => path.join(all, n)).filter((p) => p !== to).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs); for (const p of old.slice(1)) fs.rmSync(p, { recursive: true }); }
