# Which cells do the reading logs hold?

The count and the static trace that followed it, joined unchanged. Their JSON outputs, `capacities.json` (an input of `trace.py`) and an unapplied wiring proposal are on the local branch `archive/research-2026-11-30`.

---

<!-- part: ACT-COUNT.md -->

# Which of the 27 cells do the local reading logs actually hold, at which whole? (2026-11-28)

**A count of what the system recorded, not a test of the theory.** Exploratory, one pass, read-only. Script `count.py`, output `count.json`.

## What was read
- The local pharos logs under `~/.pharos`: the JSONL logs (307,256 entries, 2026-11-19 to 2026-11-25) and the two binary logs `Ýlir-One` and `corpus-lexicon`, converted with pharos' own `convertFile` into scratch copies (sources unchanged, checked by hash). The superseded stand-in-priors log and the chatter files were left out.
- **Not read:** logs written by the newer cloud sessions (for example the night entries `Zenodotus/INGEST-CUBE.md` describes). Local code is at 2026-11-24; GitHub is days ahead.
- Entries were split by kind and writer: **reading** 388,142; engineering notes 1,422 (pins, findings, decisions); other tools 794 (video editing, scale); protocol 142 (kind and frame declarations).
- **The cell** is the one each entry declares. **The whole** is what its address is scoped to, which is the whole that minted the id. It is not a measurement of how far the entry's evidence reached.

## Result: 13 of the 27 cells hold a reading entry

|  | Ground | Figure | Pattern |
|---|---|---|---|
| NUL | 0 | 5,695 | 0 |
| SIG | 0 | 3,369 | 0 |
| INS | 6 | 191,628 | 0 |
| SEG | 317 | 0 | 287 |
| CON | 0 | 38,227 | 0 |
| SYN | 0 | 0 | 75,978 |
| DEF | 101 | 71,782 | 3 |
| EVA | 0 | 672 | 0 |
| REC | 0 | 77 | 0 |

**By grain:** Figure 80.2%, Pattern 19.7%, Ground 0.11% (424 entries: 317 chunk readings, 101 voids, 6 sources and runs).

## By whole

| whole the address names | entries | distinct cells | mostly |
|---|---|---|---|
| document | 233,014 | 5 | referents (INS·Figure), identities (SYN·Pattern) |
| corpus | 65,781 | 6 | word-usage profiles (DEF·Figure) |
| word-keyed (claimed for every document) | 49,246 | 5 | beings, kāraka edges, gender |
| offset only (names no whole) | 38,194 | 1 | pronoun bindings `bind:<offset>` |
| thread | 1,092 | 4 | chat referents, assessments, candidates |
| turn | 465 | 5 | questions: void, thought, verdict, utterance |
| passage | 317 | 1 | chunk readings |
| other | 33 | 1 to 2 | |

**No whole holds more than 6 of the 27.** 87,440 reading entries (22.5%) have an address that names no whole they belong to: the word-keyed ids and the bare offsets. The newer khora commits scope referent ids and binding addresses to the text, so newer logs should differ; these predate that.

## The 14 cells no reading entry holds, and the code registered on them
All 27 cells have at least one capacity in `khora/native/organs/capacities.js` (56 rows, read at khora `1510d27`). These 14 have code but no reading entry here:

| cell | registered capacities |
|---|---|
| NUL·Ground | measure, grain |
| NUL·Pattern | kindnull, settling |
| SIG·Ground | settle |
| SIG·Pattern | kinds |
| INS·Pattern | skill, realityKind |
| SEG·Figure | patch, look-repo |
| CON·Ground | field |
| CON·Pattern | network, arrow |
| SYN·Ground | compile |
| SYN·Figure | hear, follow-through |
| EVA·Ground | atmosphere, drift |
| EVA·Pattern | standing, consequence, morph-cues |
| REC·Ground | regime, dream, narrative-time, code-time |
| REC·Pattern | reshape |

Four of them appear only outside reading: NUL·Ground (protocol frames), EVA·Pattern (one ant-experiment record), CON·Pattern (one video-tool entry), REC·Pattern (engineering findings and video revisions).

## What this does and does not show
- **Shows:** what these logs hold. The essay's own admission that the log writes almost everything at the Figure grain matches the count.
- **Does not show:** that a missing cell's act never happens. A capacity may run and record nothing, record under another cell, or run only on another machine. Which of these holds for each of the 14 was not traced.
- **Does not test the theory** that every whole contains the whole cube: a log records the writes its code was built to make.
- **Entry counts follow what happened to be read:** one gate log holds 300,558 of the entries. Read presence of a cell, not its volume, as the finding.

---

<!-- part: TRACE.md -->

