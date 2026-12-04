# The grammatical hypercube

**DRAFT. Known problems are not fixed: see "Known problems" at the end, and the open points after it.**

*Written 2026-11-30, against Zenodotus `b4053e8`. Standing document: amendments append. The owner's rulings govern the names, the recurrence of the 27 at every level, and what low and high mean. The rest is marked: the writer's reading, the writer's design, or a measured result.*

## The owner's words

2026-11-30, verbatim:

> "the grammar cube thing, we have to call a hypercube because it has dimenions/layers. and the 27 are the core phaseposts, and we can refer to the positions as the grammatical hypercube positions, the layers being holonic levels of meaning. low = possiblity, high = probability. get that codified"

It restates two rulings of 2026-11-24. *Port note, 2026-11-30: the draft quoted those rulings, and a note-taker's wording recorded with them, from private session notes. The quotations were removed before publication. The draft's own statements of them are laws 1, 4 and 6 and the vocabulary table below.*

## Vocabulary

| term | meaning | in code |
|---|---|---|
| **grammatical hypercube** | the 27 core phaseposts, recurring at every holonic level of meaning | `native/kernel/hypercube.js` |
| **core phasepost** | one of the 27: an operator × a grain, such as `CON·Figure`. Mode, domain, terrain and stance are derived from that pair | `cube.js::algebraAddresses`; `hypercube.js::PHASEPOSTS` |
| **holonic level of meaning** (a layer) | where a holon sits: a whole made of parts that is itself a part. Ordered part to whole | the `levels` a caller declares |
| **grammatical hypercube position** | one core phasepost at one holonic level (confirmed by the owner, below) | `position()`, key `op·grain@level` |
| **possibility, from below** (low) | what the holons below witness: an instance with its address. It is there or there is silence; it is not ranked | `possibility()` |
| **probability, from above** (high) | a share inside one holon above: k of n, both reported | `probability()` |

## What a position is, confirmed by the owner

- **A grammatical hypercube position is one core phasepost at one holonic level.** So there are 27 positions at each level, and the same phasepost at two levels is two positions. The wording is the writer's: the owner's quoted words give the name and do not say this sentence. Asked about it on 2026-11-30, the owner confirmed it ("Yes to all").

## The writer's reading, not the owner's words

- No number of dimensions is ruled. Counting domain, mode, grain and level as four would be a further reading.
- Older files say "27 positions" for the 27 themselves (`THE-CUBE-AND-THE-CODECS.md`, `cube-by-layer-v1.json`). Here those are the **core phaseposts**. Their word **station**, (phasepost, level), is the older name for a position.

## The laws

| | law | from |
|---|---|---|
| 1 | The 27 recur at every holonic level. | owner, 2026-11-24 |
| 2 | Positions are never pooled flat: different levels are never merged into one 27-way partition. The same phasepost at two levels is an analogue, not one class. | recorded application of 1 |
| 3 | A grain is not a level. Ground, Figure and Pattern sit within one level. | `kernel/respects.js` |
| 4 | A level is a holon's position, never a hand-set label or a count line. | owner, 2026-11-24 |
| 5 | Possibility looks down and probability looks up. They are two questions, not two ends of one count. | owner's words; the directions as recorded |
| 6 | No hand-set count line: none between possible and probable, none between either and nothing. | owner, 2026-11-24; the repository's rule |
| 7 | Silence is not impossibility. No witness below, or none of n above, is a typed gap. A refusal, if one is wanted, must come from a real instrument. | recorded application |

## How it maps onto the code

