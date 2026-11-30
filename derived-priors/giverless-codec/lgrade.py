"""Score every proposal against annotation. usage: python3 -I lgrade.py <licence.json> <gold.tsv> <out.json>"""
import json, sys
from collections import Counter, defaultdict

lic = json.load(open(sys.argv[1], encoding="utf-8"))
wid = {w: i for i, w in enumerate(lic["words"])}
pos_of, lem_of = defaultdict(Counter), defaultdict(Counter)
for line in open(sys.argv[2], encoding="utf-8"):
    split, f, pos, lem = line.rstrip("\n").split("\t")
    if f in wid:
        pos_of[wid[f]][pos] += 1
        lem_of[wid[f]][lem] += 1
major = {i: c.most_common(1)[0][0] for i, c in pos_of.items()}
CLOSED = {"ADP", "AUX", "CCONJ", "DET", "PART", "PRON", "SCONJ"}
types = [i for i in major if major[i] not in ("PUNCT", "SYM", "NUM", "X")]
lemma = {i: lem_of[i].most_common(1)[0][0] for i in types}
gtypes = [i for i in types if lic["count"][i] >= 5]


def n2(c):
    return sum(n * (n - 1) / 2 for n in c.values())


def f1(g):
    both = n2(Counter((g[i], lemma[i]) for i in types))
    total = n2(Counter(g[i] for i in types)) + n2(Counter(lemma[i] for i in types))
    return 2 * both / total if total else 0.0


def auc(score):
    items = sorted((score[i], major[i] in CLOSED) for i in gtypes)
    rank_sum, i, n = 0.0, 0, len(items)
    while i < n:
        j = i
        while j < n and items[j][0] == items[i][0]:
            j += 1
        rank_sum += sum(items[k][1] for k in range(i, j)) * (i + j + 1) / 2
        i = j
    pos = sum(x[1] for x in items)
    return (rank_sum - pos * (pos + 1) / 2) / (pos * (n - pos)) if 0 < pos < n else float("nan")


res = {"forms": {m: {"f1": f1(v["groups"]), **{k: x for k, x in v.items() if k != "groups"}}
                 for m, v in lic["forms"].items()},
       "ground": {m: {"auc": auc(v["score"]), **{k: x for k, x in v.items() if k != "score"}} for m, v in lic["ground"].items()}}
json.dump(res, open(sys.argv[3], "w"), indent=1)
