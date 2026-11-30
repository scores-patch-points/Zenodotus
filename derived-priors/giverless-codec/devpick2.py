"""Development round 2 on spent languages, from saved numbers. usage: python3 -I devpick2.py"""
import json, os
from collections import Counter
import numpy as np
here = os.path.dirname(os.path.abspath(__file__))
L12 = "English-EWT German-GSD Finnish-TDT Hindi-HDTB Latin-ITTB Indonesian-GSD Basque-BDT Turkish-BOUN Sanskrit-Vedic Ancient_Greek-PROIEL Persian-Seraji Korean-Kaist".split()
S = {l: json.load(open(f"{here}/data/{l}.lscores.json")) for l in L12}
D = {l: json.load(open(f"{here}/data/{l}.licence.json", encoding="utf-8")) for l in L12}
rank = lambda v: np.argsort(np.argsort(v))


def ev(part, key, fn, floor):
    got, reg, rho, wins = [], [], [], 0
    for l in L12:
        names = list(S[l][part])
        sc = fn(l, names)
        truth = np.array([S[l][part][m][key] for m in names])
        p = int(np.argmax(sc))
        got.append(truth[p]); reg.append(truth.max() - truth[p])
        rho.append(np.corrcoef(rank(sc), rank(truth))[0, 1])
        wins += truth[p] > floor(S[l][part])
    return np.mean(got), np.mean(reg), np.mean(rho), wins


# forms: r = standardised agreement per grouped word, n = how many words are grouped
RN = {}
for l in L12:
    for m, v in D[l]["forms"].items():
        c = Counter(v["groups"])
        n = sum(x for x in c.values() if x > 1)
        RN[l, m] = (n, S[l]["forms"][m]["coh_topic"] / max(n, 1) ** .5, S[l]["forms"][m]["coh_beside"] / max(n, 1) ** .5)
prefix = lambda r: max(v["f1"] for m, v in r.items() if m.startswith("prefix"))
forms = []
for w in (("topic", 1, 0), ("both", 1, 1), ("topic+half", 1, .5)):
    for a in (.2, .35, .5, .65, .8):
        forms.append((f"r_{w[0]} * n^{a}", lambda l, N, w=w, a=a: np.array([(w[1] * RN[l, m][1] + w[2] * RN[l, m][2]) * RN[l, m][0] ** a for m in N])))
    for t in (.1, .25, .5, .75, 1.0):
        forms.append((f"n*(r_{w[0]} - {t})", lambda l, N, w=w, t=t: np.array([RN[l, m][0] * (w[1] * RN[l, m][1] + w[2] * RN[l, m][2] - t) for m in N])))
res = sorted(((ev("forms", "f1", fn, prefix), name) for name, fn in forms), key=lambda x: -x[0][0])
print("forms: mean F1 | regret | rank corr | wins over best prefix (of 12)")
for (g, r, c, w), n in res[:8]:
    print(f"  {n:24s} {g:.3f} {r:.3f} {c:+.2f} {w}")
fx = lambda m: (np.mean([S[l]['forms'][m]['f1'] for l in L12]), sum(S[l]['forms'][m]['f1'] > prefix(S[l]['forms']) for l in L12))
print("  fixed rules10s2:", fx("rules10s2"), " fixed mdl:", fx("mdl"))

# ground: agreement among scorers needs no outside answer
floor = lambda r: max(r["freq"]["auc"], r["short"]["auc"])
V = {(l, m): rank(np.array(D[l]["ground"][m]["score"])).astype(float) for l in L12 for m in D[l]["ground"]}


def medoid(l, N):
    M = np.corrcoef(np.array([V[l, m] for m in N]))
    return M.sum(1)


grounds = {"medoid scorer": medoid}
for name, fn in (("lex@50", lambda l, N: np.array([S[l]["ground"][m]["lex"]["50"] for m in N])),):
    grounds[name] = fn
    def top3(l, N, fn=fn):
        s = fn(l, N); med = medoid(l, N)
        return (s - s.mean()) / s.std() + (med - med.mean()) / med.std()
    grounds[name + " + medoid"] = top3
print("ground: mean AUC | regret | rank corr | wins over freq,short (of 12)")
for n, fn in grounds.items():
    g, r, c, w = ev("ground", "auc", fn, floor)
    print(f"  {n:24s} {g:.3f} {r:.3f} {c:+.2f} {w}")
names = list(S[L12[0]]["ground"])


def auc_of(l, score):
    gold = [x.rstrip("\n").split("\t") for x in open(f"{here}/data/gold/{l}.tsv", encoding="utf-8")]
    wid = {w: i for i, w in enumerate(D[l]["words"])}
    pos = {}
    for _, f, p, _l in gold:
        if f in wid:
            pos.setdefault(wid[f], Counter())[p] += 1
    maj = {i: c.most_common(1)[0][0] for i, c in pos.items()}
    ids = [i for i in maj if maj[i] not in ("PUNCT", "SYM", "NUM", "X") and D[l]["count"][i] >= 5]
    y = np.array([maj[i] in ("ADP", "AUX", "CCONJ", "DET", "PART", "PRON", "SCONJ") for i in ids])
    s = score[ids]; order = np.argsort(s, kind="stable"); r = np.empty(len(s)); r[order] = np.arange(1, len(s) + 1)
    for v in np.unique(s):
        r[s == v] = r[s == v].mean()
    return (r[y].sum() - y.sum() * (y.sum() + 1) / 2) / (y.sum() * (len(y) - y.sum()))


for label, subset in (("average rank, all scorers", names), ("average rank, no perturbation pair", [m for m in names if "perturb" not in m])):
    a = [auc_of(l, np.mean([V[l, m] for m in subset], axis=0)) for l in L12]
    print(f"  {label:36s} {np.mean(a):.3f} wins {sum(x > floor(S[l]['ground']) for x, l in zip(a, L12))}")
for m in ("freq_small", "freq_short", "freq"):
    print(f"  fixed {m:30s} {np.mean([S[l]['ground'][m]['auc'] for l in L12]):.3f} wins {sum(S[l]['ground'][m]['auc'] > floor(S[l]['ground']) for l in L12)}")