- **`kernel/cube.js`** holds the 27, with no level. Unchanged. The code names stay: `cube.js`, `cellOf`, `cell`, the ids `OP·Grain`, `THE-27-CELLS.md`. In code, a cell is a core phasepost.
- **`kernel/respects.js`** already addresses op × grain × level: `cellKey` writes `op·grain@level`, the caller declares levels part to whole, and entailment holds within a level only. A position's key is that key. It says nothing about possibility or probability.
- **`kernel/hypercube.js`** is new. It derives the 27 from `cube.js` and takes the key, and the refusals for an unknown cell or level, from `respects.js`. Tests: `node --test native/kernel/hypercube.test.mjs`. Nothing calls it yet, and `npm test` does not include it.
- **Records with a cell and no level** (task log entries, `EOTRich`, the `universal-grammar.js` placements, pharos entries) are not yet positions. Their level is a gap and is not to be guessed. `kernel/commitments.js` keeps `about` only when a level is given, and drops it without saying so.

What `makeHypercube({ levels })` does. These are the writer's design choices under the laws.

| call | answer |
|---|---|
| `position({ phasepost, level })` or `({ op, grain, level })` | the position, or a typed refusal |
| `positionsAt(level)` | the 27 positions of that level |
| `possibility(position, instances)` | the offered instances that sit at a level below, each with its address. The others are set aside with a reason. None below: a gap, `unwitnessed`, or `nothing_below` at the lowest level. There is no "no" |
| `probability(position, { level, address, members })` | the holon must be above. Over its members at the position's own level: k, n and k/n. Members at other levels are listed, never counted. A member with a level and address but no phasepost counts in n and is listed. k = 0: a gap with k and n, and no share. A member that cannot be counted refuses the share |

The kernel does not judge whether an offered instance bears on the position (a sameness judgment needs a null), whether a member really lies inside its holon, whether two listings are one occurrence, or whether the declared order of levels is the holarchy's.

## Where older text or code differs

The owner's rulings govern the three matters named at the top. For what the code does today, the code and its tests govern. Nothing below was changed; each row is open. Paths are under `native/` unless they start with `derived-priors/`.

| where | what it says or does | how to read it |
|---|---|---|
| `docs/THE-27-CELLS.md` §1; header of `the-fold/standing-cube.js`; lede in `docs/render-periodic-table.mjs` | there is no third free axis | true inside one level: 27, not 9×9×9. The holonic level is a further coordinate |
| prose that calls the whole structure "the cube" | cube | the grammatical hypercube. Code names stay |
| `derived-priors/phasepost-priors/vocabulary-v1.json`, `station_law` | a level fixes the grain, so one level uses only the nine operators at that grain | against law 1, and against the same file's definition of `station` ("Every level carries all 27"). The file is frozen; a version 2 is not written |
| `docs/LEVELS.md` rule 1; `docs/REALITY-LEVELS-SPEC.md` §1 | say floor or stratum, never bare "level"; the second counts grain among the level axes | a further ladder, always written "holonic level". Grain is not a level |
| `organs/void-holarchy.js` | one grain per level; `defineLevelVoid` types all nine operators at Figure | differs from law 1. `INGEST-CUBE.md` cites this file for every level having its own Ground, Figure and Pattern, which the code does not do |
| comment in `kernel/cube.js`; `kernel/universal-grammar.js` | the grains are clause positions; word classes, relations and features share one 27-way table | one declared table with a clause reading of grain. The level of each placement is not recorded; positions at other levels are not derived |
| `kernel/level-profile.js` | "holon" names a Pattern-dominant grain mix | not a holonic level |
| `kernel/hyperlexicon-abstraction.js` | `cell:CON·Pattern@world` | there `@` tags a universe, not a level |
| `adapters/text/same-for-text.js` | one level is named `ground` | the name collides with the grain Ground |
| `adapters/text/unit-karaka.mjs` | a paragraph's phasepost is its sentences' most frequent one | carries a lower level's value upward; not a position of the higher holon |
| ~~`adapters/text/phasepost-sniffer.mjs`~~ | removed 2026-12-04: nothing imported it; its case-to-kāraka copy duplicated karaka-total.mjs, which now holds one learned role table | — |
| `derived-priors/phasepost-priors/engine/engine.mjs` | level names typed in; an unplaced relation falls to `CON·Figure` or `SYN·Figure` | hand-set levels and a guessed cell, against law 4 and against "a typed gap beats a guess" |
| `organs/creativity-table.js` | another "27 positions", on other axes | not grammatical hypercube positions |
| `the-fold/spiral-contract.js`, `the-fold/paradigm.js`, `organs/essay-shape-register.js` | low and high as two gates; two bars, one of them a majority; a fixed tag per cell | other uses of the words, not the hypercube's low and high |
| `READING-SPEC.md` S9 | the same law of low and high, credited to Koestler | agrees in direction. The credit is disputed: `organs/archon-dossiers.js` marks it `invented-attribution` (not found in the sources read; the book is not on disk). The owner has pasted it as Wilber's tenet 6; that source was not opened here |

