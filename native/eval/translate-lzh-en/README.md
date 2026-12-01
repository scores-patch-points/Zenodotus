# Classical Chinese to English: measurements

Results: `RESULTS.md`. The modules are `native/adapters/text/lzh-*.mjs` and the files they import; the priors are in `derived-priors/lzh-priors/`. No door calls them.

Each script's header gives its protocol and command. They need the Kyoto treebank, a priors folder with the gloss files (built by `native/scripts/build-gloss-givers.mjs`) and `ud-grammar-eng.json.gz`; `english.mjs` also needs a Classical Chinese parser file.

`RESULTS.md` is as written before the port: it names `eval/translate-lzh-en/`, says nothing is pushed, and cites result JSON files. Those files, and the `baseline`, `formula` and `trace` scripts, are on the local branch `archive/research-2026-11-30`.
