# ud-codecs: the language codecs, kept as derived priors

The owner, 2026-11-30: a codec lives in Zenodotus; khora is the perception engine. This folder is where a codec is described, built and
measured. khora reads with a codec; it does not hold one.

| file | what it is |
|---|---|
| `ud-codecs.json` | `UDCodecManifest@1`: one row per language, naming its sources, licence and builder |
| `codec-sources.json` | `CodecSources@1`: every learned codec of a language with its giver, scope, standing and data hash, for computing a codec at read time (janus `codecFor`) |
| `pharos.mjs` | every act here passes pharos's gate and is recorded there; there is no off switch |
| `grc/` | Ancient Greek: pinned sources, converter, builder, measurement, scores |

## Where the built files go
A codec whose sources forbid redistribution is **never committed**. It is built on the machine that uses it, into the codec cache
(`$FOLD_UD_CODECS`, else `~/.fold/ud-codecs`) under the names every reader already looks for (`ud-parser-<code>-<treebank>.json.gz`,
`ud-tokenizer-<code>.json.gz`, `ud-grammar-<code>.json.gz`, `ud-summary-<code>.json`), with a `vendored-<code>.json` receipt.
Other codecs of the same language sit in the subfolder `codec-sources.json` names (`grammar.cacheDir`).

## Ancient Greek
```bash
PHAROS_HOME=<a pharos checkout> node derived-priors/ud-codecs/grc/build.mjs --variant=combined
```
```bash
PHAROS_HOME=<a pharos checkout> node derived-priors/ud-codecs/grc/measure.mjs --data=<data dir the build filled> --cache=<codec cache>
```
`--local=<sourceId>=<folder>` builds from files already on the machine instead of fetching. `--convert-only` stops after the conversion and
says whether its output is identical to the recorded one.

Variants: `combined` (the default), `proiel` (New Testament and Herodotus), `pedalion` (the Pedalion trees alone, no non-commercial
collection in its training text; its conversion rules were chosen by reading a non-commercial treebank's conventions, and the Pedalion
read-me says its texts were machine pre-parsed, naming the Gorman trees among the treebanks that analysis relies on, without saying which
trained the pre-parser; the owner excluded the Gorman trees as a source).

## Typed gaps
- Only Ancient Greek is filed here. The other languages' rows are still in `janus/priors/ud-codecs.json`.
- khora and Zenodotus readers still look for committed priors in `native/priors` (janus) and then the codec cache; they do not yet read
  this folder's manifest.
- `grc/convert/agdt2ud.mjs` uses regular expressions to parse XML and CoNLL-U (file formats); they are not declared
  line by line for the text-regex ratchet.
- Numbers typed into this folder's code, not yet derived from whether changing them changes the outcome: in `grc/convert/agdt2ud.mjs`
  the two overlap cuts that decide which training sentences are dropped (a shared run of 5 words; 0.75 of a sentence in order); in
  `grc/measure.mjs` the first 1,000 PROIEL dev sentences, the two character-model orders (3, 5), the three choice spans (1, 20, whole
  file), 2,000 resamples, the 95% bounds and two seeds. `build.mjs` sets a sentence cap far above the data and a memory size. The trainer
  it calls (`native/scripts/train-ud-language.mjs`) keeps its own: 10 passes, pruning at 1, 1,000 and 300 held-out sentences.
