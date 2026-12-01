#!/bin/sh
# usage: sh lrun.sh <Lang-Treebank>...   extract and induce if needed, then license and grade
cd "$(dirname "$0")" || exit 1
export VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
for L in "$@"; do
  free=$(df -m . | awk 'NR==2{print $4}')
  [ "$free" -lt 300 ] && { echo "stop: only ${free} MB free before $L"; exit 2; }
  echo "== $L (${free} MB free)"
  [ -d "data/raw/$L" ] || python3 -I extract.py ../ud-treebanks data "$L" || exit 1
  [ -f "data/$L.codec.json" ] || nice -n 5 python3 -I induce.py "data/raw/$L" "data/$L.codec.json" >/dev/null || exit 1
  nice -n 5 python3 -I licence.py "data/raw/$L" "data/$L.codec.json" "data/$L.licence.json" || exit 1
  python3 -I lgrade.py "data/$L.licence.json" "data/gold/$L.tsv" "data/$L.lscores.json" || exit 1
done
