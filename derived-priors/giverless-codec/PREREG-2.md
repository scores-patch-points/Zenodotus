# Second test: can the two failed parts choose for themselves?

Written 2026-11-30, after development on the twelve languages already used (English and the eleven
of the first run) and before any of the sixteen below was extracted.

## What is chosen, and by what

Nothing below reads annotation or a language name.

**Word forms.** 35 groupers propose (shared first or last n letters, a two-part description-length
split and its mirror, recurring ending swaps and their mirrors). The pick is the one maximising
`coh_topic + 0.5 * coh_beside`: how many standard errors the words of a group agree with their group
mates, in which stretches of text they turn up and which words they sit beside, with frequency-band
means removed.

**Ground.** 14 scorers propose. The ground score is the **average of their ranks**. This is a vote
among proposals, not a test on held-out text; no held-out self-score beat a fixed choice in
development.

## Development record (spent languages, not evidence)

| | mean | wins over the cheap control |
|---|---|---|
| word forms, self-scored pick | F1 .436 | 11/12 over best prefix |
| word forms, best fixed grouper chosen with answers (`rules10s2`) | F1 .441 | 11/12 |
| ground, vote | AUC .796 | 10/12 over frequency and length |
| ground, best fixed scorer chosen with answers (`freq_small`) | AUC .800 | 9/12 |

Tried and dropped: sibling recurrence nearby, spelling cost of unseen words, frame and next-word
prediction scores (see `devpick.py`, `devpick2.py`). The weights .5 and 1 and the choice of the vote
were made with the answers on these twelve. The pool of ground scorers was also written knowing them.

## Languages (one run)

Estonian-EDT, Latvian-LVTB, Polish-PDB, Bulgarian-BTB, Irish-IDT, Icelandic-GC, Dutch-LassySmall,
Catalan-AnCora, Greek-GDT, Armenian-ArmTDP, Georgian-GLC, Hebrew-HTB, Ancient_Hebrew-PTNK,
Marathi-CMUPAN, Sindhi-Isra, Bororo-BDT. Chosen for having at least 40,000 training tokens, lemmas,
and spread across families.

## Bars (`judge2.py`)

| | claim | bar |
|---|---|---|
| P1 | the pick's F1 beats the best shared-prefix length, chosen with the answers | 12/16 |
| P2 | mean F1 of the pick is no more than .03 below `rules10s2` | yes |
| P3 | the self-score ranks the 35 groupers like F1 does (rank correlation >= .5) | 12/16 |
| P4 | the pick beats the pick made after handing each word another word's contexts | 13/16 |
| Q1 | the vote's AUC beats the better of frequency alone and shortness alone | 12/16 |
| Q2 | mean AUC of the vote is no more than .02 below `freq_small` | yes |

Reported without bars: the first run's frozen choices (`rules50s3`, `freq_short_disp`), the medoid
scorer, the next-word score, `freq_short`.