Older text that already agrees: `INGEST-CUBE.md` ("the same cell recurs at every level"), `derived-priors/phasepost-priors/THE-CUBE-AND-THE-CODECS.md` ("Every level carries all 27 phaseposts"), `READING-SPEC.md` S9.

## Status: declared and measured

**Declared:** 27 = 9 × 3; the 27 recur at every holonic level; low is possibility and high is probability.

**Not measured:** no result found for this page shows all 27 recurring at two or more holonic levels of meaning, and none tests the recorded definition of low and high (witnessed below, share above) head-on. The tests of `hypercube.js` check that the code keeps the laws. They are not evidence that the laws are true.

Results that bear on it. The result files named without `derived-priors/` are in the owner's local workspace or a local khora clone, not in this repository.

| test and split | result | file |
|---|---|---|
| Holon order. Preregistered, one run, held-out half, 135 UD languages; level = height of a dependency subtree | effective (relation, side) positions: median 14.0 at height 1, 20.4 at 3, 20.9 at 6; all five tests supported and the shuffled-height control passed none; 0 stable kinds within any height 1 to 8. This is about a repertoire per level inside one sentence. It does not test 27 or any axis | `holon-order/RESULTS-HO-1.md` |
| Falsification run 1. Preregistered, one run; two language-model raters' labels joined to UD; 4,393 consensus sentences, 25 languages, Ancient Greek excluded | of the 18 Ground and Figure cells: 10 killed, 1 weakened, 1 survived (`SYN·Ground`, on a weak search), 6 untestable. The clause cell derived from the kernel table against the labels: macro kappa −0.003; agreement 5.0%, against 28.0% for always naming the commonest label | `falsification/RESULTS.md` |
| Run 2. Reused sentences, each rater's own labels | of the nine Ground cells: 7 killed, 1 weakened, 1 untestable | `falsification/RESULTS-2.md` |
| Run 4. Preregistered, one run, reused sentences, three label sets | "the holon above sets the probabilities, more than grammar does": killed in all three (consensus, document minus grammar −0.057, interval −0.096 to −0.016). "the holons below mostly forbid rather than select": killed in all three (consensus, share of depletions 0.514, p 0.76). Both test one reading of low and high, not the recorded definition, and the file says only that reading failed. A genericity lead for Pattern survived (consensus AUC 0.658, null 97.5th percentile 0.525) | `falsification/RESULTS-4.md` |
| Translations under the kernel's cells. Preregistered, one run, UD PUD, 21 languages × 1,000 aligned sentences | not supported: retrieval AUC 0.764 against a shuffled-table null mean of 0.776 (p 0.75); raw categories 0.905 | `identity/novels/cross-language-cell-profile/RESULTS-CROSS-LANGUAGE-CELL-PROFILE.md` |
| Grain from clause rank against grain from features. Preregistered, one run, CorefUD 1.3 dev, 503,256 instances | not supported: macro kappa −0.0135 (−0.0184 to −0.0085) | `identity/novels/grain-by-clause-rank/RESULTS-GRAIN-BY-CLAUSE-RANK.md` |
| What the reading logs hold. Exploratory count, 388,142 reading entries, 2026-11-19 to 11-25 | 13 of the 27 cells written; Figure 80.2%, Pattern 19.7%, Ground 0.11%; no whole holds more than 6. This records what the code wrote; it tests nothing | `act-count/ACT-COUNT.md` |
| Layer inventory, 2026-11-29. A status count, not a test | 6 layers × 27 = 162 places, 12 marked attested and 150 not | `derived-priors/phasepost-priors/remaining-phaseposts-v1.json` |

