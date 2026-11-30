# Third test: how do words combine, with no giver?

Written 2026-11-30 after development on all 28 languages used so far, before any of the twenty below
was extracted.

## The proposals

Word-like tokens only (decided from characters). Trees over test sentences of 3 to 15 such tokens.

- **ground tree** (`ground100`, the primary proposal): the 100 words ranked highest by the ground vote
  each hang on the nearest other word, on whichever side that word's neighbours are more narrowed
  down in the learning text; the remaining words chain to one another.
- **vote tree** (`vote`): the tree whose links the most proposals share.
- Cheap controls: adjacency (each word linked to the next); the ground tree with the 100 commonest
  words instead; with 100 random words instead.

## Development record (28 spent languages, not evidence)

Share of annotated links found: adjacency .529, ground tree .586 (beats adjacency 23/28, beats the
frequency control 18/28, the random control 24/28; directed score beats adjacency 24/28), vote .569
(26/28), frequency control .573, random control .528.

Failed in development: pointwise-association trees (no better than adjacency); a head-outward model
with valence trained from raw classes (worse); choosing a proposal by held-out description length
(always picks adjacency). So **no self-score chooses among syntax proposals**; the primary proposal
was chosen with the answers on spent languages.

## A built-in assumption

The annotation hangs grammatical words on content words. The ground tree has that shape by
construction, and the shape was chosen knowing the annotation. The controls ask what the *choice of
words* and the *side* add; they do not test the shape.

## Languages (one run)

Chinese-GSD, Classical_Chinese-Kyoto, Classical_Armenian-CAVaL, Croatian-SET, Czech-CAC, Danish-DDT,
Galician-CTG, Haitian_Creole-Adolphe, Italian-ISDT, Naija-NSC, Norwegian-Bokmaal,
Old_Church_Slavonic-PROIEL, Old_East_Slavic-TOROT, Old_French-PROFITEROLE, Scottish_Gaelic-ARCOSG,
Slovak-SNK, Swedish-LinES, Thai-TUD, Urdu-UDTB, Western_Armenian-ArmTDP. Several have relatives
among the spent languages.

## Bars (`judge3.py`)

| | claim | bar |
|---|---|---|
| S1 | ground tree finds more annotated links than adjacency | 15/20 |
| S2 | vote tree does | 17/20 |
| S3 | ground tree beats the same tree built on the commonest words | 13/20 |
| S4 | and on random words | 16/20 |
| S5 | mean gain of the ground tree over adjacency | at least .030 |
| S6 | its directed score (head of each word) beats adjacency's better direction | 15/20 |
