#!/bin/sh
# usage: sh run.sh <Lang-Treebank>...   one at a time, one thread, low priority
cd "$(dirname "$0")" || exit 1
export VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
for L in "$@"; do
  free=$(df -m . | awk 'NR==2{print $4}')
  [ "$free" -lt 100 ] && { echo "stop: only ${free} MB free before $L"; exit 2; }
  echo "== $L (${free} MB free)"
  [ -d "data/raw/$L" ] || python3 -I extract.py ../ud-treebanks data "$L" || exit 1
  nice -n 5 python3 -I induce.py "data/raw/$L" "data/$L.codec.json" || exit 1
  python3 -I grade.py "data/$L.codec.json" "data/gold/$L.tsv" "data/raw/$L" "data/$L.scores.json" || exit 1
done
