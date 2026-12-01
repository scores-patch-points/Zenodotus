// eval/ylir-heads/build-by-collection.mjs — THE SHELF AT THE HIGHER LEVEL: the same (verb, noun) uses as build-heads.mjs, kept apart by the COLLECTION of the document they came from.
// The owner (2026-11-24): "we need to know what is possible for a given referent, and also what is probable. low = possibility, high = probability" (Wilber's tenet 6: "the lower sets the possibilities of the
// higher; the higher sets the probabilities of the lower"). What a noun can stand under is a fact about the corpus as a whole (the low level: the pair is there or it is not). How likely each possibility is
// depends on the whole the noun sits in: the same "door" is under "slam" in a novel and under "unlock" in a trial. The corpus's own folders are that whole (01-literature-books, 14-holy-texts,
// 20-first-person-voices, 18-childrens-books, ...); each shard's .done file names each document's path next to its hash, so the collection is read off the corpus's own layout, never guessed.
// Writes ~/.khora/ylir-heads/eng-by-collection.sqlite (outside every repo, rebuildable; the corpus-wide eng.sqlite is left alone). Reads nothing from the texts and writes nothing to Ýlir-One.
//   node eval/ylir-heads/build-by-collection.mjs [--shards <dir>] [--out <file>] [--min 2]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { DatabaseSync } from "node:sqlite";

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SHARDS = arg("--shards", `${process.env.WORKSPACE_DIR ?? `${process.env.HOME}/workspace`}/ingest/Ýlir-One/shards`), OUT = arg("--out", path.join(os.homedir(), ".khora", "ylir-heads", "eng-by-collection.sqlite")), MIN = Number(arg("--min", "2")), BATCH = 250;
fs.mkdirSync(path.dirname(OUT), { recursive: true }); if (fs.existsSync(OUT)) fs.unlinkSync(OUT);
const db = new DatabaseSync(OUT);
db.exec("PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; CREATE TABLE pairs_coll(coll TEXT NOT NULL, head TEXT NOT NULL, dep TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(coll, head, dep)) WITHOUT ROWID; CREATE TABLE deps_coll(coll TEXT NOT NULL, dep TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(coll, dep)) WITHOUT ROWID; CREATE TABLE colls(coll TEXT PRIMARY KEY, docs INTEGER NOT NULL, uses INTEGER NOT NULL); CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT);");
const upPair = db.prepare("INSERT INTO pairs_coll(coll, head, dep, n) VALUES (?, ?, ?, ?) ON CONFLICT(coll, head, dep) DO UPDATE SET n = n + excluded.n");
const upDep = db.prepare("INSERT INTO deps_coll(coll, dep, n) VALUES (?, ?, ?) ON CONFLICT(coll, dep) DO UPDATE SET n = n + excluded.n");
const NOUNISH = new Set(["NOUN", "PROPN"]);
let docs = 0, uses = 0, memP = new Map(), memD = new Map(); const collDocs = new Map(), collUses = new Map(), t0 = Date.now();
const flush = () => { db.exec("BEGIN"); for (const [k, n] of memP) { const [c, h, d] = k.split("\t"); upPair.run(c, h, d, n); } for (const [k, n] of memD) { const [c, d] = k.split("\t"); upDep.run(c, d, n); } db.exec("COMMIT"); memP = new Map(); memD = new Map(); };
const shards = fs.readdirSync(SHARDS).filter((f) => f.startsWith("eng-") && f.endsWith(".jsonl.extra")).sort();
for (const f of shards) {
  const base = f.slice(0, -".extra".length), collOf = new Map();
  for (const line of fs.readFileSync(path.join(SHARDS, `${base}.done`), "utf8").split("\n")) { const p = line.split("\t"); if (p.length >= 3 && p[0] && p[2]) collOf.set(p[0], p[2].split("/")[0]); }   // hash -> the corpus folder the document sits in
  const ex = readline.createInterface({ input: fs.createReadStream(path.join(SHARDS, `${base}.extra`)), crlfDelay: Infinity }), lx = readline.createInterface({ input: fs.createReadStream(path.join(SHARDS, `${base}.lex`)), crlfDelay: Infinity });
  const lit = lx[Symbol.asyncIterator]();
  for await (const eline of ex) {
    const lr = await lit.next(); if (lr.done) break;
    let E, L; try { E = JSON.parse(eline); L = JSON.parse(lr.value); } catch { continue; }
    if (E.hash !== L.hash) { console.error(`out of step at ${base}: ${E.hash?.slice(0, 8)} vs ${L.hash?.slice(0, 8)}`); process.exit(1); }
    const coll = collOf.get(E.hash) ?? "(unplaced)", lex = L.lex ?? {}; let u = 0;
    for (const [dep, rec] of Object.entries(E.lex ?? {})) {
      if (!NOUNISH.has(lex[dep]?.upos)) continue;
      for (const [head, n] of Object.entries(rec.heads ?? {})) { if (lex[head]?.upos !== "VERB") continue; const k = `${coll}\t${head}\t${dep}`; memP.set(k, (memP.get(k) ?? 0) + n); const kd = `${coll}\t${dep}`; memD.set(kd, (memD.get(kd) ?? 0) + n); u += n; }
    }
    collDocs.set(coll, (collDocs.get(coll) ?? 0) + 1); collUses.set(coll, (collUses.get(coll) ?? 0) + u); uses += u;
    if (++docs % BATCH === 0) { flush(); console.error(`${docs} documents, ${((Date.now() - t0) / 60000).toFixed(1)} min, ${(uses / 1e6).toFixed(1)} M uses`); }
  }
}
flush();
db.exec(`DELETE FROM pairs_coll WHERE n < ${MIN}`);   // deps_coll keeps EVERY use of a noun, so a pair's share of its noun's uses is not inflated by the pairs dropped here
const insC = db.prepare("INSERT INTO colls VALUES (?, ?, ?)"); for (const [c, d] of collDocs) insC.run(c, d, collUses.get(c) ?? 0);
db.exec("CREATE INDEX pairs_coll_dep ON pairs_coll(dep, coll)");
const rows = db.prepare("SELECT COUNT(*) c, SUM(n) s FROM pairs_coll").get();
db.prepare("INSERT INTO meta VALUES (?, ?)").run("built", JSON.stringify({ at: new Date().toISOString(), shards, documents: docs, minCount: MIN, collections: collDocs.size, rows: Number(rows.c), keptUses: Number(rows.s), uses, source: "Ýlir-One scratch (.extra heads, .lex upos); collection = first folder of the path in the shard's .done", note: "pairs_coll: (collection, verb head lemma, noun dependent lemma) with counts, pairs seen fewer than minCount times in a collection dropped; deps_coll: every use of the noun under any verb in the collection" }));
db.exec("VACUUM");
console.error(`done: ${docs} documents, ${collDocs.size} collections, ${rows.c} rows kept (count >= ${MIN}), ${uses} uses, ${((Date.now() - t0) / 60000).toFixed(1)} min; ${OUT}`);
db.close();
