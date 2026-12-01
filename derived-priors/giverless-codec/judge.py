"""Apply the preregistered bars to the confirmation languages. usage: python3 -I judge.py"""
import json, os

here = os.path.dirname(os.path.abspath(__file__))
LANGS = ["German-GSD", "Finnish-TDT", "Hindi-HDTB", "Latin-ITTB", "Indonesian-GSD", "Basque-BDT",
         "Turkish-BOUN", "Sanskrit-Vedic", "Ancient_Greek-PROIEL", "Persian-Seraji", "Korean-Kaist"]
CHEAP = ("freq", "suffix2", "random")
METHODS = ("exchange", "exchange3", "exchange1", "svd", "svd_suffix", "suffix2", "freq", "random", "exchange_shuffled")


def ranks(v):
    order = sorted(range(len(v)), key=lambda i: v[i])
    r = [0.0] * len(v)
    i = 0
    while i < len(v):
        j = i
        while j < len(v) and v[order[j]] == v[order[i]]:
            j += 1
        for k in range(i, j):
            r[order[k]] = (i + j - 1) / 2
        i = j
    return r


def spearman(a, b):
    x, y = ranks(a), ranks(b)
    mx, my = sum(x) / len(x), sum(y) / len(y)
    num = sum((i - mx) * (j - my) for i, j in zip(x, y))
    den = (sum((i - mx) ** 2 for i in x) * sum((j - my) ** 2 for j in y)) ** 0.5
    return num / den if den else 0.0


passes = {}
table = []
missing = []
for L in LANGS:
    p = f"{here}/data/{L}.scores.json"
    if not os.path.exists(p):
        missing.append(L)
        continue
    s = json.load(open(p))
    c, par, g, seg = s["classes"], s["paradigms"], s["ground"], s["segmentation"]
    ex = c["exchange"]
    cheapV, cheapB = max(c[m]["v"] for m in CHEAP), min(c[m]["bits"] for m in CHEAP)
    sh = c["exchange_shuffled"]
    rho = spearman([-c[m]["bits"] for m in METHODS], [c[m]["v"] for m in METHODS])
    others = ("svd", "svd_suffix", "suffix2", "freq", "random")
    rho_o = spearman([-c[m]["bits"] for m in others], [c[m]["v"] for m in others])
    picked = min(METHODS, key=lambda m: c[m]["bits"])
    regret = max(c[m]["v"] for m in METHODS) - c[picked]["v"]
    bestn = max((m for m in par if m.startswith("prefix")), key=lambda m: par[m]["f1"])
    res = {
        "H1 classes beat cheap controls (V)": ex["v"] > cheapV,
        "H1 classes beat cheap controls (bits)": ex["bits"] < cheapB,
        "H2 shuffling the order costs V": sh["v"] < ex["v"] - 0.05,
        "H2 shuffling costs half the bit gain": sh["bits"] - ex["bits"] >= 0.5 * (c["freq"]["bits"] - ex["bits"]),
        "H3 licence ranks codecs (rho>=.7)": rho >= 0.7,
        "H3 licence pick within .02 of best": regret <= 0.02,
        "H4 grouper beats best prefix": par["rules"]["f1"] > par[bestn]["f1"],
        "H5 ground beats freq and length": g["freq_short_disp"] > max(g["freq"], g["short"]),
        "H6 boundaries beat random by .15": seg["entropy_f1"] >= seg["random_f1"] + 0.15,
    }
    for k, v in res.items():
        passes[k] = passes.get(k, 0) + bool(v)
    table.append((L, ex["v"], cheapV, sh["v"], ex["bits"], cheapB, rho, rho_o, regret, par["rules"]["f1"],
                  par[bestn]["f1"], bestn, g["freq_short_disp"], max(g["freq"], g["short"]), g["freq_short"],
                  g["perturb"], seg["entropy_f1"], seg["random_f1"]))

BARS = {"H1 classes beat cheap controls (V)": 10, "H1 classes beat cheap controls (bits)": 10,
        "H2 shuffling the order costs V": 10, "H2 shuffling costs half the bit gain": 10,
        "H3 licence ranks codecs (rho>=.7)": 9, "H3 licence pick within .02 of best": 10,
        "H4 grouper beats best prefix": 8, "H5 ground beats freq and length": 9,
        "H6 boundaries beat random by .15": 9}
print("language | V ours/cheap/shuffled | bits ours/cheap | rho all/others | regret | forms ours/prefix | ground ours/cheap/freq_short/perturb | cuts ours/random")
for r in table:
    L, v, cv, sv, b, cb, rho, ro, reg, f, pf, n, ga, gc, gfs, gp, s, sr = r
    print(f"{L} | {v:.3f}/{cv:.3f}/{sv:.3f} | {b:.3f}/{cb:.3f} | {rho:.2f}/{ro:.2f} | {reg:.3f} | "
          f"{f:.3f}/{pf:.3f}({n}) | {ga:.3f}/{gc:.3f}/{gfs:.3f}/{gp:.3f} | {s:.3f}/{sr:.3f}")
print()
for k, bar in BARS.items():
    n = passes.get(k, 0)
    print(f"{k}: {n}/{len(table)} (bar {bar}/{len(LANGS)}) -> {'MET' if n >= bar else 'NOT MET'}")
if missing:
    print("missing:", missing)
