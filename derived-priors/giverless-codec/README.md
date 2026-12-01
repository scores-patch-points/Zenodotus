# giverless: raw text in, codec out

```sh
python3 -I giverless.py book.txt
```

Writes `book.codec.json` beside the text (or `-o PATH`). Needs Python 3 and numpy. A run on 100,000
tokens takes seconds to a few minutes, depending on the language and the machine.

Nothing but the text is used: no translation, annotation, lexicon, grammar or language name. A
leading `---metadata---` block is dropped unread.

## What comes out

| part | how it is made | status can be | tested on languages with annotation |
|---|---|---|---|
| `word_breaks` | branching entropy with the spaces removed | checked, proposed, gap | beat random cuts 11/11 |
| `classes` | 32 classes by exchange; scored in bits on unseen text | licensed, gap | beat cheap controls 10/11 and 11/11 |
| `forms` | 35 groupers; picked by shared contexts | licensed, gap | 4 of 6 bars with the vote below |
| `ground` | average rank of 14 scores | proposed, gap | beat frequency/length 11/16 (needed 12) |
| `syntax` | tried, not established | gap | 3 of 6 bars (`RESULTS-3.md`) |
| `names` | text alone cannot decide them | gap | |

Each part has `score` (the numbers, controls included), `means` (what its status does and does not
say) and, when it is a gap, the reason.

## What a status does not say

- `licensed` means the part stood above its control **on this text**. It is not a measure of
  correctness; the thresholds (0.02 bits, 3 standard errors) are set by hand and have only been
  checked to refuse noise.
- Word-form groups are related words. In inflecting languages they are largely forms of one word; in
  Chinese they are phrases sharing a core.
- Unspaced scripts are cut by the codec itself, and that path has not been tested against annotation.
- Below 40,000 training tokens the parts carry a warning; below 5,000 nothing is produced.

## Checks

```sh
python3 -I check.py same English-EWT Greek-GDT
```

```sh
python3 -I check.py noise English-EWT Finnish-TDT
```

`same` requires the data prepared by the experiments (`data/`). `noise` hands the command shuffled and
made-up words and requires refusal of classes, forms and ground. Word breaks are still found in such
text, because they rest only on strings recurring.

## Where the numbers come from

`PREREG.md` / `RESULTS.md` (first run), `PREREG-2.md` / `RESULTS-2.md` (second) and `PREREG-3.md` /
`RESULTS-3.md` (syntax). `RESULTS-4.md` records a deletion test for syntax that failed in
development. The methods
are established ones (exchange clustering, branching entropy, recurring ending swaps, description
length). The graders still count blank lemmas as one lemma (see `RESULTS-2.md`).

## Re-running the experiments

The experiment scripts expect the Universal Dependencies treebanks in `../ud-treebanks/UD_*` (a
symlink will do) and write `data/`, which is not committed: it holds text derived from treebanks with
their own licences. `FREEZE*.txt` hold the hashes of the files as each test ran. `giverless.py` was
reworded in one place after the third test; the file as it ran is `frozen/giverless.frozen-3.py`.
`licence_dev.py`, `tune_paradigms.py`, `devpick*.py`, `scores.py` and `ssummary.py` are development
tools whose inputs are in `data/`.

## Open

- `grade.py` and `lgrade.py` count every blank lemma as one shared lemma (`regrade.py` rescores). They
  are left as they ran; fix them before another test of word-form groups.
- The methods split text and detect scripts with their own patterns, outside the reader's rows. This is
  codec induction from raw text, before any reader exists for it; nothing here reads for the corpus.
