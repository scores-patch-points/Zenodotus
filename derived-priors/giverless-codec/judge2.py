"""Second preregistration: apply the bars to the unused languages. usage: python3 -I judge2.py

Choices are made from data/<lang>.licence.json (no annotation in it). lscores.json is only read to
mark the choices afterwards.
"""
import json, os
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
LANGS = ("Estonian-EDT Latvian-LVTB Polish-PDB Bulgarian-BTB Irish-IDT Icelandic-GC Dutch-LassySmall "
         "Catalan-AnCora Greek-GDT Armenian-ArmTDP Georgian-GLC Hebrew-HTB Ancient_Hebrew-PTNK "
         "Marathi-CMUPAN Sindhi-Isra Bororo-BDT").split()


def ranks(v):
    v = np.asarray(v, float)
    order = np.argsort(v, kind="stable")
    r = np.empty(len(v))
    r[order] = np.arange(len(v))
    for x in np.unique(v):
        r[v == x] = r[v == x].mean()
    return r


def closed_auc(lic, gold_path, score):
    from collections import Counter, defaultdict
    wid = {w: i for i, w in enumerate(lic["words"])}
    pos = defaultdict(Counter)
    for line in open(gold_path, encoding="utf-8"):
        _, f, p, _ = line.rstrip("\n").split("\t")
        if f in wid:
            pos[wid[f]][p] += 1
    major = {i: c.most_common(1)[0][0] for i, c in pos.items()}
    ids = [i for i in major if major[i] not in ("PUNCT", "SYM", "NUM", "X") and lic["count"][i] >= 5]
    y = np.array([major[i] in ("ADP", "AUX", "CCONJ", "DET", "PART", "PRON", "SCONJ") for i in ids])
    r = ranks(np.asarray(score)[ids]) + 1
    n1 = y.sum()
    return float((r[y].sum() - n1 * (n1 + 1) / 2) / (n1 * (len(y) - n1)))


rows, missing = [], []
for L in LANGS:
    try:
        lic = json.load(open(f"{here}/data/{L}.licence.json", encoding="utf-8"))
        sc = json.load(open(f"{here}/data/{L}.lscores.json"))
    except OSError:
        missing.append(L)
        continue
    F = lic["forms"]
    names = list(F)
    self_score = [F[m]["coh_topic"] + 0.5 * F[m]["coh_beside"] for m in names]
    null_score = [F[m]["null_topic"] + 0.5 * F[m]["null_beside"] for m in names]
    truth = [sc["forms"][m]["f1"] for m in names]
    pick, nullpick = names[int(np.argmax(self_score))], names[int(np.argmax(null_score))]
    prefix = max((m for m in names if m.startswith("prefix")), key=lambda m: sc["forms"][m]["f1"])
    G = lic["ground"]
    consensus = np.mean([ranks(v["score"]) for v in G.values()], axis=0)
    gnames = list(G)
    R = np.corrcoef(np.array([ranks(G[m]["score"]) for m in gnames]))
    medoid = gnames[int(np.argmax(R.sum(1)))]
    lex = max(gnames, key=lambda m: G[m]["lex"]["50"])
    g = sc["ground"]
    rows.append(dict(lang=L, pick=pick, f=sc["forms"][pick]["f1"], null=sc["forms"][nullpick]["f1"],
                     prefix=sc["forms"][prefix]["f1"], fixed=sc["forms"]["rules10s2"]["f1"],
                     first=sc["forms"]["rules50s3"]["f1"], oracle=max(truth),
                     rho=float(np.corrcoef(ranks(self_score), ranks(truth))[0, 1]),
                     cons=closed_auc(lic, f"{here}/data/gold/{L}.tsv", consensus),
                     cheap=max(g["freq"]["auc"], g["short"]["auc"]), fs=g["freq_short"]["auc"],
                     fsmall=g["freq_small"]["auc"], gfirst=g["freq_short_disp"]["auc"],
                     medoid=g[medoid]["auc"], lex=g[lex]["auc"]))

print("forms:  language | pick | F1 pick / wrong-word / best prefix / fixed / first-run / oracle | rank corr")
for r in rows:
    print(f"  {r['lang']:20s} {r['pick']:11s} {r['f']:.3f} / {r['null']:.3f} / {r['prefix']:.3f} / {r['fixed']:.3f} / "
          f"{r['first']:.3f} / {r['oracle']:.3f} | {r['rho']:+.2f}")
print("ground: language | AUC vote / freq-or-length / freq_short / fixed / first-run / medoid / next-word score")
for r in rows:
    print(f"  {r['lang']:20s} {r['cons']:.3f} / {r['cheap']:.3f} / {r['fs']:.3f} / {r['fsmall']:.3f} / "
          f"{r['gfirst']:.3f} / {r['medoid']:.3f} / {r['lex']:.3f}")
n = len(rows)
mean = lambda k: sum(r[k] for r in rows) / n
count = lambda f: sum(bool(f(r)) for r in rows)
print("\nmeans:", {k: round(mean(k), 3) for k in ("f", "null", "prefix", "fixed", "first", "oracle", "cons", "cheap", "fs", "fsmall", "gfirst", "medoid", "lex")})
bars = [
    ("P1 self-scored pick beats best prefix", count(lambda r: r["f"] > r["prefix"]), 12),
    ("P3 self-score ranks groupers (corr >= .5)", count(lambda r: r["rho"] >= 0.5), 12),
    ("P4 beats the wrong-word control", count(lambda r: r["f"] > r["null"]), 13),
    ("Q1 vote beats frequency and length", count(lambda r: r["cons"] > r["cheap"]), 12),
]
print()
for name, got, bar in bars:
    print(f"{name}: {got}/{n} (bar {bar}/{len(LANGS)}) -> {'MET' if got >= bar else 'NOT MET'}")
for name, ours, ref, slack in (("P2 pick within .03 of the fixed grouper chosen with answers (mean F1)", "f", "fixed", 0.03),
                               ("Q2 vote within .02 of the fixed ground score chosen with answers (mean AUC)", "cons", "fsmall", 0.02)):
    print(f"{name}: {mean(ours):.3f} vs {mean(ref):.3f} -> {'MET' if mean(ours) >= mean(ref) - slack else 'NOT MET'}")
if missing:
    print("missing:", missing)
