# Restore what today's code needs, 2026-11-30 (finished 2026-12-01)

Branch `merge/restore-imports-2026-11-30`, from `origin/main` at `8002414b`. Two commits, then this file. Not pushed.

| commit | content |
|---|---|
| `30d769bb` | five files restored, byte-identical |
| `91388187` | seven corpus scripts and one test repointed |

## Bottom line

This is far smaller than the approved repair. Most unloadable code stays unloadable. A wider restore was built and measured first; before finishing, a new rule arrived ("read worse rather than keep a second reading path"), and the pieces that would revive a second reading path were taken back out.

| | base `8002414b` | branch |
|---|---|---|
| modules under `native/` with an unresolved static import | 43 | 42 |
| the same, other folders | 18 | 18 |
| modules under `native/` with an unresolved literal dynamic import | 9 | 9 |
| of the 152 modules that failed to load, how many load | 4 | 5 |
| failing test files, among those run on both | 31 of 32 | 27 of 32 |
| passing tests in those 32 files | 151 | 169 |
| failing tests in those 32 files | 41 | 37 |

The load check counts import failures. Two more test files (`pronoun-presence-chosen`, `language-competency`) did not load because of a missing data file, and now do.

## Restored

From khora `5f16c872`, the last khora commit that held the root files, at the same paths.

| file | bytes | last changed in | what needs it |
|---|---|---|---|
| `identity/givers/wikidata-given-names-en.json` | 644,607 | `5560b0d7` | `recase.mjs`, `gender-of-words.js`, `gender-chain.js` open it; without it the chat answered "I haven't been told that" in tests that expect an answer |
| `eval/reading-baseline/BASELINE.json` | 12,162 | `827b17de` | `language-competency.test`, `reading-baseline.test` |
| `eval/reading-baseline/CHANGES.md` | 44,229 | `827b17de` | `reading-baseline.test` |
| `eval/reading-baseline/record.mjs` | 4,304 | `f3094cbb` | imported by `reading-baseline.test` |
| `eval/referents/PRESENCE-DIALS-B.json` | 341 | `b5bfc7fe` | `pronoun-presence-chosen.test` |

**Second reading path:** none of the five reads text. The name list is data the canonical reader already asks for, so it changes what that reader does (recasing and the gender rung).

**Scan** (secrets, emails, home paths, personal data): no secret, email or user home path. `CHANGES.md` line 27 names `~/Documents/janus/priors`, a path `holon.json` already carries. The name list is public Wikidata given names (CC0, truncated at the source), not records about people.

## Repointed

| file | from | to |
|---|---|---|
| `scripts/{consolidate,encode,fold,read,recall,time}-corpus.mjs`, `scripts/plan-corpus-reading.mjs` | default `KHORA_HOME` = `../khora` | this repository. They call the canonical reader or fold what it wrote. All 9 modules they load from `native/` import cleanly; the scripts themselves were not run |
| `native/the-fold/read-san.test.mjs` | `identity/pronouns-multilingual/san/priors/frame-san.json` | `native/priors-shipped/frame-san.json` (same bytes). With priors present the test passed 2 of 2 before and after, so this only removes a dead path |

## Left out: it would bring back a second reading path

"Measured" numbers come from the wider set on an earlier base (`8674c63a`); see the last section.

| left out | why it counts | what it would repair (measured) |
|---|---|---|
| `proxy-runner.mjs` (634 KB) with `anthropic-upstream.mjs`, `opencode-upstream.mjs`, `postprocess.mjs` | its own session reader (own perceivers, name admission, relations); `door-allowlist.json` says that loader does not read into the weft | `code-loop`, `form-witness`, `step-fold`, `void-rec`, `wheel`, `reachable-paths` tests all pass |
| penelope `organs/integration/retention.mjs`, `retention-durable.mjs` | the only effect is to load the conductor, which reads documents with `composedRelations` (`conductor.js` line 142) | `conductor.test` 8 of 8 |
| penelope `organs/generation/provenance.mjs`, `organs/hyperlexicon-record.mjs`, and the `udhr-core` repoints | judgment call: `udhr-core` segments and relates the corpus itself, into its own log, not the pharos | `udhr-core` tests: 13 pass, 13 fail become 65 pass, 0 fail, 12 skip. Also needs `native` added to its workflow's sparse checkout |
| `cli/apprentice-trail.mjs`, `apprentice-replay.mjs` | judgment call: its own word and address patterns over prompts and code | `repo-look.test` 11 of 11 |
| repoints of `eot-digest.mjs`, `infer-corpus-language.mjs`, `mechanical-ladder.mjs`, `concern-field.mjs`, `genre-prior.mjs`, and the `native/eval/the-fold/scene` scripts | each reads or places text by its own route | scripts only; no test or door reaches them |

