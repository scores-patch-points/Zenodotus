# PREREG-HO-1: does the holon repertoire found in half the languages hold in the other half?

Written 2026-11-24, before the held-out half was read. The stamp is in `PREREG-HO-1.md.sha256` and `PREREG-HO-1.md.time`; the frozen code and inputs are in `FREEZE-HO-1.md`. **One run**, on data not yet read for this hypothesis. A slip is logged as a deviation, never hidden. A negative result is a finding and is reported as one.

## The question
In the discovery half (130 languages, `README.md`), the dependency-tree holons showed four things when the level of complexity is read off the tree (the height of a node's subtree) and a position is a child's relation to its head plus its side: (A) the number of effective positions rises and then stops rising; (B) the position repertoire converges as holons get more complex; (C) height 1 is a different repertoire from height 2 upward; (D) the distance between repertoires grows with the gap in height. **Do the other 135 languages show the same four things?** This confirms a structural pattern in trees. It does not test the cube, the number 27, or any placement of a feature in a cell.

## What was looked at before this, and what was not
- **Read, exploratory:** the whole discovery half (`discovery-half0.json`): heights, positions, the divergences, and the kernel's kind inducer. The four claims above were read off it.
- **Not read:** the held-out half. No output of `holons.mjs` for half 1 exists. `confirm.py` was run only on the discovery half, as a code check; on that half all five tests came out as below, which is no evidence because the claims came from it.
- **Touched earlier, not by tree shape:** the declared-cell footprint (`cell-footprint/`) tallied word classes, relations and feature values over all 265 languages, half 1 included. It did not read heads, heights or positions.

## Data, split, extraction
- **Split:** languages are assigned by the md5 of the language name (`INVENTORY.tsv`, language column): even parity is half 0 (discovery), odd is half 1 (held out). `holons.mjs 1 5000 confirm-half1.json` extracts half 1: up to 5,000 sentences per language by a fixed stride, a sentence with a malformed tree skipped.
- **Level and position:** as in discovery. Height of a node = 0 for a leaf, else 1 plus its tallest child; heights of 12 or more are merged. A position is (base relation, side of the head).

## The statistics (all in `confirm.py`; one-sided binomial tests across languages, the language being the unit)
Every comparison between heights is made on **rarefied** samples: each height is down-sampled without replacement to the smallest edge count among the heights compared, with a fixed seed (20261124), so a height with fewer holons cannot look different merely because it has fewer edges.
- **E_h** = the effective number of positions at head height h = exp(entropy) of the position distribution; measured for a language where it has at least **200** edges at the height.
- **J(h, h')** = Jensen–Shannon divergence in bits between the position distributions at heights h and h'; measured where each height has at least **500** edges.
- **A1a (rise):** E_3 > E_1 in a language. Null rate 0.5.
- **A1b (plateau):** |E_6 − E_3| < E_3 − E_1 in a language: after height 3 the change is smaller than the rise before it. Null rate 0.5.
- **B (convergence):** J(1,2) > J(2,3) > J(3,4) > J(4,5) in a language. Null rate 1/24, the chance that four values fall in this order.
- **C (the break):** J(1,2) > J(2,3) in a language. Null rate 0.5.
- **D (growth with the gap):** J(3,4) < J(3,5) < J(3,6) in a language. Null rate 1/6.
- **Decision:** for each test, the exact binomial probability of at least the observed number of languages meeting the claim, given the null rate; all five tests corrected together by **Holm** at **α = 0.05**.
- **A test needs at least 20 languages** with the data it names; otherwise it is reported UNTESTABLE.
- **The control (the falsifier):** the height label is shuffled across each language's edges (the number of edges at each height kept), and the same tests run on the shuffled data. **A test that the shuffled data also passes (uncorrected p < 0.05) is VOID**: its statistic cannot see height.
- **Reported, not decided:** the median E_1, E_3, E_6, J(1,2), J(2,3), J(3,4), J(4,5), J(3,5), J(3,6) with 95% intervals from 2,000 bootstrap resamples of languages.

**Dials, with reasons.** 200 and 500 edges: the discovery half used the same floors; a distribution over about 80 position types needs hundreds of edges. 20 languages: the fewest at which a binomial test can reach p < 0.05 for a rate far from the null. α = 0.05: conventional. Seed and bootstrap size: fixed before the run.

## Secondary, no decision attached
`kinds.mjs` is run again on the half-1 extraction (all heights pooled, and heights 1 to 8 one by one) with the discovery settings. The discovery result was 0 stable kinds. The number of stable kinds is reported; it is not a test.

## What each outcome means
- **All five SUPPORTED:** the four patterns are not an accident of the discovery languages: the repertoire is bounded in size, converges, and breaks between heights 1 and 2 in languages not used to find it. It still says nothing about 27 or the cube.
- **Some NOT SUPPORTED or VOID:** the corresponding pattern was a feature of the discovery half or of the statistic, and is reported as such.
- **Any test UNTESTABLE:** the held-out half has too few long-tree languages for it.

## Known limits, stated now
1. The language is the unit but languages are not independent: UD holds many related languages (Slavic, Germanic, Romance), and no family information is held locally to weight them. A tilt toward Indo-European could carry a result.
2. UD annotates clause-like structure uniformly across treebanks, so similarity of repertoires at heights 3 and up may partly be the annotation style.
3. Treebanks differ in genre and size; the stride cap of 5,000 sentences keeps one language from dominating.
4. A position is UD's own relation and side; the 37 base relations are an annotation scheme, not a count of the cube's positions.
