# Pre-registration: placing short messages by the other languages' priors, on main's thread (2026-11-30)

Written before either run. The rule (`native/chat/language-place.mjs`) is the one built and measured in the source checkout on 2026-11-24 (`FREEZE.md`, `RESULTS.md`); nothing in it is changed here.
What changed is the thread it sits in: main answers another language with a UD parser in that language's own fold (`thread-lang.mjs`), so the question is what happens to a short message the language identifier cannot place.

Sets: `set.json` splits A_dev and B_fresh, and `set-C.json` (eight further languages). All were written for the source checkout: **reused** here, none is held out.
Arms: main's thread without the rule (4c1eebc8) and the same thread with it. One thread per message, no givers. Real janus priors.

Each reply is classed: `gold` (the message is handled or refused naming its own language), `other` (another language named), `unnamed` (a gap naming no single language), `english` (read as English).

Bars, all required:
1. In each split, foreign messages classed `english` are fewer with the rule than without (A_dev, B_fresh); not more in C.
2. No English and no one-word message moves out of `english`.
3. On real English chat (NUS SMS, 2,500 messages by hash order, counts only), the number newly treated as not English is reported beside the foreign gain. This corpus carries no language labels (it holds Singlish and romanised South Asian languages).
4. No test of the 16 chat files newly fails and the frozen 30 gains no wrong answer.

Falsifier: any of 1, 2 or 4 failing keeps the rule out of the thread.

## Learned kāraka tables on main's thread (written before any run of this arm)

Change tried: the tables learned from parallel UD PUD (`native/chat/karaka-attune.mjs`, built by `karaka-attune-run.mjs`; the installed `karaka-<code>.json` in the codec cache) applied to the reader's rows of that language.
Set: `set-H-spa.json`, `set-H-fra.json`, `set-H-ita.json` (written 2026-11-25 for the source checkout's voices; **reused** here), run through main's per-language thread (`measure-attune-main.mjs`): a question is right when the reply is one of the expected replies, wrong when it answers something else, a gap when it does not answer.
Arms: no table; the installed table.
Bars: more right with the table than without; no more wrong. Falsifier: either failing keeps the tables unwired.

### Deviation 1 (after the first run of the placing arm, 2026-11-30)
The first wiring sent a message placed by the priors into that language's fold. On the first run one French message of B_fresh ("tu es mon ami") was read into the Spanish fold and answered "Noted."; before, it was a typed gap. A placing from words alone is now a typed gap that names the language, and nothing is read. The bars are unchanged; the second run is on the same sets (reused twice).