If the owner rules any row is not a reading path: `git -C <khora> cat-file blob 5f16c872:<path> > <path>` (penelope: `0f0f2f7`), then repoint the importer.

## Held: home paths or personal data

Not committed, as asked, although all are already in khora's public history. "Measured" numbers here are from a trial on base `7f73ea1a` with the files temporarily in place.

| file | hit | what it would repair (measured) |
|---|---|---|
| `heimdall.mjs` | a user home path at lines 1108, 1109, 1129 | `heimdall-expected-wait.test` 3 of 3 |
| `eval/referents/identity-seat.mjs` (line 16), `referent-read.mjs` (41), `declension-ru.mjs` (17); with `pronoun-golden.mjs` (clean, needed only by them) | user home paths | `ledger-opinion.test` 10 of 10, `reading-referents.test` 23 of 23 |
| `cli/apprentice-scope.json`; with `apprentice-mover.mjs` (clean) | a home path and a list of private project names | `follow-through.test`: 5 pass, 5 skip (also needs `apprentice-replay.mjs`) |

## Held or left out for other reasons

"Measured" numbers in this table are from the same trial on `7f73ea1a`.

| item | reason |
|---|---|
| `eval/meaning/atoms/coref-ranker.json` | possibly sameness work (weights that decide same or new mention). Measured: `coref-person` 2 pass, `recipient-role` 4 pass 1 fail, `weft-atoms` 9 pass 1 fail |
| khora door (`opencode-doorway.mjs`; 41 files by static imports, about 566 KB, plus more by dynamic ones) | owner decision on the door; one subtest of `openness.test` needs it |
| `canon/`, `antistrauss-physics.txt` (30 files, 6.4 MB) | large third-party texts for one subtest of `openness.test`; the AntiStrauss gate stays ungrounded without them |
| three `identity/.../*RESULTS*.md` records | research records; one subtest of `reading-baseline.test` only checks they exist |
| `eval/cast/` (6 files) | would not help: the gate runs `git diff` against khora commit `15f82fcd` on import, so the test cannot load here |
| `cli/reasoning-ledger.mjs`, `kernel.js` | their only importers (`claim-relevance.js`, `frankenstein.mjs`) are reached by nothing |
| `notation/*` (8), `felt-sense.js`, `eval/law/*`, `eval/pockets/*`, `eval/competence/lib.mjs`, `scripts/lib/frame-build.mjs`, `eot-weft.mjs` | never on khora main; they exist only on its side branches (`claude-code-gate-and-apprentice`, and all but `eot-weft` on `codex/constitutive-spiral-20261010`) |
| `eval/eot-roundtrip.mjs`, `organs/plans/extract.mjs`, `udhr-core/charters/*` | not found in the history searched |
| janus `ruliad.js`, `kind-induction.js` | removed from janus; only experiment scripts import them |
| `native/chat/code-route.mjs`, `code-meaning.mjs` | not on main; they are on local chat-port branches |
| `native/priors/*` | data placement, a separate decision |
| `mathjs` (`notation-codec.test`) | a missing package, not a removed file |

No sameness-rule code and no video work was restored. pharos `eoql` and tests, and the janus reasoner files, were restored upstream by others and are untouched here.

## What still fails among the 32 compared files

