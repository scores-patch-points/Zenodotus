#!/bin/bash
# make-base.sh <dump dir> <YYYY-MM-DD> <out.pack> — the dated Wiktionary checkout, made from one full copy: every file read at once, then sorted, cut and packed by Zenodotus's own builders.
set -euo pipefail; export TMPDIR="${TMPDIR:-/tmp}"
D=$1; DATE=$2; OUT=$3; B="${ZENODOTUS:-$HOME/nexus/Zenodotus}/scripts/wiktionary"; W="$D/work"; mkdir -p "$W"
CPU=$(getconf _NPROCESSORS_ONLN); MEM=$(node -p 'Math.max(1,Math.floor(require("os").totalmem()/2**30/2.5))'); N=$(( CPU < MEM ? CPU : MEM ))
export B W; ls "$D"/*.bz2 | awk '{print NR" "$0}' | xargs -P "$N" -L1 bash -c 'set -o pipefail; bzcat "$1" | node --max-old-space-size=6000 "$B/build-fast.mjs" --out "$W/p$0" 2> "$W/p$0.log"'
for l in "$W"/p*.log; do grep -q '^done:' "$l" || { echo "unfinished: $l"; exit 1; }; done
cat "$W"/p*/entries.tsv > "$W/entries.tsv"; rm "$W"/p*/entries.tsv
node -e 'const fs=require("fs"),o={};for(const d of process.argv.slice(2))Object.assign(o,JSON.parse(fs.readFileSync(d,"utf8")));fs.writeFileSync(process.argv[1],JSON.stringify(o))' "$W/lang-modules.json" "$W"/p*/lang-modules.json
node "$B/make-codes.mjs" --in "$W/lang-modules.json" --out "$W/codes.json"
node "$B/build-slim.mjs" --tsv "$W/entries.tsv" --codes "$W/codes.json" --out "$W/slim" --chunk-mb 1
node "$B/pack-slim.mjs" --slim "$W/slim" --out "$OUT" --snapshot "$DATE"
cp "$W/codes.json" "$(dirname "$OUT")/codes-$DATE.json"; rm -f "$W/entries.tsv" "$W/slim/unsorted.tsv" "$W/slim/sorted.tsv"; tail -qn1 "$W"/p*.log; ls -la "$OUT"
