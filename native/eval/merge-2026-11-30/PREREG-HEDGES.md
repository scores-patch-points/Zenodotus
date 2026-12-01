# Pre-registration: sentences said with doubt or on someone's word are not answered as fact (2026-11-30, written before any run)

Defect (WORK-ASSESSMENT 2026-11-30): "Maybe Corvin broke the window" followed by "Did Corvin break the window?" gets "Yes".
Earliest wrong stage: the frame's assertion mark (`engine.mjs unasserted`), which reads possibility auxiliaries, verbs of saying or thinking and "if", but not an adverb of doubt, an attribution ("according to X") or "it is possible that".
Set: `hedges.json`, new wordings, one thread per case, told then asked. `want: null` = the right reply does not answer as fact (unanswered); else the reply must hold `want`.
Bars: (1) every control case that is right before is right after; (2) fewer hedged cases answered as fact after than before; (3) no new wrong answer on the frozen 30 and no new failure in the 16 chat test files.
Falsifier: 1 or 3 failing keeps the change out.