- `reading-baseline.test`: loads now; 1 passes, 2 fail. One says reading-critical files changed since the record (`reading.js`, `read-core.mjs`, `pharos-gate.mjs`, `pharos-reading.mjs`, `karaka-total.mjs`, `holon.json`; not re-recorded, since that needs a measurement). One wants the `RESULTS` records above.
- `chat-register.test`: 1 `readerFor` failure, present on the base.
- 25 others fail the same way as on the base: files left out above, absent priors under `native/priors/`, a missing corpus or treebank file, or assertions unrelated to missing files.

## How it was checked, and limits

- macOS sandbox: no outside network, local service ports blocked, writes confined to scratch and the worktree; Node 24; `OLLAMA_URL=http://127.0.0.1:1`, `CHAT_CORPUS=off`, scratch pharos folders, scratch `HOME` (so tests that look for priors under `HOME` skip).
- One test file at a time, 150 to 180 s limit each. No timeouts.
- On `8002414b`: 91 test files that reach a changed file or the readers of a restored one were run on the branch (the `conductor` result taken from a rerun on the final commit); the 32 of them that failed or differ were also run on the base. The other 59 passed on the branch. No file that passed on the base failed on the branch.
- Not rerun on this base: the remaining test files and `udhr-core`. By the import graph above, the branch changes nothing they load.
- Resolver: static imports through Node's own parser, literal `import()` by pattern, file existence from git trees; siblings at their local heads (khora `78c096aa`, janus `a4d87f4`, penelope `7980f2c`, pharos `cf675cd`). Imports built from variables and file reads are not covered except as tests surfaced them.
- Nexus notes: this repo's `CLAUDE.md` still says the reading machinery lives in khora. There is no text-regex baseline here, so that ratchet checks nothing.

## The wider set, for reference only

Measured on `8674c63a` with the proxy group, retention, apprentice trail and replay, the `udhr-core` files, the name list and the reading-baseline files, and without the held files. It is not on this branch.

| | base | wider set |
|---|---|---|
| test files outside `udhr-core` (309): passing / failing / skipped tests | 2051 / 79 / 134 | 2124 / 65 / 133 |
| failing files | 57 | 45 |
| `udhr-core` (16 files): passing / failing / skipped | 13 / 13 / 2 | 65 / 0 / 12 |

Its cast, mover and `pronoun-golden` files had already been taken out. No file that passed on that base failed with it.

## Appendix: modules that still fail to load, by cause

147 of the 152 modules that failed to load on the base.

**79: udhr-core, held with its two penelope files (section "Left out: second reading path").**

- `scripts/udhr-core/`: `ablation-context.mjs`, `ablation-loop.mjs`, `ablation-rank.mjs`, `ablation-suffix.mjs`, `ablation-treebank.mjs`, `beings-coverage.mjs`, `beings-explore.mjs`, `beings-independent.mjs`, `build-mind-beings.mjs`, `build-mind-gated.mjs`, `build-mind-hyperlexicon.mjs`, `build-mind-props.mjs`, `build-mind-revise.mjs`, `build-mind.mjs`, `build-sniff-lang.mjs`, `build-sniff.mjs`, `build-sniff2.mjs`, `build.mjs`, `build.test.mjs`, `charter-align.mjs`, `charter.mjs`, `charter.test.mjs`, `colonial-audit.mjs`, `convergence.test.mjs`, `coraal-units.mjs`, `dmd-ledger.mjs`, `dmd-ledger.test.mjs`, `hyperlexicon-link.mjs`, `hyperlexicon-link.test.mjs`, `live-lookup-64.mjs`, `live-lookup.mjs`, `lived-read.mjs`, `meaning-delta.mjs`, `meaning-delta2.mjs`, `mind-priors.mjs`, `mind-priors.test.mjs`, `mind.mjs`, `mind.test.eotm.mjs`, `mind.test.mjs`, `needs-count.mjs`, `perspective-profiles.mjs`, `por-orthography.mjs`, `provenance-docs.mjs`, `provenance-regions.mjs`, `read-hat.mjs`, `read-lang-check.mjs`, `read-lang-check2.mjs`, `read-lang.mjs`, `read-with-mind.mjs`, `referent-alignment.mjs`, `referent-lexicon.mjs`, `referents.test.mjs`, `region-read.mjs`, `relations.test.mjs`, `revise.mjs`, `revise.test.mjs`, `ring1-genre-gated.mjs`, `ring1-genre.mjs`, `ring1-read-check.mjs`, `ring1-read.mjs`, `ring1-reentry.mjs`, `ring1-spiral-check.mjs`, `ring1-spiral.mjs`, `ring1-spiral2.mjs`, `ring1-spiral3-check.mjs`, `ring1-spiral3-docs.mjs`, `ring1-spiral3.mjs`, `ring1.mjs`, `run-convergence.mjs`, `sniff-adapt.mjs`, `sniff-creole.mjs`, `sniff-udhr64-ctx.mjs`, `sniff-udhr64-gold.mjs`, `sniff-udhr64.mjs`, `sniff-zeroshot.mjs`, `variants.test.mjs`, `wikidata-pilot.mjs`, `wiktionary-pilot.mjs`, `wiktionary-section.mjs`

