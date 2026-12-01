# Chat port, 2026-11-30

Branch `merge/chat-lean-2026-11-30`, rebased on `origin/main` at `7f73ea1a`. The source is the unmerged chat and reader work of 2026-11-24 (khora `chat-engine` checkout, including commit 25866e8).
The full port is the local branch `archive/chat-2026-11-30`. **It is not pushed. Do not merge it**, and scrub it before pushing it anywhere: one result note on it still quotes a line of a third-party chat corpus.

## Before and after (base 7f73ea1a)

| set | before | after |
|---|---|---|
| 16 `native/chat` test files, one at a time, 131 tests | 114 pass, 16 fail, 1 skipped | 114 pass, 16 fail, 1 skipped; the same tests |
| frozen 30 (the-fold `e2e/held-out.mjs`) | 21 right, 1 wrong, 8 unanswered | 21 right, 1 wrong, 8 unanswered; no case changed |

The 16 failures are main's own: ideation 10, language-gate 2, condense 1, ingest 1, personas 1, thread-lang 1. On the earlier base 04542538 the same files gave the same counts, and the frozen set gave 22 right; the lost one, "Where does Ben live?", is main's English codec change.

Added test files, all passing on the final tree: outcomes 13, discourse 9, language-place 8, office-holder 7, karaka-attune 5, codec-hunt 9, codec-learn 5, referent 3, nominal-rung 6.

**Environment.** Real janus priors (also named by `KHORA_PRIORS_DIR` for the added test files); Ollama off; scratch logs. Janus's organs were pinned to `85e8f82` for both arms: the local janus checkout was fast-forwarded at 22:53 and neither it nor the sibling checkout has `native/organs/reasoning-spiral.js`, so against current janus the chat mounts no janus and the 37 ideation tests skip. That is a gap on this machine's running chat, not caused by this branch.

## In

| piece | reached by |
|---|---|
| Outcomes: a push-back on a giver's answer withdraws it, offers the giver's other candidates, and logs the verdict; a withdrawn sentence is no longer quoted | the thread |
| Discourse ledger, checks K1 to K6, panel (`/api/discourse`) | the thread and server |
| Language placing: a short message the identifier cannot place is named as a gap, not read as English | the thread's language gate |
| Office holder: "who is the president?" from Wikidata, with how it was read | a declared door, only with givers on |
| Codec learn, codec hunt, kāraka attunement | **no door**: small libraries the owner asked for |
| Referent: possible from below, probable from above | **no door**: small library the owner asked for |
| Noun-phrase rung, `admitNominals: "link"` (khora 25866e8) | **opt-in, default off**: the owner said to build it |

Main's detector for "that's wrong" on told sentences stays: the outcomes path does not cover that case, so it replaces nothing.

## Measured here

| change | set | result |
|---|---|---|
| Hedges, **not wired** | `hedges.json`, 28, fresh | 12 right / 16 wrong, then 28 / 0 with the change (`RESULTS-HEDGES.md`) |
| Language placing | `../language-gate-short`, reused | foreign read as English: 11 to 4 of 47, 10 to 2 of 43, 13 to 7 of 24; English unchanged; two gaps name a wrong language |
| Recipient attachment, **not wired** | `attach.json`, 22, fresh | 11 / 0, then 13 / 2: two traps newly wrong (`RESULTS-ATTACH.md`) |
| Kāraka tables, **not wired** | set-H, 18 questions, reused, pre-rebase tree | 6 right in both arms; the engine maps only English question words to roles |

## Stayed out

| what | why |
|---|---|
| Hedged and attributed sentences ("maybe", "according to X") | the change passed its cases but typed English word tables into `engine.mjs`; the owner ruled that codec word tables need a named source and the matcher holds none. The chat still answers such sentences as fact |
| Ant trails (`formicary.mjs`) | no gain to measure: the hunt reads every document it fetches, so reordering reads changes neither cost nor answer |
| `kernel/perspective.js` | recording who doubts what is a belief store, which is Penelope's |
| Request voids | one real-reader test fails on 7f73ea1a (7 of 8): "removes duplicates" is parsed with "duplicates" as a verb, a parser defect upstream |
| Account, story and intent (`intent-satisfy.mjs`) | an embedding's nearness decides the capability (rule 12); fetches from the network |
| Code door and its libraries, Crispr | run code or clone repositories; no request to switch them on |
| DelClose and its shelf, witness and plausibility modules | the improviser is not asked for on main |
| Voices | main answers other languages in their own fold, which is newer |
| Source reply path: falsification loop, DuckDuckGo door, whole-name readings, learned reading order | replaces main's newer reference reply, unmeasured; their tests are not carried (replaced by push-back tests; one replay test removed) |
| Kernel's 85 declared placements, `codec-phasepost.mjs` | a declared table settling classes (rule 14) |
| `negation.js`, `acts.mjs` marks, `restate.mjs`, `grammar-en.js` edits | main reads negation itself; unmeasured act changes; one restate test failed; the file is retired |
| Every sameness change (`same-for*`, `eval/difference-demo`, the matcher's antonym rule) | the owner has not settled the definition |
| Studies of pieces that are out, result dumps, logs, downloaded datasets, machine listings, files quoting chat corpora | lean main |

## Size

| | files | added | changed | lines added |
|---|---|---|---|---|
| this branch against 7f73ea1a (before this file) | 57 | 50 files, 385 KB | 7 files, +24 KB | 3,435 |
| archive against 04542538 | 278 | 271 files, 1,992 KB | 7 files, +32 KB | 43,342 |

## Open

- Known gaps pinned in tests: after a push-back the chosen candidate is not found again by name (a giver's "Name: description." line is held under a nominal referent); "according to the manual" is read as attribution.
- A name typed without capitals ("who is ada lovelace" shaped) is still read as a description.
- Typed-in numbers (rule 13): office-holder's limits, the codec modules' DIALS, the discourse panel's rule laws (4 judgments, 2,000 shuffles, 97.5th percentile; shown, deciding no reply), the ylir store's `--min 2`.
- What was pushed back on is held in the thread's memory as well as on the log (rules 10 and 11): it is not yet folded from the log. Verdicts are appended, never rewritten.
- The codec libraries keep what they learn in the local codec cache, not through pharos.
- The repo's rules say experiment work belongs in the private `archive` repository; nothing was filed there (that needs a push).
