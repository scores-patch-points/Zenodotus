#!/bin/bash
# Run 3, Parts A and B only (AMENDMENTS-3 A3-1). Frozen scripts only (tag freeze-3).
cd "$(dirname "$0")"; mkdir -p results/logs
date -u +"start %Y-%m-%dT%H:%M:%SZ" > results/logs/RUN3-TIMES.txt
./.venv-stanza/bin/python tag.py data/sample3a.jsonl data/sample3a_tag.jsonl text > results/logs/r3-tag-orig.log 2>&1; echo "tag original exit $? $(date -u +%H:%M:%SZ)" >> results/logs/RUN3-TIMES.txt
./.venv-stanza/bin/python tag.py data/sample3a.jsonl data/sample3a_shuf_tag.jsonl shuffled > results/logs/r3-tag-shuf.log 2>&1; echo "tag shuffled exit $? $(date -u +%H:%M:%SZ)" >> results/logs/RUN3-TIMES.txt
node t3_agree.mjs --boots 1000 --out results/r3-agree.json > results/logs/r3-agree.log 2>&1; echo "agree exit $? $(date -u +%H:%M:%SZ)" >> results/logs/RUN3-TIMES.txt
node t3_report_ab.mjs >> results/logs/r3-agree.log 2>&1
date -u +"end %Y-%m-%dT%H:%M:%SZ" >> results/logs/RUN3-TIMES.txt
