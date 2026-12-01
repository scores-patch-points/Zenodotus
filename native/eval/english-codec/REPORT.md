# English through the generic codec path (2026-11-30)

`adapters/text/grammar-en.js` is retired. English is read by `grammar-ud.js` `loadGrammar`, like every other language.
Base commit: `86fc14f2`. "Old" below is that commit, "new" is this branch.
Main has moved since; the branch now holds `origin/main` `4c1eebc8`. Sections up to "Merged with main" compare against the base; the two merged sections compare against main.

## What English now needs

| File | From | If missing |
|---|---|---|
| `ud-parser-eng-ewt.json.gz` | priors home (janus) | typed gap, bare read |
| `ud-tokenizer-eng.json.gz` | `priors-shipped/` (new, built by `scripts/train-ud-tokenizer.mjs` from UD_English-EWT train, CC BY-SA 4.0) | typed gap naming the file, bare read |
| `unimorph-eng-pos.json.gz`, `morphology-eng.json` | priors home | typed gaps `no_parser_lexicon`, `no_morphology`; the read goes on without them |
| closed classes | `PACKS.en` in `grammar-packs.js` | |

**Missing priors, any language** (second commit). A missing parser or tokenizer leaves the parser object carrying `gap`, `by: "bare"` and rows that are the words alone (`upos` and `deprel` `_`, `head` null, lemma as typed), cut by the codec's tokenizer if held, else the Unicode word segmenter (`cut` says which). It has no `claimsOf`. `readDocument` and `reading-one` do not put bare rows in `entry.parse`; `readerFor` still answers a message with the gap and no rows. A parser that does read lists what it lacks on `gaps`, and the entry lists the same. `readDocument` is still refused by pharos' gate when `pos-eng.json` is absent. These changes came after the measurements below: they change no parsed row, and the 12 test files that go through the changed doors give the same results as before, apart from the new tests.

The tokenizer was trained from a newer EWT release (train sha256 `fa6b2c9f…`) than the parser (`d68e0612…`). It could move to the priors home in janus.
The non-commercial GUM codec is not used or committed.

## Parse, against gold trees

Dev was used for development. EWT test and PUD were measured twice: first with hyphenated words cut, then on the final code (below). The change between them was decided on dev and two failing tests. EWT test is also not untouched in another way: the old repairs were chosen on it.

| Split (sentences) | | token F1 | UPOS | lemma | UAS | LAS |
|---|---|---|---|---|---|---|
| EWT dev (2001) | old | 95.29 | 91.30 | 94.19 | 81.04 | 77.38 |
| | new | 97.22 | 92.09 | 94.97 | 81.60 | 77.97 |
| EWT test (2077) | old | 95.91 | 91.32 | 94.40 | 81.71 | 78.37 |
| | new | 97.36 | 92.07 | 95.23 | 82.05 | 78.74 |
| PUD (1000) | old | 98.94 | 93.76 | 96.76 | 83.91 | 79.92 |
| | new | 98.79 | 93.65 | 96.70 | 83.71 | 79.71 |

**Better than old on dev and EWT test on all five; slightly worse on PUD on all five** (at most 0.21).

## Hyphenated words: kept whole

The treebank cuts "one-room" into three words. The old reader kept it whole, and so does the new tokenizer (`--keep-hyphens`, recorded in the prior). Words **outside** the compounds, in the sentences that hold one (head links, unlabelled / labelled):

| Split | sentences | words | cut | whole |
|---|---|---|---|---|
| EWT dev | 74 | 1483 | 1125 / 1086 | 1157 / 1113 |
| EWT test | 77 | 1714 | 1324 / 1267 | 1360 / 1301 |
| PUD | 85 | 1708 | 1392 / 1317 | 1439 / 1362 |

The price is in the table above: gold counts a compound kept whole as missed words. Cut, the new path scored LAS 78.29 / 79.14 / 80.08 and token F1 97.64 / 97.78 / 99.44 (dev / test / PUD), but "one-room log cabin" and "co-edited by" parsed wrongly, two `void-hunt` tests failed, and 0.7–0.8% of claim ends headed on a piece of a word.

## Claims

F1 on (relation, first end head, second end head). There is no gold for claims, so each path's claims are scored against the claims each extractor makes from the gold tree: two references, each leaning to its own side.

