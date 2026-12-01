# Footprint of the declared cell map over the local UD treebanks (2026-11-24)

**What this is.** The kernel's own declared placements (`khora-clone/native/kernel/universal-grammar.js`) applied to every token of every local treebank: which word class, relation or feature value lands in which of the 27 cells, and in how many languages. **It restates the declared map's footprint. It tests no hypothesis and validates no placement.** Exploratory, one pass, no held-out split.

**Read:** khora-clone `main` at `1510d27`; `universal-grammar.js` sha256 (first 16) `7f7bf636e9c71ef1`; `universal-grammar.js` is identical to HEAD (the only kernel changes in the working tree are two untracked files, `eot-slots.js` and its test, which this script does not use). Treebanks: `ud-treebanks/` (477 `.conllu` files, 265 languages, 18,694,556 tokens). Script and output: `footprint.mjs`, `footprint.json` here.

**Caveats.** (1) UD guarantees a word class and a relation on every token in every language, so the Structure-domain cells (filled by relations and word classes) are 'universal' by the annotation scheme, not by the languages; the features are what annotators chose to mark. (2) A cell's 'measured' share is the part inherited from the Greek tally, which the cross-language falsification runs did not confirm for several values (Mood=Imp, Person=3, Case=Gen). (3) Hits are placements (one token gives several), not tokens. (4) Languages with under 10,000 tokens are shown in a second column; 10,000 is a declared dial: below it a missing structure is more likely missing data than a missing structure.

Placed hits: 71,446,692. Unplaced (no cell): 1,006,037; surface-form hits kept out of the cube: 422,338.

| cell | languages (all / ≥10k tokens) | distinct structures | share of placed hits | of which Greek-measured | structures in most languages |
|---|---|---|---|---|---|
| NUL·Ground | 219 / 112 | 4 | 0.74% | 90% | `feat:Mood=Imp` (165); `upos:X` (149); `feat:Aspect=Imp` (95); `feat:HebExistential=Yes` (1) |
| NUL·Figure | 0 / 0 | 0 | 0.00% | 0% | *nothing placed* |
| NUL·Pattern | 237 / 117 | 112 | 10.49% | 0% | `upos:ADJ` (234); `feat:Gender=Masc` (119); `feat:Gender=Fem` (117); `feat:Gender=Neut` (59) |
| SIG·Ground | 211 / 104 | 44 | 1.11% | 81% | `feat:Person=1` (206); `feat:Reflex=Yes` (136); `feat:Case=Loc` (93); `feat:Person[psor]=1` (49) |
| SIG·Figure | 246 / 118 | 47 | 19.98% | 43% | `upos:NOUN` (246); `upos:PRON` (244); `upos:PROPN` (231); `feat:Number=Sing` (207) |
| SIG·Pattern | 243 / 117 | 31 | 6.49% | 44% | `upos:DET` (225); `feat:Number=Plur` (207); `feat:Definite=Ind` (87); `feat:Definite=Def` (85) |
| INS·Ground | 0 / 0 | 0 | 0.00% | 0% | *nothing placed* |
| INS·Figure | 209 / 103 | 22 | 2.50% | 99% | `feat:Person=3` (205); `feat:Person[psor]=3` (54); `feat:Person[obj]=3` (21); `feat:Person[subj]=3` (18) |
| INS·Pattern | 119 / 58 | 1 | 0.58% | 100% | `feat:Aspect=Perf` (119) |
| SEG·Ground | 245 / 117 | 9 | 8.81% | 1% | `rel:obl` (241); `upos:PUNCT` (228); `rel:punct` (225); `rel:vocative` (173) |
| SEG·Figure | 246 / 118 | 7 | 7.06% | 32% | `rel:nsubj` (242); `rel:obj` (241); `upos:CCONJ` (222); `upos:SCONJ` (213) |
| SEG·Pattern | 243 / 116 | 8 | 3.28% | 18% | `rel:nmod` (241); `rel:nummod` (221); `rel:parataxis` (208); `rel:appos` (198) |
| CON·Ground | 246 / 118 | 53 | 8.48% | 6% | `upos:ADV` (244); `rel:advmod` (241); `upos:ADP` (238); `rel:mark` (216) |
| CON·Figure | 246 / 118 | 3 | 5.05% | 35% | `upos:VERB` (246); `feat:Case=Acc` (136); `feat:Case=Abs` (14) |
| CON·Pattern | 245 / 117 | 10 | 7.79% | 19% | `rel:case` (234); `rel:det` (232); `rel:amod` (231); `rel:cc` (220) |
| SYN·Ground | 243 / 116 | 2 | 2.21% | 0% | `rel:root` (243); `rel:advcl` (234) |
| SYN·Figure | 240 / 116 | 16 | 2.20% | 16% | `rel:ccomp` (222); `rel:xcomp` (221); `rel:compound` (198); `rel:flat` (191) |
| SYN·Pattern | 241 / 116 | 9 | 1.58% | 5% | `rel:conj` (227); `rel:acl` (223); `feat:Tense=Fut` (128); `feat:Aspect=Prosp` (21) |
| DEF·Ground | 175 / 92 | 2 | 0.82% | 0% | `feat:Polarity=Neg` (175); `feat:Polarity=Pos` (46) |
| DEF·Figure | 229 / 118 | 10 | 0.77% | 0% | `upos:NUM` (229); `feat:NumType=Card` (150); `feat:NumType=Ord` (105); `feat:NumType=Mult` (18) |
| DEF·Pattern | 85 / 43 | 3 | 0.07% | 22% | `feat:VerbForm=Vnoun` (53); `feat:VerbForm=Ger` (36); `feat:VerbForm=Gdv` (2) |
| EVA·Ground | 228 / 114 | 4 | 1.85% | 92% | `upos:INTJ` (186); `feat:Mood=Ind` (172); `feat:Evident=Nfh` (34); `feat:Evident=Fh` (21) |
| EVA·Figure | 188 / 97 | 14 | 3.49% | 66% | `feat:Tense=Pres` (172); `feat:Degree=Cmp` (92); `feat:Voice=Act` (84); `feat:Degree=Pos` (80) |
| EVA·Pattern | 243 / 118 | 50 | 3.40% | 53% | `upos:AUX` (223); `upos:PART` (212); `feat:VerbForm=Fin` (160); `feat:Mood=Cnd` (78) |
| REC·Ground | 26 / 12 | 1 | 0.09% | 100% | `feat:Voice=Mid` (26) |
| REC·Figure | 143 / 75 | 14 | 0.26% | 79% | `feat:Voice=Pass` (121); `feat:Voice=Cau` (51); `feat:Voice=Rcp` (24); `feat:Voice=Lfoc` (3) |
| REC·Pattern | 187 / 95 | 3 | 0.88% | 95% | `feat:Tense=Past` (187); `feat:Tense=Imp` (27); `feat:Tense=Pqp` (19) |

*Port note, 2026-11-30:* `footprint.json` is on the local branch `archive/research-2026-11-30`. The script now imports this repository's `native/kernel/universal-grammar.js`, byte-identical to the file named above.
