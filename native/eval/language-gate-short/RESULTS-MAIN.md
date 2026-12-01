# RESULTS: placing short messages by the other languages' priors, on main's thread (2026-11-30)

Pre-registration `PREREG-MAIN.md`. Run on 4c1eebc8 plus the outcomes commit, then **rerun on 7f73ea1a** (main after the English codec change) against main itself: every count in the table is the same in both runs. Real janus priors; one thread per message, no givers; sets **reused** (written 2026-11-24 for the source checkout).
Counts per set of foreign messages: handled or refused naming their own language (gold), naming another (other), a gap naming none (unnamed), read as English (english).

| set | arm | n | gold | other | unnamed | english |
|---|---|---|---|---|---|---|
| A_dev | without | 47 | 23 | 0 | 13 | 11 |
| A_dev | with | 47 | 35 | 0 | 8 | 4 |
| B_fresh | without | 43 | 24 | 1 | 8 | 10 |
| B_fresh | with | 43 | 34 | 2 | 5 | 2 |
| C_other | without | 24 | 10 | 0 | 1 | 13 |
| C_other | with | 24 | 16 | 0 | 1 | 7 |

English and one-word messages: no change in either split (A 22/22 and 6/6 read as English; B 19/20 and 5/5 both arms).

- Bar 1 (fewer foreign messages read as English): met in A, B and C.
- Bar 2 (no English or one-word message moves): met.
- Bar 3, real English chat (NUS SMS, 2,500 of 3,018 by hash order, no language labels, counts only): 891 left undecided by the gate, 5 newly treated as not English (4 of them naming one language); the thread's count rule already refused 357 of the 891 on 4c1eebc8 and 338 on 7f73ea1a.
- Bar 4: see `../merge-2026-11-30/CHAT-PORT.md`.

Kept failures: two messages gain a wrong language name ("aap kaise hain", romanised Hindi, named Estonian; "tu es mon ami", French, named Spanish). Both are gaps and nothing is read. "no sé" is read in the Irish fold in both arms (the identifier's own answer, not this rule).

First wiring (before Deviation 1): the same counts, but "tu es mon ami" was read into the Spanish fold.

## Learned kāraka tables on main's per-language thread: NOT WIRED

One run per arm, on the 4c1eebc8-based tree, not rerun on 7f73ea1a (set-H spa, fra, ita, reused; the installed `karaka-spa/fra/ita.json`; the tables applied to the reader's rows after the kāraka labels, in a scratch copy):

| arm | right | wrong | gap |
|---|---|---|---|
| no table | 6 | 0 | 12 |
| table | 6 | 0 | 12 |

Bar 1 (more right) not met: the falsifier fired. The 12 gaps are on the question side, not the statement side: 'where' questions end `no_role` and 'when' questions `no_question_word`. The engine maps only English question words to a role (`engine.mjs`, WH_KARAKA), so a role learned for "en Sevilla" has no question that asks for it. Typed gap: question words of another language to roles, in the engine or the codec.
