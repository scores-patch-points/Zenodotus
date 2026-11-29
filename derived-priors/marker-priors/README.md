# marker-priors

Mechanically extracted marker tables (vibhakti → kāraka) from Universal Dependencies
treebanks. For each language, the markers (prepositions, particles, case endings) that
appear with deprel subtypes (obl:agent, obl:tmod, obl:instr, etc.) are grouped by their
most common kāraka. The table is loaded by khora's karaka-total.mjs via priorJson.

Built by extract2.py (in khora's marker-gen scratchpad). 37 languages with sufficient
subtype coverage. Languages without subtypes fall through to no_marker_table (typed gap).

Format: { schema, language, iso, giver, built, builtBy, markers, sentences, case, mark, passiveAgent }
- case: { marker: [kāraka candidates] } (same as mark for most languages)
- mark: { marker: [kāraka candidates] }
- passiveAgent: the passive agent marker (e.g., "by" for English), or null

The kāraka candidates are ordered by frequency (most common first). The first is assigned;
the rest are the contested band.
