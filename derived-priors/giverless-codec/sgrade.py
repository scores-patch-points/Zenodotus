"""Compare proposed trees with annotation. usage: python3 -I sgrade.py <syntax.json> <gold.txt> <out.json>

uuas: share of annotated head-dependent pairs proposed (direction ignored). das: share of words given
the annotated head, the root included.
"""
import json, sys

syn = json.load(open(sys.argv[1]))
gold = [[int(x) - 1 for x in l.split()] for l in open(sys.argv[2], encoding="utf-8") if l.strip()]
assert [len(g) for g in gold] == syn["words"], "test and gold do not line up"
res = {}
for name, p in syn["proposals"].items():
    hit = total = dhit = words = 0
    for g, h in zip(gold, p["trees"]):
        ge = {frozenset((d, x)) for d, x in enumerate(g) if x >= 0}
        he = {frozenset((d, x)) for d, x in enumerate(h) if x >= 0}
        hit += len(ge & he)
        total += len(ge)
        dhit += sum(a == b for a, b in zip(g, h))
        words += len(g)
    res[name] = {"uuas": hit / total, "das": dhit / words, "bits": p["bits"], "agree": p["agree"]}
json.dump(res, open(sys.argv[3], "w"), indent=1)
