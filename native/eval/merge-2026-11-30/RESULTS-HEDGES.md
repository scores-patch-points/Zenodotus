# RESULTS: doubted, hedged and attributed sentences are no longer answered as fact (2026-11-30)

**Not merged.** The change measured here is not on main (typed word tables in the engine); `chat/hedges.test.mjs` and the engine edit are kept on a local archive branch.

Pre-registration `PREREG-HEDGES.md`; set `hedges.json` (sha256 0d5f876fa2fac3e1...), unchanged since it was written. Base: the lean branch on 7f73ea1a. One run per arm; **fresh** wordings.

| arm | right | wrong | gap | of | hedged cases answered as fact | controls right |
|---|---|---|---|---|---|---|
| before | 12 | 16 | 0 | 28 | 16 of 16 | 12 of 12 |
| after | 28 | 0 | 0 | 28 | 0 of 16 | 12 of 12 |

- Bar 1 (every control stays right): met. Bar 2 (fewer hedged cases answered as fact): met. Bar 3: see `CHAT-PORT.md`.
- Fixed at the frame's assertion mark (`engine.mjs`, `unasserted`), where main already reads possibility auxiliaries, verbs of saying and "if". The added classes are declared English lists, as the ones beside them; another language gets none.
- Known cost, pinned in `chat/hedges.test.mjs`: "according to the manual" is read as someone's word (a noun with a determiner can be a source), so a plain sentence of that shape is a gap, never a wrong answer.
- Not covered: a parenthetical ("Corvin, Lena says, broke it"), and who holds the doubt: nothing is stored as a belief (`kernel/perspective.js` is not wired; beliefs are Penelope's).
