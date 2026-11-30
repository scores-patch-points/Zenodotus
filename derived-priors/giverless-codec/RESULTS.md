# Results: extracting a codec with no giver

Frozen 2026-11-30T17:42:05Z (`FREEZE.txt`), one run on eleven languages, frozen files unchanged
afterwards. Full table: `RESULTS-table.txt`. Per-language log: `confirm.log`.

## Verdicts: 7 of 9 bars met

| bar | result | |
|---|---|---|
| H1 classes beat cheap controls, V-measure | 10/11 (miss: Korean) | MET |
| H1 classes beat cheap controls, held-out bits | 11/11 | MET |
| H2 shuffling word order costs V | 11/11 | MET |
| H2 shuffling loses half the bit gain | 10/11 | MET |
| H3 licence ranks the 9 candidates (rho >= .7) | 10/11 (miss: Sanskrit .65) | MET |
| H3 licence's pick within .02 V of the best | 10/11 (miss: Korean .046) | MET |
| H4 word-form grouper beats best prefix | 4/11 | **NOT MET** |
| H5 ground score beats frequency and length | 8/11 | **NOT MET** |
| H6 word breaks beat random cuts by .15 | 11/11 | MET |

## Limits on the passes

- V-measure for the induced classes is 0.26 to 0.57. Sanskrit-Vedic is barely above the cheap
  control (0.256 vs 0.245).
- H3 leans on three exchange candidates that optimise nearly the same quantity the licence
  measures. Among the five other candidates alone, the rank correlation is 0.10 (Finnish),
  0.20 (Sanskrit), 0.40 (Greek). The licence separates strong from weak; it is not shown to
  separate weak from weak.
- H5: against the plain frequency-and-shortness combination the chosen score wins only 7/11.
- Word segmentation was given (except in H6), and K = 32 was fixed by hand.
- The methods are old ones: exchange clustering of word classes (Brown et al. 1992), branching
  entropy for boundaries (after Harris 1955), recurring ending swaps (close to Goldsmith's
  signatures), a two-part description-length split (close to Morfessor). Nothing here is new.

## The two failures

Both are stations where I had no internal licence and chose the method on English **using the
annotation**. English acted as a giver there, and the choice did not travel. The class inducer,
which has its own held-out licence, did travel.

- Word forms: the English winner scores .751 on English, then .19 (Finnish), .24 (Turkish),
  .024 (Korean). The description-length splitter, dropped after English, beats it on all three.
- Ground: the delete-the-word perturbation score is below 0.5 in all twelve languages
  (0.30 to 0.47). Flipped in sign it still trails frequency alone in 10 of the 11 held-out
  languages. This is my operationalisation; it is not the station loop in the codec report.

## Post hoc (not a result)

Taking the better of the two groupers per language, chosen with the answers, beats the best
prefix in 9/11. That only says a licence able to choose between them would be worth having.

## Next test

Give the grouper and the ground score each an internal licence (for the grouper: does treating
two forms as one word lower held-out bits?), choose per language by that licence alone, freeze,
and run on languages not used here.

## Still outside text alone

Names for the classes. Renumbering them changes no held-out bit.
