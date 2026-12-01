# Holon order in text

Discovery-half write-ups (exploratory), joined unchanged. The held-out run is in `PREREG-HO-1.md` and `RESULTS-HO-1.md`. Data files, the freeze file and the stamp files are on the local branch `archive/research-2026-11-30` (the three data files over 1 MB are in neither; `holons.mjs` and `holons2.mjs` make them from the UD treebanks).

---

<!-- part: README.md -->

# Holon order in text: what emerges from the UD trees (discovery half, 2026-11-24)

**Exploratory. Discovery half only.** The 265 local languages were split by the md5 of the language name: half 0 (130 languages) is read here; half 1 (135 languages) is untouched and kept for a preregistered confirmation. Nothing below is a test of the cube; it is what the trees show when the levels are not hand-set.

## What was done
- **Level of complexity = the height of a node's subtree in the dependency tree** (a leaf is 0; a node is 1 + its tallest child). No label is imposed: every node is a holon and its height is read off the tree. This follows your rule that the 27 positions belong to *a level of complexity*, and that the same set resets at each level.
- **A position** is a child's relation to its holon's head plus the side of the head it sits on (`holons.mjs`). 130 languages, up to 5,000 sentences each by a fixed stride (200,430 sentences used, 2,247 skipped for a malformed tree). Data: `discovery-half0.json`.

## What the trees show
| height | holons | share | effective positions* (median over languages) | languages |
|---|---|---|---|---|
| 0 | 1,868,730 | 62.1% | none (leaves) | |
| 1 | 533,565 | 17.7% | 12.7 | 99 |
| 2 | 268,915 | 8.9% | 17.4 | 101 |
| 3 | 153,768 | 5.1% | 19.7 | 83 |
| 4 | 88,752 | 2.9% | 20.0 | 73 |
| 5–10 | 94,000 | 3.9% | 20.1 to 21.0 | 60 down to 7 |

\* exp(entropy) of the (relation, side) distribution of a holon's children, for languages with at least 200 such edges at that height.

