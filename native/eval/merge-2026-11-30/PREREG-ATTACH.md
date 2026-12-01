# Pre-registration: a recipient "to" phrase hung on the object noun (2026-11-30, written before any run of this set)

Defect: "Dario gave the lantern to Wren": the parser hangs "to Wren" on "lantern", so the verb has no recipient.
Change tried: `adapters/text/attach-rows.js` moves that phrase to the verb where AttachPrior@1 (UD English-EWT train, CC BY-SA 4.0; `scripts/build-attach-prior.mjs`) says this verb's such phrases hang on the verb.
Seen before this file (exploratory, not part of the set): the prior's dev row (EWT dev, reused: 0.943 against 0.886 majority on decided) and 21 parser probes.
Set: `attach.json`, new wordings with traps where the "to" phrase belongs to the noun, one thread per case. `want: null` = unanswered is right.
Bars: (1) more cases right after than before; (2) no case newly wrong (a confident answer that is not the one), traps included; (3) no new wrong answer on the frozen 30 and no new failure in the 16 chat test files.
Falsifier: any of 1 to 3 failing keeps it out.
