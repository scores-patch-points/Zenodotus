#!/bin/bash
# Run 4 (PREREG-4): one run per job, frozen scripts only (tag freeze-4).
cd "$(dirname "$0")"; mkdir -p results/logs
date -u +"start %Y-%m-%dT%H:%M:%SZ" > results/logs/RUN4-TIMES.txt
run() { n=$1; shift; ( /usr/bin/time -p node "$@" > results/logs/$n.log 2> results/logs/$n.err; echo "$n exit $? $(date -u +%H:%M:%SZ)" >> results/logs/RUN4-TIMES.txt ) & }
for s in C claude gpt4; do
  run r4-main-$s t4_main.mjs --set $s --reps 500 --boots 1000 --out results/r4-main-$s.json
  run r4-excl-$s t4_excl.mjs --set $s --reps 2000 --out results/r4-excl-$s.json
done
wait
node t4_report.mjs > results/logs/r4-report.log 2>&1
date -u +"end %Y-%m-%dT%H:%M:%SZ" >> results/logs/RUN4-TIMES.txt
