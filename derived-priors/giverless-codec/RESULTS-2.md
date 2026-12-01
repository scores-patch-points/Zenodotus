# Second test: the two failed parts, choosing for themselves

Frozen 2026-11-30T19:10:03Z (`FREEZE-2.txt`), one run on sixteen unused languages, frozen files
unchanged afterwards. Table: `RESULTS-2-table.txt`.

## Frozen verdicts: 4 of 6 bars met

| bar | result | |
|---|---|---|
| P1 self-scored pick beats the best shared-prefix length | 11/16, needed 12 | **NOT MET** |
| P2 pick within .03 of the best fixed grouper chosen with answers | F1 .438 vs .451 | MET |
| P3 self-score ranks the 35 groupers like F1 (corr >= .5) | 15/16 (miss: Bororo) | MET |
| P4 beats the wrong-word control | 14/16 | MET |
| Q1 ground vote beats frequency and length | 11/16, needed 12 | **NOT MET** |
| Q2 vote within .02 of the best fixed ground score chosen with answers | AUC .831 vs .812 | MET |

Mean F1 for word forms: self-scored pick .438; the first run's English-chosen grouper .375; best
prefix .343; wrong-word control .184; best grouper per language (needs answers) .492.

Mean AUC for ground: vote .831; first run's English-chosen score .818; frequency-and-length
combination .803; better of frequency or length alone .787.

## A grading bug, found after the run (post hoc; verdicts above unchanged)

The graders count every word with no lemma recorded as a form of one shared lemma. That swamps
Sindhi (707 words) and Bororo (726) and touches Hebrew (65). With those words left out
(`regrade.py`, `RESULTS-2-regrade.txt`): pick beats best prefix 12/16; mean F1 pick .475, fixed
.484, best prefix .375, first-run choice .415; pick against first-run choice 11 wins, 2 ties,
3 losses. The twelve spent languages barely change (at most 11 such words). Fix `grade.py` and
`lgrade.py` before any further run.

## Limits

- No annotation is used on a new language, but annotation did pick the form of the self-score and
  its weight (.5) on the twelve spent languages.
- The ground vote is agreement among proposals, not a test on held-out text, and the pool of
  proposals was written knowing the spent languages. No held-out ground score beat a fixed choice.
- Word segmentation is still given by the treebank.
- Both missed bars missed by one language. That is a miss.

## Where giverless extraction stands (both runs)

| part | how it chooses | held up on unused languages |
|---|---|---|
| word breaks | branching entropy, no choice made | yes, 11/11 |
| word classes | held-out bits | yes, 10/11 and 11/11 |
| word-form groups | shared-context score | mostly: near the fixed choice, one short on P1 |
| ground | vote among proposals | mostly: highest mean, one short on Q1 |
| how classes combine (syntax), roles | not attempted | |
| names of classes | not decidable from text alone | |
