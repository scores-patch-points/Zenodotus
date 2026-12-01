# Research port, 2026-11-30

Branch `merge/research-lean-2026-11-30`, from `origin/main` at `4c1eebc8`. Five commits, then this file.

| commit | content |
|---|---|
| `969b7528` | Classical Chinese reading |
| `e4075a59` | grammatical hypercube, draft |
| `30dafb93` | falsification study |
| `e59d8a68` | five experiment studies |
| `01dc9a7b` | chat register write-up |

The full port (stored outputs, logs, freeze files, hashes) is the local branch `archive/research-2026-11-30` at `6856d694`. **It is not pushed**, so the pointers to it work only on the machine that holds it. Do not merge it.

## In

- **Code with tests:** the Classical Chinese modules in `native/adapters/text/` and their builders in `native/scripts/`; `native/kernel/hypercube.js`; four small priors with licences and hashes in `derived-priors/lzh-priors/`.
- **One change on a running path:** `karaka-total.mjs::markerTableFor` merges a `karaka-markers-<table>.json` prior when the priors home holds one. This port puts none in any priors home, so default behaviour is unchanged.
- **Draft:** `native/docs/THE-GRAMMATICAL-HYPERCUBE.md`, with its known problems and open points, and a pointer note in two older documents.
- **Studies** (`native/eval/`: pre-registrations where there were any, write-ups, a short README or note, rerun scripts): `translate-lzh-en`, `falsification`, `priors-need`, `holon-order`, `act-count`, `cell-footprint`, `chat-register`. Repeated documents were joined, each part unchanged.

Nothing calls the English path or the hypercube module.

## Archive only

| what | why |
|---|---|
| result JSON, logs, tables, labels, blind-placement answers | stored output |
| freeze files, stamp files, hash tables, source history | freeze records |
| falsification theory and handoff notes | untested account and a handoff, not results |
| act-count wiring plan, `capacities.json` | unapplied proposal; data (`trace.py` needs the latter) |
| `read-gate` | unfinished, no write-up of its own, cannot be rerun without unpublished questions. Its dev numbers are in `priors-need/REPORT.md` |
| `read-gate/fix/edge-positions.patch` | an unapplied, untested bug fix (relation positions counted from the passage); worth a separate change |
| `grambank-test` | no pre-registration and no result found |
| sentence-initial capital module, wiring patch, check script | failed its frozen criterion |
| spelling-repair probe | first run invalid, no second outcome |
| `five-languages` | stores sameness verdicts, which are on hold, and runs against retired code |
| lzh `baseline`, `formula`, `trace` scripts | not needed to rerun a recorded measurement |

Not published on either branch: the three Classical Chinese gloss files (builder and hashes instead), the read-gate question files, data over 1 MB. The giverless codec was already on main.

## Tests on this branch (one file at a time)

| test file | result |
|---|---|
| eot-notation, eot-formula | 5/5, 7/7 |
| numerals-lzh | 2 pass, 1 skipped without gloss priors; 3/3 with them |
| gloss-givers, lzh-pronouns, lzh-english | 7/7, 6/6, 13/13 |
| karaka-markers-learned, lzh-no-demo-line | 3/3, 1/1 |
| karaka-total (against this main) | 8/8 |
| karaka-grc-markers, karaka-equivalence, karaka-map, unit-karaka | 6/6, 4/4, 6/6, 4/4 |
| parse-consistency, text-mereology, wh-role | 5/5, 7/7, 9/9 |
| hypercube | 14/14 |
| karaka-sniffer (not part of this port) | 3/4; the failure is a missing `/tmp/ud` treebank file |

All 95 code files added or changed pass a syntax check. Relative imports resolve.

## Reruns

| what | outcome |
|---|---|
| four Classical Chinese priors rebuilt from the treebanks | identical apart from build time |
| Chinese pronoun, existential and gloss-coverage measurements | all three match the stored files (stamps and paths aside), run with the original priors folder |
| falsification verdict tables, runs 1 and 2 (stored outputs from the archive) | byte for byte |
| holon-order confirmation, held-out half | five of five supported, as recorded |
| priors-need, word-counts arm | matches the stored lines |
| recaser check, English dev | runs; recall 0.294 and precision 0.758 against 0.315 and 0.746 recorded. The priors folder used differs (no name nominations); cause not investigated |

## Unverified

- The Chinese possessive measurement: no Classical Chinese parser file was found.
- Rebuilding the gloss files from their sources.
- `language-gate*.mjs` and `recase-chat.mjs` were not run; the chat corpora are outside this sparse checkout.
- Falsification runs 3 to 6, the act count, the cell footprint and the other holon-order scripts were not rerun.
- `native/tests/reading-baseline.test.mjs` imports `eval/reading-baseline/`, which main does not track, so the `karaka-total.mjs` change has no baseline check.
- `native/tests/chat-register.test.mjs` was 14 of 16 on the earlier base (`04542538`), without anything from this port; not rerun.
- No repository gate (`CLAUDE.md` declares none), no text-regex ratchet found, Chorus lint not run.

## For the person merging

- Against the rules now in `CLAUDE.md`, not fixed: `gloss-givers.mjs` reads its gloss files with `node:fs` instead of through `prior-source.mjs` (rule 4); `NUMBER_WORD_MAX = 10` in `lzh-english.mjs` is typed in, with a stated reason, and `lzh-pronouns.mjs` takes `K_VOICES` from `pronoun-chase.js` (rule 13: typed gaps).
- `emergent-keys` was removed before merging: its replication is unfinished and a live session owns it; its pre-registrations also quote the owner on sameness, which is on hold. Short quotations of the owner's requests remain in other pre-registrations or the hypercube draft.
- While scanning, two lines of the read-gate held question file were displayed to the porting agent. The file is not published.
