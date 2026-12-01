# How much do the readings need priors? Rules written before any run

2026-11-30, written before the first measurement.

## Question

What must the reader have been given, and how much of it, before its reading is good?

## Reading quality, measured against human-annotated sentences (Universal Dependencies)

1. **Who did what** (the main number): every gold pair (predicate, subject) and (predicate, object or indirect object). A pair is right when the reading links the same two words with the same side (subject or object). Precision, recall, F1.
2. **Triples**: gold (subject, predicate, object or oblique). Right when the reading's triple contains those three words in the same sentence. Used to compare the parser with the relation reader the corpus pass stores, which has no parse.
3. Supporting: word class, base form, head and relation accuracy.

Words are matched by their character positions in the sentence.

## Arms

| Arm | What it is given |
|---|---|
| nothing | no priors |
| word counts | `pos-eng.json` only; subject = nearest noun or pronoun before a verb, object = nearest after |
| parser, N sentences | a parser trained here on the first N sentences of the English training set, N = 100, 500, 2000, all; with and without the word lexicon |
| shipped parser | `ud-parser-eng-ewt.json.gz` and its lexicon, no repairs |
| system parser | the reader's English path as it runs today, all priors |
| relation reader | what the corpus pass stores, with all priors, none, and each of word counts, morphology, punctuation removed |

## Held-out sets

English EWT test (the reader's repairs were tuned on it, so it flatters the system arm), English PUD (another source, never used to build any of these), and for other languages the treebank test set of every language that has a parser on this machine.

## How the answer will be read

- A prior **matters** if removing it moves who-did-what F1 or triple F1 by 2 points or more.
- **Enough parser training** is the smallest N within 5 points of the all-sentences F1.
- A parser is **worth having** if it beats the word-counts guess.
- A language with no parser gets no who-did-what reading. That is counted, from the documents already read.

## Not covered

Old English text (no annotated set), name finding across documents, answering questions.
