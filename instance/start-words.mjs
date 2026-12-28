#!/usr/bin/env node
// the dictionary's words, as this instance pinned them: the pack is the one that was made, and it knows a word
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { Dictionary } from "../scripts/wiktionary/lookup.mjs";
const ROOT = process.env.INSTANCE_ROOT, cfg = JSON.parse(process.env.INSTANCE_CONFIG_JSON); if (!ROOT) throw new Error("refused: INSTANCE_ROOT is not set");
const told = (o) => { console.log(JSON.stringify(o)); process.exit(0); }, must = (ok, why) => { if (!ok) throw new Error(why); };
const D = cfg.wiktionary.home, bf = path.join(D, "base.json"); must(fs.existsSync(bf), "no checkout yet: instance/sync.mjs makes it");
const base = JSON.parse(fs.readFileSync(bf, "utf8")), pack = path.join(D, base.pack); must(crypto.createHash("sha256").update(fs.readFileSync(pack)).digest("hex") === base.sha256, "the checkout is not the one that was made");
const none = path.join(ROOT, "run/none"), dict = new Dictionary({ pack, learned: none, changed: none, delta: none }), e = dict.resolve("whined", { lang: "en", learn: false }); must(e.found && e.entries.some((x) => x.p === "verb"), "it does not know whined is a verb");
must(base.through, "no day since the full copy has been folded in: instance/sync.mjs folds them"); const days = Math.floor((Date.now() - Date.parse(base.through + "T00:00:00Z")) / 864e5);
told({ said: `${base.words} words in one pack of ${(base.bytes / 1e6).toFixed(0)} MB, pinned at ${base.through}${days > 31 ? ` (${days} days ago: an update takes a newer one)` : ""}`, lock: { wiktionary: base.through, "wiktionary.pack": base.sha256 }, record: { words: { base: base.date, through: base.through, sha256: base.sha256 } },
  env: { WIKTIONARY_PACK: pack, WIKTIONARY_READER: path.join(path.dirname(import.meta.dirname), "scripts/wiktionary/lookup.mjs") } });
