# lzh-priors: Classical Chinese to English through EOT

Priors for `native/adapters/text/lzh-english.mjs` and the measurements in `native/eval/translate-lzh-en/`.
Ported on 2026-11-30 from the `lzh-gloss-givers` branch of `janus` (head `d41fae2`). Each file names its own giver, licence, source hash and split inside it.

## Not loaded by default

No reader path reads this directory on its own. The prior door (`native/the-fold/prior-source.mjs`) reads one priors home. To use these files, copy them into the priors home you point `KHORA_PRIORS_DIR` at (it also needs `ud-grammar-eng.json.gz`, which is not here). With no `karaka-markers-zh.json` in the home, `markerTableFor("lzh")` is the declared table, unchanged.

## What is here

| file | built from (train split only) | licence of the source | sha256 |
|---|---|---|---|
| `english-existential.json` | UD_English-EWT | CC BY-SA 4.0 | `dbdd777d17dd9df6e1f39f15f550ef43ba12538f91a387f51e2de8fe4133b6ba` |
| `english-order-subtypes.json` | UD_English-EWT | CC BY-SA 4.0 | `752a50324d660ecd0458fcf745ae4dbd40504aae68051b48e0004a9148e63956` |
| `english-pronoun3.json` | UD_English-EWT | CC BY-SA 4.0 | `6dc29e09f8b0c7ce681e3031f112a9b110bffbee0c6b5cd490db11ce3c6fc88c` |
| `karaka-markers-zh.json` | UD_Classical_Chinese-Kyoto | CC BY-SA 4.0 | `f2b28d566225b608c33d8521af82887ef9ed2aaed65f107dcbe9423ab683bda6` |
| `gloss-givers-manifest.json` | the record of the gloss givers: sources, licences, hashes | | |

These four are counts and feature tables measured on the treebanks. They are shared under the source's licence (CC BY-SA 4.0), not under this repository's PolyForm Noncommercial licence. The sources are https://github.com/UniversalDependencies/UD_English-EWT and https://github.com/UniversalDependencies/UD_Classical_Chinese-Kyoto. Short samples and glosses quoted in `native/eval/translate-lzh-en/` also come from the Kyoto treebank, under the same licence.

## What is not here: the three gloss files

The lexical data is not republished. Build it with the script and check the hashes.

| file | source and licence | bytes | sha256 of the file the measurements used |
|---|---|---|---|
| `gloss-kyoto-lzh.json` | Kyoto treebank `Gloss=`, CC BY-SA 4.0 | 507,508 | `9a2f25f8aa8282abaa483d216b9d12f7ce3b7fc9a1da6836b80bcb087dea304f` |
| `gloss-unihan.json` | Unicode Unihan, Unicode Terms of Use | 1,114,456 | `b915b43b06a5d3f2287aa3ffb0b2a044ef2c92d73d93994df7c5e2f11e366ded` |
| `gloss-cedict.json` | CC-CEDICT (MDBG), CC BY-SA 4.0 | 12,721,387 | `7edd5bf40895e487b0427d70022ac38c41f2741010eab5fb7966f2685d81bd53` |

```
node native/scripts/build-gloss-givers.mjs --kyoto=<UD_Classical_Chinese-Kyoto dir> --unihan=<dir with Unihan_*.txt> --cedict=<cedict_ts.u8> --out=<dir> --fetched=<date>
```

Source file hashes are in `gloss-givers-manifest.json`. The built files carry a build time in their provenance, so a rebuild's file hash differs from the one above even from identical sources; compare the source hashes and the entry counts.

The other priors are rebuilt by `native/scripts/build-karaka-markers.mjs`, `build-english-subtype-order.mjs`, `build-english-existential.mjs` and `build-english-pronoun3.mjs`.
