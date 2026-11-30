"""usage: python3 -I ssummary.py <Lang>...   development view of syntax proposals and self-scores"""
import json, os, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__))
R = {L: json.load(open(f"{here}/data/syn/{L}.scores.json")) for L in sys.argv[1:]}
names = list(next(iter(R.values())))
mean = {m: (np.mean([r[m]["uuas"] for r in R.values()]), np.mean([r[m]["das"] for r in R.values()]),
            sum(r[m]["uuas"] > max(r["chain"]["uuas"], r["chain_back"]["uuas"]) for r in R.values())) for m in names}
print(f"{len(R)} languages | proposal: mean UUAS, mean directed, languages where UUAS beats adjacency")
for m, v in sorted(mean.items(), key=lambda kv: -kv[1][0]):
    print(f"  {m:18s} {v[0]:.3f} {v[1]:.3f} {v[2]}")
print("  oracle per language", round(float(np.mean([max(v["uuas"] for v in r.values()) for r in R.values()])), 3))
for lic, key, sign in (("lowest bits", "bits", -1), ("most agreed", "agree", 1)):
    picks = [max((m for m in names if not m.startswith("chain") or lic), key=lambda m: sign * r[m][key]) for r in R.values()]
    u = [r[p]["uuas"] for p, r in zip(picks, R.values())]
    rho = [np.corrcoef(np.argsort(np.argsort([sign * r[m][key] for m in names])), np.argsort(np.argsort([r[m]["uuas"] for m in names])))[0, 1] for r in R.values()]
    print(f"self-score '{lic}': mean UUAS of pick {np.mean(u):.3f}, rank corr {np.mean(rho):+.2f}, picks {picks}")
