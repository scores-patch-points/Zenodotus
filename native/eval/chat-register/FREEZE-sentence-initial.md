# FREEZE: the sentence-initial reread, one run on data not read for this hypothesis

Stamped 2026-11-24T17:33:34Z (UTC), before the run. Branch reader-chat-register, HEAD 77676bb plus the staged change.

**Hypothesis.** Reading a capitalised first word lowercase or as a name when the parse has no clause with an argument (native/adapters/text/sentence-initial.mjs, wired in native/reading.js::rowsOfFor) does not hurt a language it was not built on.

**Code frozen (sha256).**
- native/adapters/text/sentence-initial.mjs 418aab576987e922331297d88633e22218b078a85196b6817042410f424865be
- native/reading.js 90800b28558943e61155e2f54458370b13206cef5206c605de4cef9e8c003b72
- eval/chat-register/sentence-initial-check.mjs 58a3646b179ae0b1e3f6f01ec598ae3ec017490c0ca85a085349025ba8fdd182
- priors: real janus (KHORA_PRIORS_DIR=~/Documents/janus/priors, janus fe2c3c8)

**Data.** The TEST split of UD English-CHILDES, German-GSD, Swedish-LinES, Danish-DDT, Dutch-LassySmall, Catalan-AnCora, Czech-CAC, Finnish-TDT, Turkish-BOUN, Indonesian-GSD, Romanian-Nonstandard (a set is skipped, and said so, if its language has no codec on this machine). None was read for this hypothesis; none is counted into a prior. Up to 600 sentences per set whose first word is capitalised and has a lowercase letter after the capital, hash-ordered. The measure is the first token's UPOS against the gold, before (p.rowsOfRaw) and after (p.rowsOf).

**Declared criterion (before the run).** SUPPORTED if pooled over every set that ran the sentences it broke are no more than the sentences it fixed, AND no single set loses more than 0.5 points of first-token accuracy. NOT SUPPORTED otherwise. Every set, fixed and broken examples included, is reported either way; a slip is logged as a deviation, never hidden.

**Run.** `KHORA_NO_PHAROS_GATE=1 KHORA_PRIORS_DIR=$HOME/Documents/janus/priors node eval/chat-register/sentence-initial-check.mjs 600 --frozen` -> eval/chat-register/sentence-initial-frozen.json

## Outcome (the one run, read after it)

Pooled over 11 treebanks (6,328 sentences with a capitalised first word; 66 reread): **fixed 37, broken 18**, net +19 = +0.30 points of first-token accuracy. Per set (net sentences, points): English-CHILDES +1 (+0.17), German-GSD -1 (-0.17), Swedish-LinES +8 (+1.33), Danish-DDT +5 (+1.16), Dutch-LassySmall -1 (-0.17), Catalan-AnCora +5 (+0.84), Czech-CAC 0, Finnish-TDT +5 (+0.83), Turkish-BOUN 0, **Indonesian-GSD -3 (-0.56)**, Romanian-Nonstandard 0. Gold proper-noun-first accuracy rose where the reread fired: Swedish 3.8% -> 23.1%, Danish 43.3% -> 63.3%, Catalan 83.3% -> 90.3%, Finnish 39.2% -> 49.4%, Dutch 83.8% -> 86.5%.

**Verdict by the criterion declared above: NOT SUPPORTED.** The pooled clause holds (broken 18 <= fixed 37); the per-set clause fails by 0.06 points: Indonesian-GSD loses 0.56 points (2 fixed, 5 broken, n = 537), over the 0.5 allowed. The criterion was not changed after the run and the code was not touched (hashes above are those of the files run). The effect is small enough that one set missing the line by 0.06 points on net three sentences is within what a re-draw of the sentences could change, but that is a reason to look again, not to relabel it.

**What the failures have in common** (the broken examples, all in the set's own output): a capitalised, sentence-initial COMMON noun the language's prior has never met, read as a name because a name makes a better clause: Dutch "Kamer", "Speerpunten", "Franstaligen", Swedish "Fågeln", "Förhållningsordern", Indonesian "Persaingan", Finnish "Synnytykseen". A rare common noun and a name are indistinguishable to a prior that has met neither; the mechanism cannot tell them apart and the parse does not either. The fixes are the same shape (a name the prior never met: "Dobby", "Leterme", "Carles"), and names outnumber rare nouns two to one in this sample. In a language that capitalises every noun (German, here) it rarely fires and is flat.

**Decision left open:** this is a net positive that failed the criterion I declared. It is staged, not committed.
