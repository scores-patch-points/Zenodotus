#!/bin/bash
# make-base.sh <folder of what was read> <YYYY-MM-DD> <out.pack> — the dated Wiktionary checkout, from the entries read out of one full copy (p<n>/entries.tsv, p<n>/lang-modules.json): sorted, cut and packed by Zenodotus's own builders.
set -euo pipefail; export TMPDIR="${TMPDIR:-/tmp}"
W=$1; DATE=$2; OUT=$3; B="${ZENODOTUS:?the checkout of Zenodotus}/scripts/wiktionary"
cat "$W"/p*/entries.tsv > "$W/entries.tsv"
node -e 'const fs=require("fs"),o={};for(const d of process.argv.slice(2))Object.assign(o,JSON.parse(fs.readFileSync(d,"utf8")));fs.writeFileSync(process.argv[1],JSON.stringify(o))' "$W/lang-modules.json" "$W"/p*/lang-modules.json
node "$B/make-codes.mjs" --in "$W/lang-modules.json" --out "$W/codes.json"
# how the dictionary sorts its own labels: DICTIONARY_LABELS names the tool, handed in by the part that reads the dictionary (its env in an instance). Without it the checkout is made with no label tables, and says so
LABELS=(); if [ -n "${DICTIONARY_LABELS:-}" ]; then node "$DICTIONARY_LABELS" --modules "$W/lang-modules.json" > "$W/labels.json"; LABELS=(--labels "$W/labels.json"); else echo "gap: no_label_tables (DICTIONARY_LABELS is not set)" >&2; fi
node "$B/build-slim.mjs" --tsv "$W/entries.tsv" --codes "$W/codes.json" ${LABELS[@]+"${LABELS[@]}"} --out "$W/slim" --chunk-mb 0.25
node "$B/pack-slim.mjs" --slim "$W/slim" --out "$OUT" --snapshot "$DATE"
cp "$W/codes.json" "$(dirname "$OUT")/codes-$DATE.json"; rm -f "$W/entries.tsv" "$W/slim/unsorted.tsv" "$W/slim/sorted.tsv"; ls -la "$OUT"
