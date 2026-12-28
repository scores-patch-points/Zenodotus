#!/usr/bin/env node
// the library's own start step: the belief measure answers and a book opens
import fs from "node:fs"; import path from "node:path"; import { indexOf } from "./index.mjs"; import { openLibrary } from "../scripts/library/find.mjs"; import { klDirichlet } from "../native/kernel/bayes-surprise.js";
const ROOT = process.env.INSTANCE_ROOT, cfg = JSON.parse(process.env.INSTANCE_CONFIG_JSON); if (!ROOT) throw new Error("refused: INSTANCE_ROOT is not set");
const told = (o) => { console.log(JSON.stringify(o)); process.exit(0); }, must = (ok, why) => { if (!ok) throw new Error(why); };
const lib = path.dirname(import.meta.dirname), bits = klDirichlet([2, 1], [1, 1]) / Math.LN2; must(bits > 0 && Math.abs(klDirichlet([1, 1], [1, 1])) < 1e-9, "the belief measure gives a wrong answer");
must(fs.readFileSync(path.join(lib, cfg.book), "utf8").includes(cfg.bookHolds), `${cfg.book} does not hold its text`);
const at = indexOf(lib); must(fs.existsSync(path.join(at, "texts.json")), "the texts of the library have no index"); const L = openLibrary(at, lib), from = path.basename(cfg.book); must(L.holds("whined").some(([d]) => L.texts[d][0].endsWith(from)), "the index does not find a word where it is");
told({ said: `a book opens, a belief moves ${bits.toFixed(2)} bits and the index finds a word among ${L.N} texts`, env: { LIBRARY_INDEX: at } });