1. **The number of positions is bounded by level, not growing with it.** The effective number rises from 12.7 at height 1 to about 20 at height 3, then stays at 20 to 21 through height 10. Distinct positions per language stay near 40 (median 39 to 44 at heights 1 to 5), 57 to 81 pooled. This is the shape "at a given level of complexity there can be N", with N near 20 effective and about 40 distinct on UD's own relation set. It does not reproduce 27 by counting; UD's 37 base relations and side are an annotation scheme, so a count of 27 cannot be read off them.
2. **The same positions recur, from height 3 upward.** Jensen–Shannon divergence between the position distributions of two heights (bits, 0 = same; median over languages): height 1 against 2: **0.229**; 2 against 3: **0.041**; 3 against 4: **0.016**; 4 against 5: **0.009**; 5 against 6: **0.008**. The floor for sampling noise (random halves of one language's height 3 to 8 edges) is **0.0019**. The divergence also grows with the gap in height (height 3 against 4: 0.016; against 7: 0.049). So the repertoire converges as holons get more complex, and height 1 is a different repertoire (`case`, `det`, `amod`, `punct`) from heights 3 and up (`nsubj`, `obl`, `conj`, `advmod`, `punct`): two regimes, with the break between heights 1 and 2.
3. **Kind induction found nothing separable.** The kernel's own inducer (`kernel/entity-kind-induction.js`, stable basins against a random-subset binding-energy null) was given 430 position-instances described by how they behave (side, the two commonest dependent word classes, depth gap, probability quartile, reach quartile; never the relation name or the height). It found **0 stable kinds**: a single basin holding everything, p = 0.45. Run inside each height alone (1 to 8) it found 0 stable kinds in every one (p from 0.116 to 0.991). With these features the positions form a continuum, not separable kinds. That may be my features: they are coarse.

## What this does not show
- **The 27.** Nothing here reaches 27 or tests the 3 × 3 × 3 structure.
- **A null for the reset.** The convergence in point 2 is not yet compared against a control in which heights are shuffled; it is a description of the discovery half.
- **Annotation style.** Heights above 2 look alike partly because UD annotates clause-like structure uniformly across treebanks.
- **Grammar-level possibility.** Grambank (the grammar's declared possibilities) is not used yet.

## Files
`holons.mjs` (trees to heights and edge counts), `kinds.mjs` (kind induction; `HEIGHTS=3` restricts to one height), `discovery-half0.json`, `kinds-half0.json`, `kinds-h1.json` to `kinds-h8.json`.

---

<!-- part: TYPING-EXPLORATORY.md -->

# Typing the positions by what they do in their holon (exploratory, discovery half, 2026-11-25)

**Exploratory.** Discovery half only (130 languages); the 135 held-out languages were not read for this. `holons2.mjs` keeps what each holon contains, and `behaviour.py` measures, for each position at each height (402 position-at-a-height entities, heights 1 to 8, each with at least 200 children): **presence** (share of holons that have it), **multiplicity** (children per holon that has any), **closed-class share** of the children (UD's own closed-class words), **depth gap** of the children (`height − 1 − child's height`), and **reach** (share of languages that show it). Files: `bags-half0.json`, `behaviour-half0.json`.

## How many types does each behaviour support? (Gaussian mixtures, BIC; bootstrap from one Gaussian)
| behaviour | best number of types | what the three-type fit looks like | caution |
|---|---|---|---|
| presence | **2** (BIC 1496; 3 types 1514; 1 type 1519) | three-type means −5.3, −3.4, −2.2 on a logit scale | two types beat one; a third is not wanted |
| multiplicity | 6 (BIC keeps falling) | one cluster at exactly one child, a tail of positions that repeat | a spike at 1.00 (a position that appears once per holon) is chased by the mixture; read it as **single versus repeating**, not as six types |
| closed-class share | **4** (3 types: 1930; 4 types: 1769) | children never closed-class (punctuation, 4%), mostly open-class (69%), nearly all closed-class (27%) | the three groups are UD's own three word classes (other, open, closed), so this is built into the measure |
| depth gap | **3** (BIC 707; 2 types 744; 4 types 714) | the child that carries the holon's height, an intermediate one, a far shallower one | **confounded with height**: a leaf child sits at gap `h − 1`, so the gap grows with height by construction. Not clean evidence. |
| reach | **1** | | no types |

## Does a position keep its behaviour from one height to the next? (Spearman over the positions present at both; the 97.5th percentile of 300 shuffles in brackets)
Presence 0.95, 0.99, 0.99, 0.99, 1.00 from heights 2→3 to 6→7 (shuffles at most 0.31); multiplicity 0.96 to 0.97 (at most 0.35); closed share 0.98 to 0.99 (at most 0.33); depth gap 0.97 to 1.00 (at most 0.32; see the caution above). **A position behaves the same way at each height.** That is the reset, read at the level of the positions: the repertoire recurs with its behaviour intact.

## Rivalry inside a holon (heights 3 to 5)
Lift = how often two positions occur together compared with independence (1 = independent, below 1 = rivals).
- Different relations: median lift **0.71**, below 1 in 62% of 1,651 pairs. **The same relation on the two sides of the head: median 0.77** over 26 pairs. These are not different, so side is not in general an alternative realisation of one slot. Most pairs lie below 1 for a generic reason (a holon has a few children, so one position takes room from another), which has to be controlled before rivalry can be read.
- **The strongest rivals are plausible slot rivals:** `csubj/R × nsubj/L` 0.00, `nsubj/L × nsubj/R` 0.01, `csubj/R × nsubj/R` 0.01, `aux/R × cop/L` 0.01, `acl/R × ccomp/R` 0.01, `aux/R × case/L` 0.01.
- **The strongest partners:** `acl/L × case/R` 12.4, `parataxis/L × vocative/L` 11.8, `appos/R × flat/R` 9.0, `cop/L × csubj/R` 8.8, `case/R × nmod/L` 6.5.

## What this does and does not say about three modes, three domains and three grains
- **No behaviour gives three clean types.** Presence gives two; multiplicity gives single versus repeating; closed-class share gives UD's three word classes by construction; depth gap gives three but rides on height; reach gives none. Nothing here yet shows ternary axes.
- **Persistence is strong and well beyond shuffles.** Whatever the types are, they are properties of the position, not of the level.
- **Rivalry is the promising signal.** Positions that exclude each other (`csubj` against `nsubj`, `aux` against `cop`) look like realisations of one slot, which is exactly what "a position at a level" would be. The number of such slots at a level could be counted without UD's relation inventory fixing it, once the generic crowding effect is controlled (for example, lift conditional on the number of children).
- **Not tested:** any assignment of a position to a cell; the 27; the held-out half.