| Split | new vs old output | vs gold tree, old extractor: old / new | vs gold tree, new extractor: old / new |
|---|---|---|---|
| EWT dev | 96.71 | 65.45 / 65.50 | 65.04 / 66.34 |
| EWT test | 96.22 | 67.63 / 66.97 | 67.74 / 68.05 |
| PUD | 97.97 | 61.97 / 61.20 | 62.73 / 62.42 |

**On held-out text claims are about even: lower in three of four comparisons, by at most 0.8 points.**

Figures (being, measure, value), same two references, old / new: EWT test 54.63 / 54.33 and 54.97 / 55.14; PUD 67.96 / 67.23 and 69.17 / 68.92.
With tense, polarity and time added, figures score lower for new against the old extractor (EWT test 52.29 → 47.54, PUD 62.38 → 54.17) and higher against the new one (48.19 → 51.87, 57.07 → 62.41): the two disagree on tense.

On gold trees alone (no parser) the two extractors agree at F1 97.7 / 97.0 (EWT test / PUD).

## The old repairs, each measured and dropped

Old reader with the repair against the same reader without it. Cells: dev / EWT test / PUD. Rows are tokens made right (+) or wrong (−). Claims are gold-tree claims gained, and unsupported claims added.

| Repair | UPOS | LAS | claims met | unsupported claims | Outcome |
|---|---|---|---|---|---|
| number word tagged verb | −2 / −6 / 0 | 0 / −4 / 0 | 0 / +3 / +3 | 0 / −2 / −2 | dropped |
| "have" as main verb | −11 / −3 / −11 | −30 / −5 / −15 | −5 / −4 / −2 | +13 / +12 / +4 | dropped |
| verbless sentence re-tag | −13 / −18 / +3 | −22 / −1 / +24 | 0 / +7 / +7 | +13 / +8 / −1 | dropped (mixed: helped on PUD) |
| two objects | 0 / 0 / 0 | −1 / +1 / −2 | −1 / +1 / −2 | 0 / −1 / +1 | dropped |
| reduced relative, finite relative at root, hyphen-verb tag | 0 | 0 | 0 | 0 | dropped (changed nothing) |
| hyphen-verb lemma | 0 | 0 | 0 / 0 / +2 | 0 / 0 / −2 | dropped |
| proper noun is its own lemma (lemma tokens −20 / −42 / −19) | 0 | 0 | −10 / −20 / −5 | +10 / +20 / +5 | dropped |
| superlative lemma (lemma tokens +7 / 0 / +5) | 0 | 0 | +2 / 0 / +1 | −2 / 0 / −1 | moved to the parser's lemma stage (`morphology` prior) |

Also measured on dev and not adopted: the parser's own `tagWithPredicate` as a replacement for the verbless re-tag (UPOS −37, LAS −74, unsupported claims +37).
The clitic slice in `reading.js` was removed for English (1 sentence of 2001 changed, no score moved, and it shifted byte offsets).

## Fixes made earlier in the pipeline

- **Tokenizer** (`ud-tokenize.js`, all languages that retrain): learns productive suffix clitics (`'s`, `n't`) from the treebank.
- **Lemma** (`ud-parser.js`): an optional morphology prior names the lemma of a form the treebank never saw in its class.
- **Pack**: closed classes moved to `PACKS.en`. Reading conventions only English declares are pack fields (`finiteTense`, `carrierClaims`, `auxPredicates`, `comparisonByTree`, `partitive`, `pointTime`, `endFigures`, `figureSense`, `hyphenCompounds` and others). Nothing branches on the language code.
- **Loader**: one door for priors (home, shipped, codec cache); a grammar is loaded once a process.

## Other languages

Spanish, French, German and Japanese give byte-identical rows and claims on 500 sentences each (`others-unchanged.mjs`). The tokenizers already filed were not retrained.

## Got worse