Coverage counts that pool all levels into one 27 (the declared-map footprint over treebanks, codec ownership) say nothing about positions at a level.

## Open

1. Which holonic levels of meaning exist is not ruled. The repository holds several lists: `organs/void-holarchy.js` (whole to sub-sub-part), `adapters/text/grammar.js` (name to document), `INGEST-CUBE.md` (clause to the reader's priors), `derived-priors/phasepost-priors/unit-levels-v1.json` (46 levels in 9 trees).
2. What makes an instance below a witness for a position above (which phasepost, which sameness, which null) is not ruled. The kernel takes the caller's offer.
3. A declared list of levels is one chain. How the levels of several trees relate, and whether the trees of a medium without language are levels of meaning, are open.
4. Whether all 27 recur at every level is untested. A per-level test is not built; it needs positions at more than one level, typed independently of the table under test.
5. Order of task (`THE-27-CELLS.md` §3) and the height of the moral helix (`THE-MORAL-HELIX.md`) are other vertical axes. Their relation to the holonic level is not stated; they are not to be equated with it.
6. How a record that carries only a cell is to receive its level is not designed.

## Amendment 2026-11-30: standing and known problems

Standing: **draft**. Two reviewers found the following. None is fixed. The text is carried from the commit that introduced it.

1. `possibility()` returns any lower-level instance as a witness for any of the 27 positions and names no holon (confirmed by re-running the reviewer's probe).
2. `probability()` counts members with no phasepost as non-matches, reports a lower bound as the share, and counts a repeated member more than once (confirmed the same way).
3. `READING-SPEC.md` S9 treats absence below as a wall, against law 7; the table above says only that the two agree in direction.
4. Laws 1 and 2 speak of levels where the 2026-11-24 ruling speaks of holons.
5. Some session-note wording is attributed to the owner. (The quoted session-note passages were removed in this port; the rest of the attributions have not been rechecked.)
6. Reviewers report unfavourable results missing from the status table (not yet checked against the result files).
7. The tests still pass with a verdict field added to a result.

Open for the owner: what makes an instance below a witness for a position above; whether this belongs in Zenodotus or khora.

Checks when the draft was written, on Zenodotus `0454253` (written against `b4053e8`): Chorus tier 1 passed, 14 of 14 new tests; duplicate headers S17 and S96 in `READING-SPEC.md` pre-existed. No repository gate was run (`CLAUDE.md` declares it a typed gap).

Where some cited result files now are, in this repository: `native/eval/holon-order/RESULTS-HO-1.md`, `native/eval/act-count/ACT-COUNT.md`, and `native/eval/falsification/RESULTS.md`, which holds runs 1 to 6 (the files cited as `RESULTS-2.md` and `RESULTS-4.md` are parts of it). The two `identity/novels/` files are not in this repository.

## Amendment 2026-11-30: the owner's further statement (recorded, not yet integrated)

This section is separate from the draft above. The draft's text has not been rewritten to match it.

The owner, 2026-11-30, relayed after the draft was written, verbatim (typing as sent):

> "the holograph for natural language is the folded belief graph at a cursor generated by the EOT grammatical hypergraph readings. the grammatical hypergrapgh is a set of readings at different levels of meaning AND validity, each one a measurement, an assertion, not a final result"

### Open points this raises

- **"Hypergraph" and "hypercube".** The statement says "grammatical hypergraph"; the draft codifies "grammatical hypercube". Whether the two name one thing, two things (for example a set of readings and the space of positions), or whether one replaces the other is not decided. This file does not treat "hypergraph" as a new name for "hypercube".
- **Validity.** The statement speaks of levels of meaning and of validity. The draft defines holonic levels of meaning only.

