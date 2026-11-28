# Restart: the corpus memory (Zenodotus → the pharos)

Rewritten 2026-11-28 (evening) after khora rounds 33 to 35 changed how the corpus should be read. The morning version of this file
described a read through khora's canonical door at about 1 KB/s; that path is superseded for the corpus by the encode-and-fold path
below. Everything that is code is on a branch or a draft PR named here; what lives only on a machine is listed with how to rebuild it.

## The goal

All of Zenodotus as the reader's priors and as memory a chat can draw on. Three things, all written to the pharos (binary, PHB1): the
**corpus** (Zenodotus itself, never restated), the **model** (what reading it changed in the reader), the **activation paths** (byte
addresses from the model back into the corpus). The design by cube cell and holon level: `INGEST-CUBE.md`. The current understanding
of how the layers nest: khora `identity/ESSAY-THE-LAYERS-OF-READING-AND-THE-CUBE.md`.

## What changed, and why it matters here

Reading is now two steps, not one (khora PR 122, `identity/novels/NOVELS-RESULTS-ROUND33.md`, `…34.md`, `…35.md`):

1. **Encode** (once per document): the language's codec gives each token its row (part of speech, features, head, relation, address);
   the rows are packed and kept, not the text. About 87 characters per millisecond on one core for English.
2. **Fold** (as often as the judges improve, without reading again): who is mentioned where is read off the rows: names, he/she by
   khora's presence rung, I/we/you, common-noun referents, it/they, appositions.

Measured on unseen English GUM documents with the official CorefUD scorer (CoNLL F1): the fold through a binary pharos log 52.65
against the old read's best 30.35 (GUM test, the clean file); khora's two steps 6.9 s against the read's about 18 s on that file; the
log 1.6 bytes for a character of text, none of it the text. On one long book the stored record is 0.84 bytes a character.

## Where it stands

