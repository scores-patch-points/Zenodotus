"""Development: how good is each self-score as a chooser, over the spent languages? usage: python3 -I devpick.py <langs...>"""
import json, os, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__))
R = {L: json.load(open(f"{here}/data/{L}.lscores.json")) for L in sys.argv[1:]}
exec(open(here + "/scores.py").read())

for part, key, licences in (("forms", "f1", FORM_LICENCES), ("ground", "auc", GROUND_LICENCES)):
    print(f"== {part}: mean {key} of the pick | mean regret | mean rank corr")
    names = list(next(iter(R.values()))[part])
    for lname, fn in licences.items():
        got, reg, rho = [], [], []
        for L, r in R.items():
            sc = fn(r[part])
            truth = np.array([r[part][m][key] for m in names])
            s = np.array([sc[m] for m in names])
            pick = int(np.argmax(s))
            got.append(truth[pick]); reg.append(truth.max() - truth[pick])
            rank = lambda v: np.argsort(np.argsort(v))
            rho.append(np.corrcoef(rank(s), rank(truth))[0, 1])
        print(f"  {lname:34s} {np.mean(got):.3f}  {np.mean(reg):.3f}  {np.mean(rho):+.2f}")
    fixed = {m: np.mean([r[part][m][key] for r in R.values()]) for m in names}
    print("  best FIXED methods (chosen with answers):", [(m, round(float(v), 3)) for m, v in sorted(fixed.items(), key=lambda kv: -kv[1])[:5]])
    print("  oracle (best per language):", round(float(np.mean([max(v[key] for v in r[part].values()) for r in R.values()])), 3))
