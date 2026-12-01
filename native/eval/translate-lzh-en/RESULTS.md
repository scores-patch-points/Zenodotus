# Classical Chinese → EOT → English: results so far (2026-11-25)

Branch `translate-lzh-en` (khora), `lzh-gloss-givers` (janus). Nothing is pushed. Every number carries its split and its stamp.

## State of the brief's six gaps

| Fix | What | State |
|---|---|---|
| 1 | gloss givers with provenance, NUL names the givers asked | built and measured (below) |
| 2 | sense from the frame (EWT verb-frame counts, ties stay contested) | **not built** (the first candidate is taken and the ledger says so) |
| 3 | numerals composed from Unihan values | built; numerals written as the giver's word up to ten, digits above (declared dial `NUMBER_WORD_MAX`, reason in `lzh-english.mjs`) |
| 4 | pronoun binding | built and measured as a rate of deciding (below): no gold coreference exists, so there is **no accuracy**; a named person, an unbound or a number-contested pronoun keeps its label |
| 5 | existential | built and measured (below); the thing that exists must be a noun (`obj`): a clause or nothing there is a typed gap |
| 6 | the possessive | built and measured (below) |
| — | clause joining; the preregistered round-trip test (`dmdFoldExact`) | **not built** |

## Fix 1, gloss coverage (DEV: Kyoto dev, 6,102 sentences, 21,460 content words; glossers built from TRAIN only)
Glossed 96.8% by the treebank alone, 99.2% by the chain. Unihan answered first 464 times, CC-CEDICT 51, Wiktionary 0 (its slim pack holds no Chinese). 175 NUL (0.82 per 100 words), each naming every giver asked. Coverage is not correctness: no sense was checked against a reference here.

## Fix 6, the possessive (DEV: Kyoto dev, held out from both priors; stamp khora 0088250, priors by sha in `fix6-possessive-dev.json`)
Run: `eval/translate-lzh-en/english.mjs --measure-possessive` (the protocol is the header of that file, written before the run).

**A. The learned marker table on DEV gold.** One form is listed, 之. Precision 451 of 451 (every listed-form case/mark token on dev is glossed "'s" by the treebank), recall 451 of 451. One form only: this says the plurality rule found the form and nothing in dev contradicts it; it does not say the rule generalises to another possessive marker.

**B. Realized order of the possessive phrases** (a noun with a possessive marker, an nmod of a noun; the sentence realized with Fix 6 off and on; the possessor and the head are given unique stand-in glosses so their places in the English text are read exactly):

| rows | phrases found | scored | Fix 6 OFF: possessor first | Fix 6 ON: possessor first | unscored |
|---|---|---|---|---|---|
| gold | 233 | 215 | 0 / 215 | 215 / 215 | 18 |
| parser (full-treebank lzh parser) | 190 | 176 | 0 / 176 | 176 / 176 | 14 |

The 32 unscored are a character repeated in the sentence (its place is then not unique), plus one phrase whose possessor and head are the same character; none is a word dropped by the realizer. The target is the English treebank's own order for nmod:poss (UD_English-EWT train: before = 1.000, n = 3,688). **What this shows and does not show:** the order result follows by construction once the arc is retyped (the retype selects the measured order); the measured part is that the retype fires where the treebank's own glosses say possessive, that nothing else is retyped, and that the parser finds 190 phrases where the gold has 233 (counts, not an alignment: the parser's phrases are not matched one to one to the gold's). A possessive the parser attaches to a word that is not an nmod dependent is left alone and the ledger says `possessive_unattached`.

## Fix 5, the existential (DEV: Kyoto dev, gold rows; the glosses and the English frame are built from the train splits only; stamp khora 796d01c)
Run: `eval/translate-lzh-en/existential.mjs` (protocol in its header, written before the run). The English frame is measured on UD_English-EWT train (`english-existential.json`): 355 of 601 `expl` tokens are "there" on "be", 351 with a nominal subject; "be" is a VERB in all of them; the subject follows it (before = 0.006); "be" agrees with the subject's number (the commonest feature string: singular present for a singular subject, plural present for a plural one); a negated existential is written with the determiner "no" (50) more often than "not" on "be" (11). The sense (have / exist, and the gloss lexicon's "not-" negation of them) is read from the chosen gloss, never from a character.

THE CHECK SET is the brief's: a verb with no subject whose dev gold gloss is have, exist, not-have or not-exist.