# Why 14 of the 27 cells leave no reading entry (2026-11-28)

Follows `ACT-COUNT.md`. **Static and read-only:** who imports and calls the code, and which code names a cell where it writes the log. Nothing was run. Scripts: `trace.py` (local code, `trace.json`), `newer.py` (GitHub code, `newer.json`).

## What was walked
- **Local code:** khora `1510d27` (`khora-clone`) and the chat worktree (`khora-chat`). Doors walked: the two reading doors (`native/reading.js`, `native/the-fold/read-process.mjs`), the chat server (with the modules its engine loads by path) and the demo server.
- **Newer code on GitHub:** files that differ from the local checkouts on khora branch `ccr-40ad7623-3d1ajm`, and `main` of Zenodotus, penelope, janus and pharos. (No local git checkout of janus was found, so all of janus `main` was read and each file dated by its history.)

## The main finding: nothing that runs calls the code registered on these cells
Of the capacities registered on the 14 cells, **none has its function called inside any door walked** (one name, `finish`, matches unrelated functions; checked as a false match).
- **Never imported, or imported only by tests or evals:** grain, realityKind, settle, patch, look-repo, network, arrow, compile, follow-through, dream, narrative-time, code-time, reshape.
- **Imported somewhere, but no door calls the function:** measure, kindnull, settling, kinds, field, atmosphere, drift, standing, consequence, morph-cues, hear, regime. (`entity-kind-induction.js` is loaded by the chat, but for `induceEntityKindCandidates`, not `testKindMembers`, which is `kindnull`.)
- **Registered on a file that does not exist:** `skill` (`skills.js`, INS·Pattern).

## Per cell: is there any code that would write it?
| cell | registered code | a writer found elsewhere | why no entry here |
|---|---|---|---|
| NUL·Ground | measure, grain: not called | only the protocol's own frame entries | no reading writer found |
| NUL·Pattern | kindnull, settling: not called | none found | no reading writer found |
| INS·Pattern | skill (file missing), realityKind (unwired) | none found | no reading writer found |
| CON·Ground | field: not called | none found | no reading writer found |
| SYN·Ground | compile: unwired | none found | no reading writer found |
| REC·Ground | regime, dream, narrative-time, code-time: not called | none found | no reading writer found |
| SIG·Pattern | kinds: not called | `trail-store.mjs` writes `trail-deposit`, **and the chat reaches it**; newer `text-codec` writers (khora `pharos-framed`, janus `eot-weave`) | the trail store has **never recorded a deposit** on this machine (`~/.khora/trails` is empty); the codec writers are not called by a door walked |
| SYN·Figure | hear, follow-through: not called | Zenodotus `consolidate-corpus.mjs` (`standing-note`, `standing-being`), 2026-11-27 | newer than the local code; its run was in a cloud container |
| EVA·Ground | atmosphere, drift: not called | Zenodotus `read-corpus.mjs` (`surprise`), 2026-11-27 | same |
| SEG·Figure | patch, look-repo: not called | `pharos-reading.mjs` (`text-cuts`); janus identity organs (hand-run scripts); janus `edit-weave` (2026-11-27) | `text-cuts` is written through the framed writer, which no door walked calls; the janus scripts left no entry here |
| CON·Pattern | network, arrow: unwired | janus `unit-evidence-pharos.mjs` (hand-run script) | no entry here |
| SIG·Ground | settle: tests only | pharos `agent-marks.mjs` (sessions' claims and offers); khora `pharos-framed` (`text-layers`) | the marks are coordination, not reading; the framed writer is not called by a door walked |
| EVA·Pattern | standing, consequence, morph-cues: not called | penelope `tokenizer-rule-def.mjs` (`rule-verdict`) | only a test imports it locally |
| REC·Pattern | reshape: tests only | `thoughts.js`; engineering findings write this cell | `thoughts.js` is imported only by a test; findings are notes, not reading |

**In short:** 6 cells have no reading writer anywhere searched (NUL·Ground, NUL·Pattern, INS·Pattern, CON·Ground, SYN·Ground, REC·Ground). The other 8 have writing code somewhere, but it did not run here: it is newer, hand-run, test-only, or wired and never fired.

**The newest default read** (`read-process.mjs` on the branch, through `fold-door.mjs`) adds `text-marks` and `text-referents`, both at INS·Figure, so it does not add a silent cell.

## Not verified
- The walk is static. It does not follow modules a door loads at run time from janus, pharos or Zenodotus, and other doors (penelope's API, holodeck) were not walked.
- A writer that builds its cell name from parts rather than writing it out would be missed.
- Whether any cloud log holds entries at these cells was not checked.
- Calling a function does not show it would write an entry. Wiring a capacity and recording its act are two separate steps.
