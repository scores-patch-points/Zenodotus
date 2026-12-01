#!/bin/bash
# Run 2 (PREREG-2): one run per job, frozen scripts only (tag freeze-2).
cd "$(dirname "$0")"; mkdir -p results/logs
date -u +"start %Y-%m-%dT%H:%M:%SZ" > results/logs/RUN2-TIMES.txt
run() { n=$1; shift; ( /usr/bin/time -p node "$@" > results/logs/$n.log 2> results/logs/$n.err; echo "$n exit $? $(date -u +%H:%M:%SZ)" >> results/logs/RUN2-TIMES.txt ) & }
run r2-lift        t2_lift.mjs --reps 500 --boots 1000 --out results/r2-lift.json
run r2-markers-c   t2_markers.mjs --sets claude --reps 500 --out results/r2-markers-claude.json
run r2-markers-g   t2_markers.mjs --sets gpt4 --reps 500 --out results/r2-markers-gpt4.json
run r2-grain       t2_grain.mjs --sets claude,gpt4 --reps 500 --boots 1000 --out results/r2-grain.json
run r2-s2-c        t_s2.mjs --set claude --reps 500 --families "G;R+U" --out results/r2-s2-claude.json
run r2-s2-g        t_s2.mjs --set gpt4 --reps 500 --families "G;R+U" --out results/r2-s2-gpt4.json
run r2-rivals-c    t2_rivals.mjs --set claude --out results/r2-rivals-claude.json
run r2-rivals-g    t2_rivals.mjs --set gpt4 --out results/r2-rivals-gpt4.json
wait
node t2_verdicts.mjs > results/logs/r2-verdicts.log 2>&1
date -u +"end %Y-%m-%dT%H:%M:%SZ" >> results/logs/RUN2-TIMES.txt
