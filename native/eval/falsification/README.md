# Falsification of the cube's cells

Six pre-registered runs, 2026-11-23 and 24. `PREREG.md` holds the pre-registrations and amendments, `RESULTS.md` the results. Every number is agreement with a language-model rater, never accuracy against truth.

| run | what was tested | headline, as recorded |
|---|---|---|
| 1 | the 18 Ground and Figure cells; 4,393 consensus sentences, 25 languages | 10 killed, 1 weakened, 1 survived on a weak search, 6 untestable |
| 2 | the nine Ground cells on each rater's own labels, same sentences as run 1 | 7 killed, 1 weakened, 1 untestable |
| 3 | an independent tagger against gold, 1,200 sentences; word shuffling | same clause cell in 94.8%; features only partly order-blind |
| 4 | four consequences of a later theory, reused sentences | pooling, document share and exclusion killed; genericity survived |
| 5 | where negation sits, reused sentences | lifts two Differentiate cells and does not separate them |
| 6 | negation by language, then definiteness, reused sentences | negation holds by language; neither definiteness placement supported |

Order of work (commit ids of the source repository, which has no remote): pre-registration `7440c30`, `1ca418a`, `9ba7937`, `d663cd4`, `ced42e2`, `40c9e47`; freeze `277d903`, `a9b8805`, `d31438f`, `ace2861`, `a1118f7`, `0dd0321`; head `efbb5fe`.

## Rerunning

Not possible from this repository alone: the joined data are derived from corpus text and are not published. `01_join.mjs` and `p3_build.mjs` build them from the study run under `~/Documents/2.0_run/` and the UD treebanks (`UD_TREEBANKS`). Set `KHORA` to a khora checkout at `94b4e89`, whose `cube.js` and `universal-grammar.js` the freeze hashed.

## Archive

The local branch `archive/research-2026-11-30` holds the stored results and tables, blind-placement answers, the freeze files with hashes, the input hashes, `HISTORY.txt`, the theory and handoff notes, and `PORT-NOTES.md`. For publication, personal paths became variables and references to private notes were removed (two figures cited in an amendment among them), so some files differ from the frozen hashes; `PORT-NOTES.md` lists both hashes. No verdict or criterion changed.
