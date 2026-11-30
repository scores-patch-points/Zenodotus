"""POST HOC. grade.py and lgrade.py count every word with no lemma recorded ("_") as a form of one
shared lemma. This rescores word forms with those words left out, for all languages that have a
licence file. The frozen files and verdicts stay as they are. usage: python3 -I regrade.py"""
import json, os
from collections import Counter, defaultdict

here = os.path.dirname(os.path.abspath(__file__))
exec(open(here + "/judge2.py", encoding="utf-8").read().split("def ranks(v):")[0])      # LANGS
SPENT = ("English-EWT German-GSD Finnish-TDT Hindi-HDTB Latin-ITTB Indonesian-GSD Basque-BDT Turkish-BOUN "
         "Sanskrit-Vedic Ancient_Greek-PROIEL Persian-Seraji Korean-Kaist").split()


def n2(c):
    return sum(n * (n - 1) / 2 for n in c.values())


for title, langs in (("sixteen unused (second test)", LANGS), ("twelve spent (development)", SPENT)):
    rows = []
    print("==", title, "| language | words without lemma | F1 pick / best prefix / fixed / first-run")
    for L in langs:
        lic = json.load(open(f"{here}/data/{L}.licence.json", encoding="utf-8"))
        wid = {w: i for i, w in enumerate(lic["words"])}
        pos, lem = defaultdict(Counter), defaultdict(Counter)
        for line in open(f"{here}/data/gold/{L}.tsv", encoding="utf-8"):
            _, f, p, l = line.rstrip("\n").split("\t")
            if f in wid:
                pos[wid[f]][p] += 1
                lem[wid[f]][l] += 1
        types = [i for i in pos if pos[i].most_common(1)[0][0] not in ("PUNCT", "SYM", "NUM", "X")]
        lemma = {i: lem[i].most_common(1)[0][0] for i in types}
        blank = [i for i in types if lemma[i] == "_" and lic["words"][i] != "_"]
        keep = [i for i in types if lemma[i] != "_"]

        def f1(g):
            both = n2(Counter((g[i], lemma[i]) for i in keep))
            total = n2(Counter(g[i] for i in keep)) + n2(Counter(lemma[i] for i in keep))
            return 2 * both / total if total else 0.0

        F = lic["forms"]
        pick = max(F, key=lambda m: F[m]["coh_topic"] + 0.5 * F[m]["coh_beside"])
        score = {m: f1(F[m]["groups"]) for m in F}
        r = (score[pick], max(score[m] for m in F if m.startswith("prefix")), score["rules10s2"], score["rules50s3"])
        rows.append(r)
        print(f"  {L:22s} {len(blank):4d} | " + " / ".join(f"{x:.3f}" for x in r))
    n = len(rows)
    print("  means: " + " / ".join(f"{sum(r[k] for r in rows) / n:.3f}" for k in range(4)))
    for name, k in (("best prefix", 1), ("fixed", 2), ("first-run", 3)):
        w = sum(r[0] > r[k] + 1e-9 for r in rows)
        lo = sum(r[0] < r[k] - 1e-9 for r in rows)
        print(f"  pick vs {name}: wins {w}, ties {n - w - lo}, losses {lo}")
