# Third test: how words combine, with no giver

Frozen 2026-11-30T19:47:11Z (`FREEZE-3.txt`), one run on twenty unused languages, frozen files
unchanged at the end of the run. Table: `RESULTS-3-table.txt`.

## Frozen verdicts: 3 of 6 bars met. Syntax is not established.

| bar | result | |
|---|---|---|
| S1 ground tree beats adjacency | 15/20, needed 15 | MET |
| S2 vote tree beats adjacency | 16/20, needed 17 | **NOT MET** |
| S3 ground tree beats the same tree on the commonest words | 10/20, needed 13 | **NOT MET** |
| S4 ground tree beats random words | 16/20, needed 16 | MET |
| S5 mean gain over adjacency at least .030 | +.053 | MET |
| S6 directed score beats adjacency's | 12/20, needed 15 | **NOT MET** |

Share of annotated links found (mean): adjacency .517, ground tree .570, vote .564, commonest-word
control .560, random-word control .516. Directed: ground tree .335, adjacency .317.

## What this says

- There is a gain over adjacency, and it comes from one shape: common words hang on a neighbour.
  That shape was chosen knowing how the annotation draws trees, so it was not extracted from text.
- The giverless ground vote adds nothing over counting (S3).
- Reading the attachment side from the text did worse on average (.570) than always attaching
  forward (.580). On Urdu, where backward is right (.589 against .403), it landed in between (.528).
- Association-based trees and the valence model did not work in development, and no self-score chose
  among tree proposals (description length always picked adjacency).
- Weakest: Thai, both Chinese treebanks and Urdu lose to adjacency; Haitian Creole is level.

`giverless.py` therefore still reports syntax as a gap. After this run, only the wording of that gap
was changed in the file.

## Spent

48 languages have now been used. What remains unused with enough text is mostly close relatives of
spent ones, so a further confirmation has weaker material.
