"""Deletion as the judge of a tree: take a word out with everything under it; is what is left still
like the text? Reads no annotation.

usage: python3 -I deletion.py <raw/lang dir> <syn test.txt> <syn.json from syntax.py> <out.json>
"""
import json, math, os, sys, time
from collections import Counter, defaultdict
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
S = {"__name__": "syntax", "__file__": here + "/syntax.py"}
exec(compile(open(here + "/syntax.py", encoding="utf-8").read(), "syntax.py", "exec"), S)
K, NEG = S["K"], -1e18
VARIANTS = ("raw", "bylength", "byedge")


class Splice:
    """How well do two words that were apart sit next to each other? Word pairs, backing off to class pairs."""

    def __init__(self, D, a=5.0):
        self.D, self.a = D, a
        self.BOS, self.EOS = -2, -3
        cl = lambda w: K + 1 if w == self.BOS else K + 2 if w == self.EOS else int(D.full[w])
        self.cl = cl
        pairs, cpairs = Counter(), np.zeros((K + 3, K + 3))
        uni = Counter()
        for s in D.train_all:
            x = [self.BOS] + s + [self.EOS]
            for p, q in zip(x, x[1:]):
                pairs[p, q] += 1
                cpairs[cl(p), cl(q)] += 1
                uni[p] += 1
                uni[("next", q)] += 1
        self.pairs, self.uni = pairs, uni
        self.total = sum(v for k, v in uni.items() if isinstance(k, tuple))
        self.cp = (cpairs + 0.1) / (cpairs + 0.1).sum(1, keepdims=True)
        self.cn = (cpairs.sum(0) + 0.1) / (cpairs.sum(0) + 0.1).sum()
        self.cache = {}

    def pmi(self, p, q):
        v = self.cache.get((p, q))
        if v is None:
            base = (self.uni[("next", q)] + 0.5) / (self.total + 0.5 * len(self.uni))
            cq = self.cl(q)
            back = base * self.cp[self.cl(p), cq] / self.cn[cq]
            v = self.cache[p, q] = math.log((self.pairs[p, q] + self.a * back) / (self.uni[p] + self.a) / base)
        return v

    def spans(self, s):
        """M[a,b] = splice score left by cutting out words a..b."""
        n = len(s)
        x = [self.BOS] + s + [self.EOS]
        M = np.zeros((n, n))
        for a in range(n):
            for b in range(a, n):
                M[a, b] = self.pmi(x[a], x[b + 2])
        return M


def edge(a, b, n):
    return 0 if a == 0 else 1 if b == n - 1 else 2


def normalised(sp, sents):
    """Three ways to ask 'more deletable than what?'"""
    raw = [sp.spans(s) for s in sents]
    glob = defaultdict(lambda: [0.0, 0])
    for s, M in zip(sents, raw):
        n = len(s)
        for a in range(n):
            for b in range(a, n):
                if b - a + 1 < n:
                    g = glob[edge(a, b, n), b - a + 1]
                    g[0] += M[a, b]
                    g[1] += 1
    mean = {k: v[0] / v[1] for k, v in glob.items()}
    out = {v: [] for v in VARIANTS}
    for s, M in zip(sents, raw):
        n = len(s)
        L, E = M.copy(), M.copy()
        for ln in range(1, n):
            idx = (np.arange(n - ln + 1), np.arange(ln - 1, n))
            L[idx] = M[idx] - M[idx].mean()
        for a in range(n):
            for b in range(a, n):
                E[a, b] = M[a, b] - mean.get((edge(a, b, n), b - a + 1), M[a, b])
        for v, X in zip(VARIANTS, (M, L, E)):
            out[v].append(X)
    return out


def tree_score(trees, spans):
    total, count = 0.0, 0
    for heads, M in zip(trees, spans):
        n = len(heads)
        under = [{i} for i in range(n)]
        for i in range(n):
            j, seen = heads[i], {i}
            while j >= 0 and j not in seen:
                under[j].add(i)
                seen.add(j)
                j = heads[j]
        for i in range(n):
            if heads[i] < 0 or len(under[i]) == n:
                continue
            ids = sorted(under[i])
            blocks, a = [], ids[0]
            for p, q in zip(ids, ids[1:] + [None]):
                if q != p + 1:
                    blocks.append((a, p))
                    a = q
            total += sum(M[a, b] for a, b in blocks) / len(blocks)
            count += 1
    return float(total / max(count, 1))


