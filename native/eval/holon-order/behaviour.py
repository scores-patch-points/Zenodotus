#!/usr/bin/env python3
"""behaviour.py -- EXPLORATORY. What does each position DO inside its holon, and how many types does each behaviour support?
usage: python3 -I behaviour.py <bags.json> <out.json>
Per position at a height (pooled over the languages in the file): presence (share of holons with at least one such child),
multiplicity (children per holon that has any), closed-class share of the children, depth gap of the children, and reach
(languages showing it). Nothing here is hand-labelled."""
import json, sys, math, random, statistics
from collections import defaultdict

IN, OUT = sys.argv[1:3]
d = json.load(open(IN)); L = d["languages"]
MIN_CHILDREN = 200   # a position-at-a-height needs this many children pooled to have stable behaviour (the discovery floor)
HS = range(1, 9)
rng = random.Random(20261125)

# pool
N = defaultdict(int); P = defaultdict(lambda: [0] * 7); reach = defaultdict(set)
for lang, v in L.items():
    for h in HS:
        N[h] += v["holons"][h]
        for p, a in v["pos"][h].items():
            for i in range(7): P[(h, p)][i] += a[i]
            reach[(h, p)].add(lang)
ent = {}
for (h, p), a in P.items():
    if a[1] < MIN_CHILDREN: continue
    pres = a[0] / N[h]; mult = a[1] / a[0]; clo = a[2] / a[1]; gap = a[5] / a[1]
    ent[(h, p)] = {"presence": pres, "mult": mult, "closed": clo, "gap": gap, "reach": len(reach[(h, p)]) / len(L), "n": a[1]}
print("entities (position at a height):", len(ent), "over heights", min(h for h, _ in ent), "to", max(h for h, _ in ent))

# ---- 1-D Gaussian mixtures by EM, BIC for k = 1..6
def gmm(x, k, rs):
    n = len(x); mu = sorted(rs.sample(x, k)); sd = [statistics.pstdev(x) or 1.0] * k; w = [1 / k] * k
    ll_old = -1e18
    for _ in range(300):
        R = []
        ll = 0.0
        for xi in x:
            ps = [w[j] * math.exp(-0.5 * ((xi - mu[j]) / sd[j]) ** 2) / (sd[j] * math.sqrt(2 * math.pi)) for j in range(k)]
            s = sum(ps) or 1e-300; ll += math.log(s); R.append([p / s for p in ps])
        for j in range(k):
            nj = sum(r[j] for r in R) or 1e-9
            w[j] = nj / n; mu[j] = sum(r[j] * xi for r, xi in zip(R, x)) / nj
            sd[j] = max(1e-3 * (statistics.pstdev(x) or 1), math.sqrt(sum(r[j] * (xi - mu[j]) ** 2 for r, xi in zip(R, x)) / nj))
        if abs(ll - ll_old) < 1e-7: break
        ll_old = ll
    return ll, 3 * k - 1, mu, sd, w
def bic_best(x, kmax=6, restarts=4):
    out = {}
    for k in range(1, kmax + 1):
        best = None
        for r in range(restarts):
            ll, npar, mu, sd, w = gmm(x, k, random.Random(1000 * k + r))
            b = -2 * ll + npar * math.log(len(x))
            if best is None or b < best[0]: best = (b, mu, sd, w)
        out[k] = best
    return out

logit = lambda p: math.log(max(1e-4, min(1 - 1e-4, p)) / (1 - max(1e-4, min(1 - 1e-4, p))))
coord = {
    "presence (logit of the share of holons that have it)": [logit(e["presence"]) for e in ent.values()],
    "multiplicity (log children per holon that has any)": [math.log(e["mult"]) for e in ent.values()],
    "closed-class share of the children (logit)": [logit(e["closed"]) for e in ent.values()],
    "depth gap of the children (log of gap + 0.05)": [math.log(e["gap"] + 0.05) for e in ent.values()],
    "reach (logit of the share of languages that show it)": [logit(e["reach"]) for e in ent.values()],
}
res = {"entities": len(ent), "modality": {}}
print("\nHow many types does each behaviour support? (mixture of Gaussians; BIC lower is better; a parametric bootstrap from ONE Gaussian gives the chance of k>=2 beating k=1 by this much)")
for name, x in coord.items():
    bb = bic_best(x)
    best_k = min(bb, key=lambda k: bb[k][0])
    d31 = bb[1][0] - bb[3][0]            # how much 3 types beat 1
    # null: data from a single Gaussian of the same mean and spread
    m, s = statistics.mean(x), statistics.pstdev(x); ge = 0; B = 60
    for _ in range(B):
        y = [rng.gauss(m, s) for _ in x]
        by = bic_best(y, kmax=3, restarts=2)
        if by[1][0] - by[3][0] >= d31: ge += 1
    p = (1 + ge) / (1 + B)
    res["modality"][name] = {"best_k": best_k, "bic": {k: round(v[0], 1) for k, v in bb.items()}, "bic_gain_3_over_1": d31, "p_vs_single_gaussian": p,
                             "means_k3": [round(v, 2) for v in bb[3][1]], "weights_k3": [round(v, 2) for v in bb[3][3]]}
    print(f"- {name}\n    best k = {best_k}; BIC k=1..6: " + ", ".join(f"{k}:{bb[k][0]:.0f}" for k in bb) + f"\n    3 types over 1: gain {d31:.1f}, p against a single Gaussian = {p:.3f}; k=3 means {[round(v,2) for v in bb[3][1]]} weights {[round(v,2) for v in bb[3][3]]}")

