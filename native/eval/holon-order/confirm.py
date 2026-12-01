#!/usr/bin/env python3
"""confirm.py -- the preregistered confirmation (PREREG-HO-1.md). Run ONCE on the held-out half.

usage: python3 -I confirm.py <holons.json> <out.json>
Input is the output of holons.mjs (per language: edges keyed 'headHeight|depHeight|rel|side|upos' with counts).
A position is (relation, side). Every comparison between heights is made on RAREFIED samples: each height is
down-sampled without replacement to the smallest count among the heights compared, so a height with fewer
holons cannot look different merely because it has fewer edges.
"""
import json, sys, math, random, statistics
from collections import Counter, defaultdict

IN, OUT = sys.argv[1:3]
SEED = 20261124
ALPHA = 0.05
MIN_E = 200      # edges needed at a height to measure its effective positions (as in discovery)
MIN_J = 500      # edges needed at a height to measure a divergence (as in discovery)
MIN_LANG = 20    # languages needed for a test to be run at all
BOOT = 2000

data = json.load(open(IN))["languages"]

def positions(lang):
    """height -> list of position codes (one per edge)."""
    by = defaultdict(list)
    for k, c in lang["edges"].items():
        hh, hd, rel, side, up = k.split("|")
        by[int(hh)].extend([rel + "/" + side] * c)
    return by

def perplexity(items):
    n = len(items); cn = Counter(items)
    return math.exp(-sum(c / n * math.log(c / n) for c in cn.values()))

def jsd(a, b):
    ca, cb = Counter(a), Counter(b); na, nb = len(a), len(b); out = 0.0
    for k in set(ca) | set(cb):
        x = ca[k] / na; y = cb[k] / nb; m = (x + y) / 2
        if x > 0: out += 0.5 * x * math.log(x / m)
        if y > 0: out += 0.5 * y * math.log(y / m)
    return out / math.log(2)

def rarefy(by, heights, rng):
    n = min(len(by[h]) for h in heights)
    return {h: rng.sample(by[h], n) for h in heights}, n

def binom_upper(k, n, p):
    """P(X >= k), X ~ Binomial(n, p)."""
    return sum(math.comb(n, i) * p ** i * (1 - p) ** (n - i) for i in range(k, n + 1))

def evaluate(langs, rng):
    """langs: dict name -> {height: [positions]}. Returns the per-language indicators and values."""
    r = {"A1a": [], "A1b": [], "B": [], "C": [], "D": []}
    vals = {"E1": [], "E3": [], "E6": [], "J12": [], "J23": [], "J34": [], "J45": [], "J35": [], "J36": []}
    for name, by in langs.items():
        if all(len(by.get(h, [])) >= MIN_E for h in (1, 3)):
            s, _ = rarefy(by, (1, 3), rng); e1, e3 = perplexity(s[1]), perplexity(s[3])
            r["A1a"].append(e3 > e1); vals["E1"].append(e1); vals["E3"].append(e3)
        if all(len(by.get(h, [])) >= MIN_E for h in (1, 3, 6)):
            s, _ = rarefy(by, (1, 3, 6), rng); e1, e3, e6 = (perplexity(s[h]) for h in (1, 3, 6))
            r["A1b"].append(abs(e6 - e3) < (e3 - e1)); vals["E6"].append(e6)
        if all(len(by.get(h, [])) >= MIN_J for h in (1, 2, 3, 4, 5)):
            s, _ = rarefy(by, (1, 2, 3, 4, 5), rng)
            j = [jsd(s[h], s[h + 1]) for h in (1, 2, 3, 4)]
            r["B"].append(j[0] > j[1] > j[2] > j[3]); r["C"].append(j[0] > j[1])
            vals["J12"].append(j[0]); vals["J23"].append(j[1]); vals["J34"].append(j[2]); vals["J45"].append(j[3])
        elif all(len(by.get(h, [])) >= MIN_J for h in (1, 2, 3)):
            s, _ = rarefy(by, (1, 2, 3), rng); r["C"].append(jsd(s[1], s[2]) > jsd(s[2], s[3]))
        if all(len(by.get(h, [])) >= MIN_J for h in (3, 4, 5, 6)):
            s, _ = rarefy(by, (3, 4, 5, 6), rng)
            j34, j35, j36 = jsd(s[3], s[4]), jsd(s[3], s[5]), jsd(s[3], s[6])
            r["D"].append(j34 < j35 < j36); vals["J35"].append(j35); vals["J36"].append(j36)
    return r, vals

