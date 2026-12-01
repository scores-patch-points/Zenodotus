# FREEZE — before the one run on B_fresh

UTC: 2026-11-24T22:45:37Z

396783f5b071334f0a0d34b7ada741f6b0d18fc35ba7cd4f93e79afd71c55d4c  set.json
dd9b88c9826fa6f5d7ff31e1fb59d6b387bccd4e0d9072716cd79d067d1652cc  ../../native/chat/language-place.mjs
4b37ab1e8298086410d98c2058621aab79885bb6c52ac0af22f957b1e985274e  measure.mjs
3377ff70a0aec665c748d3ddaf3b29e5bf21797f31e9718a3e5783f02ee9d1c6  null.mjs

The gate block of native/chat/thread.mjs (the 'THE SAME WORDS ASKED OF THE OTHER LANGUAGES' PRIORS' lines) is frozen with it. B_fresh is run once with: node eval/language-gate-short/measure.mjs B_fresh --out results-B-frozen.json. A deviation after this line is logged below, never hidden.

## Deviation (harness only, 2026-11-24 after the freeze above, before any B run)
measure.mjs gained a `--thread <file>` option so a control arm can run the same set through a copy of thread.mjs with the priors rule switched off (the one line `const langPlace = null;`). The gate code (language-place.mjs and the thread.mjs block) is unchanged. measure.mjs sha after this: 482b6aa66fc36629ede8a5f0b0f6692e06195abcba20b4a20fe04e8770cbab9f

## Post-freeze edits (2026-11-24, after the B run), none of which touch the gate decision B measured
- thread.mjs act step: the unanswered-ask-back branch (`act_open_unanswered`), tested in native/chat/language-gate.test.mjs. B items are single messages in fresh threads, so no pending question can exist in them.
- thread.mjs state().priors.language: one clause naming the new witness.
- native/chat/language-gate.test.mjs and native/chat/language-place.test.mjs added; eval/language-gate-short/RESULTS.md written.
language-place.mjs hash unchanged since the freeze: dd9b88c9…52cc.

## Post-freeze refactor (2026-11-24, the owner: no language a default or special)
`englishKnows` -> `declaredKnows`, and the hard-coded "eng" -> a `declared` parameter, in language-place.mjs; thread.mjs passes THREAD_LANGUAGE. Re-run of A and B: 0 of 78 and 0 of 71 replies differ from the earlier runs. set-C.json (8 more languages) added and run once. language-place.mjs sha256 after this: f3cf79f3ca7d5caa15544412cb3dc4254a13ebac494218001be7769ac3800b4e
