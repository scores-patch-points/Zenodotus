"""Development only (English): variants of the word-form grouper. usage: python3 -I tune_paradigms.py"""
import json, os, sys
from collections import Counter, defaultdict
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
sys.argv = ["induce.py", here + "/data/raw/English-EWT", os.devnull]
exec(open(here + "/induce.py", encoding="utf-8").read().split("# ---------------------------------------------------------------- run")[0])

gold = [l.rstrip("\n").split("\t") for l in open(here + "/data/gold/English-EWT.tsv", encoding="utf-8")]
pos_of, lem_of = defaultdict(Counter), defaultdict(Counter)
for split, f, pos, lem in gold:
    if f in C.id:
        pos_of[C.id[f]][pos] += 1
        lem_of[C.id[f]][lem] += 1
types = [i for i in pos_of if pos_of[i].most_common(1)[0][0] not in ("PUNCT", "SYM", "NUM", "X")]
lemma = {i: lem_of[i].most_common(1)[0][0] for i in types}


def f1(g):
    n2 = lambda c: sum(n * (n - 1) / 2 for n in c.values())
    both = n2(Counter((g[i], lemma[i]) for i in types))
    p, t = n2(Counter(g[i] for i in types)), n2(Counter(lemma[i] for i in types))
    return (round(2 * both / (p + t), 3), round(both / p, 3) if p else 0, round(both / t, 3))


def topic_vectors(C, sents, dim=50):
    """Which words share sentences (hashed to 2000 columns), not which words they sit beside."""
    rng = np.random.default_rng(SEED)
    M = np.zeros((C.V, 2000), dtype=np.float32)
    for n, s in enumerate(sents):
        ids = [C.id[w] for w in s if w in C.id]
        if ids:
            np.add.at(M, (ids, np.full(len(ids), (n // 5) % 2000)), 1)
    M = np.log1p(M)
    M *= np.log(2000 / (1 + (M > 0).sum(0, keepdims=True)))
    Q, _ = np.linalg.qr(M @ rng.standard_normal((2000, dim + 10)).astype(np.float32))
    for _ in range(2):
        Q, _ = np.linalg.qr(M @ (M.T @ Q))
    U, S, _ = np.linalg.svd(Q.T @ M, full_matrices=False)
    X = (Q @ U[:, :dim]) * np.sqrt(S[:dim])
    return X / (np.linalg.norm(X, axis=1, keepdims=True) + 1e-9)


rng = np.random.default_rng(SEED)
vecs = {"beside": context_vectors(C, rng), "topic": topic_vectors(C, train)}
rows = []
for minprod in (30, 40, 50, 65, 80, 120):
    for minstem in (2, 3):
        rows.append((f1(rule_paradigms(C, vecs["beside"], minstem, 6, minprod, -1.0)), "nocheck", -1.0, minprod, minstem, 6))
for r in sorted(rows, reverse=True)[:8]:
    print(r)
for n in (4, 5, 6, 7, 8):
    print("prefix", n, f1(prefix_groups(C, n)))