NULL = {"A1a": 0.5, "A1b": 0.5, "B": 1 / 24, "C": 0.5, "D": 1 / 6}

def tests(r):
    out = {}
    for k, ind in r.items():
        n = len(ind)
        if n < MIN_LANG:
            out[k] = {"n_languages": n, "verdict": "UNTESTABLE (fewer than %d languages)" % MIN_LANG}; continue
        s = sum(ind)
        out[k] = {"n_languages": n, "hits": s, "rate": s / n, "null_rate": NULL[k], "p_upper": binom_upper(s, n, NULL[k])}
    ps = sorted((v["p_upper"], k) for k, v in out.items() if "p_upper" in v)
    m = len(ps); run = 0.0
    for i, (p, k) in enumerate(ps):
        run = max(run, min(1.0, p * (m - i))); out[k]["p_holm"] = run
        out[k]["verdict"] = "SUPPORTED" if run < ALPHA else "NOT SUPPORTED"
    return out

def boot_median(xs, rng):
    if len(xs) < 2: return None
    meds = sorted(statistics.median(rng.choice(xs) for _ in xs) for _ in range(BOOT))
    return [statistics.median(xs), meds[int(0.025 * BOOT)], meds[int(0.975 * BOOT)], len(xs)]

rng = random.Random(SEED)
real = {name: positions(l) for name, l in data.items()}
r_real, v_real = evaluate(real, rng)
T_real = tests(r_real)

# THE CONTROL: shuffle the height label across each language's edges (counts per height kept), then run the same tests.
shuf = {}
for name, by in real.items():
    heights = [h for h, items in by.items() for _ in items]
    items = [x for h, its in by.items() for x in its]
    rng.shuffle(items)
    sb = defaultdict(list)
    for h, x in zip(heights, items): sb[h].append(x)
    shuf[name] = sb
r_ctl, _ = evaluate(shuf, rng)
T_ctl = tests(r_ctl)
for k in T_real:
    ctl = T_ctl.get(k, {})
    T_real[k]["control_rate"] = ctl.get("rate"); T_real[k]["control_p_upper"] = ctl.get("p_upper")
    # a test that the shuffle also passes (uncorrected p < alpha) cannot see height, so it is voided
    if ctl.get("p_upper") is not None and ctl["p_upper"] < ALPHA and T_real[k]["verdict"] == "SUPPORTED":
        T_real[k]["verdict"] = "VOID (the height-shuffled control also passes: this statistic cannot see height)"

meds = {k: boot_median(v, rng) for k, v in v_real.items()}
res = {"prereg": "PREREG-HO-1", "input": IN, "seed": SEED, "languages_in_file": len(data), "tests": T_real, "medians_with_95ci_languages_bootstrap": meds}
json.dump(res, open(OUT, "w"), indent=1)
print("languages in file:", len(data))
for k, v in T_real.items():
    if "hits" in v:
        print(f"{k:<4} {v['hits']:>3}/{v['n_languages']:<3} rate {v['rate']:.2f} (null {v['null_rate']:.3f})  p {v['p_upper']:.4f}  holm {v['p_holm']:.4f}  control rate {v['control_rate']:.2f} p {v['control_p_upper']:.3f}  -> {v['verdict']}")
    else:
        print(k, v)
print("medians [median, lo, hi, n]:", {k: ([round(x, 3) for x in v[:3]] + [v[3]]) if v else None for k, v in meds.items()})
