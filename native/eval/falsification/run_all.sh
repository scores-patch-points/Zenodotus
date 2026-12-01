#!/bin/bash
# The one run. Each job writes results/<name>.json and results/logs/<name>.log. Frozen scripts only (tag freeze-1).
cd "$(dirname "$0")"; mkdir -p results/logs
date -u +"start %Y-%m-%dT%H:%M:%SZ" > results/logs/RUN-TIMES.txt
run() { n=$1; shift; ( /usr/bin/time -p node "$@" > results/logs/$n.log 2> results/logs/$n.err; echo "$n exit $? $(date -u +%H:%M:%SZ)" >> results/logs/RUN-TIMES.txt ) & }
run s1-C      t_main.mjs --set C      --reps 500 --boots 1000 --out results/s1-C.json
run s1-claude t_main.mjs --set claude --reps 500 --boots 1000 --families "G" --out results/s1-claude.json
run s1-gpt4   t_main.mjs --set gpt4   --reps 500 --boots 1000 --families "G" --out results/s1-gpt4.json
run s2        t_s2.mjs --set C --reps 500 --out results/s2-C.json
run kappa     t_kappa.mjs --reps 500 --boots 1000 --out results/kappa.json
run lift      t_lift.mjs --reps 500 --boots 1000 --out results/lift.json
run rivals    t_rivals.mjs --out results/rivals.json
run empty     t_empty.mjs --reps 500 --out results/empty.json
wait
run misc      t_misc.mjs --reps 500 --boots 1000 --out results/misc.json
wait
node t_verdicts.mjs > results/logs/verdicts.log 2>&1
date -u +"end %Y-%m-%dT%H:%M:%SZ" >> results/logs/RUN-TIMES.txt
