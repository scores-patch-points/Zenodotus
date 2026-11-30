# Can a codec be extracted from text with no giver?

Written 2026-11-30, after tuning on English-EWT only and before any other language was run.

## What the inducer is given

Sentences of word tokens, lowercased. The word segmentation and sentence breaks come from the
treebank: that much is a declared given (H6 tests how far word breaks themselves can be recovered).
No translation, gloss, tag, lemma, grammar, lexicon or language name. `induce.py` opens only
`data/raw/`. Annotation is opened only by `grade.py`.

## What counts as the licence

Bits per token on held-out text. No outside party.

## Fixed settings (chosen on English)

100,000 training tokens, 25,000 held out, K = 32, 10 exchange iterations, word-form grouper
(ending swaps recurring on at least 50 stems, stem at least 3, ending at most 6, no context check),
ground score = frequency, shortness and dispersion. `dev-english.txt` holds the English numbers.
Tried on English and dropped: grouping gated by context similarity (best F1 about 0.3), and a
delete-the-word perturbation score for ground (AUC 0.317, the wrong direction). The perturbation
score is still reported, with no bar.

## Languages (never run before this file)

German-GSD, Finnish-TDT, Hindi-HDTB, Latin-ITTB, Indonesian-GSD, Basque-BDT, Turkish-BOUN,
Sanskrit-Vedic, Ancient_Greek-PROIEL, Persian-Seraji, Korean-Kaist. One run.

## Bars (`judge.py`)

| | claim | cheap control | bar |
|---|---|---|---|
| H1 | induced classes match hidden word classes (V-measure) and predict held-out text | frequency buckets, last-two-letters, random classes | 10/11 each |
| H2 | the signal is in word order | same inducer on order-shuffled sentences: V at least .05 lower, and at least half the bit gain over frequency buckets lost | 10/11 each |
| H3 | the internal licence can choose a codec | rank correlation of (-bits) with V over 9 candidates at least .7 | 9/11 |
| | | the lowest-bits candidate is within .02 V of the best one | 10/11 |
| H4 | forms of one word can be grouped (pairwise F1 against lemmas) | shared first n letters, n from 3 to 8 **picked per language using the answers** | 8/11 |
| H5 | grammatical words can be told from content words (AUC) | the better of frequency alone and shortness alone | 9/11 |
| H6 | word breaks can be found in unspaced text (F1) | the same number of random cuts, plus .15 | 9/11 |

## Not tested, because text alone cannot decide it

Which name belongs to which class. Renumbering the classes leaves every held-out bit unchanged,
so the licence cannot prefer one naming (cube position, part of speech, role) over another. A
naming needs either an anchor outside the text or a theory that predicts, in advance, a measurable
distributional signature for each name.
