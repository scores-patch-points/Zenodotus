# How much the readings need priors

2026-11-30. Rules fixed beforehand in `PREREG.md`; numbers from `results/`. Scores are out of 100 against human-annotated sentences.

**Short answer:** a trained parser for the language is the one prior that makes "who did what" readable. Without it the reading has names and word positions, and nothing that should be called a relation.

## Who did what (English)

| Given to the reader | EWT test (2,077 sentences) | PUD (1,000) |
|---|---|---|
| word counts, nearest noun | 43.4 | 37.7 |
| parser, 100 sentences | 54.3 | 53.3 |
| … with word list | 56.9 | 56.7 |
| parser, 500 sentences | 68.4 | 68.3 |
| … with word list | 71.5 | 71.2 |
| parser, 2,000 sentences | 78.4 | 77.4 |
| … with word list | 79.4 | 79.4 |
| shipped parser (EWT training set) | 86.1 | 83.3 |
| today's system, all priors and repairs | 86.0 | 83.3 |

- **Parser:** worth having from 100 sentences (beats the guess). Still climbing at 2,000: the 5-points-of-full mark set beforehand is **not** reached by 2,000 on EWT (79.4 against 86.1) and just on PUD (79.4 against 83.3). My own full-size training was stopped unfinished; the shipped parser stands in as the full reference.
- **Other priors and repairs:** no change of 2 points or more on this measure. Not tested: their effect on names or sentence cutting.
- **Word list:** 1 to 3 points, less as training grows.

## The relation method the corpus pass stored

Subject, verb and object found together (600 sentences per set, so not the same sentences as above):

| | EWT | PUD |
|---|---|---|
| stored method, all priors | 3.3 | 5.1 |
| no word counts | 3.4 | 1.8 |
| no morphology | 3.3 | 5.1 |
| no punctuation priors | 3.3 | 5.1 |
| no priors | 3.6 | 1.8 |
| for scale: nearest-noun guess (full sets) | 25.5 | 21.8 |
| for scale: shipped parser (full sets) | 74.3 | 69.5 |

Priors do not rescue it. It stores the words between two names as the relation. (My first run of this arm scored 0 because of the position defect below; these are the corrected figures.)

## Other languages with a parser here

| Language | Sentences | Who did what | Relation accuracy |
|---|---|---|---|
| Ancient Greek | 1,000 | 55.4 | 62.8 |
| Afrikaans | 425 | 49.3 | 59.1 |
| Setswana | 50 (too few to rely on) | 48.0 | 43.1 |

Zero-effort comparison guesses were not run for these.

## Languages with no parser

3,868 of the 8,504 documents the pass read (45% of documents, 25% of characters): Sesotho, Xhosa, Zulu, Portuguese, South Ndebele and others. Word counts only, so no who-did-what.

## Finding passages (development questions only)

184 questions over 200 documents. "Found" means the answering passage is among the candidates.

| Method | 4,000 bytes | 16,000 bytes |
|---|---|---|
| plain word search (no priors) | 83.2 | 92.9 |
| + base forms (parser, word list) | 88.0 | 95.7 |
| + base forms + who-did-what frames | 89.7 | 96.2 |

One question short of the 9-in-10 bar at 4,000 bytes. Base forms give most of the gain. Weights were fixed before the first run. The held-back set has not been used.

## Not measured

Older English, names across documents, answer accuracy, traps, cost of a full parsed run.
