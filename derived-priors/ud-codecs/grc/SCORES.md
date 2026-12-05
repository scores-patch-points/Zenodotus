# Ancient Greek codecs: measured scores

Stamp 2026-12-01T01:39:16.943Z (scores-final.json, written by the scoring script used before this folder existed; the parsers measured were built with khora's trainer, not yet rebuilt by build.mjs).
Words only (punctuation removed), as the translator feeds the parser. `subject/object` = gold subject and object words with head and base label both right.

## Euthyphro, words only (converted by grc/convert; later used for error analysis, so no longer a clean test)

| codec | sentences | word class | head and label | subject/object (n) |
|---|---|---|---|---|
| grc-proiel (previous default) | 393 | 71.9 | 39.1 | 32.5 (770) |
| grc-pedalion | 393 | 77.5 | 54.9 | 44.3 (770) |
| grc-combined (installed default) | 393 | 78.4 | 53.8 | 43.6 (770) |

## Perseus dev prose, words only (UD dev, reused many times)

| codec | sentences | word class | head and label | subject/object (n) |
|---|---|---|---|---|
| grc-proiel (previous default) | 1137 | 81.8 | 40 | 38.2 (3065) |
| grc-pedalion | 1137 | 89.6 | 54.5 | 49.1 (3065) |
| grc-combined (installed default) | 1137 | 88.5 | 52.3 | 50 (3065) |

## PROIEL dev (UD dev, first 1000, reused)

| codec | sentences | word class | head and label | subject/object (n) |
|---|---|---|---|---|
| grc-proiel (previous default) | 1000 | 95.8 | 68.1 | 71.2 (1940) |
| grc-pedalion | 1000 | 85.9 | 46.1 | 53.9 (1940) |
| grc-combined (installed default) | 1000 | 94.2 | 67.3 | 72.1 (1940) |

Paired ranges (2000 resamples of sentences) are in scores-final.json: combined minus grc-proiel on Euthyphro subject/object +8.2 to +14.2.

New runs are written to pharos by measure.mjs; a changed number is a new entry, never an edit of this table.
