"""Grade deletion trees and ask whether the deletion score picks good trees.
usage: python3 -I dgrade.py <Lang>...   (reads data/syn/<Lang>.del.json and .gold.txt)
"""
import json, os, sys
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
VARIANTS = ("raw", "bylength", "byedge")
R = {}
for L in sys.argv[1:]:
    d = json.load(open(f"{here}/data/syn/{L}.del.json"))
    gold = [[int(x) - 1 for x in l.split()] for l in open(f"{here}/data/syn/{L}.gold.txt") if l.strip()]
    assert [len(g) for g in gold] == d["words"]
    E = [{frozenset((i, h)) for i, h in enumerate(g) if h >= 0} for g in gold]
    r = {}
    for name, p in d["proposals"].items():
        hit = sum(len(e & {frozenset((i, h)) for i, h in enumerate(t) if h >= 0}) for e, t in zip(E, p["trees"]))
        r[name] = {"uuas": hit / sum(map(len, E)), "made": p["made_by_deletion"], **{v: p[v] for v in VARIANTS}}
    # the annotation's own tree, scored by deletion: does the score prefer the truth?
    R[L] = r
adj = lambda r: max(r["chain"]["uuas"], r["chain_back"]["uuas"])
n = len(R)
others = [m for m, v in next(iter(R.values())).items() if not v["made"] and not m.startswith("control_")]
print(f"{n} languages | adjacency {np.mean([adj(r) for r in R.values()]):.3f} | ground100 "
      f"{np.mean([r['ground100']['uuas'] for r in R.values()]):.3f}")
print("trees built by deletion: mean share of links | beats adjacency")
for m in [m for m, v in next(iter(R.values())).items() if v["made"]]:
    print(f"  {m:22s} {np.mean([r[m]['uuas'] for r in R.values()]):.3f} | {sum(r[m]['uuas'] > adj(r) for r in R.values())}/{n}")
print("deletion score as chooser among the other proposals: mean share of pick | pick beats adjacency | rank corr")
for v in VARIANTS:
    picks = [max(others, key=lambda m: r[m][v]) for r in R.values()]
    u = [r[p]["uuas"] for r, p in zip(R.values(), picks)]
    rank = lambda x: np.argsort(np.argsort(x))
    rho = [np.corrcoef(rank([r[m][v] for m in others]), rank([r[m]["uuas"] for m in others]))[0, 1] for r in R.values()]
    common = sorted({p: picks.count(p) for p in picks}.items(), key=lambda kv: -kv[1])[:4]
    print(f"  {v:10s} {np.mean(u):.3f} | {sum(x > adj(r) for x, r in zip(u, R.values()))}/{n} | {np.mean(rho):+.2f}  {common}")
print("  best of the other proposals per language (needs answers):", round(float(np.mean([max(r[m]["uuas"] for m in others) for r in R.values()])), 3))