| | check set | realized "there is …" | not realized |
|---|---|---|---|
| root verbs (the brief's test) | 145 | 112 (77.2%) | 33: no `obj` (29 a clause stands there, 4 nothing) |
| non-root verbs | 87 | 68 (78.2%) | 19: no `obj` (3 a clause stands there, 16 nothing) |

All 52 not realized fail for one reason: the verb has no `obj` that could be the thing that exists. For 32 of them (29 roots, 3 non-roots) a clausal complement stands where the noun would ("there is no attacking people's evil"); for the other 20 (4 roots, 16 non-roots) there is no clausal complement either (an oblique, a particle, or nothing). English existentials take a noun phrase and the existential prior holds no clause pivot, so these are left as they were and the ledger says why; a clause pivot would need its own measured frame (the verb form after "be": EWT's "there is … -ing"). No check-set verb failed because the gloss chain's first candidate was another sense. **Wrongly applied:** over 10,539 dev verbs the existential was applied 0 times where the gold gloss is not one of the four have/exist senses. A subject-less "have" in a pro-drop sentence reads the same way (the possessor omitted rather than absent), so the rule is a reading, not a proof: the ledger entry says so. **Review sample:** 20 applied roots, evenly spaced, are in `fix5-existential-dev.json` and **nobody has judged them yet**.

## Fix 4, the third-person pronoun (DEV: Kyoto dev, gold rows, one unit per sentence; stamp khora f53b2b9)
Run: `eval/translate-lzh-en/pronouns.mjs` (protocol in its header, written before the run). **No gold coreference exists for Classical Chinese**: the Kyoto treebank annotates none and the CorefUD release on this machine (24 treebanks) holds no Classical Chinese one. So the brief's "binding accuracy where gold exists" has nothing to score; what is reported is how often the rule decides.

The existing referent machinery (`referents-in-order.mjs`, `pronoun-close.js`, `pronoun-chase.js`) binds he/she/it by the pronoun's Gender and Number, which a Classical Chinese pronoun does not carry (Person=3, PronType=Prs, nothing else): it skips these pronouns outright. What `lzh-pronouns.mjs` keeps from it, by reference: the causal search, the exclusion of a co-argument of the pronoun's own predicate, the two-voice minimum (`K_VOICES = 2`) and "contested, every candidate carried".

| 872 third-person pronouns in 6,102 dev sentences | real order | shuffled order (control) |
|---|---|---|
| bound | 392 (46.6% of the 842 that refer) | 362 (43.0%) |
|   by the only candidate | 338 | 310 |
|   by two voices (nearest candidate is also the latest subject) | 54 | 52 |
| contested (every candidate carried) | 347 (41.2%) | 355 (42.2%) |
| unbound (no candidate in the sentence or the one before it) | 103 (12.2%) | 125 (14.8%) |
| expletive (`expl`), refers to nothing | 30 | 30 |

For the bound and contested (739): the candidates came from the sentence for 266 and from the sentence before it for 473. A named person (the treebank's NameType Sur/Giv) is an antecedent for 133 of them; an English pronoun is chosen for 591 (the antecedents agree in number or leave it unmarked, and none is a named person), 67.8% of all 872.

**The control is a negative finding.** With the order of the sentences shuffled inside each document (seeded), the rule decides at almost the same rates, and two voices agree 52 times against 54. The decisions follow how many nominals are within reach, not the discourse: the 338 "only candidate" cases are trivially bound, and the 54 two-voice cases (6.4% of the pronouns that refer) are not more frequent than chance order gives. Nothing here shows a binding is right; the 20 bound pronouns evenly spaced in `fix4-pronouns-dev.json` **have not been judged by a person**.

What is realized: a bound pronoun is "it"/"they" by the antecedent's number, in the form of its place ("it", "them"-form, "its"/"their" with the possessor first), from `english-pronoun3.json` (EWT train: neuter singular it/its, plural they/their; the number of an unmarked antecedent is the commoner class, singular, 2,011 against 1,875). The binding is recorded as a CON event (`+⋈`, CON at Figure) with its antecedents and their votes.

## Defects found while measuring (not fixed)
- **Animacy is unread.** "it" is the brief's default and is right for a thing; for a person named by a common noun ("person") the sample shows "Capable it". A named person (Sur/Giv) is a typed gap precisely because "it" would be wrong; a common noun that means a person is not told from a thing by anything in the data, and no he/she/they is chosen for it either.
- A counted possessor is written "four seas's" (it should be "seas'"): the English clitic after a plural noun is not derived. EWT has the bare `'` token; it is a prior to learn, not a rule to write.
- A gloss giver's plural head ("spokes of wheel" → "spokes") that the English form table does not list as a lemma is inflected again ("spokeses"). A lemma the table does not know stays as the giver wrote it; the plural is then wrong.
- The number 30 is written in digits where the owner's hand target writes "Thirty": the declared dial `NUMBER_WORD_MAX = 10` comes from EWT's own practice (numbers above ten are digits); it is the owner's to change.

## The held-out line, run once more as an illustration (REUSED, not scored; nothing was tuned on it; no code names its characters)
English: `30 spokeses join the hands one hub. Correspond to [3PRON] not have. There is cart's use.`
Formula: matches the owner's target in every operator and argument except `+⋈(relation, 車)` where the target has `patient` (the possessor in a noun phrase is `sambandha`, named "relation"; the target reads 用 as a predicate that takes 車 as its patient). The English side now writes the possessive in the right order ("cart's use"). The existential now fires on the last clause (and correctly not on the second, where the predicate has a subject, 其). The pronoun in the second clause is **contested** between the spokes (the nearest subject, plural) and the hub (the nearest candidate, singular): the candidates differ in number, so no English pronoun is chosen and `[3PRON]` stays; the owner's target formula leaves it as it stands, unbound, and the rule does not decide it either. Still open on the English side: the sense of 共 and 當 (Fix 2), clause joining, and the plural of 輻.

## Tests
`npm test` in this worktree: 690 tests, 30 failing, the same 30 on clean `main` (d7b6410); none is in a file this branch touches. The tests of the new files (`lzh-english`, `lzh-pronouns`, `karaka-markers-learned`, `eot-formula`, `numerals-lzh`, `gloss-givers`, `eot-notation`, the held-out guard) pass; the reading baseline and one-door guards pass with the baseline re-recorded for `karaka-total.mjs`.