def best_trees(sents, spans, arc=None, leaf=None):
    """The projective tree whose cut-out branches are most deletable. arc(sent) -> [n,n] extra score."""
    out = [None] * len(sents)
    for n, idx in S["by_length"](sents).items():
        if n == 1:
            for i in idx:
                out[i] = [-1]
            continue
        for at in range(0, len(idx), 200):
            part = idx[at:at + 200]
            B = len(part)
            D_ = np.array([spans[i] for i in part])
            A = np.zeros((B, n, n)) if arc is None else np.array([arc(sents[i]) for i in part])
            if leaf is not None:
                for b, i in enumerate(part):
                    m = np.array([w in leaf for w in sents[i]])
                    if not m.all():
                        A[b][m, :] = -1e6
            best = np.full((B, n, n, n), NEG)           # [a,b,h]: best branch over a..b headed at h
            bk = np.zeros((B, n, n, n), dtype=np.int16)     # split point
            bd = np.zeros((B, n, n, n), dtype=np.int16)     # the dependent joined here
            for i in range(n):
                best[:, i, i, i] = 0.0
            for w in range(1, n):
                for a in range(n - w):
                    b = a + w
                    for k in range(a, b):
                        for hs, ds in ((range(a, k + 1), (k + 1, b)), (range(k + 1, b + 1), (a, k))):
                            h = np.arange(hs.start, hs.stop)
                            d = np.arange(ds[0], ds[1] + 1)
                            head = best[:, a, k, h] if hs.start == a else best[:, k + 1, b, h]
                            dep = best[:, ds[0], ds[1], d][:, None, :] + A[:, h[:, None], d[None, :]]
                            j = dep.argmax(2)
                            v = head + np.take_along_axis(dep, j[:, :, None], 2)[:, :, 0] + D_[:, ds[0], ds[1]][:, None]
                            cur = best[:, a, b, h]
                            better = v > cur
                            best[:, a, b, h] = np.where(better, v, cur)
                            bk[:, a, b, h] = np.where(better, k, bk[:, a, b, h])
                            bd[:, a, b, h] = np.where(better, d[j], bd[:, a, b, h])
            roots = best[:, 0, n - 1].argmax(1)
            for b_, i in enumerate(part):
                heads = [-1] * n
                stack = [(0, n - 1, int(roots[b_]))]
                while stack:
                    a, b, h = stack.pop()
                    if a == b:
                        continue
                    k, d = int(bk[b_, a, b, h]), int(bd[b_, a, b, h])
                    heads[d] = h
                    if h <= k:
                        stack += [(a, k, h), (k + 1, b, d)]
                    else:
                        stack += [(k + 1, b, h), (a, k, d)]
                out[i] = heads
    return out


def main(rawdir, testfile, synpath, outpath):
    t0 = time.time()
    D = S["Data"](rawdir, testfile)
    syn = json.load(open(synpath))
    assert [len(s) for s in D.test] == syn["words"]
    sp = Splice(D)
    N = normalised(sp, D.test)
    P = {name: p["trees"] for name, p in syn["proposals"].items()}
    ground = set(int(i) for i in D.vote_order[:100])
    T = S["pmi_table"](D)

    def assoc(s, lam):
        c = D.c(s)
        n = len(s)
        return np.array([[0.0 if h == d else T[c[min(h, d)], c[max(h, d)]] - lam * math.log(abs(h - d))
                          for d in range(n)] for h in range(n)])

    made = {}
    for v in ("bylength", "byedge"):
        made[f"del_{v}"] = best_trees(D.test, N[v])
        made[f"del_{v}_near"] = best_trees(D.test, N[v], arc=lambda s: assoc(s, 1.5))
        made[f"del_{v}_leaf"] = best_trees(D.test, N[v], arc=lambda s: assoc(s, 1.5), leaf=ground)
        print(f"  trees {v} at {time.time() - t0:.0f}s", file=sys.stderr, flush=True)
    res = {name: {"trees": t, "made_by_deletion": name in made,
                  **{v: tree_score(t, N[v]) for v in VARIANTS}} for name, t in {**P, **made}.items()}
    json.dump({"proposals": res, "words": syn["words"]}, open(outpath, "w"), separators=(",", ":"))
    print(f"  done at {time.time() - t0:.0f}s", file=sys.stderr)


if __name__ == "__main__":
    main(*sys.argv[1:5])
