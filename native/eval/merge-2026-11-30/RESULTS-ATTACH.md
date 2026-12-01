# RESULTS: the recipient-attachment repair, NOT WIRED (2026-11-30)

Pre-registration `PREREG-ATTACH.md`; set `attach.json` (sha256 415503e38365caf2...), unchanged since it was written. Base: the lean branch on 7f73ea1a. One run per arm; **fresh** wordings.

| arm | right | wrong | gap | of |
|---|---|---|---|---|
| main's rows | 11 | 0 | 11 | 22 |
| with the repair | 13 | 2 | 7 | 22 |

- Bar 1 (more right): met. Four recipient questions turned from gap to right (Bruno, Pilar, Casimir, Gunnar).
- Bar 2 (no case newly wrong): **not met**, the falsifier fired. "Maren sold tickets to the concert. Who did Maren sell tickets to?" and "Ottilie sent the link to the website. Who did Ottilie send the link to?" were gaps before and now answer "To the concert." and "To the website." A prior over the verb alone cannot tell a recipient from what the thing is for.
- Seven recipient questions stay gaps with the repair.

The prior: AttachPrior@1 from UD English-EWT train (CC BY-SA 4.0); on EWT dev (**reused**, 46 instances) 0.943 of the decided right against 0.886 for the majority class and 0.571 for the deranged control. The module, the built prior and the wiring patch are on the local archive branch only. Rerun: `run-cases.mjs attach.json --root <tree with the patch>`.
