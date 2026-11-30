#!/bin/sh
# usage: sh srun.sh <Lang-Treebank>...
cd "$(dirname "$0")" || exit 1
export VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
for L in "$@"; do
  free=$(df -m . | awk 'NR==2{print $4}')
  [ "$free" -lt 300 ] && { echo "stop: only ${free} MB free before $L"; exit 2; }
  echo "== $L"
  [ -d "data/raw/$L" ] || python3 -I extract.py ../ud-treebanks data "$L" || exit 1
  python3 -I sextract.py ../ud-treebanks data "$L" || exit 1
  python3 -I syntax.py "data/raw/$L" "data/syn/$L.test.txt" "data/syn/$L.json" || exit 1
  python3 -I sgrade.py "data/syn/$L.json" "data/syn/$L.gold.txt" "data/syn/$L.scores.json" || exit 1
done