| part | state |
|---|---|
| provenance (one `source` entry per document) | built for all 16,953 documents (372.9M words); `manifests/corpus-ingest-manifest.json` |
| which documents can be read | `manifests/corpus-reading-plan.json` (built for the OLD door: 55.5% of words readable English, 29.0% readable with typed gaps, 5.1% no stem, 10.5% no label). The encode path reads any language with a parser prior, so this plan undercounts; not yet rebuilt |
| encode and fold for the corpus | `scripts/encode-corpus.mjs`, `scripts/fold-corpus.mjs`, now thin callers of khora's own door (`the-fold/pharos-fold.mjs` `writeMarks`, `writeFoldReferents`, `CANONICAL_FOLD` round 35; khora 320ac49). LOCAL ONLY: the push needs the owner's word. Trial (exploratory, 12 Old Bailey documents, 3,586,384 characters, 2026-11-28): encode 45 s (79.7 characters/ms), fold 31 s, log 3.78 MB = 1.05 bytes a character, none of it the text; a second fold wrote nothing (12 of 12 reused) but still took 31 s, because it folds before it compares |
| referent ids | scoped to their text by khora's fold: the same name in two documents is no longer one referent by accident |
| the night across documents | `scripts/nominate-corpus.mjs` (LOCAL ONLY): reads the latest `text-referents` of each document, takes the facts of each referent (khora `referentsOf`, `factsOfReferents`) and hands janus `referent-stops.mjs` `nominate` the NAME-keyed ones only (declared rule: a common noun's head is a key only inside its own text); writes `sameness-candidate` entries (the pair and its stop under each of janus's grounds: key, agreement, kind, corroboration, token; janus f902a7d) under writer `zenodotus-night`; a key carried by more than `--max-group` documents (declared dial, default 50, to bound one run's writes) gets one `sameness-group` entry, deferred. It nominates and decides nothing; penelope's judge has NOT been run on the corpus. Trial (exploratory trial, the same 12 Old Bailey documents, sessions of 1691 to 1905, 2026-11-28): 24,604 referents, 14,704 name-keyed, 1,298 keys carried by 2 or more documents, 5,702 candidates written, 0 groups deferred, 146 s, 6,737,034 bytes added (more than the 3.78 MB of marks and referents it reads); a second run wrote nothing (5,702 reused, 0 bytes) and took 149 s. Five pairs opened at their spans (every 1,140th in log order, not chosen): "CITY" (the City of London in both), "God", "Ireland" and "Middlesex" (the county in both; one side's face had a juror's name and "Second Middlesex Jury" merged into it), and "CHARLES MARSHALL", a warehouse boy in 1900 and a ship's fireman in 1851: the same name, not the same man. So four of five are one place or one being every session names, none is a person shown to be the same, and the one personal name is two people. An earlier draw of five on the same trial (before janus added the token ground): "King" of 1691 with "the King's highway" of 1781 (two kings), the single letters "B" and "C", "Shoreditch" twice. A name key is a spelling's lemmas, so the nomination is wide and the judging is all still to do |
| other languages | encoded with their own codec as filed; folded with names and the measured register only (the other kinds are measured for English only) |
| the day, the night, recall, falsifiers (old path) | `read-corpus.mjs`, `consolidate-corpus.mjs`, `recall-corpus.mjs`, `falsify-corpus-memory.mjs`: still work on what the old door wrote. The old night's `standing-being` reads `activation` entries, which the fold no longer writes, and is superseded for sameness by `nominate-corpus.mjs` (its header says so; its code is unchanged). Recall has NOT been moved to `text-referents` |
| the full run over the corpus | **not done**. About 40 documents through each path |

## Before any corpus run

Done: referent ids are scoped to their text (khora round 36). Done 2026-11-28: sameness across documents is its own entry, nominated
by `scripts/nominate-corpus.mjs` from `text-referents` and never an accident of an id (trial numbers in the table, exploratory trial).

Not done, and found by that trial (exploratory trial, 12 Old Bailey documents):

- **Nobody has judged.** The candidates carry stops; penelope's `equivalence.mjs` judge has not been run over them. By the stops alone,
  of 5,702 pairs (the classes overlap): 4,519 share agreement and nothing more, 1,125 share a corroborating fact, 112 pass janus's token
  ground (each other's best by rare shared facts), 107 disagree on gender or number, 16 share a stated kind, 3 say nothing on agreement.
  Ten opened pairs held no person shown to be the same (places, God, two kings, two single letters, one name borne by two men 49 years
  apart). Whether the 112 are the same people is NOT measured: there is no gold here.
- **A name key is wider than a person.** 14,704 of 24,604 referents are name-keyed: places, single capital letters, initials and
  titles ("King", "B", "C", "Shoreditch", "God") are name keys. Narrowing that is khora's fold or penelope's ladder, not this script.
- **The token ground depends on the run.** A fact's rarity is measured in the record of all referents of the documents the run holds
  (here 24,604 referents, 12,063 distinct facts). A run over more documents is another record, and it rewrites every candidate whose
  stop moved (latest by `at`; the earlier entry stays in the log). It also keeps every referent's facts in memory: not measured at scale.
- **The stops follow janus.** janus added the token ground during this trial (0ab95f3 to f902a7d); the next run rewrote all 5,702
  candidates, as it should when a stop changes. A candidate does not record which janus commit made it: a gap.
- **The size.** 6.74 MB of candidates for 3.78 MB of marks and referents, from 12 documents. Pairs grow with the square of the documents
  carrying a key until the `--max-group` dial defers them (no group reached 51 documents here; the largest key gave 66 pairs, all 12 documents. The `sameness-group` path was exercised only on a
  copy of the trial with `--max-group 10`: 7 groups deferred, 5,306 candidates, 6,216,325 bytes; a second run wrote nothing). The size of a full run is NOT measured: a typed gap, measure
  it on a declared sample before the corpus.
- **The time.** 146 s for 12 documents, 149 s on a second run that writes nothing (it computes before it compares). Measured on one
  document (50,551 rows, 2,205 referents): khora `factsOfReferents` 3.6 s (it walks every row for every span), each pharos `latestOf`
  about 0.25 s on a 9.6 MB log (it scans the log for the address); the run took 100 s before janus's token ground and 146 s with it (it weighs every
  rival in both texts for every pair; not timed apart, and runs of the same work here ranged from 134 s to 183 s). All grow with the log; none was changed here (they are khora's, pharos's and janus's).
- Recall (`recall-corpus.mjs`) still reads the old `activation` entries.

## The decisions that are the owner's

- **Where the full run executes.** This cloud container loses its processes when idle. At 87 characters per millisecond the English
  part (about 2.2 GB of text by estimate) is roughly 7 core-hours to encode, and the fold is minutes. Options: the owner's machine, a
  persistent environment with a resumable job (the scripts are resumable and sharded), or a declared sample (`--stride N`).
- **The size target.** Measured 0.84 bytes a character on a long document, 1.6 on short ones; for the English part that is about
  2 to 3.5 GB, under 5 GB and not under 1 GB. Under 1 GB needs either a harder squeeze than Brotli gives (not found) or not keeping
  the rows for documents nobody asks about.
- **Pushes.** pharos 52aacce (the per-kind rule for what counts as latest, which khora's fold asks for) and Zenodotus 60fba791 are
  local only. Another session's pharos PR 2 (marks between agents) is designed to meet that rule.
- **khora's red CI.** `native/organs/cast-identity.test.mjs` R1 compares the read's entry on three fixtures with hashes recorded for
  "base 15f82fcd". On this machine and in CI the hashes are different at 15f82fc itself, at the commit that recorded them (190d769)
  and at today's head, and they do not change with janus's priors of 2026-11-20 or of today. So the recorded values came from a
  machine with data this one lacks, and no commit since can be blamed. Options: record this environment's hashes beside the owner's,
  or make the fixtures' read independent of machine-local givers. Not changed.

## Rebuild what lived only on the machine

Clone the siblings beside each other (`khora`, `janus`, `pharos`, `penelope`, `Zenodotus`). Environment:
`PHAROS_HOME=../pharos KHORA_HOME=../khora KHORA_PRIORS_DIR=../janus/priors`.

1. **Provenance pharos and the checkpoint** (about 15 min): `node scripts/ingest-corpus.mjs --dir ../zenodotus-pharos`.
2. **Gold for the reader's rounds**: UD English GUM master: train sha256 `4672bc44…`, dev `ed955aa3…`, test `40854b00…`. The scorer
   needs each mention's head: `udapi` 0.5.2 `corefud.MoveHead`, written with the header `eid-etype-head-other` (dev `a171dd27…`, test
   `fa5d7bd9…`). Two held-out sets of 40 train documents were chosen by sha256 of the document id (positions 1-40 and 41-80, the first
   two documents of the file left out); 115 train documents are still unscored.
3. **The scorer**: `pip install udapi` and `identity/givers/corefud-scorer/requirements.txt` (khora).
4. **The Wiktionary pack and the hyperlexicon** (only for the old recall path and for a synonymy giver; not needed to encode or
   fold): as in the morning version: `node scripts/wiktionary/fetch-wiktionary-slim.mjs`, then janus `scripts/hyperlexicon`.
5. **The language alias table** (only to rebuild it): the Library of Congress ISO 639-2 table; khora
   `scripts/build-language-aliases.mjs`.

## To run

- Encode, sharded and resumable, whole documents only: `node scripts/encode-corpus.mjs --shard i/4 [--only <collection>]
  [--stride N] [--budget-sec S] --dir ../zenodotus-pharos/marks-i`.
- Fold: `node scripts/fold-corpus.mjs <marks dirs>` (appends to the same log as the marks it cites).
- Nominate across documents: `JANUS_HOME=../janus node scripts/nominate-corpus.mjs <marks dirs> [--max-group N]` (writes into the
  first directory's log under writer `zenodotus-night`; summary in `nominate-summary.json`).
- khora's own path for a set of texts (what the rounds measured): `the-fold/pharos-fold.mjs` `writeMarks` then
  `writeFoldReferents({ textOf, kinds, compact: true })` with `PHAROS_FORMAT=phb`.

## Open threads, in order

1. Done 2026-11-28 for the night: `nominate-corpus.mjs` writes cross-document sameness as nominations from `text-referents`. Left: run
   penelope's judge over the candidates; move recall to `text-referents`; measure the night's size and time on a declared sample.
2. Done 2026-11-28: the corpus scripts call khora's door.
3. Rebuild the reading plan for the encode path (any language with a parser prior).
4. Per (collection, language) deposits for the reading plan, written in bulk at the end of an encode run, with the plan's first
   choice with and without them as the control (agreed with the session working on trail deposits).
5. Accuracy, from khora round 35's own list: the choice among candidates for he/she/it/they (found 92%, linked 58%); nouns met once
   that are linked to a synonym or description; the parser (93.4% tag agreement on GUM dev).
6. Still true from before: no POS prior for Sepedi, Xitsonga, Tshivenda, siSwati, Sumerian; 2,441 documents with no language label;
   `stemOf("ga")` gives Ga though ISO 639-1 `ga` is Irish; holodeck and the-fold vendor old `dmd.js` names.
