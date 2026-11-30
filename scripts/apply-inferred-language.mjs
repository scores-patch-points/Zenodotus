import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "..");
const PHAROS = process.env.PHAROS_HOME ? path.resolve(process.env.PHAROS_HOME) : path.join(ROOT, "..", "pharos");
const { open, weaveMany } = await import(path.join(PHAROS, "lib", "pharos.mjs"));
const DIR = process.env.PHAROS_DIR ? path.resolve(process.env.PHAROS_DIR) : path.join(ROOT, "..", "zenodotus-pharos");
const src = JSON.parse(fs.readFileSync(process.argv[2] ?? "/tmp/zd-source.json", "utf8"));
const inf = JSON.parse(fs.readFileSync(path.join(ROOT, "manifests", "corpus-language-inference.json"), "utf8"));
const byPath = new Map((src.entries ?? []).map((e) => [e.body.path, e]));
const h = open("zenodotus", { dir: DIR, writer: "zenodotus-language", format: "phb" });
let n = 0; const inputs = [];
for (const r of inf.rows ?? []) {
  if (r.verdict !== "recovered") continue;
  const old = byPath.get(r.path); if (!old) continue;
  inputs.push({ cell: "NUL·Figure", kind: "source", addr: old.addr, body: { ...old.body, language: r.language, language_basis: "inferred-by-reader", gap: [] }, basis: { ...(old.basis || {}), giver: "zenodotus-language-sniffer", inference: { evidence: r.evidence, detail: r.detail } } });
  n++;
}
for (let i = 0; i < inputs.length; i += 500) weaveMany(h, inputs.slice(i, i + 500));
console.log(JSON.stringify({ applied: n, pharos: DIR }));