**24: need `proxy-runner.mjs` or `postprocess.mjs`, left out.**

- `native/organs/`: `blindspot.js`, `code-build.js`, `composed-fixer.js`, `salzter.js`
- `native/the-fold/`: `code-hunt.js`, `code-loop.js`, `code-loop.test.mjs`, `form-witness.test.mjs`, `healing-loop.js`, `sandboxed-agent.js`, `step-fold.test.mjs`, `void-rec.test.mjs`
- `native/the-fold/surface/`: `bench-demo.mjs`, `bench-run.mjs`, `expertise-surface.mjs`, `holodeck.mjs`, `notebook-audit.mjs`, `notebook-door.mjs`, `notebook-learn.mjs`, `notebook-plan.mjs`, `notebook-run.mjs`, `notebook-surface.mjs`, `notebook-swarm.mjs`, `notebook-views.mjs`

**9: need a file held or left out above (personal data, retention, apprentice, cast).**

- `native/adapters/text/`: `ledger-opinion.test.mjs`, `reading-referents.test.mjs`
- `native/conductor/`: `conductor.js`, `server.mjs`
- `native/organs/`: `cast-identity.test.mjs`
- `native/tests/`: `conductor.test.js`, `follow-through.test.js`, `heimdall-expected-wait.test.js`, `repo-look.test.js`

**32: experiment and builder code: the file was never on khora main, is dead-only, or only the import was left unrepointed.**

- `native/eval/`: `frankenstein.mjs`
- `native/eval/identity/`: `corpus-kinds.mjs`
- `native/eval/law/`: `identity-fold-compare.mjs`, `identity-fold.mjs`
- `native/eval/pockets/loaders/`: `_cd_ethos.mjs`
- `native/eval/the-fold/scene/`: `all-summaries.mjs`, `bitemporal.mjs`, `chapter-summary.mjs`, `essay.mjs`, `falsify-foundation.mjs`, `falsify-summary.mjs`, `hierarch.mjs`, `legal-moves.mjs`, `licensed-read.mjs`, `prosify-gfp.mjs`, `read-corpus-batch.mjs`, `read-corpus-languages.mjs`, `read-foundation.mjs`, `read-with-priors.mjs`, `read.shot.mjs`, `sensefield.mjs`, `structure-content.mjs`, `terrains2.mjs`, `thinking.mjs`, `topic-loop.mjs`
- `native/eval/weft/`: `treebank-seed.mjs`
- `native/organs/`: `claim-relevance.js`
- `native/scripts/`: `build-ablation-grain-prior.mjs`, `build-frame-prior.mjs`
- `native/the-fold/`: `material-doorway.js`, `material-doorway.test.mjs`
- `native/the-fold/surface/`: `block-extract.mjs`

**3: prior builders and the ladder instrument, import left as it was.**

- `derived-priors/concern-priors/`: `concern-field.mjs`
- `derived-priors/genre-priors/`: `genre-prior.mjs`
- `scripts/`: `mechanical-ladder.mjs`
