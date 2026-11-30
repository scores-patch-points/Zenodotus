# Deletion as the judge of a tree: a negative result (development only)

2026-11-30. Not preregistered: this ran only on the 28 languages used for syntax development, to
decide whether any untouched language should be spent. None was. Table: `RESULTS-4-table.txt`.

## The idea

A tree is good if taking a dependent out, with everything under it, leaves its two former neighbours
sitting naturally together (word pairs backing off to class pairs, learned from the text). Scores are
taken against other stretches of the same length, or the same length and position.

## What would have counted

Trees built to pass the test beating adjacency (each word linked to the next) in most languages, and
the test choosing, among other proposals, better trees than always using the ground tree.

## Result: neither

Share of annotated links found, mean over 28 languages.

| | share | beats adjacency |
|---|---|---|
| adjacency | .529 | |
| ground tree (third test) | .586 | 23/28 |
| best tree built purely by deletion (with an association term) | .481 | 1/28 |
| the same with grammatical words barred from having dependents | .553 | 14/28 |
| deletion score choosing among the other proposals (best form) | .570 | 19/28 |

- As a builder it loses to adjacency. Its only gain on the mean needs the restriction on grammatical
  words, which borrows the annotation's convention.
- As a judge it ranks proposals weakly in line with the annotation (rank correlation +.34; compact
  description gave -.13), and its pick stays below always using the ground tree.
- The tree builder matched exhaustive search over projective trees in 120 random cases of 2 to 5
  words (a one-off check, not in `check.py`).

## Scope

This refutes this operationalisation only: bigram naturalness at the splice. It does not test
substitution, movement, or a stronger language model, and it says nothing about the station loop in
the codec engine report.
