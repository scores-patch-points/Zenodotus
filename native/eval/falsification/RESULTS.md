# Results, runs 1 to 6

The six results files joined in order, each unchanged below its `part` line. They name `results/` tables, `THEORY.md` and each other by the old file names; the tables and the theory note are on the archive branch (see `README.md`).

---

<!-- part: RESULTS.md -->

# RESULTS — a falsification attempt on the 18 non-Pattern cells

Run 2026-11-24, 06:17 to 06:49 UTC, one run of frozen code (tag `freeze-1`, commit 277d903, driver `run_all.sh`). Pre-registration `PREREG.md` (commit 7440c30, tag `prereg-1`), amendments A1 to A4 before any label was analysed, A5 after seeing the data (caveats only; **no frozen verdict was changed**). Nothing was pushed. The Sheet, the essay and `cube.js` were not touched; every change below is a proposal.

> **Updates after this was written** (the numbers and verdicts below are unchanged; commit `results-1`):
> - `RESULTS-2.md` re-tests the Ground half on each rater's own labels: 7 of 9 Ground cells KILLED, SIG·Ground WEAKENED, NUL·Ground still UNTESTABLE; no Ground cell has a marker that replicates in both raters.
> - `RESULTS-3.md` runs test 3a with Stanza: the table-derived clause cell from the tagger agrees with gold's in 94.8% of 1,200 sentences (macro κ 0.906), so the near-zero agreement with the raters is not annotation noise.
> - **Correction to section 3 (tests 1 and 2):** I said the morphological detector is order-blind, which puts H1 and H4 in tension. That held for gold features, which cannot change when words are shuffled. With a tagger that reads context the features are only partly order-blind (grammatical items kept 0.673 against 0.624 at chance; 5 of 12 languages clearly survive). The tension exists only in those languages.
> - The "SURVIVED" verdicts for the empty cells (section 1, A5) still rest on a weak marker search.

## 0. Read this first

**What the labels are.** The only per-clause cell labels on disk are two LLM raters' answers (`claude`, `gpt4`) to three plain questions per sentence, from the March 2026 lexical study (Corpus A). Every number is agreement with a named giver, never accuracy against truth; this is the repo's own rule [note reference removed from the published copy]. The unit is a whole UD **sentence**, not a clause.

