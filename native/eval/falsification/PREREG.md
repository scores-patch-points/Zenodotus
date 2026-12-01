# Pre-registrations and amendments, runs 1 to 6

Thirteen files of the source joined in order, each unchanged below its `part` line. Amendments marked there as made after seeing data stay marked so.

---

<!-- part: PREREG.md -->

# PREREG — a falsification attempt on the 18 non-Pattern cells

Written 2026-11-23 (workspace `falsification/`, its own git repo, never pushed). Frozen by the commit that adds this file; its sha256 and UTC time are in `PREREG.md.sha256` and `PREREG.md.time`. **This file is not edited after any label is analysed.** A change is an entry in `AMENDMENTS.md` with its reason and the date, written before the run it touches when possible, and flagged `AFTER SEEING DATA` when not.

The author of the analysis is Claude (Sonnet 5.5) working for the user, who wrote the hypotheses. The goal is to make each placement able to fail, and to report a dead cell as a result.

---

## 0. What I had already seen before writing this (declared, so nothing is hidden)

| seen | what | could it bias a rule below |
|---|---|---|
| format only | the first 2 records of `classified.jsonl`, the first 8 of `raw_clauses.jsonl`, the set of operator codes (`ALT CON INS NUL REC SEG SIG SUP SYN`) and q3 codes (`CONDITION ENTITY PATTERN`) | no outcome counted |
| text only | exact-text join rate of the 30,814 raw clauses against `# text =` lines of the 291 local UD clones, per language (no label read). 21,562 of 30,814 join (70.0%); at least 28 of the first 45 languages listed join at 100%; en, ar, ja, ko, ru, cs, fr, es, pt, nl, sv, la, vi, ro, sk join at 0%; tr at 1% | yes: it decides which languages can be tested. The language lists in sections 4 and 5 are fixed by rule, not by looking at what works |
| aggregate | the whole of `consolidated_analysis.txt` (the study's own z-scores, kappas and top-5 cell shares: Corpus A top consensus cells CON-Binding-Link 27.1%, INS-Making-Entity 16.9%, SUP-Binding-Lens 16.0%) | yes, I know Figure dominates. No rule below depends on a share I saw |
| repo files | `cube.js`, `universal-grammar.js`, the 110-row `SHEET` in `identity/novels/grain-by-clause-rank/sheet-vs-kernel.mjs`, `THE-27-CELLS.md` section 1, `THE-MODULE-CENSUS.md:24`, `THE-MORAL-HELIX.md:23,654`, `REALITY-LEVELS-SPEC.md:355-368`, `grain-typing.js` header | no |
| earlier results | `grain-by-clause-rank` (NOT SUPPORTED, macro kappa -0.0135, CorefUD dev), `cross-language-cell-profile` (NOT SUPPORTED), `sheet-edits-on-pud` (NOT SUPPORTED), `ablation-sniffer` (bare-unit sniffer SUPPORTED as a weak proposer), per a private session note [note reference removed from the published copy] and the RESULTS file of the first | yes: my prior is that most of H1/H5/H7 fail. Recorded in section 12 |

Not seen: any outcome of any test below.

## 1. Findings that change the question (stated before the run; all are checkable by anyone)

1. **There is no clause-level feature detector in the repo.** `CELL_OF_GRAMMAR` / `addressOfFeature` map one (dimension, value) to one cell. Consumers (`eot-rich.js`, `greek-seam.js`) place tokens, not clauses; nothing aggregates a clause's features into one clause cell. The "repo's feature-based detector" of the brief therefore does not exist as a clause function. I define one, **T** (section 2.3), from the table alone, and test T. If the user has another detector in mind, tests 1 to 4 must be re-run with it.
2. **The 95.7% figure (H4) is not what the hypothesis says it is.** The repo's own text (`THE-MODULE-CENSUS.md:24`, `CALLIMACHUS-SHAPE.md:163`) says 95.7% of **naive content-based** cell assignments survived word shuffling. That shows the naive classifier was order-blind (a bag-of-words classifier is by construction). It is not a measurement of cells tracking moves. The run that produced it (2,527 paragraphs) was not found on disk (grep of `workspace`, `~/Documents/eoreader7`, `~/eoreader7`): **UNCHECKED, cannot be reproduced.** The H4 test below is therefore a new test, not a replication.
3. **H1 and H4 are in tension by the repo's own criterion.** If surviving word shuffling marks a detector as reading content, then a detector built from morphological features (order-free bags) also survives shuffling and by that criterion reads content. Test 1's third control is therefore reported per feature family (section 3).
4. **The labels are two language models' readings, not gold.** `classified.jsonl` holds, per clause, the answers of two raters (`claude`, `gpt4`) to three plain questions (q1 separating/connecting/producing, q2 existence/organization/meaning, q3 condition/entity/pattern); `consensus` is where both agree. The user's standing rule [note reference removed from the published copy] is that no cell test is scored against a gold labelling, because a cell is the move a perceiver makes. **So every number below is agreement with a named giver (claude, gpt4, or their consensus), never accuracy against truth.** Whether a cell is real is not settled by agreement with a giver; section 11 (the critic) rests on this.
5. **The unit labelled is a UD sentence, not a clause** (every joined clause equals a full `# text` line). H5 (clause rank) cannot be tested at clause grain on this label set.

## 2. Data, labels, features (frozen definitions)

### 2.1 Labels
- Source: `~/Documents/2.0_run/eo-lexical-analysis-2.0-main/run_2026-03-15_122636/{raw_clauses,classified}.jsonl` (Corpus A of the study: 30,814 raw clauses, 64 languages; 19,764 classified in 41; study-reported consensus 7,808). Read in place, never modified; the sha256 of each input file is recorded in `INPUTS.sha256` (committed with this file); the data is not copied into git.
- Operator: the study's code mapped ALT→DEF, SUP→EVA, the rest identical (cube.js names). Any other code is a typed gap logged in the run output, not guessed.
- Grain: q3 ENTITY→Figure, CONDITION→Ground, PATTERN→Pattern. This is checked against the file's own `resolution` field (Binding↔Figure, Tending↔Ground, Tracing↔Pattern per `STANCE_BY_MODE`); a disagreement is a deviation.
- Cell = operator·grain (27 cells). **C** = consensus label (both raters' operator and grain agree; recomputed from the two raters, not read from `consensus`; if that count differs from the file's `consensus` or from 7,808 the difference is reported). Rater-level labels **R_claude**, **R_gpt4** are the sensitivity sets.
- The 18 cells = the 27 minus the nine Pattern cells.

### 2.2 Join to gold UD
- Index every `# text = ` line of every `ud-treebanks/UD_*/*.conllu`. A clause joins if its text equals exactly one sentence text (byte equality after no normalisation). If the same text occurs in several treebanks of the same language, take the lexicographically first treebank and count the multiplicity; if in treebanks of different languages, drop and count. Annotation quality (gold, converted, parsed) is **not audited** per treebank; the licence column of `INVENTORY.tsv` is carried so no non-commercial treebank is vendored into anything published. No text of a non-commercial treebank is written into a deliverable beyond sentence ids.
- Excluded from every test of the table: `grc` (Ancient Greek PROIEL and Perseus are where the table was measured). `grc` is reported on its own line as the fit set and never pooled with held-out results.
- A language enters a per-language result only with at least 100 joined clauses in the label set used.

### 2.3 Features from the gold UD tokens
All from CoNLL-U columns UPOS, FEATS, DEPREL, HEAD. No pattern is ever applied to a surface string.
- **P (predicate bundle)**: the root token (deprel root); if it is not VERB/AUX and has `cop` or `aux` dependents, the root plus those dependents.
- **G (grammatical signals)**: the set of `Dim=Val` strings on P for Dim in {Mood, Voice, Tense, Aspect, VerbForm, Person, Number, Polarity, Evident, Reflex}, plus `Case=Val` for each direct dependent of the root with deprel nsubj, obj, iobj or obl. This is H1's list (case, person, number, mood, voice, tense, aspect, verb form) plus the three the universal table adds.
- **R**: the presence set of base deprels (before `:`) in the sentence. **U**: the presence set of UPOS. **L**: the presence set of lemmas (training df >= 20). **O (order)**: root position tercile, and whether the sentence-final token is PUNCT; the only family a word shuffle can change.
- **T, the table-derived clause cell**: map every item of G that has an address in `addressOfFeature` to its cell; the clause's T is the cell holding the plurality of mapped items; ties broken by the fixed order Mood, Voice, Tense, Aspect, VerbForm, Person, Number, Polarity, Evident, Reflex, Case; T is `none` when G maps nothing. Sensitivity T2: P's own items only (no Case); T3: also the deprel cells of the root's dependents via `addressOfRelation`. The verdicts rest on T.

### 2.4 Splits, folds, seeds, floors (not tuned after seeing results)
- **S1 (primary)**: 5 folds by document. Document key = (treebank, `# newdoc id`) when the sentence follows one; otherwise (treebank, file, sentence index // 100). Fold = first 8 hex digits of sha256(key) mod 5. Fit on four folds, score on the fifth, pool the five held-out scores. Only held-out numbers are reported.
- **S2 (harder)**: leave one language out: fit on every other language, score on it.
- **Author**: UD does not record authors for these corpora. A split by author is **UNTESTABLE**; S2 (the treebank, which here is the language) is the nearest proxy and is called that, never "by author". Data needed: an author id per sentence (available for some literary treebanks only).
- Seed 20261124. Bootstrap 1,000 resamples of documents within held-out. Permutation null: 500 full-pipeline repetitions (labels or feature bundles permuted **within language**, then fit and score again).
- Floors: a value or cell needs at least 50 held-out positives to receive a verdict; fewer is **UNTESTABLE** with the n stated and the n needed for 80% power at the observed baseline. A feature enters a model only with training df >= 20 (families G, R, U, L).
- Smoothing: Laplace alpha = 1 everywhere. EM: k = 18, 20 seeded restarts, at most 200 iterations, tolerance 1e-6, best by training likelihood.

## 3. Verdict vocabulary (applied the same way everywhere)

- **SURVIVED**: the held-out effect beats the 97.5th percentile of every applicable null AND the lower end of its 95% bootstrap interval is above the baseline AND it holds in S2 AND the rater-level sensitivity sets do not reverse it.
- **WEAKENED**: it beats the null on S1 only, or beats the label-permutation null but not the feature-permutation null (the language confound), or holds for the consensus labels but not for one rater.
- **KILLED**: the effect's interval includes the baseline or lies below it, with the power floor met.
- **UNTESTABLE**: below the floor, no probe in the data, or the needed tool or data absent. Never replaced by a weaker test under the same name.
- Controls: **N1** permute cell labels across clauses within language; **N2** permute the feature bundles across clauses within language; **N3** shuffle token order within clauses and recompute the order-dependent family O. For order-free families (G, R, U, L) N3 is a no-op by construction, so it is **N/A, not a pass and not a fail**; the honest N3 for them is to re-tag shuffled text, which needs a tagger (see test 3a) and is **UNRUN**. A signal counts only if it beats N1 and N2 (and N3 where applicable).

---

## 4. Hypotheses: prediction, test, metric, baseline, kill criterion

Unless stated, the label set is C joined to UD (**C-join**), languages except `grc`, S1 and S2.

**H1. Obligatory grammatical signals mark which cell a clause move occupies.**
- Prediction: G carries information about the cell label beyond the language and beyond chance.
- Test: for each of the 18 cells, a naive-Bayes log-odds score from G, fitted on training folds; **within-language AUC** (cell vs not-cell) on held-out, macro-averaged over languages with at least 5 positives and 5 negatives; 95% CI by document bootstrap. Also the pooled held-out log-loss of a model with G + language against language alone.
- Baseline: AUC 0.5; the language-only log-loss; N1 and N2 nulls; the same score from U+R (syntax without morphology) and from L (lexical) for comparison.
- Kills it: for a cell, the AUC interval includes 0.5 or does not beat N1/N2. For H1 as a whole: fewer than half of the testable cells survive, or G adds no held-out log-loss gain over language alone.

**H2. `CELL_OF_GRAMMAR` is correct for the 13 filled Ground/Figure cells.**
- Prediction: for each table value v (31 measured values) present at least 50 times held-out, the table's cell c(v) is over-represented among labels of clauses carrying v.
- Test: lift L(v) = log2( P(label = c(v) | v in G) / P(label = c(v)) ) on held-out, within language then averaged; rank of c(v) among the 27 cells by lift; permutation p under N1 and N2; per-cell combination (Stouffer) over its values; Benjamini-Hochberg across the 13 cells.
- Baseline: lift 0; the null distribution of the rank of a random cell (uniform over 27).
- Kills it: per cell, lift interval includes 0 or the rank of c(v) is no better than the permutation distribution. Reported separately for measured vs declared entries (the 13 cells counted by the brief are the measured ones: Ground CON EVA NUL REC SEG SIG; Figure CON EVA INS REC SEG SIG SYN).
- Contamination: `grc` excluded; the table was fitted there.

**H3. Five cells (NUL·Figure, INS·Ground, SYN·Ground, DEF·Ground, DEF·Figure) have no grammaticalized signal: they are made by unmarked means, or are not real clause-level moves.**
- First, as a fact about the repo, not a test: `universal-grammar.js` already **declares** placements into DEF·Ground (Polarity), DEF·Figure (UPOS NUM, NumType, NumValue), SYN·Ground (relations advcl and root). Only NUL·Figure and INS·Ground are empty in it. H3 as worded holds for the measured table only.
- Test: test 7 (the marker search with a positive control).
- Kills it: a family-wise significant marker for the cell that survives S2 and is not a proxy for language; or reliability of the cell (inter-rater kappa) at or below chance, which kills "real clause-level move".

**H4. Cells classify moves, never content.**
- Prediction: lexical content (L) does not predict the cell label beyond what grammar and syntax (G, R, U) predict.
- Test: within-language macro AUC for 27 cells (and the 18) from L alone, from G+R+U, and from both; same nulls.
- Baseline: the G+R+U model; the null.
- Kills it: L alone beats N1/N2 and its AUC is at least that of G+R+U for at least half of the cells. The strong word "never" is killed by any cell where L adds a held-out gain over G+R+U with the interval above 0.
- Not testable here: the 95.7% shuffle statistic (source run not found; and see 1.2).

**H5. Grain follows clause rank (main = Figure, subordinate = Ground).**
- Already tested and recorded (CHECKED, I opened the results): grain-by-clause-rank on CorefUD dev, macro kappa -0.0135 (95% -0.0184 to -0.0085), stratified null mean +0.0082; NOT SUPPORTED. Reused as evidence, not re-run.
- New, at the unit this label set has (the sentence): the within-language log-odds ratio of label grain = Ground between sentences with and without a subordinate clausal dependent (`advcl`, `acl`) on any token; Cochran-Mantel-Haenszel across languages, bootstrap CI over documents; N1.
- Kills it: ratio interval includes 1 or lies below 1 (H5 predicts above 1). This is **not** a clause-rank test; it is the nearest the label set allows. A true test needs clause-level labels: **UNTESTABLE at clause grain**; data needed: per-clause cell labels from a rater, on at least 2,000 sentences that each have a main and a subordinate clause.

**H6. The 18 are not just the nine operators restated: grain adds information the operator does not carry.**
- Test: (i) label-level: normalised mutual information NMI(operator; grain) in C, bootstrap CI (descriptive, no verdict); (ii) feature-level: test 5, the held-out gain of the 18 over the 9.
- Kills it: the 18 do not beat the 9 in held-out feature likelihood (paired bootstrap interval includes 0 or is negative).

**H7. The 110-concept map is mostly right (36 repo, 74 proposed).**
- "Mostly right" is fixed as: more than half of the testable rows are right, with the lower end of the 95% Wilson interval above 0.5.
- Per row, two independent checks, neither is our own assignment: (a) rows with a UD probe and at least 50 occurrences in the joined data: is the sheet's cell the top-ranked or a top-3 cell by lift (test 2's statistic), against the permutation distribution; (b) the blind placement of test 10. Previously recorded and CHECKED: sheet-vs-kernel (33 of 36 "repo today" rows consistent with the kernel's own tables, which are not independent), sheet-edits-on-pud (NOT SUPPORTED).
- Kills it: Wilson upper end below 0.5 over the testable rows, or the blind placers agree with the sheet on at most chance more often than for the 36 repo rows' positive control.
- The sheet text itself: the transcribed 110 rows in the repo script are **CHECKED**; the pasted/Google "Grammar to cube" sheet is **UNCHECKED** (not opened). The counts 36 and 74 are recomputed from the transcription.

---

## 5. The ten tests

**Test 1. Shuffle and permutation controls.** Implemented inside tests 2 to 5 as N1, N2, N3 (section 3). Reported as one table: each signal against each null, with the 97.5th percentile and the observed value.

**Test 2. Held-out split.** S1 by document, S2 by language (author proxy). Only held-out numbers are reported. H1, H2, H4 use it.

**Test 3. Independent labeler.**
- **3a (as briefed: a tagger)**: **UNRUN.** Stanza and UDPipe are not installed; installing and fetching models is a download I did not make without the user's word. Needed: `pip install stanza` and models for the test languages (about 0.5 GB each), then re-tag the sampled sentences, derive T from the tagger's features, and compare to T from gold.
- **3b (what I run instead, named differently)**: gold UD annotation as the independent annotator. For C-join, compare T (from gold features through the table) with each rater and with C. **Per-cell Cohen's kappa** (cell vs not-cell, binary), macro-kappa over the 18 cells and over the 13 measured cells, bootstrap CI over documents, against N1. Overall accuracy is reported only beside the always-Figure baseline and never as a verdict.
- **3c (the reliability ceiling)**: per-cell kappa between the two raters (claude vs gpt4) on the classified clauses. A cell the two raters cannot agree on bounds what any labeler can show.
- Kills a cell in 3b: kappa interval includes 0 with the floor met.

**Test 4. Cross-language.** 3b and H1's AUC per language. Focus set, fixed by rule: every language in {zh Mandarin, tr Turkish, ru Russian, sa Sanskrit, yo Yoruba, sw Swahili} with at least 100 joined clauses, plus {fi, hu, eu, ta, hi, he, id, wo} chosen for typology (agglutinative, ergative, Dravidian, Indo-Aryan, Semitic, analytic, Niger-Congo) when joined at 100 or more. Languages that cannot be tested are named with their join count. For Mandarin and any language with almost empty FEATS, the same test is run with G replaced by U+R+(particle UPOS), and with O, so the output says which channel (particles, relations, word order) carries any signal.
- Kills "a cell that works only in one language is a fact about that language": a cell's effect is reported per language; a cell that survives in fewer than three languages is flagged as language-specific (a count, not a threshold on the effect).

**Test 5. Rival ontologies.** Held-out likelihood of the feature vector x (binary presence over G, R, U vocabulary, training df >= 20) under a k-class Bernoulli mixture whose classes come from: (k1) one class; (a) the 9 operators; (b) the 3 grains (2 when Pattern is dropped); (c) the 27 cells; (c') the 18 cells on the Ground/Figure subset; (d) a random 18-way partition with the 18 cells' class sizes (100 draws); (e) 18 clusters by EM on the same features. Score: mean held-out log P(x) per clause, and its difference to k1, paired bootstrap over documents. For (e) also NMI and adjusted Rand index between the clusters and the cell labels against N1. Marginal likelihood is used because labels add bits with finer partitions; the mixture marginal is comparable across ontologies.
- Stated now: (e) optimises the very criterion it is scored on, so I expect it to win the likelihood comparison; by the user's rule that counts against "the 18 as a distinct layer", and I report that and also what the NMI/ARI says about whether the clusters recover the cells.
- Kills "the 18 are earned": (a) or (e) wins, or (c') does not beat (d)'s 97.5th percentile.

**Test 6. Ablation.** For each of the 18 cells with at least 50 held-out members: merge it into its nearest neighbour (smallest Jensen-Shannon distance between class-conditional Bernoulli profiles on the training fold, among the other 26 cells), refit, score. Loss = held-out log-likelihood lost per member clause, paired bootstrap CI. Null = the loss of merging the cell into 200 random other cells. Verdict rule: **costs nothing** if the loss interval's upper end is at or below the median random-merge loss. Reported also per-clause over the whole set, labelled as dominated by size.

**Test 7. Empty-cell probe.**
- For each of the five cells, positives = clauses labelled that cell by C; negatives = the rest of the same language; repeat with each rater.
- Marker families searched: every `Dim=Val`, every base deprel, every UPOS, every lemma with df >= 10, every PUNCT form, the root's UPOS and deprel set, order features O, sentence length decile. Statistic: language-stratified log-odds ratio (Mantel-Haenszel). **Family-wise** error by max-statistic permutation of labels within language (500). Positive controls: the same search for each of the 13 filled cells, and for the declared cells of `universal-grammar.js`. If the search finds no marker for most of the 13, its silence on the five means little; this is reported before the five.
- Also for **SYN·Ground** (48 of 7,808 per the brief): the expected count if the two raters were independent given their marginals; the inter-rater kappa for the cell (3c); the family-wise marker result; whether the 48 concentrate in one language or register. "An act with no textual trace" = no family-wise marker and kappa interval including 0.
- Counterexamples to H3 are searched as hard as support: the search reports the top ten markers per cell with their adjusted p regardless of sign, and the best marker per cell stays in the table even if it fails.

**Test 8. Entity-typing conflict.**
- The repo's classifier (`legacy-ported/packages/engine/referents/index.js:29-30,62-63`, CHECKED by grep lines only) types Ground-dominant as emanon, Figure-dominant as protogon. The lexical report (CHECKED) calls the protogon "Pattern-dominant". The wiki's mapping is quoted from the brief: **UNCHECKED** (not opened).
- Test 8a (descriptive, what the report did): the share of Pattern and the share of Figure among C in Corpus A and B (B from `run_2026-03-19_144302/classified.jsonl`); compare with the report's "about 15% to about 42%" for the protogon. Whichever share matches shows which mapping the report used. It cannot show which mapping is right.
- Test 8b (to separate the mappings): needs referents with an entity type assigned independently of their grain mix. The repo's classifier defines the type by the grain mix (`level-profile.js`), so any test on current data is circular. **UNTESTABLE**; data needed: a per-referent stage label from outside the grain count (for example the user's own hunch/candidate/commitment history in eo-historian, with dates), and the referent's admitted-act terrains from a read.

**Test 9. Karaka stress test.**
- Method A (distributional, independent of our placements): sentences whose gold UD carries the marker of a role, by fixed marker sets: kala (time): deprel in {obl:tmod, nmod:tmod, advmod:tmod, advcl:tcl}, feat Case=Tem; hetu (cause): {advcl:caus, advcl:cause, obl:cause}, Case=Cau; prayojana (purpose): {advcl:fin, advcl:purp, obl:purp}. For each role, the lift of every cell among its sentences within language (test 2's statistic), with the top cell and its interval.
- Calibration: the same method on the six known karakas through their case markers (Nom, Acc, Ins, Dat, Abl, Loc; the table's cells SEG·Figure, CON·Figure, SIG·Pattern, CON·Ground, SEG·Ground, SIG·Ground). If the method does not recover the table's cell for the known six better than N1, it cannot place the three.
- Method B (blind placement): the two blind placers of test 10 on the three rows.
- A role with fewer than 50 sentences carrying its marker is UNTESTABLE for method A; data needed: treebanks that mark these roles with subtypes or cases.

**Test 10. Adversarial concepts.**
- Two blind placers (different model families when available; here two Claude models, so "independent" is limited, and said so) receive only: the nine operator definitions and three grain definitions from `THE-27-CELLS.md` section 1 and the terrain/stance names from `cube.js`, and for each of the 74 proposed rows its name, family and a one-line gloss; never our cell, never the repo-today rows' answers. They return a cell or NONE, with fit Strong/Medium/Loose/None. The sheet's own "No cell" rows (7 of the proposed) are compared as NONE: agreement there means the placer also returns NONE.
- Positive control: the same blind placement of the 36 repo-today rows. Agreement with the sheet there bounds what disagreement means on the 74.
- Metrics: agreement rate with the sheet per row set, with Wilson 95% intervals; agreement between the two placers; chance 1/27 (and the rate of a placer that always says the modal cell).
- Holes: I write ten grammatical phenomena before running the placers; a phenomenon is a **hole** if both placers return NONE or fit None, or if both place it and their cells disagree with each other and with mine. The ten are listed in `falsification/holes.md` and committed before the placers run.

---

## 6. Rules carried from the brief
- Every number carries n, baseline, interval, file and command (in `RESULTS.md`, the command and file of each script).
- Precedents: CHECKED means a source was opened; UNCHECKED means recalled. **All external literature is UNCHECKED**: Talmy and Hopper (clause rank, foreground/background), Tesnière, Fisher's null, saptabhangi detail, the genitive absolute, Kratzer as restrictor, Panini's kaaraka list beyond the six. The repo files named in section 0 are CHECKED to the extent shown. `RESULTS.md` marks any I open later.
- No threshold is tuned after seeing held-out results; the floors above are fixed here.
- If a test cannot run, it says so and says what is needed. No weaker substitute carries the same name.
- No LLM is in the reader's loop; the blind placers (test 10) are instruments of this audit, named as such.
- Not touched: the Sheet, the essay, `cube.js`, any file of khora, pharos or janus. Proposals only.

## 7. Outputs promised
1. `falsification/RESULTS.md`: one table of 18 rows (cell, hypothesis tested, prediction, observed, verdict, what the data suggests instead).
2. A ranked list of the cells least likely to be real, with evidence.
3. A proposed revised 18 (merge, split, move, drop), each change tied to a failed test.
4. One paragraph: the strongest argument against the 18 as a layer, as its best critic would write it.

## 8. Order of work
PREREG commit, then code is written and smoke-tested on synthetic data only, then `FREEZE.md` (sha256 and UTC of every script), then one run per test, then `RESULTS.md`. A bug found after the freeze is an amendment, with the before-and-after numbers.

## 9. Known limits stated now
- Labels are two models' readings of whole sentences; consensus selects prototypical sentences (27% are CON·Figure), so the rare cells are rare partly by selection. Rater-level sets are the check.
- Gold UD is gold for some treebanks and converted or parsed for others; unaudited here.
- Clause rank, entity typing and the five empty cells are partly beyond this label set.
- 28 or so languages join; English, Arabic, Japanese, Korean, Russian, French, Spanish and others do not, because their treebanks' sentences are not on disk. Results say "of the languages that joined".
- Hand-chosen aggregation T is mine. The family-wise and permutation machinery protects against chance, not against a bad T; T2 and T3 are the sensitivity.

## 10. Amendments
See `AMENDMENTS.md` (empty at this commit).

## 11. (reserved) the critic's paragraph is written after the results, not predicted here.

## 12. My predictions, recorded before the run
- H1: mostly KILLED or WEAKENED; G will add little over language; within-language AUC near 0.5 for most cells; a few cells (SIG·Figure, SEG·Figure, EVA·Figure) may show something because Figure is 79% of labels.
- H2: the table's values will show lift near 0 for most cells, with Person and Case as the best candidates.
- H3: the marker search will find nothing family-wise for SYN·Ground (too few positives); the positive controls will find markers for few of the 13. I expect the five to be UNTESTABLE or KILLED-for-lack-of-signal, which is why the controls matter.
- H4: L alone beats the null and often beats G+R+U (the labels were made by readers of content). I expect "never content" to be KILLED.
- H5: no support; the sentence-level ratio near 1.
- H6: the 18 will not beat the 9 by a margin the interval excludes zero; (e) will win the likelihood comparison.
- H7: the blind placers will agree with the sheet on well under half of the 74, and on more of the 36 than of the 74.

---

<!-- part: AMENDMENTS.md -->

# AMENDMENTS to PREREG.md

PREREG.md is frozen (commit 7440c30, tag `prereg-1`). Each entry says what changes, why, and whether any label had been analysed. `BEFORE DATA` = no label statistic existed when written.

## A1 — 2026-11-23 — BEFORE DATA
**Change:** section 2.3, the predicate bundle P. PREREG says P is the root token, and the root plus its `cop`/`aux` dependents only when the root is not VERB/AUX. New rule: P is the root token plus every direct dependent of the root whose base deprel is `cop` or `aux`, whatever the root's UPOS.
**Why:** found while writing the feature extractor. With the PREREG rule, an English `He has gone` loses `has`, which carries Tense/Person/Mood; a periphrastic-tense language would then look featureless for reasons that are the rule's, not the table's. A design flaw, not a response to results.
**Effect:** G and T change only for clauses whose root is VERB/AUX and has aux/cop dependents.

## A2 — 2026-11-23 — BEFORE DATA
**Change:** test 6 runs on the 27-cell consensus set (so "the other 26 cells" are all present), not on the Ground/Figure subset only. The 18 cells' losses are the ones reported. Test 5 runs on both sets (18-cell subset for the 18-way comparison, 27 for the 3 / 9 / 27 comparison), as PREREG test 5 already says.
**Why:** PREREG's nearest-neighbour rule names 26 neighbours; the subset has only 17 present.

## A3 — 2026-11-24 — BEFORE DATA (written before any real-label run; scripts were smoke-tested on synthetic labels only)
PREREG section 3 leaves several verdict terms to be operationalised. Fixed here, before any real label is analysed, and implemented in `t_verdicts.mjs`:
1. **"holds in S2"** (leave-language-out): among the languages where the cell has an S2 AUC (at least 5 positives and 5 negatives), the mean AUC is above 0.5 and a one-sided sign test of "AUC > 0.5" has p < 0.05.
2. **"rater-level sensitivity does not reverse it"**: on the claude set and on the gpt4 set the cell still has its AUC (H1) or kappa (3b) or lift (H2) above that set's own N1 97.5th percentile. A failure on either rater makes the cell WEAKENED, not SURVIVED.
3. **H1 per cell**: floor 50 pooled held-out positives (C). KILLED if the AUC interval's lower end is at or below 0.5. Otherwise SURVIVED if it beats the N1 and N2 97.5th percentiles, holds in S2 and survives both raters; else WEAKENED.
4. **H2 per cell**: pooled lift over the cell's table values that each have at least 50 clauses. KILLED if the interval's lower end is at or below 0. SURVIVED if the interval is above 0, max(p_N1, p_N2) after Benjamini-Hochberg over the cells is below 0.05 and both raters keep a lift above their own null; else WEAKENED. UNTESTABLE if no value of the cell reaches 50. (The table is not fitted here, so S1 and S2 coincide.)
5. **3b per cell (T against labels)**: UNTESTABLE if T never produces the cell or fewer than 50 labels carry it. KILLED if the kappa interval's lower end is at or below 0. SURVIVED if above 0, above N1's 97.5th percentile and above 0 for both raters; else WEAKENED.
6. **H3 per empty cell**: UNTESTABLE if fewer than 20 consensus positives, or if the search found no family-wise marker for fewer than half of the 13 filled cells (it is then insensitive). KILLED if a family-wise significant (adjusted p < 0.05) **grammatical** marker (prefix G:, F:, R:, U:) is found and its direction agrees in more than half of the languages with positives. WEAKENED if the only significant markers are lexical, punctuation, order or length. SURVIVED if no family-wise marker is found while the search is sensitive.
7. **Ablation per cell**: "costs nothing" as in PREREG test 6 maps to KILLED-as-distinct-cell; otherwise SURVIVED; UNTESTABLE below 50 members.
8. **Per-cell row verdict** (RESULTS table): collect the verdicts of the tests that apply to the cell (H1, 3b, H2 for the 13 / H3 for the 5, ablation), drop the UNTESTABLE ones; none left = UNTESTABLE; all SURVIVED = SURVIVED; at least half KILLED = KILLED; otherwise WEAKENED. Every constituent verdict is printed in the row.
9. **H4 (global)**: KILLED if L alone beats N1/N2 for at least half of the testable cells and its AUC is at least that of G+R+U for at least half of them; the strong word "never" is KILLED if any testable cell has the lower end of the interval of G+R+U+L above the point estimate of G+R+U.
10. **H5 (global, sentence level)**: SUPPORTED only if the Mantel-Haenszel odds ratio's interval lies above 1 and p < 0.05 under N1; otherwise KILLED in this form (UNTESTABLE at clause grain regardless).
11. **H6 (global)**: SURVIVED if the paired interval of (18 cells minus 9 operators) held-out log-likelihood is above 0; else KILLED.
12. **H7 (global)**: a row is "right" if it meets the 50-clause floor, the sheet's cell is ranked in the top 3 by lift and its N1 p, Benjamini-Hochberg adjusted over the floor-meeting H7 rows, is below 0.05. SURVIVED if the lower end of the Wilson 95% interval of the right share is above 0.5; KILLED if the upper end is below 0.5; otherwise WEAKENED.
13. **Rival ontologies (global)**: "the 18 are earned" if (c') beats (a) (interval above 0), beats the 97.5th percentile of the random 18-way draws, and is not beaten by (e). Reported as the user's rule states; the NMI/ARI of (e) against the cells is shown beside it.

## A4 — 2026-11-24 — BEFORE DATA
**Change:** H2 per cell also needs at least 50 consensus labels carrying the cell (PREREG section 2.4: "a value or cell needs at least 50 held-out positives to receive a verdict"); otherwise UNTESTABLE. Found when the verdict script, run on synthetic labels, gave KILLED to a cell with no labels (lift 0 by construction).

## A5 — 2026-11-24 — AFTER SEEING DATA (the one run is finished; no frozen verdict is changed by this entry)
These are caveats found on reading `results/REPORT.md`. The verdicts in `results/verdicts.json` and `results/TABLE.md` stand exactly as the frozen rules produced them. `RESULTS.md` prints the frozen verdict first and the caveat beside it.
1. **H3 verdicts "SURVIVED" rest on a weak search.** A3 item 6 counted a positive control as sensitive when its best marker had family-wise p < 0.05, with no replication requirement; 7 of 13 filled cells met that, so the rule passed (exactly at its floor of 7). Seven of those hits were not all alike: only 3 of the 13 controls (CON·Figure, EVA·Figure, INS·Figure) have a marker that is family-wise significant AND points the same way in more than half of the languages. The others are single-language items (a Croatian word, one language's progressive). A "no marker found" for NUL·Figure, INS·Ground, SYN·Ground therefore means "not detected by a search that finds replicating markers for 3 of 13 known cells", not "no signal". Under the stricter reading those three H3 verdicts would be UNTESTABLE. Not applied.
2. **H4 "not killed" is not support.** The lemma family L is pooled across 25 languages with a training df floor of 20, so almost only function words survive and no content word can generalise across languages; L's mean AUC is 0.474 (below chance). The frozen verdict says SURVIVED because L did not beat G+R+U on any of 11 testable cells (L beat its null on 4). The test could not have shown that content predicts cells in most languages. The earlier embedding result (ablation-sniffer, bare-unit sniffer; the figures quoted from a private session note are removed from the published copy) does show a word's own meaning predicting its operator; that is a different instrument and it points the other way.
3. **Test 5 control for grains.** The two-grain partition adds 0.053 nats over one class; the random 18-way partitions add 0.078 (mean of draws). The matching control for a 2-class ontology (random 2-way) was not run, so "grain alone is below a random partition" compares unlike class counts. Do not read it as evidence that grain carries nothing.
4. **Test 6 "costs nothing" for large cells.** The random-merge null scales with class size (merging a 1,231-clause cell into a random class barely changes it), so the rule is weakest exactly for CON·Figure, EVA·Figure, INS·Figure, SEG·Figure. The frozen verdict is printed; the neighbour named is the more informative number.
5. **Per-cell row verdict mixes two questions**: "does the cell have a grammatical signal / is it distinct" (H1, ablation, H3) and "is the table's placement right" (3b, H2). A cell can have the first and fail the second (INS·Figure, EVA·Figure, CON·Ground). The table in RESULTS.md prints every component beside the combined verdict.
6. **Near-hits not counted as right under the H7 rule** (post-hoc, descriptive only): rows whose sheet cell has positive lift and N1 p < 0.05 but rank > 3 or BH p >= 0.05: Case=Loc (SIG·Ground, rank 1, p 0.048), Voice=Act, VerbForm=Fin, VerbForm=Inf (SYN·Figure, rank 6, p 0.006), Equative [cop] (DEF·Figure, rank 4, p 0.002), Numeral (SEG·Figure, rank 4, p 0.002). Eight rows have positive lift and p < 0.05 for the sheet's cell (the two counted as right plus six), out of 53.

---

<!-- part: holes.md -->

# Ten grammatical phenomena offered as "fits no cell" (test 10)

Written 2026-11-24, committed BEFORE the blind placers run. Each is a systematic grammatical (or lexico-grammatical) category attested in at least two unrelated languages, and none of the 110 sheet rows names it. For each: my own best placement (or NONE) with my fit rating, recorded now. Source for each: recalled, **UNCHECKED** (no literature was opened).

Hole rule (PREREG test 10): a phenomenon is a **hole** if both blind placers return NONE or fit None, or if both place it and their cells disagree with each other and with mine.

| id | phenomenon | where (recalled) | my placement and fit |
|---|---|---|---|
| X01 | Associated motion: a verbal affix saying the event happens after or during travel ("go and V", "V while coming") | Arrernte, Tacana | NONE |
| X02 | Ideophones and expressives: a word class of sound-symbolic words depicting manner, sound or sensation | Bantu languages, Japanese mimetics, Korean | NONE (nearest SIG·Ground, Loose) |
| X03 | Speaker-sex or addressee-sex marking: forms that depend on the gender of the speaker or the hearer | Japanese, Koasati, Yanyuwa | SIG·Ground, Loose |
| X04 | Possessive classifiers: the possessed noun takes a class marker depending on how it is used (edible, drinkable, general) | Oceanic languages | NONE (nearest CON·Figure) |
| X05 | Avoidance registers: a separate vocabulary used with or in front of certain kin | Dyirbal, Guugu Yimithirr | NONE |
| X06 | Sentence-final common-ground particles: a particle that manages what speaker and hearer share | Japanese ne/yo, Cantonese lo/wo, Mandarin ba/ne | EVA·Ground, Loose |
| X07 | Motion-event framing: path expressed in the verb (verb-framed) versus in a satellite (satellite-framed) | Spanish against English | NONE |
| X08 | Numeral base systems: vigesimal, quinary, or body-part counting | French, Yoruba, Oksapmin | NONE (nearest DEF·Figure, Loose) |
| X09 | Complex predicates and light verbs: a noun or adjective plus a semantically light verb forms one predicate | Persian, Hindi-Urdu, Japanese | SYN·Figure, Loose |
| X10 | Logophoric pronouns: a pronoun that refers to the speaker of the reported speech, not to the reporter | Ewe, Yoruba | REC·Figure, Loose |

---

<!-- part: PREREG-2.md -->

# PREREG-2 — the Ground half, on each rater's own labels

Written 2026-11-24 (workspace `falsification/`). Frozen by the commit that adds this file; sha256 and UTC in `PREREG-2.md.sha256` and `PREREG-2.md.time`. Not edited after any run-2 statistic exists. Changes go to `AMENDMENTS-2.md`, flagged `BEFORE DATA` or `AFTER SEEING DATA`.

## 0. Why this run, and what it can and cannot do

Run 1 (`RESULTS.md`, tag `results-1`) found the six Ground cells NUL, SIG, SEG, DEF, EVA and REC UNTESTABLE because only 6 to 45 sentences carry them in the **consensus** labels (6.2% of consensus sentences are Ground). Consensus keeps only sentences where both raters agree, which selects prototypical Figure sentences. Each rater alone labels many more Ground sentences:

| Ground cell | claude | gpt4 | testable (at least 50) in |
|---|---|---|---|
| NUL·Ground | 27 | 44 | neither |
| SIG·Ground | 51 | 160 | both |
| INS·Ground | 142 | 209 | both |
| SEG·Ground | 136 | 83 | both |
| CON·Ground | 275 | 395 | both |
| SYN·Ground | 176 | 102 | both |
| DEF·Ground | 78 | 43 | claude only |
| EVA·Ground | 238 | 191 | both |
| REC·Ground | 96 | 63 | both |

(counts from the same joined sentences as run 1: 11,214 labelled by claude and 11,249 by gpt4, Ancient Greek excluded; counted by `lib/model.mjs` before this file was written). **NUL·Ground stays untestable in this run**, and DEF·Ground rests on one rater.

**The evidence standard is replication across raters.** Each rater's labels are analysed as its own label set, separately; a cell or hypothesis SURVIVES only if it survives in every rater in which it is testable. The raters are two models, not two humans, so agreement between them is a weaker check than independent annotators; this is stated, not fixed.

**This is a reused sentence set.** No new sentences are added: the same 11,755 joined sentences are scored against different labels. Any positive finding therefore needs a new sentence set to count as established (the 8,009 classified sentences with no local UD text would need a tagger, which needs your word to install). Rater labels are noisier than consensus: inter-rater κ for the Ground cells is 0.11 to 0.29 (run 1, test 3c), so power is low and a failure to find an effect is weaker evidence than a failure in run 1.

## 1. What I have already seen (declared; those numbers are REUSED, not fresh)

From run 1, at rater level (`results/s1-claude.json`, `results/s1-gpt4.json`, `results/kappa.json`, `results/misc.json`): the within-language AUC of the grammatical-signal family G for each of the 18 cells for each rater, with its label-permutation 97.5th percentile (from the REPORT table); the per-cell κ of the table-derived clause cell T against each rater; the sentence-level subordinate-clause odds ratio per rater; the labels per cell per rater. In words: with rater labels, G beats its null for EVA·Ground (both raters), CON·Ground (both), REC·Ground (gpt4 only); it is at or below its null for SIG, INS, SEG, SYN, DEF at Ground; SEG·Ground is below chance (AUC 0.41 and 0.36). **I will not re-run those tests as if new**: where this run's verdict table needs them, they appear marked `reused (seen)` and carry no weight in the combined verdicts below.

I have **not** seen: rater-level lifts of any table value (`results/lift.json` holds claude and gpt4 sets; unread), any rater-level ablation, the Ground-versus-Figure contrast inside an operator, the marker search at rater level for any cell except the five run-1 empties pooled as "either rater" (seen: best markers there were lexical single items, DEF·Figure strongly marked by negation), rival ontologies at rater level, leave-one-language-out at rater level, and declared (non-measured) values' lifts at any level.

## 2. Hypotheses, predictions, tests, baselines, kill criteria

Label sets: **claude** and **gpt4**, each alone, over the 11,214 and 11,249 non-Greek joined sentences with that rater's label. Features, folds (five by document), floors (50), seeds (20261125, permutations 500, bootstraps 1,000) and verdict words as in `PREREG.md` sections 2 and 3, unless stated. Cell order and the 18 as before. **Cross-rater rule** for any component: SURVIVED if every rater that can test it SURVIVES; KILLED if every such rater KILLS; UNTESTABLE if none can; otherwise WEAKENED.

**R2-B. The kernel's placements of grammar into Ground cells lift those cells.**
- Values: every `Dim=Val` of the dimensions in G (Mood, Voice, Tense, Aspect, VerbForm, Person, Number, Polarity, Evident, Reflex, Case) whose address in `universal-grammar.js` has grain Ground, **measured and declared** (39 values: for example Mood=Imp, Aspect=Imp → NUL·Ground; Person=1, Case=Loc, Voc, Reflex=Yes → SIG·Ground; Case=Abl → SEG·Ground; Polarity=Pos and Neg → DEF·Ground; Mood=Ind, Evident → EVA·Ground; Voice=Mid → REC·Ground; Case=Dat and the local, abstract and temporal cases → CON·Ground). The kernel is read at the commit in `INPUTS.sha256`.
- Test: the lift statistic of run 1 (log2 of observed over expected label count among clauses carrying the value, expected from each language's label mix), pooled over each cell's values that have at least 50 clauses; nulls N1 (labels within language) and N2 (feature bundles within language); bootstrap by document; Benjamini-Hochberg over the Ground cells.
- Kills it (per rater): the pooled lift's interval includes 0 or is negative. SURVIVED needs lower end above 0 and BH-adjusted max(p N1, p N2) below 0.05. UNTESTABLE if the cell has under 50 labels in that rater or no value reaches 50 clauses.

**R2-C. The five "empty" cells, searched for a marker, now with replication required.**
- The three empties at Ground (INS·Ground, SYN·Ground, DEF·Ground) are tested; the marker search is the one of run 1 (`PREREG.md` test 7), run on each rater's labels, for **every** cell with at least 50 labels in that rater.
- A marker **replicates** if its family-wise adjusted p is below 0.05, its direction agrees in more than half of the languages that have at least one positive, and at least 3 languages have positives. (Run 1 showed that a bare family-wise p < 0.05 admits single-language items.)
- **Sensitivity rule (fixed now):** the search is sensitive for a rater if at least half of that rater's controls (the table's 13 filled cells with at least 50 labels in that rater) show a replicating marker. If it is not sensitive, every "no marker" verdict for that rater is UNTESTABLE.
- Verdict for an empty Ground cell in a rater: KILLED (H3) if a replicating grammatical marker exists (prefix G:, F:, R:, U:, rootUPOS:, rootREL:); WEAKENED if the only replicating markers are lexical, punctuation, order or length; SURVIVED if none and the search is sensitive; UNTESTABLE otherwise.
- For the other cells the replicating markers are reported with no verdict.

**R2-D. Each Ground cell is distinct from its nearest neighbour (ablation).** As `PREREG.md` test 6 on the 27-cell set of each rater: merge into the nearest neighbour (Jensen-Shannon on the training fold), loss per member clause, 200 random merges, 1,000 bootstraps. "Costs nothing" if the loss interval's upper end is at or below the median random-merge loss; it maps to KILLED-as-distinct, otherwise SURVIVED; UNTESTABLE under 50 members. Same weakness as before for large cells; the nearest neighbour is reported.

**R2-E. Grain is carried by grammar: within an operator, Ground and Figure differ.**
- For each of the nine operators X and each rater: take the sentences that rater labelled X·Ground or X·Figure; classify Ground against Figure from G with the naive-Bayes scorer on document folds; within-language macro AUC (at least 5 of each class per language), bootstrap by document, nulls N1 (permute the grain label within language inside the operator's subset) and N2 (permute feature bundles). Secondary families, reported without verdict: R+U and G+R+U.
- SURVIVED (that operator, that rater) if the AUC interval's lower end is above 0.5 and the AUC beats both null 97.5th percentiles; KILLED if the interval includes 0.5; WEAKENED if the interval is above 0.5 but a null is not beaten. UNTESTABLE under 50 Ground sentences of that operator in that rater.
- Prediction logic: if the 18 are two grains per operator marked by obligatory grammar (H1, H5, H6 read together), this passes for most operators; if grain is carried by something other than grammar, it fails.

**R2-F. Rival ontologies on each rater's labels.** As `PREREG.md` test 5 and A3 item 13, per rater, with **5** EM restarts instead of 20 (reason: run 1's EM beat every label ontology by 4.4 nats at 20 restarts, the comparison is not what this run is for, and each rater set is 2.5 times larger). "18 earned" and H6 criteria unchanged.

**R2-G. Leave one language out, rater labels** (`t_s2.mjs`, families G and R+U): reported per language and per cell without a verdict; it answers whether a Ground-cell effect lives in one language.

## 3. Combined verdict per Ground cell

For each of the nine Ground cells take the cross-rater verdicts of R2-B, R2-D and R2-E (the operator's grain contrast), plus R2-C for the three empties; drop UNTESTABLE; none left = UNTESTABLE; all SURVIVED = SURVIVED; at least half KILLED = KILLED; otherwise WEAKENED. The reused run-1 H1 numbers are printed beside, not combined. The nine Figure cells are scored on the same components and printed for comparison.

## 4. My predictions, recorded before the run
- R2-B: most Ground values fail. Case=Loc → SIG·Ground and Case=Dat → CON·Ground have the best chance (they ranked first in run 1); Polarity → DEF·Ground fails or is negative, because in run 1 negation went to DEF·Figure.
- R2-C: the search is sensitive at rater level (many more labels). CON·Ground shows clause coordination (R:conj); INS·Ground and SYN·Ground show no replicating marker; DEF·Ground (claude only) none.
- R2-D: INS·Ground and CON·Ground cost nothing again; the other Ground cells are distinct at rater level only if they have a signal.
- R2-E: at or near chance for most operators; a positive for CON if coordination marks Ground; EVA possible given its rater-level AUC.
- Overall: the Ground half stays mostly unsupported; at most CON·Ground and EVA·Ground retain a weak signal replicated by both raters; NUL·Ground stays untestable.

## 5. Not claimed / limits
- Positive findings on this reused sentence set are leads, not established results.
- The raters are two models; replication between them is not independent annotation.
- No new sentences, so no new language is added.
- Not done: Stanza or UDPipe (needs an install and downloads), clause-grain labels, a stage label for the entity-typing conflict.
- The sheet, the essay and `cube.js` are not touched.

## 6. Order of work
This file committed, then code written (copies named `t2_*.mjs`; run-1 files untouched), smoke-tested on synthetic labels only, `FREEZE-2.md` with hashes, one run, `RESULTS-2.md`. A bug found after the freeze is an amendment with before and after numbers.

---

<!-- part: AMENDMENTS-2.md -->

# AMENDMENTS to PREREG-2.md

(empty at the pre-registration commit)

## A2-1 — 2026-11-24 — AFTER SEEING DATA (run 2 finished 15:57 UTC; no frozen verdict is changed)
Caveats found on reading `results/REPORT-2.md`; `RESULTS-2.md` prints the frozen verdicts first and these beside them.
1. **The sensitivity prediction of PREREG-2 section 4 failed**: the marker search is not sensitive at rater level (5 of 12 controls show a replicating marker for each rater). Every "no marker" verdict for the empty Ground cells is therefore UNTESTABLE, as the pre-registered rule says. No Ground cell has a replicating marker in either rater; every replicating marker belongs to a Figure cell.
2. **"Costs nothing" is almost universal** at rater level, for Figure cells with strong signals too (INS·Figure, DEF·Figure, EVA·Figure, SYN·Figure). With labels this noisy (inter-rater κ 0.11 to 0.29 for Ground cells) the test cannot tell "not distinct" from "labels too noisy to show it". The frozen verdict (KILLED as distinct) stands in the table.
3. **Post-hoc observation, not a test**: in the nearest-neighbour column of the ablation, a Pattern cell is among the neighbours of 6 of 8 testable Ground cells (claude) and 6 of 7 (gpt4); the same operator's Pattern cell for 6 of 8 (claude) and 2 of 7 (gpt4). Not pre-registered; a lead only.
4. **The R+U and G+R+U grain-contrast AUCs** (secondary families) carry no interval or null; they are descriptive.
5. **Polarity=Neg and DEF·Ground disagree between raters**: lift −1.648 (−2.269 to −1.067) for claude, +1.843 (0.226 to 2.622) for gpt4, but gpt4 has only 43 DEF·Ground labels, below the floor; the cell-level verdict is UNTESTABLE for gpt4 and KILLED for claude only.

---

<!-- part: PREREG-3.md -->

# PREREG-3 — an independent tagger: agreement with gold, the shuffle control, and fresh sentences

Written 2026-11-24 (workspace `falsification/`). Frozen by the commit that adds this file; sha256 and UTC in `PREREG-3.md.sha256` and `PREREG-3.md.time`. Not edited after any run-3 statistic exists. Changes go to `AMENDMENTS-3.md`, flagged `BEFORE DATA` or `AFTER SEEING DATA`.

## 0. What this adds

Runs 1 and 2 left three things open, and Stanza (installed 2026-11-24 with the owner's word, version 1.15.1, in `.venv-stanza`, models in `data/stanza_resources`) can reach all three:
1. **Test 3a** (the independent labeler of the original brief): never run. Here a tagger's features, run through the same table, are compared with gold's.
2. **The shuffle control N3 for order-free features**: marked N/A in run 1 because gold features cannot change when words are shuffled. A tagger run on shuffled text can.
3. **Fresh sentences.** The positives of runs 1 and 2 were found on 11,755 gold sentences and are leads. The 8,009 classified sentences with no local UD text (16 languages: English, Russian, Turkish, Arabic, Japanese, Korean, French, Spanish, Portuguese, Dutch, Swedish, Latin, Vietnamese, Romanian, Slovak, Czech) have never had features. Tagged by Stanza they give a new sentence set with the same labels' raters.

Stanza models: the default package per language for tokenize, mwt (where it exists), pos, lemma, depparse. No Yoruba or Swahili model exists, so those stay untestable. Tagger features are noisier than gold, so effects measured on them are expected to be **attenuated**; Part A measures by how much.

## 1. What I have already seen (declared)
- Everything in `RESULTS.md` and `RESULTS-2.md`, all computed on gold-joined sentences.
- Over **all 19,764 classified sentences, fresh ones included**: the per-cell inter-rater κ (run 1, 3c), the 48 SYN·Ground agreements and the consensus grain shares (test 8a: Ground 6.2%, Figure 78.6%, Pattern 15.2%). I have not seen any statistic of the fresh sentences' labels against any feature, and no per-language label counts for them.
- The count of fresh sentences per language (from the text join, run 1).

## 2. Part A — test 3a: tagger against gold (descriptive, no verdict)
- **Sample:** for each of zh, fi, hu, eu, ta, hi, de, it, pl, he, id, bg (Stanza codes zh-hans, fi, hu, eu, ta, hi, de, it, pl, he, id, bg), the first 100 joined sentences (not Ancient Greek) when ordered by sha256 of the sentence id; 1,200 sentences; the text is the raw clause string. Gold features are the joined UD annotation.
- **Tagging:** one sentence per input (`tokenize_no_ssplit`), CPU or MPS as available, then the extraction of run 1 (`lib/ud.mjs`, with AMENDMENTS A1) on the tagger's words.
- **Metrics, each with a 95% interval by bootstrap over sentences and a chance baseline from pairing each gold sentence with a random other sentence of the same language:**
  - A1: micro F1 of the set of grammatical items (`Dim=Val` of G) between tagger and gold, per language and pooled.
  - A2: per-cell Cohen's κ between T from the tagger and T from gold (the table-derived clause cell), for each cell with at least 10 gold sentences; overall agreement against the modal cell.
  - A3: share of sentences whose root word form agrees.
- Prediction: agreement high for the case-rich languages (fi, hu, eu, ta, de, pl, bg, he), lower for zh and id.

## 3. Part B — the shuffle control
- Same 1,200 sentences. Each sentence's words (gold words, punctuation dropped) are put in a seeded random order (seed 20261126) and joined by spaces (no space for zh), then tagged.
- **Metrics (with the same pairing baseline):** B1 the share of sentences whose T is unchanged by the shuffle; B2 the mean share of the original G items kept; B3 the mean Jaccard of the R and U sets.
- **Reading, fixed now:** by the repo's own criterion (`THE-MODULE-CENSUS.md:24`) a detector whose output survives shuffling reads content, not the move. A family "survives" in a language when its retention exceeds the pairing baseline with the lower end of its interval above the baseline's upper end. The result is reported per language and family; no overall verdict beyond that statement.
- Prediction: G survives in the case-rich languages and not in zh and id.

## 4. Part C — replication on the fresh sentences
- **Data:** every classified sentence whose id is not in `data/joined.jsonl`, tagged by Stanza on its raw text (16 languages); blocks of 100 consecutive sentences per language, in the raw file's order, serve as documents. Label sets: consensus **C**, **claude**, **gpt4**, each alone, as before. Features G, R, U, O as in run 1 (L not used). Machinery: copies of the frozen scripts with another input path (`t3_*`); seed 20261126; permutations 500, bootstraps 1,000; floors 50; verdict words as in `PREREG.md` section 3.
- **Six predictions, each with the kill rule it had when found:**
  - **C1 (H1, signal in G).** INS·Figure, EVA·Figure, DEF·Figure and CON·Ground (the cells that survived in run 1) each have within-language macro AUC of G whose interval's lower end is above 0.5 and above both null 97.5th percentiles (set C; the cell needs 50 labels). Replicated if so; UNTESTABLE below the floor.
  - **C2 (table-derived clause cell).** Macro κ of T against the labels over the cells T produces has an interval that includes 0 or lies below it (run 1: −0.003).
  - **C3 (syntax against morphology).** Among cells with at least 50 consensus labels, R+U has a higher AUC than G in more than half of them, and a higher mean.
  - **C4 (grain inside CON).** The Ground-versus-Figure AUC of G within the CON operator has its interval's lower end above 0.5 and above both nulls, in claude alone and in gpt4 alone.
  - **C5 (negation).** Among sentences with `F:Polarity=Neg` on any token, the lift of DEF·Figure (set C, 50 sentences) has an interval above 0 and N1 p below 0.05.
  - **C6 (locative).** Among sentences with `F:Case=Loc` on any token, the lift of SIG·Ground is above 0 (interval) in claude alone and in gpt4 alone (each needs 50 labels of the cell, which is unlikely: this one may be UNTESTABLE).
- **A prediction recorded now:** C1 replicates for INS·Figure and EVA·Figure at smaller AUCs; C2 replicates (κ near 0); C3 replicates; C4 replicates in one rater at most; C5 replicates; C6 UNTESTABLE or not replicated.
- **Attenuation:** a failure to replicate is read with Part A's agreement in hand: if tagger agreement is poor for a language group, a null there is weaker evidence.

## 5. Not claimed
- Part C tests tagger features, not gold; a replication shows the lead survives a new sentence set and an automatic annotator, not that it is true.
- Language models still supply the labels; the raters remain two models.
- Not done: clause-grain labels, the stage label for the entity-typing conflict, Yoruba and Swahili.
- The Sheet, essay and `cube.js` are not touched. Downloaded models and the virtual environment are under `falsification/` and gitignored; the Stanza package runs code only on text this audit passes it.

## 6. Order of work
This file committed; text for tagging prepared (no labels analysed); tagging; scripts written and smoke-tested on synthetic labels only; `FREEZE-3.md` with hashes; one run; `RESULTS-3.md`. A bug after the freeze is an amendment with before and after numbers.

---

<!-- part: AMENDMENTS-3.md -->

# AMENDMENTS to PREREG-3.md

(empty at the pre-registration commit)

## A3-1 — 2026-11-24 — BEFORE DATA (no run-3 statistic existed)
**Change:** **Part C (replication on the 8,009 fresh sentences) is not run.** The owner chose "the cheaper half": Part A (tagger against gold, test 3a) and Part B (the shuffle control) only. Models are fetched only for the 12 sample languages (zh-hans, fi, hu, eu, ta, hi, de, it, pl, he, id, bg). The `t3_main`, `t3_kappa`, `t3_lift`, `t3_grain`, `t3_verdicts` copies, `p3_build.mjs` and `data/fresh_texts.jsonl` stay in the repo unused; models already downloaded for the fresh-set languages (ar, cs, en, es, fr, ja, ko, la, nl, pt, ru, sv, vi) stay on disk until the owner says to remove them. Part C's predictions in PREREG-3 section 4 are withdrawn, not failed.
**Why:** the owner's decision after weighing cost against what Part C could add.

## A3-2 — 2026-11-24 — AFTER SEEING DATA (Part A and B results were read; no frozen number is changed)
After reading Part A I ran one check not in PREREG-3: `t3_split.mjs`, tagger-gold agreement by the split of the file each sentence came from (train, dev, test), because Stanza was trained on UD treebanks and the sample might sit in its training data. Result: item F1 0.985 (585 train sentences), 0.978 (493 test), 0.928 (122 dev); T agreement 0.964, 0.963, 0.811; root agreement 0.926, 0.955, 0.902. Test-file sentences agree as well as train-file ones, so training exposure within these treebanks does not explain the agreement. All 12 treebanks are in-domain for the tagger (Finnish-TDT, Hungarian-Szeged, Basque-BDT, Tamil-TTB, Hindi-HDTB, German-GSD, Italian-ISDT, Polish-PDB, Hebrew-HTB, Indonesian-GSD, Bulgarian-BTB, Chinese-GSD), so agreement on out-of-domain text is **not measured** (that was what Part C would have added).

---

<!-- part: PREREG-4.md -->

# PREREG-4 — the theory's tests that need no new data: axis, document, genericity, exclusion

Written 2026-11-24 (workspace `falsification/`). Frozen by the commit that adds this file; sha256 and UTC in `PREREG-4.md.sha256` and `PREREG-4.md.time`. Not edited after any run-4 statistic exists. Changes go to `AMENDMENTS-4.md`, flagged `BEFORE DATA` or `AFTER SEEING DATA`.

## 0. What is tested
`THEORY.md` offers five claims about why the cells feel recognizable while the grammar table fails. This file tests the ones that can be tested on the data already on disk:
- **T2** (a grammatical cue moves one coordinate, not a whole cell): **Test A**.
- **T3** (the signal lives in genre and optional constructions): **Test B** (document) and **Test C** (genericity).
- **T5, the holon level** (the lower holons set what is possible, the higher holon sets what is probable): **Test B** is probability from above, **Test D** is possibility from below. These echo the two probes of the repo's `holon_level` question (existence-dependency and possibility-constraint, `REALITY-LEVELS-SPEC.md`; the organ itself was not opened).
Not tested: T1 (a reading of the existing result that relations and word classes beat obligatory morphology), T4 (the labelers' own priors; needs people) and the translation test (needs new labels).

**The data are reused.** Same 11,255 gold-joined sentences (Ancient Greek excluded), same labels (consensus **C**, **claude**, **gpt4**, each alone), same features (G, R, U from gold UD). Every positive is a lead on reused sentences. Documents are UD `newdoc` ids, or blocks of 100 consecutive treebank sentences where there is none (503 documents; median 10 sentences, 314 documents with at least 3 consensus sentences, covering 4,224 of the 4,393 consensus sentences; counts only, no label statistic).

## 1. What I have already seen (declared)
All of `RESULTS.md`, `RESULTS-2.md`, `RESULTS-3.md`: per-cell AUCs and lifts, markers, ablation neighbours for C and for each rater. Not seen: axis-level AUCs, any document-based predictor, any genericity score, any count of enrichments against depletions. The tests are shaped by what I saw, so each prediction below is post hoc in origin; the tests themselves are new statistics.

## 2. Common machinery
Set-up as `PREREG.md` sections 2 and 3: five folds by document, within-language macro AUC (at least 5 positives and 5 negatives per language), bootstrap by document (1,000), label permutation within language (500), floor of 50 labels, seeds from 20261127, verdict words SURVIVED, WEAKENED, KILLED, UNTESTABLE. **Cross-set rule:** a test SURVIVES only if it survives in C and in each rater alone; it is WEAKENED if it survives in C only; KILLED if it is killed in C.

## 3. The tests

**Test A — pooling (T2).**
- Axis labels from each cell: mode Differentiate {NUL, SEG, DEF}, Relate {SIG, CON, EVA}, Generate {INS, SYN, REC}; domain Existence {NUL, SIG, INS}, Structure {SEG, CON, SYN}, Interpretation {DEF, EVA, REC}; grain Ground, Figure, Pattern.
- For each axis value v with at least 50 labels: AUC of the naive-Bayes axis model for v, against the label-weighted mean AUC of the 27-cell model over the cells inside v (cells with at least 50 labels; they must hold at least half of v's labels, else v is UNTESTABLE). **Pooling gain** Δ_v = AUC_axis(v) − that weighted mean. Families G+R+U (primary), G and R+U (reported).
- Statistic: the mean of Δ_v over the testable axis values, interval by document bootstrap over the held-out scores of both models.
- T2 says pooling cells that share a coordinate raises predictability (the cue acts on the shared coordinate); a cell-specific signal is diluted by pooling. **Kills it:** the mean Δ's interval includes 0 or lies below.

**Test B — the document as the holon above (T3 and T5).**
- Sentences in documents with at least 3 labelled sentences in the set. For sentence i and cell c: score = (n_dc − [label_i = c] + p_lang(c)) / (n_d − 1 + 1), where n_dc counts labelled sentences of c in i's document and p_lang(c) is the share of c among labelled sentences of i's language **outside** i's document. The sentence's own label is left out.
- Per cell with at least 50 labels in the subset: within-language AUC of this score, against the AUC of the G+R+U naive-Bayes model on the same sentences and folds; paired difference Δ_c = AUC_doc − AUC_grammar, interval by document bootstrap; null for AUC_doc from label permutation within language (the permutation also scrambles which document a label sits in). Statistic: the mean of Δ_c over cells. Reported as well for the three axes (mode, domain, grain), to see which coordinate the document carries.
- This is transductive by design (it uses the neighbours' labels, as "the share inside the holon above" does); it is not held-out prediction from the sentence alone.
- **Kills the claim "the higher sets the probabilities":** mean Δ's interval includes 0 or lies below.

**Test C — genericity (T3).**
- A fixed composite score, no fitting: one point for each of (1) `F:Aspect=Hab` on any token, (2) no `U:PROPN`, (3) `G:Tense=Pres` on the predicate bundle, (4) no `F:Person=1` or `F:Person=2` on any token, (5) `R:cop` present. Each single condition is also scored on its own.
- Target: grain Pattern against the rest (primary) and Pattern against Figure (secondary). Within-language macro AUC of the score, interval by document bootstrap, null by permuting the grain labels within language.
- **SURVIVES** if the primary interval's lower end is above 0.5 and above the null's 97.5th percentile. **Kills T3's account of Pattern:** the interval includes 0.5.

**Test D — exclusion against selection (T5, possibility from below).**
- Features: every `G` item present in at least 50 sentences of the set; every UPOS and base relation present in at least 200 sentences. Cells with at least 50 labels. Pairs (feature, cell) whose expected count is at least 10, the expectation taken from each language's own label mix. Lift = log2((observed + 0.5) / (expected + 0.5)).
- Null: 500 within-language label permutations; two-sided permutation p per pair; Benjamini-Hochberg at 0.05 over all pairs of the set. Statistic: of the significant pairs, the share that are depletions (lift below 0), tested against 0.5 by an exact binomial test.
- T5 says grammar mostly forbids rather than selects. **Kills it:** the depletion share is at or below 0.5, or its binomial p is at least 0.05, in C.

**Descriptive appendix (seen data, no verdict).** From the ablation neighbours of runs 1 and 2: in how many testable cells the nearest neighbour shares two of the three coordinates with the cell, against the share expected for a random other cell (6 of the 26).

## 4. My predictions, recorded before the run
- **A:** mean Δ positive in C for mode and domain, near zero for grain; the mean over all nine values positive in C but not in both raters (WEAKENED).
- **B:** the document share beats grammar for most cells by a wide margin (for example AUC 0.65 to 0.8 against 0.52 to 0.65); SURVIVED. If it does not, T5's second half and T3's register account are in trouble.
- **C:** Pattern is predicted above 0.5 by the composite (modest, 0.55 to 0.65); WEAKENED or SURVIVED. The single conditions differ in sign across languages.
- **D:** depletions outnumber enrichments, but I am close to indifferent: 55% that they do.

## 5. Not claimed
- These are tests of the theory's consequences on the data that suggested it; support is a lead, not an established result.
- Test B cannot separate "register" from "topic" from "what the document does"; it only shows how much of the label sits above the sentence.
- Raters judged each sentence alone; whether cells with context behave differently is untested.
- The Sheet, the essay and `cube.js` are untouched.

## 6. Order of work
This file committed; scripts `t4_*.mjs` written and smoke-tested on synthetic labels only; `FREEZE-4.md` with hashes; one run; `RESULTS-4.md`. A bug found after the freeze is an amendment with before and after numbers.

---

<!-- part: AMENDMENTS-4.md -->

# AMENDMENTS to PREREG-4.md

(empty at the pre-registration commit)

## A4-1 — 2026-11-24 — BEFORE DATA (found while smoke-testing Test B on synthetic labels; no real-label statistic existed)
**Change to Test B (PREREG-4 section 3).** (1) The leave-one-out document share has a known negative bias: a sentence's own label is removed from its document's counts, so within a document it scores lower for its own cell than its neighbours do. With labels that carry no document effect, the smoke test gave AUC 0.43 to 0.47 (permutation 97.5th percentile 0.45 to 0.47), not 0.5. Comparing it to the grammar's AUC unadjusted would make the document look worse than it is. **New statistic:** the document AUC is corrected by the mean of its own permutation null, AUC_doc* = AUC_doc − mean(null) + 0.5, and Δ_c = AUC_doc* − AUC_grammar (grammar's null mean taken as 0.5). The permutation null is still the one of the PREREG (500 within-language label permutations, shares recomputed each time). (2) In the same smoke test the percentile bootstrap interval of Δ did not contain its own point estimate (resampled documents are duplicated, which moves the leave-one-out AUC). Test B therefore uses the **basic bootstrap interval** [2θ̂ − q97.5, 2θ̂ − q2.5] for Δ. Tests A, C and D are unchanged.
**Also:** two new synthetic-label modes were added to `common.mjs` for smoke tests only (`plantedP`: Pattern marked by a copula without proper names; `plantedD`: each document has a favourite cell), so that Tests B and C can be checked for detecting a planted effect. They never touch real labels.

## A4-2 — 2026-11-24 — BEFORE DATA (supersedes the interval method of A4-1; still no real-label statistic)
In the planted-effect smoke test (each document favouring one cell) the basic bootstrap interval of Test B's Δ again excluded its own point estimate (point 0.476, bootstrap values 0.26 to 0.37). Resampling whole documents duplicates them, and the leave-one-out document share does not survive duplication. **Test B's interval is now a bootstrap over languages**: per cell and language the corrected document AUC (null mean taken per cell and language from the same permutations) minus the grammar AUC gives Δ_{c,l}; a language is resampled with replacement together with all its sentences; the statistic is the mean over cells of the mean over languages. The correction of A4-1 (1) stays; the basic interval of A4-1 (2) is dropped for a percentile interval over languages.

## A4-3 — 2026-11-24 — BEFORE DATA
**Test D uses 2,000 within-language label permutations, not 500.** With 500 the smallest two-sided permutation p is 0.004, and the Benjamini-Hochberg cut at 0.05 over about 600 pairs can then reject only when 48 or more pairs sit at that minimum. Seen in the smoke test (no rejection with 30 permutations). Nothing else about Test D changes.

---

<!-- part: PREREG-5.md -->

# PREREG-5 — where does negation sit? Named placements, with the union feature

Written 2026-11-24 (workspace `falsification/`), at the owner's word and at the request of the grammatical-categories session, which asked for named placements in the form of the earlier H2 test (a stated cell, a lift with an interval, the 50 floor), each with the kernel's cell and the sheet's cell both named so either can fail. Frozen by the commit that adds this file; sha256 and UTC in `PREREG-5.md.sha256` and `PREREG-5.md.time`. Not edited after any run-5 statistic exists. Changes go to `AMENDMENTS-5.md`.

## 0. The question and what is not independent
Where does negation sit in the 27 cells? Four candidate places are on the table, from four sources:
- **K1 (kernel, declared):** `Polarity` (both values) → **DEF·Ground** ("the cut that makes the frame not-so"); and **K2** `PronType=Neg` → **SIG·Figure** (PronType's home cell). Read from `universal-grammar.js` at the commit in `INPUTS.sha256`.
- **S1 (the sheet, "Negation: clausal"):** → **NUL·Ground**. The sheet's probe is `F:Polarity=Neg`.
- **S2 (the sheet, "Negation: constituent" and "Negative existential"):** → **NUL·Figure**. The sheet has no UD probe for these; negation features serve as my proxy, which is a choice, stated here.
- **D1 (the data, runs 1 and 2):** negation → **DEF·Figure**. **This was found on these same sentences** (F:Polarity=Neg, z 14.3, 19 of 23 languages; also the run-4 axis results). A pass for D1 here is a replication on reused sentences, not confirmation; only a fail is informative. The new element for D1 is `PronType=Neg`, which was in the search but not reported.

**The data are reused**: the same 11,255 gold-joined sentences (Ancient Greek excluded), same labels (consensus **C**, **claude**, **gpt4**, each alone). English, Russian, Turkish, Arabic, Japanese, Korean, French and Spanish are not in the set, so the English never, nothing and no (which carry `PronType=Neg` in UD gold) are absent. Census (`results/CENSUS.md`, counts only): `Polarity=Neg` 1,276 sentences (384 consensus), `PronType=Neg` 344 (94), union 1,457 (429), `Polarity=Pos` in most of the set. I did not open the other session's negation-forms list, so no free-standing negator is added by hand.

## 1. What I have already seen (declared)
All of runs 1 to 4: the lift of `F:Polarity=Neg` for DEF·Figure (consensus and raters), its negative lift for DEF·Ground in claude and its sign flip in gpt4 on 43 labels, its depletion in CON·Figure, the NUL·Figure trend (z 6.5, adjusted p 0.19). Not seen: any lift of `PronType=Neg` or of the union for any cell; any pairwise difference between the named cells.

## 2. The tests
**Features** (any token of the sentence): **F1** `Polarity=Neg`; **F2** `PronType=Neg`; **F3** the union (either); **F4** `Polarity=Pos` (the kernel gives it the same cell as Neg).
**Named placements** (14 pairs): F1 against DEF·Ground (K1), NUL·Ground (S1), NUL·Figure (S2), DEF·Figure (D1); F2 against SIG·Figure (K2) and the same four; F3 against the four; F4 against DEF·Ground (K1).
**Statistic** (as the H2 test of `PREREG.md`): log2((observed + 0.5) / (expected + 0.5)), the observed count being the sentences carrying the feature that have the cell's label, the expectation taken from each language's own label mix. Interval by document bootstrap (1,000); nulls N1 (labels permuted within language) and N2 (feature membership permuted within language), 500 each, seed from 20261128. Also the rank of the cell among the 27 by lift, and the top three cells.
**Floors:** the feature must occur in at least 50 sentences of the set and the cell must have at least 50 labels in the set; otherwise UNTESTABLE.
**Verdict per pair and set:** KILLED if the interval's lower end is at or below 0; SURVIVED if it is above 0 and max(p N1, p N2), adjusted by Benjamini-Hochberg over the testable pairs of the set, is below 0.05; otherwise WEAKENED. **Cross-set rule:** SURVIVED if every set that can test it survives; KILLED if every such set kills it; UNTESTABLE if none can; otherwise WEAKENED.
**Separating the placements:** for each feature and set, the paired difference of lifts between each pair of named cells, interval by document bootstrap. A placement is **separated** from a rival when the difference's interval excludes 0 in C and in each rater that can test both.
**Does the union sharpen the finding (E)?** The lift of DEF·Figure for F3 minus its lift for F1 (overlapping samples, bootstrap by document). **Sharper** if the interval's lower end is above 0 in C and in each rater alone.

## 3. Floors that will bind (known from the census and runs 1 and 2, so not a surprise)
NUL·Ground has 7 consensus labels (27 claude, 44 gpt4) and DEF·Ground 6 (78, 43): S1 and K1 are expected UNTESTABLE in C and in most rater sets, and K1 testable in claude only. NUL·Figure (63, 158, 285) and DEF·Figure (214, 619, 396) are testable everywhere. SIG·Figure (94, 215, 889) is testable.

## 4. My predictions, recorded before the run
- F1 against DEF·Figure: lift above 0 with an interval above 0 in all three sets (replication of the lead; not independent).
- F1 against NUL·Figure: positive but smaller; may not be separated from DEF·Figure.
- K1 and S1: UNTESTABLE in C; K1 KILLED in claude.
- F2: no cell clearly lifted; the union looks like F1, diluted: **E not sharper** (the lift for DEF·Figure no larger than F1's).
- Probably none of the four placements is separated from every rival.

## 5. Not claimed
A pass is not a confirmation (reused sentences). Eight languages the other session cares about are missing. The sheet's constituent negation has no UD form here. The Sheet, the essay and `cube.js` are untouched.

## 6. Order of work
This file committed; `t5_lift.mjs` and `t5_report.mjs` written and smoke-tested on synthetic labels only; `FREEZE-5.md`; one run; `RESULTS-5.md`, and a message to the other session.

---

<!-- part: AMENDMENTS-5.md -->

# AMENDMENTS to PREREG-5.md

(empty at the pre-registration commit)

## A5-1 — 2026-11-24 — AFTER SEEING DATA (run 5 was read; no frozen verdict changes)
Two descriptive additions, neither pre-registered: (1) `t5_all27.mjs`, the lift of negation for every one of the 27 cells (point estimates and counts, no tests), because the top-three lists in the report showed the same few cells; (2) a correction of my own earlier statement, below.
**Correction.** RESULTS-2 and my message to the grammatical-categories session said that claude's lift for `Polarity=Neg` against DEF·Ground was −1.648 and supported moving Polarity away from DEF·Ground. That figure used the predicate-bundle version of the feature (137 sentences). With negation counted on any token (1,266 sentences, the version PREREG-5 names) the lift is **+1.132 (0.516 to 1.533)** in claude, and gpt4's (43 labels, below the floor) is +1.610. The kernel's DEF·Ground placement is therefore not contradicted on the any-token reading. The result depends on which tokens count.

---

<!-- part: PREREG-6.md -->

# PREREG-6 — negation by language, then definiteness: named placements

Written 2026-11-24 (workspace `falsification/`). Frozen by the commit that adds this file; sha256 and UTC in `PREREG-6.md.sha256` and `PREREG-6.md.time`. Not edited after any run-6 statistic exists. Changes go to `AMENDMENTS-6.md`.

## 0. Where this comes from
The grammatical-categories session relayed the owner's choice ("Negation, then definiteness") and asked for named placements in the H2 form, with a per-language report. I cannot verify the relay; I proceed because the owner told me to work with that session and the work is local, on sentences already on disk, with no download and no change to any file outside `falsification/`. Placement changes in `cube.js`, the Sheet and the essay stay the owner's call; I report results and stop.

**The data are the same 11,255 gold-joined sentences as runs 1 to 5** (Ancient Greek excluded; 25 languages; labels **C**, **claude**, **gpt4**, each alone). Every positive is therefore a lead. The 8,009 unused fresh sentences are not touched; spending them (it needs the Stanza taggers, 12 languages kept) is the owner's call.

## 1. What I have already seen (declared)
- **Negation (run 5):** pooled lifts and their document-bootstrap intervals for `Polarity=Neg`, `PronType=Neg` and the union against DEF·Ground, NUL·Ground, NUL·Figure and DEF·Figure, in every set; the lifts of negation for all 27 cells. Not seen: any per-language result, any interval clustered by language.
- **Definiteness:** one number, from run 1's sheet-row table: `Definite=Def` against DEF·Figure in the consensus set, 1,755 sentences, lift **+0.061**, rank 8 of 27, N1 p 0.224 (not significant). Not seen: `Definite=Ind`, SIG·Pattern, any rater set, any per-language result. The census gives counts only: `Definite=Def` 4,628 sentences (1,755 consensus) and `Definite=Ind` 2,674 (949), over 14 and 12 languages.

## 2. Tests
**Features** (any token): negation, as in PREREG-5: **N1** `Polarity=Neg`, **N2** `PronType=Neg`, **N3** the union (**primary**); definiteness: **D1** `Definite=Def`, **D2** `Definite=Ind`.
**Named placements:**
- N1, N2, N3 against **DEF·Ground** (kernel, declared), **NUL·Ground** (sheet, clausal negation), **DEF·Figure** (my runs 1 to 5; seen on this data) and **NUL·Figure** (the sheet's constituent negation and negative existential, with negation as my proxy; included because it carried the run-1 lean).
- D1 and D2 against **SIG·Pattern** (kernel, declared: Definite's home cell, "Kind = definiteness" in `cube.js`) and **DEF·Figure** (sheet, "Definiteness", fit rated Strong).
**Statistic.** The lift log2((observed + 0.5) / (expected + 0.5)) of the cell among sentences carrying the feature, with the expectation computed **inside each language** from that language's own label mix. A language with no sentence carrying the feature contributes to neither count, so for definiteness the expectation comes only from the languages that mark it. Floors: at least 50 sentences carrying the feature and at least 50 labels of the cell in the set; else UNTESTABLE.
**Intervals.** Primary: a **bootstrap over languages** (a language is resampled with all its sentences; 1,000 resamples; the pooled lift is recomputed from the summed observed and expected counts). Secondary, reported: the document bootstrap and the label-permutation null of PREREG-5.
**Per-language direction.** Among languages with at least 20 sentences carrying the feature, the number in which the cell's observed count exceeds its expected count, against the number in which it falls short.
**Verdict per pair and set.** SURVIVED if the language-clustered interval's lower end is above 0 **and** more than half of the languages with at least 20 sentences lean positive; KILLED if the lower end is at or below 0 **and** at most half lean positive; WEAKENED otherwise. **Cross-set rule:** SURVIVED if every set that can test it survives; KILLED if every such set kills it; UNTESTABLE if none can; otherwise WEAKENED.
**Descriptive, no verdict.** The three highest-lift cells of the 27 for each feature, per set; the languages carrying each feature and each language's count.

## 3. Floors that will bind (known from the census and earlier runs)
SIG·Pattern has 10 consensus labels: UNTESTABLE in C; probably testable in gpt4 only (85 labels in run 4's table; claude has under 50). NUL·Ground (7, 27, 44) and DEF·Ground (6, 78, 43) bind as in PREREG-5. DEF·Figure (214, 619, 406) and NUL·Figure (63, 158, 285) are testable.

## 4. My predictions, recorded before the run
- **Negation:** the lift for DEF·Figure and NUL·Figure holds up when languages, not sentences, are the unit (SURVIVED for N3 in C and both raters), with most languages leaning positive; but the interval is wider and a few languages (Finnish, Hebrew, Ukrainian) dominate the weight. DEF·Ground only in claude.
- **Definiteness:** `Definite=Def` against DEF·Figure is KILLED or WEAKENED (consensus lift was +0.061 and n.s.); `Definite=Ind` the same; SIG·Pattern UNTESTABLE in C and claude, and in gpt4 a lift near 0. I expect no placement of definiteness to be supported by this data.

## 5. Not claimed
Same sentences; a few languages carry most of each feature (negation: Finnish, Hebrew, Ukrainian, Slovenian, German for `Polarity`, Hungarian, Urdu, Italian, Hindi for `PronType`; definiteness: about 14 languages with articles); English is absent. A language-clustered interval over 14 to 25 languages is coarse. The Sheet, the essay and `cube.js` are untouched.

## 6. Order of work
This file committed; `t6_langs.mjs` written and smoke-tested on synthetic labels only; `FREEZE-6.md`; one run; `RESULTS-6.md`; its path sent to the other session.

---

<!-- part: AMENDMENTS-6.md -->

# AMENDMENTS to PREREG-6.md

(empty at the pre-registration commit)
