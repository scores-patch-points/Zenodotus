# What is here that is not a source, and why it is still here

Zenodotus is a library of sources. On 2026-12-16 everything that was not a source, and that no other repo loads, was taken out (all of it is in this repo's history: the commit before this file, `fb1c92f1`). What is listed here could not leave yet. Each line says what has to happen first. When that has happened, take the item out and take its line out of this file.

"Loads" was found by searching the default branch of the repos of `scores-patch-points` for paths into this one, and following what those files import. A path assembled at run time could be missed.

## Waiting for another repo to take it or stop loading it

| What | Files | Who loads it today | Where it belongs | What has to happen first |
|---|---|---|---|---|
| One-line pointers to the reader | the files under `native/` that start "moved to Panini" | The Fold's chat, pharos, Panini's own experiment scripts, and some private repos | nowhere: they are only signposts | each of those loads `Panini/reader/...` (handed to it) instead, then they are deleted |
| The rest of the reading code | `native/adapters/`, `native/kernel/`, `native/organs/`, `native/the-fold/`, `native/interpretation/`, `native/memory/`, `native/legacy-ported/`, `native/tools/`, and their tests in `native/tests/` | The Fold's chat (most of it), Panini (`organs/relation-defs.js`, a few kernel files), penelope, Foldbase (`kernel/activation.js`), private repos (a few files), pharos (`gu/gu.json` pins 150-odd of these paths by hash) | reading goes to Panini; what only the chat uses goes to The Fold | the owner says which repo takes what (copying code between repos is the owner's call), the taker takes it, the loaders are repointed, pharos re-pins |
| Data tables the reader opens | `native/adapters/text/{declension-priors,emergent-smell,name-gender,name-prior,pronoun-registers,anaphoricity}/`, `native/the-fold/codec-fold-calibration.json`, `identity/givers/wikidata-given-names-en.json` | Panini's reader, through `FOLD_LIBRARY` | Panini where the licence allows; a private home where it does not | a licence check per file, then Panini takes the ones it may ship |
| Data the reader may not ship | `derived-priors/reader-held-back/` | Panini's reader, through `FOLD_LIBRARY` | a **private** home | the owner names one. Some of it is non-commercial or of unknown licence, and this repo is public |
| Three measured tables | `derived-priors/concern-priors/`, `derived-priors/act-priors/act-prior-en.json`, `derived-priors/typography-priors/tschichold-bench-v1.json` | The Fold's build scripts (concern fields), pharos's `gu.json` (act prior), `native/organs/tschichold.js` (bench) | The Fold, pharos or janus, and with the organ | each goes with the thing that reads it |
| The priors installer | `scripts/fetch-priors.mjs`, `scripts/priors-manifest.json`, `scripts/fetch-priors.test.mjs`, and the `priors-v1` release on GitHub | Panini and a private repo (to install priors), this repo's CI | Panini, release included | Panini takes it and publishes the release there |
| The dictionary tool | `scripts/wiktionary/`, and the Wiktionary pack release on GitHub | Panini's reader downloads the pack with it | Panini, release included | Panini takes it and publishes the pack there |
| The reading law | `native/READING-SPEC.md` and six files in `native/docs/` | no code; Panini's `HOW-WE-READ.md` says these are the instructions and should move there | Panini | Panini takes them |
| The test gate | `eval/reading-baseline/`, `eval/referents/PRESENCE-DIALS-B.json`, the three result files left in `identity/`, `native/tests/reading-baseline.test.mjs`, `native/tests/link-writer-gap.test.mjs`, `native/package.json`, `native/package-lock.json`, `.github/workflows/nexus.yml` | this repo's required check, generated from the nexus manifest | Panini (the reading tests); this repo wants a check that its sources are intact instead | the nexus manifest names a new gate for this repo and the kit is reinstalled |
| The door declaration | `holon.json`, `native/the-fold/read-process.mjs` | pharos reads the door from here; The Fold reads `holon.json` | Panini (a library of sources has no reading door) | pharos looks for the reading door in Panini |
| A few scripts under `native/` named by kept code or by The Fold | `native/scripts/`, `native/eval/`, `native/demo/` (what is left of them) | The Fold's chat and scripts | with whichever code they serve | they go with that code |

## Waiting for the owner to say

- `mind-pharos/`: a pharos log. It is a record of what was done, so where it goes is not a tidying question.
- `GREAT-SCROLL.md`: an append-only ledger about gaps in the sources. It may count as describing the library, or it may belong in the private archive.

## Stays for good

The numbered folders, `pointers/`, `manifests/`, the fetchers and source tools in `scripts/`, `README.md`, `SOURCES.md`, `POLICIES.md`, `PERSPECTIVES-REGISTER.md`, `GAP-INGEST-SPEC.md`, `LICENSE`, `package.json`, `.gitignore`, and the nexus's generated `CLAUDE.md` and checks.