**What was joined.** 19,764 classified sentences; 11,755 matched a local UD sentence exactly (26 languages; English, Russian, Turkish, Arabic, Japanese, Korean, French, Spanish and others do not match because their treebanks are not on disk; Sanskrit is not in the labelled set). Both raters agree on 7,756 sentences (the study's 7,808 includes 52 labelled by one rater only). Excluding Ancient Greek (where the table was fitted), the tested set is **4,393 consensus sentences in 25 languages**. Cell counts: Figure 3,509 (79.9%), Pattern 610 (13.9%), **Ground 274 (6.2%) spread over nine cells with 6 to 86 each**. That last fact decides a great deal below.

**Two things the brief assumed that are not so** (both stated in the PREREG before the run):
1. The repo has no clause-level feature detector. The table maps one feature value to one cell; nothing aggregates a clause. I defined one, **T** (plurality of the table cells of the predicate's grammatical features), and tested T. If you have another detector in mind, tests 1 to 3 should be re-run with it.
2. The "95.7% survived word shuffling" figure is about a *naive content classifier* being order-blind (`THE-MODULE-CENSUS.md:24`); it is not evidence that cells track moves. The run that produced it was not found on disk (**UNCHECKED, not reproducible**).

**Not run, and what is needed.**
- Test 3a (Stanza or UDPipe as independent labeler): neither is installed; needs `pip install stanza` and model downloads, which need your word. Gold UD annotation stood in as test 3b, named differently.
- Split by author: UD does not record authors here; leave-one-language-out (S2) stood in and is called that.
- Test 8b (separate the entity mappings): circular on current data, see section 4.
- H5 at clause grain: needs per-clause labels (at least 2,000 sentences with a main and a subordinate clause).

## 1. The table: 18 rows

Conventions. n = consensus labels carrying the cell (both raters agree; joined to UD; no Ancient Greek). **AUC** = within-language macro AUC of the grammatical-signal model G (obligatory features of the predicate and core arguments), five folds by document (S1), 500 full-pipeline permutations, 1,000 bootstraps; "q97.5" is the larger of the two permutation nulls (labels permuted within language, feature bundles permuted within language). **κ(T)** = Cohen's kappa of the table-derived clause cell against the label. **Lift** = log2 of observed over expected label count among clauses carrying the table's value, expected from each language's own label mix. **Ablation** = held-out log-likelihood lost per member clause (nats) when the cell is merged into its nearest neighbour, against the median of 200 merges into random cells. **κ rater** = kappa between the two raters over all 19,764 sentences. Floor: 50 labels. Verdict is the frozen rule (A3): components in brackets, S = SURVIVED, K = KILLED, U = UNTESTABLE, W = WEAKENED. `*` = see section 6 (A5).

| cell | tested | prediction | observed | verdict | what the data suggests instead |
|---|---|---|---|---|---|
| NUL·Ground | H2 (Mood=Imp, Aspect=Imp) | imperatives and imperfectives over-represented | n = 7 (0.16%). Mood=Imp: 40 clauses. Aspect=Imp lift +0.155 (−1.03 to 0.49), observed 1 / expected 0.8, n = 544. T gives it to 27 clauses; κ(T) −0.003. κ rater 0.190 (0.098 to 0.288) | **UNTESTABLE** (H1 U, 3b U, H2 U, abl U) | Below the floor. At this rate 50 labels need about 31,000 consensus sentences. Rater sets have 27 (claude) and 44 (gpt4). |
| NUL·Figure *(empty)* | H3, H1, ablation | no grammatical marker; a distinct cell | n = 63. AUC 0.358 (0.302 to 0.599), q97.5 0.599: no signal. Best marker F:Polarity=Neg z 6.5, adjusted p 0.19, 13/22 languages; either-rater (162 positives) adjusted p 0.47. Merge cost 0.200 (0.072 to 0.399) against random median 0.267: distinct. κ rater 0.270 | **WEAKENED** (H1 K, H3 S*, abl S) | Negation leans toward it (the sheet's "constituent negation" proposal) but not significantly. The strong negation signal is on DEF·Figure. |
| SIG·Ground | H2 (Person=1, Case=Loc, Voc, Dual) | first person, locative lift it | n = 15. Case=Loc lift +1.776 (0.000 to 2.615), observed 2 / expected 0.2, n = 336, p 0.012: the only table value whose own cell ranks first with p < 0.05, resting on 2 clauses. Person=1 −0.282 (−2.47 to 1.30), rank 16/27. Any-token Case=Loc (n = 743): rank 1/27, lift +1.196, p 0.048 (not significant after correction). κ rater 0.139 | **UNTESTABLE** (all four U) | The locative is the best-supported placement of the whole table, on very few clauses. |
| SIG·Figure | H2 (Person=2, Number=Sing), H1, 3b | second person, singular | n = 94. AUC 0.538 (0.444 to 0.606), q97.5 0.562; 7/7 languages above 0.5, 0 beat their own null. κ(T) −0.027 (−0.032 to −0.022). Person=2 lift −1.353 (−3.32 to −0.035), rank 26/27, n = 105; Sing +0.099, rank 7. Pooled +0.043 (−0.139 to 0.184). Merge into CON·Figure costs 0.694 (0.453 to 0.997) against 0.454: distinct. κ rater 0.149 | **KILLED** (H1 K, 3b K, H2 K, abl S) | A distinct region of feature space with unreliable labels; second person is under-represented in it, not a marker. |
| INS·Ground *(empty)* | H3, H1, ablation | no marker; a distinct cell | n = 52 (142 either rater). AUC 0.464 (0.262 to 0.604), q97.5 0.604. Best marker L:grad adjusted p 0.196 (either-rater 0.170). Merge into SEG·Figure or SYN·Figure costs 0.016 (−0.095 to 0.129) against median 0.214: **costs nothing**. κ rater 0.294 | **KILLED** (H1 K, abl K, H3 S*) | Not separable from its Structure·Figure neighbours on grammar. Merge or drop. |
| INS·Figure | H2 (Person=3), H1, 3b | third person marks it | n = 771. AUC **0.608** (0.582 to 0.640), q97.5 0.515: 22/22 languages above 0.5, 13 beat their null; both raters beat their nulls (0.586, 0.570). T gives it to 30 clauses, κ(T) −0.011 (−0.018 to −0.003). Person=3 lift −0.030 (−0.104 to 0.027), rank 18/27, n = 2,548. Merge cost 0.121 against median 0.123: distinct, narrowly. Markers: Aspect=Perf z 9.8 (8/24 languages), U:NUM z 8.9 (22/24), NumType=Card (21/24). κ rater 0.446 | **KILLED** (H1 S, 3b K, H2 K, abl S) | The clearest grammatical signal of the 18, but it comes from counting and perfective aspect, not from third person. Perfective ranks 2nd for this cell (+0.55) and 15th for the table's INS·Pattern. |
| SEG·Ground | H2 (Case=Abl) | ablative marks it | n = 22. Case=Abl: 7 clauses. κ rater 0.232 | **UNTESTABLE** | Below the floor. |
| SEG·Figure | H2 (Case=Nom), H1, 3b | nominative marks it | n = 178. AUC 0.496 (0.452 to 0.552), q97.5 0.526. κ(T) −0.012 (−0.021 to −0.004). Nom lift −0.112 (−0.296 to 0.063), rank 22/27, n = 1,777; subjects (R:nsubj, n = 3,811) rank 25/27, lift −0.148. Merge cost 0.207 against 0.187: distinct. κ rater 0.337 | **KILLED** (H1 K, 3b K, H2 K, abl S) | Subjects and nominatives are slightly under-represented in the cell. It is a distinct cell without a grammatical claim that holds. |
| CON·Ground | H2 (Dat), H1, ablation | dative marks it | n = 86. AUC **0.619** (0.525 to 0.704), q97.5 0.578; 8/8 languages above 0.5; both raters beat their nulls. Dat lift +0.782 (−0.219 to 1.365), observed 7 / expected 3.9, **rank 1/27**, p 0.080, n = 267. κ(T) 0.046 (−0.006 to 0.104), q97.5 0.027. Merge into INS·Pattern or CON·Pattern costs 0.054 against median 0.485: **costs nothing**. Any-token R:conj (clause coordination, n = 1,766): rank 1/27, lift +0.535, p 0.002. κ rater 0.236 | **KILLED** (H1 S, 3b K, H2 K, abl K) | Real but weak signal, and the dative does top its ranking without reaching significance. The best-supported marker is coordination of clauses, a row the sheet proposed. The cell is not separable from CON·Pattern. |
| CON·Figure | H2 (Acc), H1, 3b | accusative marks it | n = 1,231 (28%). AUC 0.508 (0.489 to 0.533), q97.5 0.513. T gives it to 13 clauses, κ(T) −0.001. Acc lift +0.056 (−0.042 to 0.166), rank 9/27; direct object (R:obj, n = 2,753) rank 17/27. Merge into SEG·Figure costs 0.030 against 0.053: **costs nothing**. Markers U:PROPN z 9.3 (21/24 languages), R:flat (16/24), Polarity=Neg depleted (19/24), all adjusted p 0.002. κ rater **0.469** (highest) | **KILLED** (all four K) | The most reliably labelled cell: sentences about named particulars. Syntax and word class mark it (R+U AUC 0.650), not accusative (G 0.508). |
| SYN·Ground *(empty)* | H3 | no textual marker; a real move | n = 29 (176 either rater). Raters agree on **48** sentences against **2.95** expected if independent, κ 0.194 (0.144 to 0.243), spread over 24 languages (at most 4 each). Best marker F:Degree=Cmp z 6.7, adjusted p 0.19 (6/15 languages); either-rater best L:albanija adjusted p 0.044 (2/23 languages, a lexical item). H1, 3b, ablation: n < 50 | **SURVIVED*** (H3 only) | A real labelling category (agreement 16 times independence), no trace found, **not shown absent**: the search finds replicating markers for only 3 of the 13 filled cells, those the table says carry grammatical signals (section 6). |
| SYN·Figure | H2 (VerbForm=Inf), H1, 3b | infinitive | n = 155. AUC 0.506 (0.454 to 0.588), q97.5 0.533 (rater sets beat their nulls: 0.581, 0.532). κ(T) −0.002. Inf lift +0.335 (−0.576 to 0.851), rank 11/27, n = 270; any-token Inf (n = 946) rank 6, +0.486, p 0.006. Merge into INS·Figure costs 0.177 against 0.247: distinct. κ rater 0.243 | **KILLED** (H1 K, 3b K, H2 K, abl S) | Direction right, size small; relations and word class carry it (R+U 0.644 against G 0.506). |
| DEF·Ground *(empty; Polarity declared)* | H3 | no marker | n = 6. T gives it to 6 clauses (Polarity). Either-rater (78 positives): best marker L:àdduna adjusted p 0.048, 1/22 languages. κ rater 0.139 | **UNTESTABLE** | Polarity=Neg's signal goes to DEF·Figure (next row), not here. |
| DEF·Figure *(empty; NUM declared)* | H3, H1, ablation | no grammatical marker | n = 214. AUC 0.581 (0.526 to 0.623), q97.5 0.529, 17/19 languages above 0.5. Markers: **F:Polarity=Neg z 14.3, adjusted p 0.002, 19/23 languages**; R:cop 15/23; U:PART 14/23. Either-rater (621): Polarity=Neg z 17.6 (20/24), R:cop 22/24, R:advmod 21/24. Any-token R:cop (n = 666): rank 4/27, lift +0.930, p 0.002. R+U AUC 0.717. Merge into EVA·Figure costs 0.061 against 0.162: **costs nothing**. κ rater 0.380 | **KILLED** (H1 S, H3 K, abl K) | The "empty" cell has the strongest grammatical marker of the five: negation, copular and predicative clauses, particles. The sheet's "equative and predicative → DEF·Figure" agrees. It is not separable from EVA·Figure. |
| EVA·Ground | H2 (Mood=Ind) | indicative marks it | n = 45 (rater sets 238 and 191). T gives it to **2,113 of 4,393 sentences (48%)** through Mood=Ind, yet 45 (1%) carry the label. Mood=Ind lift −0.075 (−0.285 to 0.113), rank 24/27, n = 3,079. Rater-level AUC 0.554 and 0.562 against nulls 0.530 and 0.530. κ rater 0.204 | **UNTESTABLE** | The table's most frequent assignment is the label's rarest. The indicative behaves as the unmarked default, not as a cell. |
| EVA·Figure | H2 (Voice=Act, Tense=Pres), H1, 3b | active, present | n = 689. AUC **0.572** (0.547 to 0.595), q97.5 0.515; 20/22 languages above 0.5, 8 beat their null; both raters beat theirs. T gives it to 1,289 clauses, κ(T) −0.029 (−0.063 to 0.004). Pooled lift −0.005 (−0.055 to 0.051): Act +0.022 (rank 11), Pres −0.031 (rank 19). Merge into DEF·Figure costs 0.019 against 0.063: **costs nothing**. Markers R:ccomp z 9.0 (21/24), R:mark (21/24), quotation marks (16/24). κ rater 0.407 | **KILLED** (H1 S, 3b K, H2 K, abl K) | Marked by complement clauses and quotation, not by tense or voice. |
| REC·Ground | H2 (Voice=Mid) | middle voice marks it | n = 12. Voice=Mid: 27 clauses. Rater-level AUC gpt4 0.605 (null 0.569), claude 0.506 (null 0.554). κ rater 0.111 (lowest) | **UNTESTABLE** | Below the floor; the least reliably labelled cell. |
| REC·Figure | H2 (Voice=Pass), H1, 3b | passive marks it | n = 114. AUC **0.429** (0.388 to 0.534): below chance. κ(T) +0.008 (−0.020 to 0.046). Pass lift −0.396 (−2.135 to 0.531), rank 19/27, n = 248, observed 5 / expected 6.7. Merge into EVA·Figure costs 0.063 against 0.208: **costs nothing**. No marker (best R:obl:patient adjusted p 0.88). κ rater 0.228 | **KILLED** (all four K) | The passive does not mark it, and it is not separable from EVA·Figure. |

**Tally of the frozen verdicts:** KILLED 10 (SIG·Figure, INS·Ground, INS·Figure, SEG·Figure, CON·Ground, CON·Figure, SYN·Figure, DEF·Figure, EVA·Figure, REC·Figure), WEAKENED 1 (NUL·Figure), SURVIVED 1 (SYN·Ground, on a weak search), UNTESTABLE 6 (NUL, SIG, SEG, DEF, EVA, REC at Ground).

Reading the KILLED rows correctly: the combined verdict counts two different questions (A5.5). Four of the ten (INS·Figure, CON·Ground, DEF·Figure, EVA·Figure) show a real grammatical signal (AUC 0.57 to 0.62, replicated in both raters and in most languages) and are KILLED because the *table's own placement* of their grammar failed and, for three of them, merging them into a neighbour costs nothing. None of the 18 has a table value whose cell is confirmed.

## 2. The seven hypotheses

| hypothesis | verdict | the numbers |
|---|---|---|
| **H1** Obligatory signals (case, person, number, mood, voice, tense, aspect, verb form) mark the cell | **KILLED** for 7 of the 11 testable cells; 4 survive weakly | Held-out AUC of G over 11 cells with at least 50 labels: mean 0.516. Survivors: INS·Figure 0.608, CON·Ground 0.619, DEF·Figure 0.581, EVA·Figure 0.572. The same cells with relations and word classes added (G+R+U): mean 0.602; syntax alone (R+U) beats G in 20 of 22 languages. The signal is the clause's construction, not its obligatory morphology |
| **H2** `CELL_OF_GRAMMAR` is right for the 13 filled cells | **KILLED**: 0 of 8 testable cells survive | Of 31 table values, 22 have at least 50 clauses; none has a lift interval wholly above 0 (Case=Loc touches 0.000, on 2 clauses). Three are significantly *negative*: Case=Gen −0.943 (−2.42 to −0.18), Person=2 −1.353 (−3.32 to −0.035), VerbForm=Part −0.729 (−1.49 to −0.10); Case=Ins −0.731 reaches 0.000. The table's own cell ranks first for 2 values (Dat, Loc), top 3 for 3 of 22. Ancient Greek, where it was fitted, excluded |
| **H3** Five cells have no grammaticalized signal | **KILLED** for DEF·Figure; **not detected** for NUL·Figure, INS·Ground, SYN·Ground (weak search); DEF·Ground UNTESTABLE | `universal-grammar.js` already declares placements into DEF·Ground, DEF·Figure and SYN·Ground; only NUL·Figure and INS·Ground are empty there. DEF·Figure has a replicating marker (negation, copula, particles). Section 6 on the search's sensitivity |
| **H4** Cells classify moves, never content | **not killed, not supported** | L (lemmas, pooled over languages) mean AUC 0.474, below chance; beats its null in 4 of 11 cells; never at least as good as G+R+U. The test could not show content effects across languages (A5.2). In the other direction, the earlier embedding sniffer (recorded in a private session note, checked as a note) shows a word's meaning predicting its operator |
| **H5** Grain follows clause rank | **KILLED in this form**; clause grain UNTESTABLE | Sentence level, consensus: odds ratio 1.04 (0.78 to 1.34), p 0.35; Ground share 6.2% with a subordinate clause against 6.3% without. Raters: claude 1.03 (0.92 to 1.16); gpt4 1.13 (0.99 to 1.28, p 0.034). With the earlier clause-rank test on CorefUD (macro κ −0.0135, 95% −0.0184 to −0.0085; its results file was opened) two tests at different units give no support |
| **H6** The 18 are not just the 9 restated | **SURVIVED**, small | Label level: NMI(operator; grain) 0.021 (0.017 to 0.030); knowing the operator leaves 96% of the grain's uncertainty. Feature level: 18 cells beat 9 operators by +0.048 nats per clause (0.033 to 0.065), about 10% of the 0.488 the 18 gain over one class; for 27 against 9: +0.097 (0.079 to 0.116). The independence of the two axes is built into the instrument, which asks three separate questions |
| **H7** The 110-concept map is mostly right | **KILLED** | 53 rows have a UD probe and at least 50 clauses; 2 are right (top 3 and corrected p < 0.05): Demonstrative → DEF·Figure and Coordination of clauses → CON·Ground. Repo-today rows 0 of 31; proposed 2 of 22. Wilson 95% 0.010 to 0.128 against the 0.5 needed. Blind placers (test 10 below) agree with the sheet on 8 to 11% of repo-today rows and 28 to 30% of proposed rows |

## 3. Tests 1 to 7, what each showed

**Tests 1 and 2 (controls, held-out).** Every number above is on the held-out fold, folds by document (UD `newdoc`, else blocks of 100 sentences), never by sentence. All signals were compared with label-permutation and feature-permutation nulls within language. The third control (shuffle words within the clause) is **N/A** for order-free feature families: gold features do not change when the surface is shuffled, so the control cannot be failed or passed; the honest version needs a tagger (test 3a). On the order family O (root position, final punctuation) every cell is at chance (AUC 0.44 to 0.53, below the shuffled null's 97.5th percentile). By the repo's own criterion (survival under shuffling marks a content reader) the morphological detector is order-blind; H1 and H4 are in tension.

**Test 3b, table-derived clause cell against the labels.** Macro κ(T) over the 13 cells T can produce: **−0.003**. Overall agreement 5.0% against 28.0% for always saying the modal cell; T is "none" for 7.5%. T never produces NUL·Figure, INS·Ground, SEG·Ground, SYN·Ground or DEF·Figure. With the relation cells added (T3) macro κ −0.0007; without case (T2) −0.006.

**Test 3c, reliability ceiling.** Rater-against-rater κ over 19,764 sentences: CON·Figure 0.469, INS·Figure 0.446, EVA·Figure 0.407, DEF·Figure 0.380, SEG·Figure 0.337, then 0.11 to 0.29 for every Ground cell (REC·Ground 0.111, DEF·Ground 0.139, SIG·Ground 0.139, SYN·Ground 0.194, NUL·Ground 0.190, EVA·Ground 0.204, SEG·Ground 0.232, CON·Ground 0.236, INS·Ground 0.294). Intervals exclude 0 everywhere. No labeler can show more agreement with a cell than the raters show with each other.

**Test 4, cross-language (leave-one-language-out).** 22 languages have 100 or more consensus sentences. Of the six you suggested: Mandarin tested; Turkish (1 sentence), Russian (not joined), Sanskrit (not in the labelled set), Yoruba (75) and Swahili (37) not testable. Joined and typologically spread: Finnish, Hungarian, Basque, Tamil, Hindi, Hebrew, Indonesian, Wolof. Macro AUC by channel, Mandarin: morphology (G) **0.525**, relations and word classes including particles (R+U) **0.660**, word order (O) **0.503**. So in Mandarin any signal enters through relations and word classes, not through word order, and the table's morphological features are near chance. Across all 22 languages R+U beats G in 20 (Gothic the exception, Basque tied). Per cell, the number of languages in which G beats that language's own null: INS·Figure 13/22, EVA·Figure 8/22, DEF·Figure 3/19, CON·Figure 2/22, SEG·Figure 2/20, CON·Ground 1/8, every other 0. A cell that works in a majority of languages: none, though INS·Figure comes closest. Which relations or particles carry the Mandarin signal was not resolved (no per-feature weights were extracted).

**Test 5, rival ontologies (held-out mean log-likelihood of the feature vector, nats per clause).** Ground and Figure sentences (n = 3,783): one class −31.297; 9 operators −30.857; 2 grains −31.244; **18 cells −30.809**; random 18-way partitions −31.219 (range −31.236 to −31.200); **EM with 18 clusters −26.374**. The cells beat the operators (+0.048, 0.033 to 0.065) and the random draws; EM beats the cells by 4.4 nats. All 27 (n = 4,393): operators −30.923, 3 grains −31.215, 27 cells −30.826, EM −26.555. By your rule, (e) winning means the 18 are not earned as a distinct layer. I said before the run that EM would win because it optimises the very criterion it is scored on; what matters more is that its clusters barely recover the cells: NMI 0.024 (null 97.5th percentile 0.019), ARI 0.002 (0.001). The grammar-feature structure the data carries is large, and it is not the cell structure.

**Test 6, ablation** (table rows above). Costs nothing: INS·Ground, CON·Ground, CON·Figure, DEF·Figure, EVA·Figure, REC·Figure. Distinct: NUL·Figure, SIG·Figure, INS·Figure (narrowly), SEG·Figure, SYN·Figure. Six Ground cells UNTESTABLE (under 50 members). The neighbours are informative: DEF·Figure and EVA·Figure are each other's nearest neighbour, REC·Figure and NUL·Figure also point at EVA·Figure, INS·Ground points at SEG·Figure, SYN·Figure and SYN·Pattern, CON·Ground at INS·Pattern and CON·Pattern.

**Test 7, empty-cell probe.** Marker search over every feature value, relation, word class, punctuation form, lemma (document frequency at least 10), word-order and length feature, language-stratified, family-wise by max-statistic permutation. The 13 filled cells served as positive controls: 7 show a family-wise marker, but only **3** (CON·Figure, EVA·Figure, INS·Figure) show one that points the same way in more than half the languages; the others are single-language items (a Croatian word, one language's progressive). Results for the five: DEF·Figure has strong grammatical markers (killed H3); NUL·Figure, INS·Ground, SYN·Ground show none; DEF·Ground has 6 positives. **SYN·Ground**: 48 sentences where both raters say it, against 2.95 expected if independent, over 24 languages; no marker at 29 consensus or 176 either-rater positives except a single lexical item. It is a stable label with no textual trace found at this size. It is not shown to be an act without a trace, and not shown to have one.

## 4. Tests 8, 9, 10

**Test 8, entity typing.** The repo classifier types Ground-dominant referents emanon and Figure-dominant protogon (`referents/index.js:29-30,62-63`, opened by grep only); the wiki's own mapping was not opened (**UNCHECKED**). The lexical report says protogon is "Pattern-dominant" and rises "from about 15% to about 42%". Computed from the consensus labels: Pattern share is **15.2%** in Corpus A and **51.4%** in Corpus B; Figure share is 78.6% in A and **42.5%** in B. So the 15% matches Pattern and the 42% matches Figure; **no single mapping reproduces both of the report's numbers** from these shares. That is all this data can say. Separating the mappings (8b) needs referents with an entity type assigned independently of their grain mix; the classifier defines the type by the grain mix, so any test now is circular. Data needed: a per-referent stage label from outside the grain count (for example your hunch, candidate, commitment history with dates) and each referent's admitted-act terrains from a read. **UNTESTABLE.**

**Test 9, the three extension roles.** Method A (clauses carrying a time, cause or purpose marker in gold UD): kāla 119 clauses, hetu **7**, prayojana **0**; the last two UNTESTABLE for want of treebanks that mark them. The method's calibration on the six known case-roles fails: it recovers the table's cell for 1 of 5 testable (Loc: rank 1, p 0.048); Dat rank 5, Nom 22, Acc 17, Ins 26; Abl has 25 clauses. A method that cannot place the known six cannot place the three. Method B (the two blind placers, who saw only the cell definitions): **hetu → CON·Figure** (Strong, Medium), **prayojana → CON·Figure** (Medium, Medium), **kāla → CON·Ground** (Opus) or **DEF·Ground** (Haiku). Both placers put the Ground grain on kāla and agree on CON for the other two, the cell the table gives the direct object (karman). The kernel's declared SYN·Ground (through advcl) was chosen by neither; the sheet leaves all three without a cell. Weak evidence: two models of one family.

**Test 10, blind placement** (two placers, Opus and Haiku, zero tool calls each, shown only the operator, grain, terrain and stance definitions and each concept's name and family; 120 rows including the sheet's 110 and my 10).
- Exact agreement with the sheet: repo-today rows **3/36 and 4/36**, proposed rows with a cell **20/67 and 19/67** (chance 1/27 = 3.7%). Operator-only: 11 and 13 of 36; 35 and 29 of 67. Grain-only: 14 and 14 of 36; 46 and 47 of 67.
- The positive control went the wrong way: rows the repo says were *measured* (Greek endings) agree *less* with a reading of the cell definitions than rows only proposed. The measured table cannot be derived from the cell meanings.
- The placers agree with each other on 13 of 36 and 31 of 67 rows. Each said NONE once in 120 (phonology), and for the sheet's 7 "no cell" rows each said NONE once. **The grid absorbs everything**, so holes cannot be found by asking whether a phenomenon fits.
- The ten phenomena I wrote down as "fit no cell" (committed in `holes.md` first): by the frozen rule 5 are holes (X03 speaker-sex marking, X04 possessive classifiers, X05 avoidance registers, X07 motion-event framing, X08 numeral base systems); all five are "three different placements", none is "both said none". X01 associated motion and X02 ideophones got the same cell from both placers (SYN·Figure, SIG·Figure); X06 and X09 landed where I put them, X10 with one placer. Read these as **indeterminate placements**, not as phenomena missing from the cube.

## 5. Deliverables 2, 3, 4

### 5.1 The cells least likely to be real, ranked (evidence in the table)
1. **INS·Ground** (empty). AUC 0.464; merging into a neighbour costs 0.016 against 0.214; no marker; κ 0.294.
2. **REC·Figure.** AUC 0.429, below chance; all four tests killed; merge cost 0.063 against 0.208; no marker; κ 0.228.
3. **The DEF·Figure / EVA·Figure pair.** Each costs almost nothing to merge into the other (0.061, 0.019). DEF·Figure has the strongest grammatical marker of any cell, and both carry R:cop.
4. **CON·Ground as distinct from CON·Pattern.** Merge cost 0.054 against 0.485; dative fails; the clause-coordination signal is real.
5. **CON·Figure as distinct from SEG·Figure.** Merge cost 0.030 against 0.053; accusative fails; but the highest reliability (κ 0.469) and a replicating marker (names), so it is a label the raters make, not a grammatical cell.
6. **SYN·Figure and NUL·Figure.** Distinct in feature space; the consensus signal is at or below chance; the rater sets show a weak one for SYN·Figure.
7. **SYN·Ground** cannot be ranked: a real label with no trace, at too few positives.
8. **The six remaining Ground cells** (NUL, SIG, SEG, DEF, EVA, REC) cannot be ranked: 6 to 45 consensus labels each.

Most likely real: INS·Figure (AUC 0.608, κ 0.446, replicating markers), then EVA·Figure, DEF·Figure and SIG·Figure as distinct regions, each with a signal that is not the table's.

### 5.2 A proposed revised 18 (proposals; each tied to a failed or passed test)
| change | type | tied to | strength |
|---|---|---|---|
| Polarity=Neg: DEF·Ground → **DEF·Figure** | move | H3 killed (z 14.3 and 17.6, adjusted p 0.002, 19/23 and 20/24 languages); DEF·Ground has 6 labels | strong on this data |
| Aspect=Perf: INS·Pattern → **INS·Figure** | move | perfective lift −0.30 (rank 15) for INS·Pattern, +0.55 (rank 2) for INS·Figure; z 9.8 | weak (8/24 languages) |
| Person=3 leaves INS·Figure; Mood=Ind leaves EVA·Ground (no cell: the unmarked default) | drop two table values | H2: lifts −0.030 (rank 18) and −0.075 (rank 24); T puts 48% of clauses in a cell holding 1% of labels | strong |
| Case=Gen (CON·Pattern), Person=2 (SIG·Figure), VerbForm=Part (SEG·Pattern) flagged | contradicted | H2: lifts −0.94, −1.35, −0.73 with intervals below 0 | moderate; small counts |
| **Merge DEF·Figure + EVA·Figure + REC·Figure** into one Interpretation·Figure cell | merge (−2) | ablation: mutual nearest neighbours at 0.061, 0.019, 0.063 against random medians 0.162, 0.063, 0.208; REC·Figure AUC 0.429 | moderate; caveat A5.4 |
| **Merge INS·Ground** into SEG·Figure or SYN·Figure | merge (−1) | H1 K, ablation 0.016 against 0.214, no marker | moderate |
| **Merge CON·Ground** into CON·Pattern, keeping clause coordination as its marker | merge (−1) | ablation 0.054 against 0.485; dative not significant; R:conj rank 1, p 0.002 | moderate |
| Keep SIG·Ground's locative, NUL·Figure's negation as hypotheses | keep, untested | Loc rank 1 (p 0.012 on 2 clauses; p 0.048 on 743); negation trend, adjusted p 0.19 | weak |
| No split is supported | none | no cell shows two replicating, separable marker clusters on this data | n/a |

Result: 14 cells (18 − 2 − 1 − 1), **6 of them provisional because untestable** (the Ground cells). I would not drop CON·Figure or merge it into SEG·Figure on this evidence alone (A5.4, and it has the best label reliability).

### 5.3 The strongest argument against the 18 as a layer, as its best critic would write it
The 27 cells are the product of three questions put to a language model, so the finding that operator and grain are independent (NMI 0.02) is the questionnaire's, not the world's; and within that product the Ground half, which is the 18's novelty, barely exists: Ground is 6% of the sentences the raters agree on, spread over nine cells with 6 to 86 each, labelled with inter-rater κ of 0.11 to 0.29, so six of the nine cannot be tested at all and the other three show no marker that survives. What grammatical signal there is sits in the clause's construction (relations and word classes, AUC about 0.60), not in the obligatory morphology the table names (AUC 0.52; macro κ of the table-derived clause cell with the labels −0.003, 5% agreement against 28% for always saying the modal cell); not one of 22 testable table values has its cell confirmed, and three are significantly contradicted. A data-driven 18-way clustering of the same features beats the 18 cells by 4.4 nats per clause and does not recover them (NMI 0.024), the grain adds 0.048 nats where the operator alone adds 0.44, and six of the 18 cells cost nothing to merge into a neighbour. Two blind readers given only the cell definitions agree with the sheet's own measured rows 8 to 11% of the time, say "none" once in 120, and gave five of ten deliberately awkward phenomena three different placements (mine and theirs): the grid fits everything and so is refuted by nothing. Since the repo's own rule is that a cell is the move a perceiver makes and is never scored against gold, the only thing these tests could vindicate was a consequence outside the perceiver (the grammar), and that consequence failed.

## 6. Caveats found after the data (A5), without changing any verdict
- **H3 "SURVIVED" for NUL·Figure, INS·Ground, SYN·Ground** rests on a search that finds a replicating marker for only 3 of the 13 known-marked cells. Under a stricter control rule those verdicts would be UNTESTABLE. The frozen rule stands in the table.
- **H4 "not killed"** is not support: lemma features cannot generalise across 25 languages at the document-frequency floor.
- **The two-grain comparison** in test 5 lacks a matching random 2-way control.
- **"Costs nothing" for large cells** (CON·Figure, EVA·Figure, INS·Figure, SEG·Figure) is the weakest reading of ablation.
- **Consensus selects prototypical sentences**: Ground cells are rare there partly by selection. The rater sets are larger (for example EVA·Ground 238 and 191, SYN·Ground 176 either-rater) and show weak positive signals for EVA·Ground, REC·Ground (gpt4) and SYN·Figure that consensus hides. A re-run on rater-level labels would answer whether the Ground half is testable at all.
- **Descriptive near-hits** (not counted): Loc → SIG·Ground (rank 1, p 0.048), Infinitive → SYN·Figure (rank 6, p 0.006), cop → DEF·Figure (rank 4, p 0.002), Numeral → SEG·Figure (rank 4, p 0.002). Eight of 53 rows have positive lift and p < 0.05 for the sheet's cell.

## 7. Precedents and sources
- **CHECKED (opened this session):** `cube.js`; `universal-grammar.js`; the 110-row transcription in `identity/novels/grain-by-clause-rank/sheet-vs-kernel.mjs`; `THE-27-CELLS.md` section 1; `THE-MODULE-CENSUS.md:24`; `CALLIMACHUS-SHAPE.md:163`; `THE-MORAL-HELIX.md:23,654`; `REALITY-LEVELS-SPEC.md:355-368`; `grain-typing.js` header; `consolidated_analysis.txt`; `grain-by-clause-rank/RESULTS` (first 40 lines); the study's `classified.jsonl` and `exemplar_report.txt` (operator definitions).
- **Taken from private session notes, results files not reopened:** the PUD cell-profile test (NOT SUPPORTED), the sheet-edits test, the ablation-sniffer series.
- **UNCHECKED (recalled, no source opened):** Talmy and Hopper on clause rank and foreground, Tesnière, Fisher's null, saptabhaṅgī detail, the genitive absolute, Kratzer as restrictor, Pāṇini's kāraka definitions beyond the repo's list, every language fact in `holes.md`, the wiki (experientialontology.org), the pasted "Grammar to cube" sheet itself (only its repo transcription), and the original 95.7% run.

## 8. Reproduce
From `falsification/`: `node 01_join.mjs` (writes `data/joined.jsonl`, 11,755 sentences), then `./run_all.sh` (the one run, about 32 minutes on 8 cores), `node blind/score.mjs`, `node t_report.mjs` (builds `results/REPORT.md`, the full tables). Inputs and their sha256: `INPUTS.sha256`; code hashes: `FREEZE.md`. Result files (first 16 hex of sha256): `s1-C.json` 3cef695d99b39564, `s1-claude.json` e41b0d67f4aba231, `s1-gpt4.json` e3c368d35313d5d5, `s2-C.json` 3bd52fd48dc9b748, `kappa.json` a5152d5ed6c5a836, `lift.json` a6e43b90a2cfc27f, `rivals.json` c17b33b254f944da, `empty.json` f46b22d4d5860b3e, `misc.json` 560766f0f66e2dc9, `blind.json` 8e8ea2d80c8a1eef, `verdicts.json` 8fad407378254994. Raw blind answers: `blind/answers-opus.json`, `blind/answers-haiku.json`. Ancient Greek was excluded from every test of the table because the table was fitted there; it is reported nowhere here.

---

<!-- part: RESULTS-2.md -->

# RESULTS-2 — the Ground half, on each rater's own labels

Run 2026-11-24, 15:20 to 15:57 UTC, one run of frozen code (tag `freeze-2`, commit a9b8805). Pre-registration `PREREG-2.md` (commit 1ca418a, tag `prereg-2`). One amendment after the data (`AMENDMENTS-2.md`, A2-1: caveats only, **no frozen verdict changed**). Nothing pushed; the Sheet, essay and `cube.js` untouched. Full tables: `results/REPORT-2.md`.

## 1. Short answer

**The Ground half does not hold up as nine separable, grammatically marked cells.** Of the nine: 1 UNTESTABLE (NUL·Ground, 27 and 44 labels), 1 WEAKENED (SIG·Ground), 7 KILLED (INS, SEG, CON, SYN, DEF, EVA, REC). Five of the six cells that run 1 could not test (SIG, SEG, DEF, EVA, REC at Ground) are now testable in at least one rater, and none gains support; NUL·Ground is still below the floor.
- **No Ground cell has a family-wise marker that replicates in either rater.** Every replicating marker belongs to a Figure cell.
- **The kernel's Ground placements fail in both raters**, with two partial exceptions. Case=Loc → SIG·Ground replicates in claude only (+1.211, 0.466 to 1.914, rank 1/27, p 0.008) and not in gpt4 (+0.166, rank 9, p 0.49). Aspect=Imp → NUL·Ground lifts it in gpt4 only. Mood=Imp → NUL·Ground is significantly *negative* in both raters.
- **Every Ground cell that a rater can test merges into a neighbour at less than the cost of a random merge, in that rater.** Often the neighbour is a Pattern cell.
- **One signal replicates in both raters**: within the CON operator, grammar separates Ground from Figure sentences (AUC 0.567 and 0.577 against nulls 0.519 and 0.520). It is small, and it lives more in relations and word classes (R+U 0.650 and 0.585) than in morphology.

This run is on the **same 11,755 sentences** as run 1, scored against different labels, so any positive here is a lead, not an established result. The raters are two models; replication between them is not independent annotation. Their labels for Ground cells are unreliable (inter-rater κ 0.11 to 0.29, run 1), which weakens every "no effect" below.

## 2. What is fresh and what is reused

Reused (seen in run 1, printed beside the new verdicts, **not counted in them**): the rater-level AUC of G for each cell and its null. With rater labels G beat its null for EVA·Ground (0.554 and 0.562 against 0.530 and 0.530) and CON·Ground (0.565 and 0.558 against 0.520 and 0.514), for REC·Ground in gpt4 only (0.605 against 0.569), and not for SIG, INS, SEG, SYN, DEF at Ground (SEG·Ground below chance at 0.409 and 0.361).

Fresh: lifts of every kernel placement into a Ground cell (39 values, measured and declared), the marker search with a replication rule, ablation at rater level, the Ground-versus-Figure contrast inside each operator, rival ontologies and leave-one-language-out at rater level.

## 3. The nine Ground cells

Components follow `PREREG-2.md` section 2. **B** = pooled lift of the cell's kernel values (log2, interval); **D** = loss when the cell is merged into its nearest neighbour, against the median of 200 random merges (the neighbour in brackets); **E** = within-language AUC of G for "Ground rather than Figure" among that operator's sentences (interval; null 97.5th percentile). Pairs are claude / gpt4. S = SURVIVED, K = KILLED, W = WEAKENED, U = UNTESTABLE. The marker search (**C**) was not sensitive in either rater (5 of 12 controls replicate), so its verdicts for INS·Ground, SYN·Ground and DEF·Ground are UNTESTABLE.

| cell | labels | B: table values lift | D: merge cost vs random median | E: grain contrast in the operator | verdict | reading |
|---|---|---|---|---|---|---|
| NUL·Ground | 27 / 44 | U / U (floor). At value level: Mood=Imp −0.590 (−0.893 to −0.271) / −1.114 (−1.528 to −0.646); Aspect=Imp +0.002 (−1.47 to 0.71) / +1.021 (0.255 to 1.606), rank 2, p 0.002 | U / U | U / U | **UNTESTABLE** (all U) | The imperative is under-represented in the cell in both raters; the imperfective lifts it in gpt4 only. The values clear the 50-clause floor; the cell does not clear the 50-label floor. |
| SIG·Ground | 51 / 160 | +0.839 (0.154 to 1.340) W / −0.027 (−0.740 to 0.442) K → W. Case=Loc +1.211 (0.466 to 1.914), rank 1 / +0.166, rank 9. Person=1 +0.490, rank 3 / −0.124 | 0.088 vs 0.352 (SEG·Ground, DEF·Ground, CON·Ground) K / 0.122 (0.068 to 0.192) vs 0.233 (INS·Ground, CON·Ground, CON·Pattern) K | 0.391 (0.239 to 0.758), null 0.650, K / 0.571 (0.506 to 0.626), null 0.528, S → W | **WEAKENED** (B W, D K, E W) | The locative lifts the cell in one rater; the grain contrast holds in the other. Nothing replicates. |
| INS·Ground | 142 / 209 | no value reaches 50 clauses | 0.052 (−0.004 to 0.125) vs 0.266 (SYN·Figure, INS·Pattern, SYN·Pattern) K / −0.011 (−0.050 to 0.030) vs 0.329 (SYN·Figure, SYN·Ground, INS·Pattern) K | 0.570 (0.483 to 0.638), null 0.533, K / 0.488 (0.438 to 0.555), null 0.523, K | **KILLED** (D K, E K) | Not separable from its neighbours or from INS·Figure by grammar, in both raters. Run 1 said the same. |
| SEG·Ground | 136 / 83 | no value reaches 50 clauses (Case=Abl 27) | 0.138 (0.080 to 0.201) vs 0.291 (SEG·Pattern, DEF·Ground) K / 0.306 (0.149 to 0.562) vs 0.692 (CON·Ground, CON·Pattern) K | 0.488 (0.409 to 0.571), null 0.535, K / 0.407 (0.366 to 0.616), null 0.556, K (below chance) | **KILLED** (D K, E K) | The ablative cannot be tested on this data; the cell is not separable. |
| CON·Ground | 275 / 395 | +0.454 (−0.033 to 0.858) K / +0.264 (−0.142 to 0.562) K. Dat +0.468, rank 1, p 0.064 / +0.057, rank 6. Sup +1.54 (rank 2) / +1.006 (rank 3); Ine −0.098 / +1.035 (rank 1, p 0.010) | 0.122 (0.065 to 0.187) vs 0.371 (CON·Pattern) K / 0.029 (0.012 to 0.048) vs 0.204 (CON·Pattern) K | 0.567 (0.521 to 0.608), null 0.519, **S** / 0.577 (0.537 to 0.610), null 0.520, **S** | **KILLED** (B K, D K, E S) | The only Ground cell whose contrast with its Figure sibling is carried by grammar in both raters (R+U 0.650 and 0.585, better than G). Its nearest neighbour is CON·Pattern in both. The dative tops the ranking in one rater without reaching significance; the local cases disagree between raters. |
| SYN·Ground | 176 / 102 | no value reaches 50 clauses | 0.141 (0.089 to 0.202) vs 0.320 (SYN·Figure, SYN·Pattern) K / −0.042 (−0.135 to 0.046) vs 0.540 (INS·Ground) K | 0.511 (0.446 to 0.583), null 0.528, K / 0.428 (0.319 to 0.490), null 0.551, K | **KILLED** (D K, E K) | No marker that survives (search insensitive); not separable. Run 1: raters agree on 48 sentences against 2.95 expected by chance. |
| DEF·Ground | 78 / 43 | −0.626 (−2.635 to 0.512; Polarity=Pos and Neg) K / U (43 labels). Polarity=Neg −1.648 (−2.269 to −1.067) / +1.843 (0.226 to 2.622) | 0.094 (−0.035 to 0.249) vs 0.610 (EVA·Ground, SEG·Ground) K / U | 0.361 (0.292 to 0.551), null 0.581, K / U | **KILLED** (claude only) | The raters disagree on the sign of negation, and gpt4's rests on 43 labels. Claude's result supports moving Polarity away from DEF·Ground. |
| EVA·Ground | 238 / 191 | −0.069 (−0.168 to 0.016) K / −0.022 (−0.117 to 0.065) K (Mood=Ind, rank 26 / 18 of 27) | 0.097 (0.035 to 0.165) vs 0.416 (EVA·Pattern) K / −0.010 (−0.058 to 0.039) vs 0.485 (DEF·Figure, DEF·Pattern) K | 0.574 (0.525 to 0.621), null 0.533, S / 0.555 (0.492 to 0.610), null 0.533, K → W | **KILLED** (B K, D K, E W) | The indicative does not lift it. Some signal exists (reused AUC 0.554 and 0.562; R+U contrast 0.678 and 0.635), from sentence structure. |
| REC·Ground | 96 / 63 | −0.559 (−1.170 to 0.000) K / −1.407 (−2.255 to −0.383) K (Voice=Mid) | 0.018 (−0.077 to 0.119) vs 0.496 (REC·Pattern, SYN·Pattern) K / −0.015 (−0.111 to 0.084) vs 0.261 (EVA·, SYN·, DEF·, SIG·Pattern) K | 0.576 (0.439 to 0.684), null 0.563, K / 0.639 (0.461 to 0.741), null 0.609, K | **KILLED** (B K, D K, E K) | The middle voice is significantly under-represented in gpt4. Not separable. |

Comparison, same components on the nine Figure cells: 6 KILLED (INS, SEG, SYN, DEF, EVA, REC), 3 WEAKENED (NUL, SIG, CON), none SURVIVED. Figure cells keep the replicating markers that run 1 found: INS·Figure (numerals, copula), SEG·Figure (numerals), CON·Figure (proper names, flat names, negation), SYN·Figure (copula, objects), DEF·Figure (negation, particles, copula), EVA·Figure (complement clauses, subordinators, quotation marks), SIG·Figure (gpt4: past tense, adjectives, proper names, objects), NUL·Figure (gpt4: negation).

## 4. The other tests

**Replication across the two raters, summarised.** Replicates in both: CON·Ground's grain contrast (E); the failure of Mood=Imp, Mood=Ind and Voice=Mid as Ground markers; the failure to separate any Ground cell from a neighbour (D). Replicates in one only: the locative for SIG·Ground (claude), the imperfective for NUL·Ground (gpt4), the grain contrast for SIG (gpt4) and EVA (claude). Disagree in sign: Polarity=Neg for DEF·Ground, Ine for CON·Ground.

**Rival ontologies, Ground and Figure sentences.** The 18 cells beat the 9 operators by +0.080 nats per clause (0.070 to 0.092) for claude and +0.057 (0.049 to 0.064) for gpt4 (consensus in run 1: +0.048); both beat the random 18-way draws. H6 SURVIVED in both. EM with 18 clusters beats the cells by 4.59 and 4.65 nats, and its clusters do not recover them: NMI 0.011 and 0.010 (nulls 0.008 and 0.007). By your rule the 18 are not earned as a distinct layer in either rater (EM wins).

**Leave-one-language-out, Ground cells, G.** CON·Ground: mean AUC 0.579 and 0.577, above 0.5 in 19 of 21 and 18 of 23 languages, beating its own language's null in 3 and 4. EVA·Ground: 0.593 (13 of 17 above 0.5, 5 beat null) and 0.559 (10 of 15, none). SYN·Ground 0.541 and 0.516, INS·Ground 0.526 and 0.526, SIG·Ground 0.554 in gpt4 (3 of 17 beat null; 2 languages in claude), SEG·Ground 0.472 and 0.504, REC·Ground 0.546 and 0.576 (none beat null), DEF·Ground 2 to 6 languages. For comparison INS·Figure beats its null in 13 and 12 of 23 languages. No Ground cell works in most languages.

**Nearest neighbours (post-hoc, A2-1.3).** A Pattern cell is among the nearest neighbours of 6 of 8 testable Ground cells in claude and 6 of 7 in gpt4; the same operator's Pattern cell for 6 of 8 and 2 of 7. In grammatical-feature space the Ground sentences of an operator tend to look like its Pattern sentences, and Figure is the contrast. Not pre-registered; a lead.

## 5. Predictions from `PREREG-2.md` against what happened
- B: most Ground values fail, Loc and Dat best placed. Right on the first half; Loc passes in one rater, Dat is not significant in either; negation went opposite ways in the two raters.
- C: the search would be sensitive at rater level. **Wrong**: 5 of 12 controls replicate in each rater, so no empty-cell verdict is possible. I also expected CON·Ground to show clause coordination; no Ground cell shows a replicating marker.
- D: INS·Ground and CON·Ground cost nothing again (right), other Ground cells distinct only with signal. **Wrong**: all testable Ground cells cost nothing.
- E: near chance for most operators, CON positive, EVA possible. Right on CON (both raters) and mostly right elsewhere; SIG passed in gpt4 only, which I did not expect.
- Overall: the Ground half mostly unsupported. Right; the weak signals I named for CON·Ground and EVA·Ground are the ones that remain (CON·Ground in both raters, EVA·Ground in one).

## 6. Caveats (A2-1)
- The marker search is not sensitive; "no marker" is not "no signal".
- "Costs nothing" is nearly universal, including for Figure cells with strong markers. With labels this noisy it cannot tell "not distinct" from "too noisy to see". The frozen verdict is printed.
- The R+U and G+R+U contrast AUCs have no null or interval; read them as descriptions.
- NUL·Ground stays untestable. DEF·Ground rests on one rater.
- Same sentences as run 1; positives need new sentences to count as established. Those need a tagger (not installed; needs your word) or gold UD text for the 8,009 classified sentences that have none locally.

## 7. What this changes in the proposed revised 18 (`RESULTS.md` section 5.2)
- **Strengthened:** merge INS·Ground away (D and E killed in both raters). Merge CON·Ground toward CON·Pattern (nearest neighbour in both raters at 0.122 against 0.371 and 0.029 against 0.204), while keeping it distinct from CON·Figure (the contrast survives in both raters).
- **Added to the contradicted table values:** Mood=Imp → NUL·Ground (significantly negative in both raters, 104 and 106 clauses) and Voice=Mid → REC·Ground (CI below 0 in gpt4).
- **Not strengthened:** the Polarity move to DEF·Figure rests on run 1's consensus result (z 14.3); claude's DEF·Ground lift of −1.648 agrees, gpt4's +1.843 on 43 labels does not.
- **New, from the ablation:** every Ground cell that a rater can test merges into a neighbour at less than random cost in that rater, so the Ground row should not be treated as nine separable cells on this evidence. I would not yet merge them all: the labels are too noisy to separate "same" from "unreadable".
- The count stays at 14 with the Ground cells provisional.

## 8. Reproduce
From `falsification/`: `./run2_all.sh` (the one run, about 37 minutes on 8 cores), then `node t2_verdicts.mjs` (run by the driver). Result files (first 16 hex of sha256): `r2-lift.json` 07a5cfcf32d06da1, `r2-markers-claude.json` 07eeef515fd9f5da, `r2-markers-gpt4.json` 76778a82fb781186, `r2-grain.json` b8f8187442d14ccd, `r2-rivals-claude.json` 4b8d1027a8d4ac95, `r2-rivals-gpt4.json` ed43f1e5ad356628, `r2-s2-claude.json` fd35beee4835f60c, `r2-s2-gpt4.json` a1f2375fd8558e72, `r2-verdicts.json` d41a77e473c489b5, `REPORT-2.md` f86e3df748e31a76. Code hashes: `FREEZE-2.md`. Same inputs as run 1 (`INPUTS.sha256`).

---

<!-- part: RESULTS-3.md -->

# RESULTS-3 — the independent tagger: agreement with gold and the shuffle control

Run 2026-11-24, 17:25 to 17:29 UTC, one run of frozen code (tag `freeze-3`, commit d31438f). Pre-registration `PREREG-3.md` (commit 9ba7937, tag `prereg-3`). Part C (fresh sentences) was dropped on your decision (`AMENDMENTS-3.md` A3-1); one post-hoc check was added (A3-2). Nothing pushed; the Sheet, essay and `cube.js` untouched. Tables: `results/REPORT-3.md`. Stanza 1.15.1 (torch 2.15.0), default package per language: tokenize, mwt where it exists, pos, lemma, depparse, one sentence per input.

## 1. Short answer

1. **Test 3a is done, and the tagger reproduces gold almost exactly in-domain.** Through the same table, a tagger's features give the same clause cell as gold's in 94.8% of 1,200 sentences (macro κ 0.906, 95% 0.861 to 0.934; chance 0.122; always saying the modal cell would score 41.2%). The table-derived clause cell T is therefore computable from automatic annotation, and its near-zero agreement with the raters (runs 1 and 2) is not a gold-annotation artifact.
2. **The shuffle control, now possible, shows the features are only partly order-blind.** Scramble the words and tag again: T is unchanged in 62.7% of sentences (chance 50.2%), grammatical items are kept at 0.673 (chance 0.624). Nowhere near the 95.7% the repo quotes. Relations and word classes survive in every language; the morphological items survive clearly in 5 of 12 languages (Hungarian, Polish, Hebrew, Indonesian, Bulgarian) and not in the other 7.
3. **I overstated one thing in `RESULTS.md`.** Section 3 said that by the repo's own criterion the morphological detector is order-blind and that this puts H1 and H4 in tension. That was said of gold features, which cannot change under shuffling. With a tagger that reads context, the detector is order-sensitive in most of these languages. The tension is real only where the features survive (Polish, Bulgarian, Hungarian, and partly Hebrew and Indonesian).

## 2. Part A: tagger against gold (1,200 sentences, 100 per language)

Item F1 is on the set of grammatical items (`Dim=Val` of the predicate bundle and core-argument cases); chance pairs each sentence with another of its language. Intervals are by bootstrap over sentences.

| language | item F1 (95%) | chance F1 | root word agrees | gold items |
|---|---|---|---|---|
| Finnish | 0.993 (0.988 to 0.998) | 0.637 | 1.00 | 753 |
| Hungarian | 0.999 (0.996 to 1.000) | 0.635 | 1.00 | 724 |
| Basque | 0.964 (0.949 to 0.977) | 0.636 | 0.90 | 688 |
| Tamil | 0.982 (0.970 to 0.993) | 0.738 | 0.96 | 856 |
| Hindi | 0.973 (0.962 to 0.983) | 0.650 | 0.94 | 773 |
| German | 0.981 (0.968 to 0.991) | 0.636 | 0.98 | 692 |
| Italian | 0.983 (0.969 to 0.994) | 0.671 | 0.96 | 541 |
| Polish | 0.990 (0.981 to 0.997) | 0.684 | 0.98 | 867 |
| Hebrew | **0.855** (0.810 to 0.893) | 0.445 | **0.80** | 368 |
| Indonesian | 0.988 (0.969 to 1.000) | 0.362 | 1.00 | 86 |
| Bulgarian | 0.993 (0.985 to 0.999) | 0.682 | 1.00 | 741 |
| Mandarin | 0.944 (0.857 to 1.000) | 0.064 | **0.71** | 19 |
| **all 1,200** | **0.977 (0.973 to 0.981)** | 0.652 | 0.936 | 7,108 |

- **T per cell** (cells with at least 10 gold sentences; κ tagger against gold): EVA·Ground 0.966 (494 sentences), EVA·Figure 0.937 (381), SIG·Figure 0.794 (61), REC·Figure 0.947 (37), EVA·Pattern 0.961, SIG·Pattern 0.798, REC·Pattern 0.786, INS·Figure 0.952, INS·Pattern 1.000, CON·Ground 0.922. Only 10 cells occur in this sample at all, and 875 of the 1,200 sentences get an EVA cell.
- **The weak spots:** Hebrew (items 0.855, root 0.80) and Mandarin's root (0.71; Mandarin has 19 gold items in 100 sentences, so its F1 says little). Basque's root is 0.90.
- **Not inflated by training exposure** (A3-2, post-hoc): sentences from test files agree as well as those from train files (item F1 0.978 against 0.985; T 0.963 against 0.964). But all 12 treebanks are the kind the tagger was trained on, so **agreement on out-of-domain text is unmeasured** (that was Part C's job).
- **My prediction:** high for the case-rich languages, lower for Mandarin and Indonesian. Right for Mandarin's root and Hebrew, wrong for Indonesian (0.988).

## 3. Part B: the shuffle control

Retention after shuffling the gold words (punctuation dropped, no spaces for Mandarin) and tagging again, against the same statistic between a sentence and a random other sentence of its language. "Survives" = the interval's lower end is above the baseline's upper end.

| language | T unchanged (baseline) | G items kept (baseline) | R Jaccard (b) | U Jaccard (b) | survives |
|---|---|---|---|---|---|
| Finnish | 0.600 (0.430) | 0.637 (0.635) | 0.631 (0.428) | 0.824 (0.550) | R, U |
| Hungarian | **0.690** (0.300) | **0.828** (0.642) | 0.710 (0.523) | 0.817 (0.601) | T, G, R, U |
| Basque | 0.520 (0.670) | 0.652 (0.626) | 0.599 (0.471) | 0.783 (0.590) | R, U |
| Tamil | **0.240** (0.670) | **0.435** (0.776) | 0.661 (0.562) | 0.772 (0.618) | R, U |
| Hindi | 0.460 (0.580) | 0.544 (0.710) | 0.588 (0.526) | 0.794 (0.589) | R, U |
| German | 0.720 (0.820) | 0.692 (0.650) | 0.616 (0.515) | 0.791 (0.630) | R, U |
| Italian | 0.660 (0.660) | 0.722 (0.691) | 0.558 (0.499) | 0.777 (0.618) | R, U |
| Polish | **0.930** (0.530) | **0.868** (0.689) | 0.660 (0.483) | 0.805 (0.586) | T, G, R, U |
| Hebrew | 0.510 (0.340) | 0.664 (0.513) | 0.635 (0.528) | 0.828 (0.592) | G, R, U |
| Indonesian | 0.580 (0.280) | 0.593 (0.384) | 0.631 (0.475) | 0.810 (0.590) | T, G, R, U |
| Bulgarian | 0.800 (0.570) | 0.845 (0.660) | 0.631 (0.417) | 0.822 (0.557) | T, G, R, U |
| Mandarin | 0.810 (0.700) | 0.176 (0.000) | 0.576 (0.468) | 0.702 (0.558) | R, U |
| **all 1,200** | **0.627** (0.502) | **0.673** (0.624) | 0.625 (0.487) | 0.794 (0.590) | T, G, R, U |

- **Relations and word classes (R, U) survive shuffling in all 12 languages.** By the repo's criterion, these bags are content-like.
- **The morphological items (G) survive clearly in 5 of 12** (Hungarian, Polish, Hebrew, Indonesian, Bulgarian). They are at chance in Finnish, Basque, German and Italian, and **below chance in Tamil and Hindi**. The verb-final languages (Tamil, Hindi, Basque) are the most order-dependent: when the words are scrambled T changes far more than for a random swap (Tamil 0.24 against 0.67), possibly because the tagger can no longer find the same finite verb; I did not check.
- **Closest to the repo's 95.7%:** Polish (T unchanged 93%, G kept 87%). Pooled, T is unchanged in 63%.
- **My prediction** (G survives in case-rich languages, not in Mandarin and Indonesian) was **wrong**: it fails in Finnish, Basque, Tamil and German and holds in Indonesian.
- **Caveats:** a scrambled sentence is ungrammatical, so the tagger's behaviour on it is itself uncertain; the random-pair baseline for G is high (0.62) because common items like finite verb form are shared by most sentences, so G's pooled edge (+0.05) is small; Mandarin has almost no items.

## 4. What this changes
- **Test 3a: closed.** The brief asked for per-cell agreement, not overall accuracy. Done, with the modal-cell baseline beside it (94.8% against 41.2%).
- **The earlier negative result on T stands on firmer ground.** A table-derived clause cell computed from an automatic tagger would be the same cell as from gold in about 95% of in-domain sentences, so the κ(T) of about 0 against the raters does not come from annotation noise.
- **H1 against H4:** weaker than I said. The tension exists only for the languages where grammatical items survive shuffling.
- **Not answered:** whether the leads of runs 1 and 2 replicate on new sentences, and agreement on out-of-domain text. Both needed Part C. The 16-language fresh set (8,009 sentences) and its scripts are kept unused in `data/` and `t3_*`.

## 5. Reproduce and clean up
`node p3_prep.mjs` (inputs), then `./run3_ab.sh` (tags the sample twice, runs `t3_agree.mjs`, builds the report; about 3 minutes on CPU), plus `node t3_split.mjs` for the post-hoc split check. Result files (first 16 hex of sha256): see `results/` after this commit; code hashes in `FREEZE-3.md`.
**On disk from this run (updated after cleanup, owner's word 2026-11-24):** `.venv-stanza/` (0.9 GB); `data/stanza_resources/` (3.8 GB, the 12 languages used); and Stanza's copy in `~/.cache/huggingface` (5.9 GB in all, which also holds older, unrelated content). I deleted the 16 idle language folders from the project (about 4.5 GB) and, from the Hugging Face cache, the 101 files (4.41 GB) that this session downloaded for those languages and that no kept repo shares. I left an older 0.63 GB English Stanza download there that predates this session (2026-11-20). The 12 used languages' copies in the cache remain; they duplicate the project folder and can go too if you want the space. The pipeline still loads the kept models (checked on three Finnish sentences).

---

<!-- part: RESULTS-4.md -->

# RESULTS-4 — the theory's consequences, tested on the data that suggested it

Run 2026-11-24, 20:19 to 20:46 UTC, one run of frozen code (tag `freeze-4`, commit ace2861). Pre-registration `PREREG-4.md` (commit d663cd4, tag `prereg-4`); three amendments before data (`AMENDMENTS-4.md` A4-1 to A4-3: a correction for the leave-one-out bias, a bootstrap over languages for Test B, 2,000 permutations for Test D). Same 11,255 gold-joined sentences as runs 1 to 3, so every positive is a lead. Nothing pushed; the Sheet, essay and `cube.js` untouched. Tables: `results/REPORT-4.md`.

## 1. Short answer
**The holon-level claim as I stated it fails on both halves, and the pooling claim fails; the genericity lead for Pattern survives.**

| test | what the theory claimed | verdict (C, claude, gpt4) |
|---|---|---|
| A pooling (T2) | a cue moves one coordinate, so pooling cells that share it raises predictability | **KILLED** in all three |
| B document share (T3, T5 above) | the holon above sets the probabilities, more than grammar does | **KILLED** in all three |
| C genericity (T3) | Pattern sentences carry generic, abstract marks | **SURVIVED** in all three |
| D exclusion (T5 below) | the holons below mostly forbid rather than select | **KILLED** in all three |

## 2. The numbers
**A, pooling gain** (axis AUC minus the label-weighted cell AUCs inside it; family G+R+U, mean over 9 axis values): consensus +0.016 (−0.008 to 0.024), claude −0.002 (−0.009 to 0.004), gpt4 −0.001 (−0.008 to 0.006). Morphology alone (family G, not the pre-registered primary) is small and positive: +0.023 (0.006 to 0.036), +0.007 (−0.001 to 0.012), +0.011 (0.003 to 0.016). By axis value (consensus, G+R+U): domain Interpretation +0.042 (0.023 to 0.056), grain Figure +0.076 (0.047 to 0.096), mode Relate −0.060 (−0.085 to −0.039), the other six near zero.

**B, document share against grammar** (leave-one-out share of each cell inside the sentence's document, corrected by its own permutation null; 24 languages; interval over languages): consensus −0.057 (−0.096 to −0.016), claude −0.052 (−0.081 to −0.026), gpt4 −0.046 (−0.072 to −0.018). The document does carry signal (corrected AUC 0.50 to 0.72) but less than grammar (0.43 to 0.75). By axis (consensus): grain Pattern document 0.632 against grammar 0.733, Figure 0.612 against 0.724, Ground 0.529 against 0.626; domain Interpretation 0.576 against 0.723. **The exceptions are two Ground cells:** SEG·Ground in claude (document 0.635, grammar 0.455, Δ +0.180, 0.092 to 0.267) and REC·Ground in gpt4 (0.654 against 0.556, Δ +0.098, 0.016 to 0.247). One rater each, so a lead only.

**C, genericity composite for Pattern against the rest** (no fitting): consensus AUC 0.658 (0.630 to 0.686), null 97.5th 0.525; claude 0.610 (0.597 to 0.629), null 0.512; gpt4 0.608 (0.592 to 0.628), null 0.515. Against Figure only: 0.669, 0.621, 0.619. The composite is carried by two of its five conditions: no proper name 0.641 and present tense 0.575 (consensus); the copula adds little (0.532); habitual aspect never occurs (0.501); **"no first or second person" runs the wrong way (0.486)**.

**D, depletions against enrichments among significant (feature, cell) lifts:** consensus 173 of 857 pairs, 84 enrichments, 89 depletions (share 0.514, binomial p 0.76); claude 306 pairs, 147 against 159 (0.520, p 0.53); gpt4 286, 139 against 147 (0.514, p 0.68). Grammar excludes about as often as it selects.

**Appendix, seen data, no verdict:** the nearest neighbour in feature space shares two of three coordinates in 9 of 11 cells (run 1), 17 of 17 (claude, run 2) and 14 of 16 (gpt4), against 6 of 26 for a random other cell.

## 3. What this does to the theory
- **T1** (obligatory grammar is bookkeeping, not act): consistent with everything so far, still not tested directly.
- **T2** (a cue leans on one coordinate): not supported by the pooling test. The neighbour pattern in the appendix still holds, but it was seen before the test and is not a test.
- **T3** (optional constructions and genre): the **genericity lead for Pattern survives** (no proper name and present tense). The document part is weaker than grammar overall.
- **T5, the holon level:** neither half holds as stated. Grammar does not exclude more than it selects, and the document's share does not beat grammar. The one thing that fits the idea that Ground is a relation to the whole is two Ground cells where the document beats near-chance grammar, in one rater each.
- **T4** (the labelers' own priors): untested; needs people.
- I fitted "holon level" to your note on low and high (Wilber's tenet) and to the repo's `holon_level` question, whose organ I did not open. These tests are one reading of it; a failure here does not say your idea fails, only that this operationalization does.

## 4. Predictions against outcome (from `PREREG-4.md`)
A: positive mean in C but not in both raters: **wrong**, not even in C. B: the document beats grammar by a wide margin: **wrong in direction**. C: modest, 0.55 to 0.65: **right** (0.61 to 0.66). D: 55% that depletions outnumber enrichments: no asymmetry either way.

## 5. Caveats
- Documents are real `newdoc` units for some treebanks and blocks of 100 consecutive sentences for most, with a median of 10 labelled sentences; a true document might carry more.
- The leave-one-out share has a negative bias that the permutation correction removes; Test B's interval is over 24 languages, so it is coarse.
- Raters judged each sentence alone.
- Same sentences as before: positives are leads.

## 6. Reproduce
`./run4_all.sh` (the one run, 27 minutes on 8 cores). Code hashes in `FREEZE-4.md`.

---

<!-- part: RESULTS-5.md -->

# RESULTS-5 — where does negation sit?

Run 2026-11-24, 20:56 UTC (12 seconds), one run of frozen code (tag `freeze-5`, commit a1118f7). Pre-registration `PREREG-5.md` (commit ced42e2, tag `prereg-5`). One amendment after the data (`AMENDMENTS-5.md` A5-1: a descriptive check and a correction of my own earlier statement). Same 11,255 gold-joined sentences, so every positive is a lead and the data-derived placement D1 is a replication, not a confirmation. Nothing pushed; the Sheet, essay and `cube.js` untouched. Tables: `results/REPORT-5.md`; all-27-cell lifts: `results/r5-all27.json`.

## 1. Short answer
**Negation is a cue for the Differentiate mode, not for one cell, and the data cannot choose between the cells that share it.** Negation anywhere in the sentence lifts DEF·Figure and NUL·Figure in all three label sets, and the two are not separated from each other. The kernel's DEF·Ground is not contradicted. The kernel's cell for the negative pronoun (SIG·Figure) is killed. The union with `PronType=Neg` adds sentences but does not sharpen anything.

## 2. The named placements (lift of the cell among sentences with the feature; 95% interval; verdicts by the pre-registered rule)
| placement | consensus | claude | gpt4 | verdict |
|---|---|---|---|---|
| **D1** negation → DEF·Figure (the data lead, same sentences) | +1.854 (1.600 to 2.033) | +1.501 (1.334 to 1.628) | +1.453 (1.256 to 1.616) | SURVIVED in all three |
| **S2** negation → NUL·Figure (the sheet's constituent negation and negative existential; my proxy) | +1.765 (1.240 to 2.203) | +1.201 (0.812 to 1.546) | +1.367 (1.108 to 1.573) | SURVIVED in all three |
| **K1** `Polarity=Neg` → DEF·Ground (kernel) | 6 labels | **+1.132 (0.516 to 1.533)**, rank 7 of 27 | 43 labels, +1.610 | SURVIVED in claude, the only set with 50 labels |
| **K1b** `Polarity=Pos` → DEF·Ground (kernel treats both values alike) | 6 labels | −0.330 (−2.030 to 0.565) | 43 labels | KILLED (claude only) |
| **S1** negation → NUL·Ground (the sheet's clausal negation) | 7 labels | 27 labels | 44 labels | UNTESTABLE; where seen the lift is positive (+1.452 claude, +1.505 gpt4, both rank 4, below the floor) |
| **K2** `PronType=Neg` → SIG·Figure (kernel) | +0.584 (−2.238 to 1.439) | +0.401 (−0.741 to 1.059) | −0.282 (−0.875 to 0.167) | **KILLED** in all three |
| `PronType=Neg` → DEF·Figure | +1.799 (1.144 to 2.201) | +1.372 (1.021 to 1.639) | +1.410 (0.887 to 1.788) | SURVIVED in all three |
| `PronType=Neg` → NUL·Figure | +1.744 (0.240 to 2.346) | +0.130 (−1.421 to 0.790) | +1.576 (1.099 to 1.918) | WEAKENED (claude kills it) |
| union → DEF·Figure / NUL·Figure | +1.912 / +1.874 | +1.476 / +1.108 | +1.469 / +1.405 | SURVIVED in all three |

**Counts behind the verdicts:** `Polarity=Neg` is on 1,276 sentences (384 where both raters agree), `PronType=Neg` on 344 (94), the union on 1,457 (429). The test did not run for NUL·Ground and DEF·Ground in C because they have 7 and 6 consensus labels.

**Can the data separate the placements?** No. NUL·Figure minus DEF·Figure for `Polarity=Neg`: −0.089 (−0.619 to 0.405) consensus, −0.300 (−0.700 to 0.076) claude, −0.086 (−0.354 to 0.192) gpt4. Claude's DEF·Ground against DEF·Figure: −0.370 (−0.992 to 0.062). No pair is separated in every set.

**Does the union sharpen the finding?** No. Lift of DEF·Figure for the union minus `Polarity=Neg` alone: +0.058 (−0.003 to 0.130) consensus, −0.025 (−0.083 to 0.032) claude, +0.016 (−0.044 to 0.088) gpt4. `PronType=Neg` behaves like `Polarity=Neg`: same cells, same size. The union is a legitimate wider feature (`PronType=Neg` is on 344 sentences, 181 of which carry no `Polarity=Neg`: 1,457 in the union against 1,276; 45 of the 94 consensus ones are new, 429 against 384; mostly Hungarian, Urdu, Italian, Hindi, German) and changes nothing else.

## 3. What the all-27 look shows (post hoc, A5-1, descriptive)
In the consensus set, among cells with at least 50 labels, negation lifts the five Differentiate-mode cells and little else: DEF·Pattern +2.154, DEF·Figure +1.854, NUL·Figure +1.765, SEG·Pattern +1.334, SEG·Figure +0.554. It depletes the Relate and most Generate cells: CON·Figure −1.579, SYN·Figure −1.614, INS·Figure −0.691, EVA·Figure −0.352, CON·Pattern −1.098 (exceptions near zero: REC·Figure +0.330, SIG·Figure −0.277). Across the three sets, the cells with a lift above 1 (any number of labels) are all NUL or DEF cells at **all three grains** (Ground, Figure and Pattern), plus SEG·Pattern. That is the Differentiate mode.

So negation seems to mark **mode**, which is why DEF·Figure, NUL·Figure and DEF·Ground cannot be told apart and why a single-cell placement (kernel, sheet or my own) always leaves the others lifted too. It fits the theory's second claim (a cue leans on one coordinate) in this one case, even though the general pooling test of run 4 was killed.

## 4. Corrections to what I said before
- **Withdrawn:** RESULTS-2 and my message to the grammatical-categories session said claude's lift of `Polarity=Neg` against DEF·Ground was −1.648 and supported moving Polarity away from DEF·Ground. That figure used negation on the predicate bundle only (137 sentences). With negation on any token (the PREREG-5 version, 1,266 sentences) the lift is **+1.132 (0.516 to 1.533)**. The kernel's DEF·Ground placement is not contradicted on this reading; it depends on which tokens count.
- **Reframed:** the proposal in `RESULTS.md` section 5.2 to move Polarity from DEF·Ground to DEF·Figure is **not supported as a single-cell move**. What the data support is that negation lifts the Differentiate family (NUL and DEF at every grain), with DEF·Figure and NUL·Figure the best-measured members.

## 5. Predictions against outcome (from `PREREG-5.md`)
Right: negation lifts DEF·Figure in all sets; the union is not sharper; no placement is separated from every rival; S1 and K1 untestable in consensus. Wrong: K1 KILLED in claude (it survived on the any-token feature); `PronType=Neg` has no clear cell (it lifts DEF·Figure as strongly as `Polarity=Neg`). Partly: NUL·Figure smaller than DEF·Figure (smaller in two of three sets, never significantly).

## 6. Caveats
Reused sentences in 25 languages, none of them English, Russian, Turkish, Arabic, Japanese, Korean, French or Spanish. The sheet's constituent negation has no UD form here; NUL·Figure rests on my proxy. K1's survival is one rater and rank 7 of 27, far below DEF·Figure in the same rater. Labels are two models' per-sentence readings. "Mode" is read from lifts in the data; it is a post-hoc description, not a pre-registered claim.

## 7. Reproduce
`node t5_negation.mjs --reps 500 --boots 1000` (12 seconds), `node t5_all27.mjs` (post hoc). Code hashes in `FREEZE-5.md`.

---

<!-- part: RESULTS-6.md -->

# RESULTS-6 — negation by language, then definiteness

Run 2026-11-24, 21:01 UTC (76 seconds), one run of frozen code (tag `freeze-6`, commit 0dd0321). Pre-registration `PREREG-6.md` (commit 40c9e47, tag `prereg-6`; `AMENDMENTS-6.md` is empty). Requested by the grammatical-categories session, which relayed the owner's choice ("Negation, then definiteness"). Same 11,255 gold-joined sentences as runs 1 to 5, so every positive is a lead; the 8,009 fresh sentences were not touched. Nothing pushed; the Sheet, essay and `cube.js` untouched. Tables: `results/REPORT-6.md`.

## 1. Short answer
- **Negation:** the lift for DEF·Figure and NUL·Figure holds when the unit is the **language** and is **not carried by a few languages**: every language with enough sentences leans positive (union against DEF·Figure: 21 of 21 languages in each rater, 8 of 8 in consensus). The Ground cells are weaker and mixed.
- **Definiteness:** **neither placement is supported.** The kernel's SIG·Pattern and the sheet's DEF·Figure both come out at a lift of about zero for `Definite=Def` and for `Definite=Ind`, in every set.

## 2. Negation (union is primary; lift of the cell among sentences carrying the feature; interval clustered by language; languages leaning positive / negative, among those with at least 20 sentences)
| placement | consensus | claude | gpt4 | verdict |
|---|---|---|---|---|
| union → **DEF·Figure** (my runs 1 to 5, seen on this data) | +1.912 (1.766 to 2.124); 8 / 0 of 8 | +1.476 (1.324 to 1.649); 21 / 0 of 21 | +1.469 (1.331 to 1.651); 21 / 0 of 21 | **SURVIVED** in all three |
| union → **NUL·Figure** (sheet's constituent negation; my proxy) | +1.874 (1.384 to 2.343); 7 / 0 of 8 | +1.108 (0.788 to 1.459); 18 / 3 of 21 | +1.405 (1.201 to 1.606); 21 / 0 of 21 | **SURVIVED** in all three |
| union → **DEF·Ground** (kernel, declared) | 6 labels | **+1.116 (0.610 to 1.522); 13 / 7 of 21** | 43 labels; +1.624 (1.240 to 1.961); 14 / 3 | SURVIVED in claude, the only set with 50 labels |
| union → **NUL·Ground** (sheet, clausal negation) | 7 labels | 27 labels; +1.426; 8 / 8 | 44 labels; +1.491; 13 / 5 | UNTESTABLE |

`Polarity=Neg` alone gives the same picture (DEF·Figure +1.854, +1.501, +1.453, every language leaning positive: 7 of 7, 19 of 19, 19 of 19). `PronType=Neg` alone lifts DEF·Figure in all three sets (+1.799, +1.372, +1.410) but is thin on languages (1 in consensus, 5 in each rater): its NUL·Figure result is WEAKENED (claude kills it, +0.130, interval −2.015 to 0.780). The document-bootstrap intervals agree with the language-clustered ones (for example union DEF·Figure consensus 1.663 to 2.103).

**What the language view adds.** The Figure lifts are not a few-language effect: Finnish, Hebrew, Ukrainian, Slovenian and German carry most `Polarity=Neg` sentences, yet in claude and gpt4 all 19 languages with enough sentences lean positive for DEF·Figure. For the Ground cells it is mixed: DEF·Ground leans positive in 13 languages and negative in 7 in claude, and NUL·Ground in 8 and 8, so their support is weaker than their pooled lift suggests. This keeps the finding of run 5: negation lifts the Differentiate cells, DEF·Figure and NUL·Figure being the best measured, and the data do not choose between them.

## 3. Definiteness (expectation computed inside each language, so only the 14 languages that mark `Def` and the 12 that mark `Ind` contribute)
| placement | consensus | claude | gpt4 | verdict |
|---|---|---|---|---|
| `Def` → **DEF·Figure** (sheet, fit rated Strong) | +0.061 (−0.071 to 0.187); 8 / 5 of 13; observed 91, expected 87.2 | +0.031 (−0.038 to 0.105); 7 / 7 of 14 | −0.053 (−0.122 to 0.029); 2 / 12 of 14 | **WEAKENED** (consensus does not kill it, both raters do) |
| `Ind` → **DEF·Figure** | −0.118 (−0.394 to 0.080); 3 / 7 of 10 | −0.014 (−0.124 to 0.163); 6 / 6 | −0.107 (−0.342 to 0.071); 5 / 7 | **KILLED** in all three |
| `Def` → **SIG·Pattern** (kernel, declared) | 10 labels; −0.528 | 42 labels; −0.359 | **85 labels; −0.108 (−0.378 to 0.053); 7 / 7** | KILLED (gpt4 is the only set that can test it) |
| `Ind` → **SIG·Pattern** | 10 labels; −0.753 | 42 labels; −0.176 | 85 labels; −0.115 (−0.540 to 0.249); 4 / 8 | KILLED (gpt4 only) |

The largest lifts that definiteness has anywhere among the 27 cells are small and belong to other cells (REC·Ground +0.58 for `Def` and +0.61 for `Ind` in consensus; between +0.16 and +0.39 in the raters), none tested. `Def`'s one result already seen (run 1's sheet-row table, +0.061 for DEF·Figure) is unchanged.

## 4. Predictions against outcome
Right on both: negation lifts hold at the language level for the Figure cells, DEF·Ground only in claude; definiteness does not lift DEF·Figure, and SIG·Pattern is untestable in consensus and claude with a lift near 0 in gpt4. One wrong detail: I expected the language-clustered intervals to be noticeably wider than the document ones; they are about the same width where more than a handful of languages carry the feature.

## 5. Caveats
Same sentences, 25 languages, none of them English, Russian, Turkish, Arabic, Japanese, Korean, French or Spanish. Definiteness is read from the UD `Definite` feature on any token, in languages that mark it with an article or suffix (about 14); a language that expresses it otherwise is absent. Consensus has few languages per feature (1 for `PronType=Neg`, 8 for the negation union), so its language-clustered interval is coarse. Labels are two models' readings of single sentences. A SIG·Pattern verdict that rests on one rater (gpt4, 85 labels) is weak.

## 6. For the owner
Reported, not acted on: these results bear on the sheet's "Definiteness → DEF·Figure" and the kernel's "Definite → SIG·Pattern", and on the kernel's "Polarity → DEF·Ground" and the sheet's negation rows. Changes to `cube.js`, the Sheet and the essay are yours. The 8,009 fresh sentences (they need the Stanza taggers, 12 languages kept) remain unused until you say.

## 7. Reproduce
`node t6_langs.mjs --reps 500 --boots 1000` (76 seconds). Code hashes in `FREEZE-6.md`.