# ---- the reset: does a position keep its behaviour from one height to the next? (clause-like heights 3..7)
def rank(xs):
    o = sorted(range(len(xs)), key=lambda i: xs[i]); r = [0.0] * len(xs)
    for k, i in enumerate(o): r[i] = k
    return r
def spearman(a, b):
    ra, rb = rank(a), rank(b); ma, mb = statistics.mean(ra), statistics.mean(rb)
    num = sum((x - ma) * (y - mb) for x, y in zip(ra, rb)); den = math.sqrt(sum((x - ma) ** 2 for x in ra) * sum((y - mb) ** 2 for y in rb))
    return num / den if den else 0.0
print("\nDoes a position keep its behaviour from one height to the next? Spearman correlation across the positions present at both heights (shuffled control in brackets)")
res["persistence"] = {}
for key in ("presence", "mult", "closed", "gap"):
    row = []
    for h in range(2, 7):
        common = [p for (hh, p) in ent if hh == h and (h + 1, p) in ent]
        if len(common) < 15: continue
        a = [ent[(h, p)][key] for p in common]; b = [ent[(h + 1, p)][key] for p in common]
        r_real = spearman(a, b)
        sh = []
        for _ in range(300):
            bb2 = b[:]; rng.shuffle(bb2); sh.append(spearman(a, bb2))
        sh.sort(); row.append((h, len(common), r_real, sh[int(0.975 * len(sh))]))
    res["persistence"][key] = row
    print(f"- {key:<9} " + "  ".join(f"h{h}->{h+1}: {r:.2f} (n={n}, 97.5% of shuffles {u:.2f})" for h, n, r, u in row))

# ---- rivals and partners inside the holon (heights 3..5 pooled)
cnt = defaultdict(int); presN = defaultdict(int); holN = 0
for h in (3, 4, 5):
    holN += N[h]
    for (hh, p), a in P.items():
        if hh == h: presN[p] += a[0]
for k, c in d["pairs"].items():
    h, p, q = k.split("|")
    if int(h) in (3, 4, 5): cnt[(p, q)] += c
rel = {}
for (p, q), c in cnt.items():
    if presN[p] >= 300 and presN[q] >= 300:
        rel[(p, q)] = (c / holN) / ((presN[p] / holN) * (presN[q] / holN))   # lift: 1 = independent
same_rel = [v for (p, q), v in rel.items() if p.split("/")[0] == q.split("/")[0]]
other = [v for (p, q), v in rel.items() if p.split("/")[0] != q.split("/")[0]]
print(f"\nInside a holon (heights 3 to 5 pooled): lift of two positions occurring together (1 = independent, below 1 = rivals)")
print(f"- the SAME relation on the two sides of the head: median lift {statistics.median(same_rel):.2f} over {len(same_rel)} pairs; below 1 in {sum(1 for v in same_rel if v<1)}")
print(f"- DIFFERENT relations: median lift {statistics.median(other):.2f} over {len(other)} pairs; below 1 in {sum(1 for v in other if v<1)} ({100*sum(1 for v in other if v<1)/len(other):.0f}%)")
riv = sorted(rel.items(), key=lambda kv: kv[1])[:12]; par = sorted(rel.items(), key=lambda kv: -kv[1])[:12]
print("- strongest rivals:", "; ".join(f"{p} x {q} {v:.2f}" for (p, q), v in riv))
print("- strongest partners:", "; ".join(f"{p} x {q} {v:.1f}" for (p, q), v in par))
res["rivalry"] = {"same_relation_median_lift": statistics.median(same_rel), "same_relation_pairs": len(same_rel), "other_median_lift": statistics.median(other), "other_pairs": len(other)}

# ---- a reading table at height 4
print("\nBehaviour at height 4 (the most frequent positions): presence, multiplicity, closed share, depth gap, reach")
rows = sorted([(e["n"], p, e) for (h, p), e in ent.items() if h == 4], reverse=True)[:16]
for n, p, e in rows: print(f"  {p:<14} presence {e['presence']:.2f}  mult {e['mult']:.2f}  closed {e['closed']:.2f}  gap {e['gap']:.2f}  reach {e['reach']:.2f}")
json.dump(res, open(OUT, "w"), indent=1)