- **PUD parse**, slightly (table above). In 12 PUD sentences the old tokenizer was exactly right and the new one is not (2 the other way): a word joined by an em-dash ("different—we"), an opening single quote glued to its word ("'Hey"), "B.C.". **Not fixed**; seen on held-out text, so a fix should be built from the training split and measured on fresh text.
- **Sentences that lost every claim:** 20 on EWT test (3 gained one), 6 on PUD (0 gained).
- "Water boils at 100 degrees Celsius." reads "boils" as a noun: the figure is read, no verb claim.
- `organs/read-page.test.mjs` test 1 **fails**: "Motorola Solutions, Inc. is a supplier." reads "Inc." as the subject.
- `tests/read-framed.test.mjs`, 3 checks **fail**: in "Mr. Bennet replied that he had not." the elided "had" is now tagged `AUX` (the treebank's way; the dropped "have" repair made it `VERB`), and the framing callers take only `VERB` rows. The fix belongs where frame targets are chosen (`the-fold/read-framed.mjs`, `chat/ingest.mjs`): an `AUX` that heads its clause is a predicate. Not made here: `native/chat` was being edited by another session.
- `organs/relation-defs.test.mjs`: the two-objects and reduced-relative sentences are now a `todo` test.
- Claims on held-out text, above.
- The fallback to `english-parser.js` when the UD parser is missing is gone (so are `FOLD_READER`, `FOLD_UD_MODEL`, `FOLD_UD_LEX`, `FOLD_UD_CLUSTERS`): a missing file is a gap.
- `claimsOfK`, `claimsOfGated` and `readingsOf` are removed (nothing called them).

## Reads differently on purpose

- Tense comes from the finite word. The old rule called irregular past forms ("lost", "got") present and "have heard" past.
- "less predictable than X" now orders the ends as the comparison means.
- "us" is no longer folded to "we" (it turned the country "US" into "we").
- A participle after a copula is the adjective the parse says, not a rewritten passive verb.
- Negation also follows the parser's polarity feature ("havent", "cannot").
- "obl:unmarked" words ("Tuesday") are obliques now, no longer unread.

## Tests and ratchet

Every test file under `native/`, one process per file, old (285 files) and new (286). Some of the later runs had the embedding service pointed off (`OLLAMA_URL`).

| | files with no failure |
|---|---|
| old | 233 of 285 |
| new | 230 of 286 |

52 files fail on the base commit too (missing files and services, among other things); on new they have the same pass and fail counts.

| Newly different | old → new | Why |
|---|---|---|
| `organs/read-page.test.mjs` | 2 pass → 1 fail | "Inc." above |
| `tests/read-framed.test.mjs` | 7 pass → 3 fail | "had" above |
| `organs/verb-equivalents.test.mjs` | 1 fail | embedding service off; fails the same on old |
| `adapters/text/polarity.test.mjs` | 1 fail | embedding service off; fails the same on old |
| `organs/relation-defs.test.mjs` | 6 pass → 5 pass, 1 todo | dropped repairs |
| `grammar-ud`, `ud-tokenize`, `english-codec` | more tests, all pass | new tests |

`penelope/eval/ignorance-run.mjs` (penelope `7980f2c`, 6 questions, each checkout's own chat server, own log):

| Run | old | new |
|---|---|---|
| first (new code with hyphens cut) | 4 | 5 |
| second (final code) | — | 4 |
| third, back to back (final code) | 4 | 4 |

**No change on the ratchet.** The four non-lookup questions pass in every run. The two Tolstoy questions read live Wikipedia and failed in every run but one: the single 5 of 6 was a hedged reply that contained the right date.

Regex applications in the reader files this change touches (nexus rule 8, counted by pattern, not by a repo gate): 285 → 172.

## Merged with main `b4053e88` (first commit)

Throwaway copies: **main** = `origin/main` `b4053e88`; **merged** = `11418620` merged into it (no conflicts). The second commit (missing priors) is **not** in these numbers; it merges cleanly too.

| | main | merged |
|---|---|---|
| test files run / with failures | the 56 below / 54 | 288 / 56 |
| answer ratchet (6) | 6 | 6 |
| the-fold frozen chat set (30): right / wrong / gap | 22 / 1 / 7 | 21 / 1 / 8 |
| LAS, EWT dev / EWT test / PUD | 77.46 / 78.52 / 79.93 | 78.06 / 78.83 / 79.72 |
| claims F1, old extractor's gold reading (same three) | 65.53 / 67.68 / 61.99 | 65.53 / 67.05 / 61.22 |
| claims F1, new extractor's gold reading | 65.12 / 67.79 / 62.76 | 66.37 / 68.13 / 62.44 |

Every file failing on merged was rerun on main under the same settings: 54 fail identically there. **Only `read-page` (1 check) and `read-framed` (3 checks) are new**, as on the old base. Spanish, French, German and Japanese read identically (500 sentences each).

**The one chat case that got worse.** "Ben lives in Paris." / "Where does Ben live?" The chat turns the question into the two-word probe "Ben lives." and parses that: the new path reads "lives" as a noun (plural of "life"). The retired adapter's verbless re-tag, dropped here, made it a verb. Choices: keep it dropped (measured above: it cost accuracy on EWT dev and test, and helped on PUD), or have the chat read the question itself and not a rewritten probe (the open "question rewrite" item in the chat), or a parser that reads such clauses. That case has now been looked at, so it no longer counts as held out for a fix aimed at it.

## The whole branch merged with main `04542538`

**merged** = branch head `feb06b02` (every commit, including missing priors); **main** = `04542538`. The branch has since also merged main up to `4c1eebc8`: `CLAUDE.md`, `package.json` and `scripts/` only, nothing under `native/`, so no test was rerun. (Merge commit `5b69f26f` says "04c1b58a, CLAUDE.md only"; it took `4c1eebc8`, which another process had fetched.)

| | main | merged |
|---|---|---|
| test files run / with failures | 56 rerun / 54 | 290 / 56 |
| answer ratchet (6) | 6 | 6 |
| the-fold frozen chat set (30): right / wrong / gap | 22 / 1 / 7 | 21 / 1 / 8 |
| LAS, EWT dev / EWT test / PUD | 77.46 / 78.52 / 79.93 | 78.06 / 78.83 / 79.72 |
| claims F1, old extractor's gold reading | 65.53 / 67.68 / 61.99 | 65.53 / 67.05 / 61.22 |
| claims F1, new extractor's gold reading | 65.12 / 67.79 / 62.76 | 66.37 / 68.13 / 62.44 |

Every file failing on merged was rerun on main: 54 fail there with the same counts. **Only `read-page` (1 check) and `read-framed` (3 checks) are new.** The one chat case that got worse is the same ("Where does Ben live?"). Spanish, French, German and Japanese read identically (500 sentences each).
The test run was interrupted by an application restart after 219 files and finished by a second process (two files at a time, `CHAT_CORPUS=off`), on the same checkout.

## Lines typed in (nexus rule 13)

The suffix-clitic learner in `ud-tokenize.js` uses three typed numbers: at least 5 different stems, cut in at least 0.9 of the words that end that way, at most 4 characters. Varied one at a time on UD_English-EWT train: the length (3 to 8) and the share (0.5 to 0.95) make no difference to what is learned; **the stem count does** (2 or 3 adds `'re`, 6 drops `'ve`, 10 or more leaves fewer). It is declared a typed gap, not derived.

## Last check before merging, with main `fee36825`

Since the full run above, main gained `scripts/`, `package.json`, `CLAUDE.md`, a study-and-Classical-Chinese port (new files, and 17 lines in `karaka-total.mjs`). On the merged tree: the 9 test files main added pass; 17 reader test files show only the known failures (`read-page` 1, `read-framed` 3, and `eot-claim-match` 1 that fails on the base too); ratchet 6 of 6; the-fold frozen chat set 21 / 1 / 8. **The full suite was not rerun.**
`eval/priors-need/measure.mjs`, added by that port, imported the retired adapter: its `system` arm now reads through the generic codec (its REPORT's `system` rows were measured with the old one).

## Rerun

```bash
node native/eval/english-codec/parity.mjs --old=<checkout of 86fc14f2> --conllu=<treebank file>
node native/eval/english-codec/claim-layer.mjs --old=<checkout> --conllu=<file>
node native/eval/english-codec/worse.mjs --old=<checkout> --conllu=<file>
node native/eval/english-codec/hyphen-policy.mjs <treebank file>
node native/eval/english-codec/others-unchanged.mjs --old=<checkout> --ud=<treebanks dir>
node native/eval/english-codec/ratchet-run.mjs --repo=<checkout> --port=<spare> --ratchet=<penelope>/eval/ignorance-run.mjs
```

`ablate-repairs.mjs` needs a copy of the old adapter with each repair switchable by `globalThis.OFF`. In a checkout of `86fc14f2`, copy `grammar-en.js` to `grammar-en-ablate.js`, apply `ablation.patch` to the copy, then:

```bash
node native/eval/english-codec/ablate-repairs.mjs --old=<checkout>/native/adapters/text/grammar-en-ablate.js --conllu=<file>
```
