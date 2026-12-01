# RESULTS-HO-1: the held-out half (one run, 2026-11-25)

Preregistration `PREREG-HO-1.md` (sha256 `3885d009...4148`, stamped 2026-11-25T05:44:18Z); code frozen in `FREEZE-HO-1.md`, every hash re-checked before the run and all matched. Run 2026-11-25 05:45:45 to 05:46:30 UTC on **135 languages** (half 1 by the md5 of the language name), up to 5,000 sentences each. **Deviations: none.** The commands were exactly those in the freeze file.

## The five preregistered tests (languages are the unit; one-sided exact binomial; Holm over the five; α = 0.05)
| test | claim | held-out | null rate | Holm p | shuffled-height control | verdict |
|---|---|---|---|---|---|---|
| A1a | effective positions rise from height 1 to 3 | 79 of 90 languages (88%) | 0.5 | 8e-14 | 51%, p = 0.46 | **SUPPORTED** |
| A1b | after height 3 the change is smaller than the rise before it | 44 of 52 (85%) | 0.5 | 2e-07 | 25%, p = 1.00 | **SUPPORTED** |
| B | J(1,2) > J(2,3) > J(3,4) > J(4,5) | 44 of 53 (83%) | 1/24 = 0.042 | 3e-51 | 4%, p = 0.65 | **SUPPORTED** |
| C | J(1,2) > J(2,3) | 75 of 75 (100%) | 0.5 | 1e-22 | 55%, p = 0.24 | **SUPPORTED** |
| D | J(3,4) < J(3,5) < J(3,6) | 36 of 42 (86%) | 1/6 = 0.167 | 5e-22 | 24%, p = 0.15 | **SUPPORTED** |

No test was voided: the height-shuffled control passed none of them, so each statistic does see height. No test was untestable (all had at least 42 languages).

## The medians, discovery against held-out (95% interval over languages)
| quantity | discovery (130 languages) | held-out (135 languages) |
|---|---|---|
| E_1, effective positions at height 1 | 12.3 | 14.0 [12.8, 15.1] |
| E_3 | 19.7 | 20.4 [18.8, 21.6] |
| E_6 | 20.4 | 20.9 [19.7, 22.0] |
| J(1,2), bits | 0.235 | 0.213 [0.204, 0.222] |
| J(2,3) | 0.046 | 0.041 [0.035, 0.047] |
| J(3,4) | 0.021 | 0.018 [0.015, 0.021] |
| J(4,5) | 0.010 | 0.010 [0.009, 0.012] |
| J(3,5), J(3,6) | | 0.034 [0.030, 0.043], 0.048 [0.041, 0.057] |

The discovery column is `confirm.py` run on the discovery half (rarefied, so it differs slightly from the README's unrarefied figures); it is not evidence, because the patterns were read off it.

## Secondary: kind induction repeated (no decision attached)
- **Within each height 1 to 8:** 0 stable kinds in every one, one basin each. Same as discovery.
- **All heights pooled:** one basin holding all 473 positions. The inducer's rule flags it stable this time (p = 0.062, borderline); in discovery the same single basin (430 positions) was not stable (p = 0.45). Both are one basin that contains everything, so the positions did not split into kinds in either half. The stable flag on one all-inclusive basin is not a kind in the sense of a separation.

## What this establishes, and what it does not
- **Established, in 135 languages not used to find the patterns:** with level read off the tree as subtree height, the effective number of positions rises and then stops rising (about 14 at height 1, about 20 at height 3, about 21 at height 6); the repertoires converge as holons get more complex; height 1 is a different repertoire from height 2 upward (in all 75 languages tested); and the distance between repertoires grows with the gap in height.
- **Not established:** that the cube's 27 positions are involved. The count of effective positions is about 20, of distinct positions about 40, over UD's own relation set. Nothing here places a position in a cell or tests a mode, domain or grain axis.
- **Limits that stand:** the language is the unit but languages are related and no family information is held to weight them; UD annotates clause-like structure uniformly, which may account for some of the similarity at heights 3 and up.
- **The held-out half is now spent for this hypothesis.** Anything further on it is exploratory.

## Next, if wanted
A level-aware test of the cube needs the positions typed (what the child does for its holon) rather than named by UD's relations; kind induction on richer features, and Grambank as the grammar's declared possibility, are the open routes.
