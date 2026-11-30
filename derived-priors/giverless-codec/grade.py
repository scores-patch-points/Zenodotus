"""Score an induced codec against annotation it never saw.

usage: python3 -I grade.py <codec.json> <gold.tsv> <raw/lang dir> <scores.json>
"""
import json, math, random, sys
from collections import Counter, defaultdict

codec = json.load(open(sys.argv[1], encoding="utf-8"))
gold = [l.rstrip("\n").split("\t") for l in open(sys.argv[2], encoding="utf-8")]
raw, outpath = sys.argv[3], sys.argv[4]
words = codec["words"]
wid = {w: i for i, w in enumerate(words)}
CLOSED = {"ADP", "AUX", "CCONJ", "DET", "PART", "PRON", "SCONJ"}


def entropy(c):
    t = sum(c.values())
    return -sum(v / t * math.log(v / t) for v in c.values() if v)


def vmeasure(pairs):
    j, a, b = Counter(pairs), Counter(p[0] for p in pairs), Counter(p[1] for p in pairs)
    ha, hb, hj = entropy(a), entropy(b), entropy(j)
    mi = ha + hb - hj
    h, c = mi / ha if ha else 1, mi / hb if hb else 1
    best = defaultdict(int)
    for (g, k), n in j.items():
        best[k] = max(best[k], n)
    return 2 * h * c / (h + c) if h + c else 0.0, sum(best.values()) / len(pairs)


held = [(wid[f], pos) for split, f, pos, lem in gold if split == "held" and f in wid]
classes = {}
for m, c in codec["classes"].items():
    v, m1 = vmeasure([(pos, c[i]) for i, pos in held])
    classes[m] = {"v": v, "many_to_one": m1, "bits": codec["bits"][m]}

pos_of, lem_of = defaultdict(Counter), defaultdict(Counter)
for split, f, pos, lem in gold:
    if f in wid:
        pos_of[wid[f]][pos] += 1
        lem_of[wid[f]][lem] += 1
major_pos = {i: c.most_common(1)[0][0] for i, c in pos_of.items()}

# paradigms: pairwise F1 over word types that are not punctuation, symbols or numbers
types = [i for i in major_pos if major_pos[i] not in ("PUNCT", "SYM", "NUM", "X")]
lemma = {i: lem_of[i].most_common(1)[0][0] for i in types}


def pairs_in(c):
    return sum(n * (n - 1) / 2 for n in c.values())


paradigms = {}
for m, g in codec["paradigms"].items():
    both = pairs_in(Counter((g[i], lemma[i]) for i in types))
    pred, true = pairs_in(Counter(g[i] for i in types)), pairs_in(Counter(lemma[i] for i in types))
    p, r = both / pred if pred else 0.0, both / true if true else 0.0
    paradigms[m] = {"precision": p, "recall": r, "f1": 2 * p * r / (p + r) if p + r else 0.0}

# ground: does the score rank closed-class words above open-class words
gtypes = [i for i in major_pos if major_pos[i] not in ("PUNCT", "SYM", "NUM", "X") and codec["count"][i] >= 5]


def auc(score):
    items = sorted((score[i], major_pos[i] in CLOSED) for i in gtypes)
    rank_sum, i, n = 0.0, 0, len(items)
    while i < n:
        j = i
        while j < n and items[j][0] == items[i][0]:
            j += 1
        rank_sum += sum(items[k][1] for k in range(i, j)) * (i + j + 1) / 2
        i = j
    pos = sum(x[1] for x in items)
    return (rank_sum - pos * (pos + 1) / 2) / (pos * (n - pos)) if 0 < pos < n else float("nan")


ground = {m: auc(s) for m, s in codec["ground"].items()}

# boundaries: F1 against the treebank's word breaks, with random cuts at the same rate as the floor
sents = [l.split() for l in open(raw + "/train.txt", encoding="utf-8") if l.strip()][:len(codec["cuts"])]
rnd = random.Random(7)
tp = fp = fn = rtp = 0
for s, cut in zip(sents, codec["cuts"]):
    true, at = set(), 0
    for w in s[:-1]:
        at += len(w)
        true.add(at)
    L = at + len(s[-1])
    c = set(cut)
    tp += len(c & true)
    fp += len(c - true)
    fn += len(true - c)
    rtp += len(set(rnd.sample(range(1, L), len(c))) & true) if L > 1 else 0


def f1(t, p, g):
    return 2 * t / (p + g) if p + g else 0.0


segmentation = {"entropy_f1": f1(tp, tp + fp, tp + fn), "random_f1": f1(rtp, tp + fp, tp + fn),
                "precision": tp / (tp + fp) if tp + fp else 0, "recall": tp / (tp + fn) if tp + fn else 0}

json.dump({"classes": classes, "paradigms": paradigms, "ground": ground, "segmentation": segmentation,
           "n_types": len(types), "n_ground_types": len(gtypes), "n_held_tokens": len(held)},
          open(outpath, "w"), indent=1)
for m, r in classes.items():
    print(f"  class {m:18s} bits {r['bits']:.3f}  V {r['v']:.3f}  m1 {r['many_to_one']:.3f}")
print("  paradigm F1 ", {m: round(r["f1"], 3) for m, r in paradigms.items()})
print("  ground AUC  ", {m: round(v, 3) for m, v in ground.items()})
print("  boundaries  ", {m: round(v, 3) for m, v in segmentation.items()})
