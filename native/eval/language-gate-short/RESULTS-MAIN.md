# RESULTS: placing short messages by the other languages' priors, on main's thread (2026-11-30)

Pre-registration `PREREG-MAIN.md`. Base 4c1eebc8 plus the outcomes commit; real janus priors; one thread per message, no givers; sets **reused** (written 2026-11-24 for the source checkout).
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
- Bar 3, real English chat (NUS SMS, 2,500 of 3,018 by hash order, no language labels, counts only): 891 left undecided by the gate, 357 of those already refused by the thread's count rule, 5 newly treated as not English (4 of them naming one language). Run once, with the rule's code unchanged by Deviation 1.
- Bar 4: see `../merge-2026-11-30/CHAT-PORT.md`.

Kept failures: two messages gain a wrong language name ("aap kaise hain", romanised Hindi, named Estonian; "tu es mon ami", French, named Spanish). Both are gaps and nothing is read. "no sé" is read in the Irish fold in both arms (the identifier's own answer, not this rule).

First wiring (before Deviation 1): the same counts, but "tu es mon ami" was read into the Spanish fold.
