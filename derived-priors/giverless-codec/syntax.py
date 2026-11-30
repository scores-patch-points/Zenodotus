"""How do the words combine? Many proposed dependency trees from raw text, each scored without annotation.

usage: python3 -I syntax.py <raw/lang dir> <syn test.txt> <out.json>
Uses giverless.py for word classes and the ground vote. Reads no annotation.
"""
import json, math, os, sys, time
from collections import Counter, defaultdict
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
G = {"__name__": "giverless", "__file__": here + "/giverless.py"}
exec(compile(open(here + "/giverless.py", encoding="utf-8").read(), "giverless.py", "exec"), G)

MAXLEN, TRAIN_PARSE, K = 15, 6000, 32
NEG = -1e18
wordlike = lambda f: any(G["unicodedata"].category(c)[0] in "LMN" for c in f)     # as in sextract.py


# ================================================================ projective parser (batched, one length at a time)
def parse(arc, stop=None, cont=None, root=None):
    """arc[S,h,d]: score of h taking d. stop/cont[S,h,side,adj] (side 0 left, 1 right; adj 1 = no child yet
    on that side). root[S,r]. Returns heads[S,n], -1 for the root. Split-head dynamic programme."""
    S, n, _ = arc.shape
    z = np.zeros((S, n, 2, 2))
    stop = z if stop is None else stop
    cont = z if cont is None else cont
    root = np.zeros((S, n)) if root is None else root
    C = np.full((2, S, n, n), NEG)          # complete: C[dir][s,t]; dir 1 head at s, dir 0 head at t
    I = np.full((2, S, n, n), NEG)          # open arc between s and t
    bc = np.zeros((2, S, n, n), dtype=np.int16)
    bi = np.zeros((2, S, n, n), dtype=np.int16)
    for s in range(n):
        C[0][:, s, s] = C[1][:, s, s] = 0.0
    rows = np.arange(S)
    for w in range(1, n):
        for s in range(n - w):
            t = s + w
            ks = np.arange(s, t)
            # h = s takes d = t: s's right half s..k, t's left half k+1..t (now finished, so t stops leftwards)
            v = C[1][:, s, ks] + C[0][:, ks + 1, t] + stop[:, t, 0, :][:, (ks + 1 == t).astype(int)] \
                + cont[:, s, 1, :][:, (ks == s).astype(int)]
            j = v.argmax(1)
            I[1][:, s, t] = v[rows, j] + arc[:, s, t]
            bi[1][:, s, t] = ks[j]
            # h = t takes d = s
            v = C[1][:, s, ks] + C[0][:, ks + 1, t] + stop[:, s, 1, :][:, (ks == s).astype(int)] \
                + cont[:, t, 0, :][:, (ks + 1 == t).astype(int)]
            j = v.argmax(1)
            I[0][:, s, t] = v[rows, j] + arc[:, t, s]
            bi[0][:, s, t] = ks[j]
            # complete right-headed-at-s: arc s->m, then m's right half m..t (m stops rightwards)
            ms = np.arange(s + 1, t + 1)
            v = I[1][:, s, ms] + C[1][:, ms, t] + stop[:, ms, 1, (ms == t).astype(int)]
            j = v.argmax(1)
            C[1][:, s, t] = v[rows, j]
            bc[1][:, s, t] = ms[j]
            ms = np.arange(s, t)
            v = C[0][:, s, ms] + I[0][:, ms, t] + stop[:, ms, 0, (ms == s).astype(int)]
            j = v.argmax(1)
            C[0][:, s, t] = v[rows, j]
            bc[0][:, s, t] = ms[j]
    r = np.arange(n)
    total = C[0][:, 0, r] + C[1][:, r, n - 1] + root + stop[:, r, 0, (r == 0).astype(int)] \
        + stop[:, r, 1, (r == n - 1).astype(int)]
    roots = total.argmax(1)
    heads = np.full((S, n), -1, dtype=int)
    for b in range(S):
        stack = [("C", 0, 0, int(roots[b])), ("C", 1, int(roots[b]), n - 1)]
        while stack:
            kind, d, s, t = stack.pop()
            if s == t:
                continue
            if kind == "C":
                m = int(bc[d][b, s, t])
                if d == 1:
                    stack += [("I", 1, s, m), ("C", 1, m, t)]
                else:
                    stack += [("C", 0, s, m), ("I", 0, m, t)]
            else:
                k = int(bi[d][b, s, t])
                if d == 1:
                    heads[b, t] = s
                else:
                    heads[b, s] = t
                stack += [("C", 1, s, k), ("C", 0, k + 1, t)]
    return heads


def by_length(sents):
    g = defaultdict(list)
    for i, s in enumerate(sents):
        g[len(s)].append(i)
    return g


def run(sents, scorer):
    """scorer(ids matrix [S,n], which) -> kwargs for parse. Returns a list of head lists."""
    out = [None] * len(sents)
    for n, idx in by_length(sents).items():
        if n == 1:
            for i in idx:
                out[i] = [-1]
            continue
        for a in range(0, len(idx), 400):
            part = idx[a:a + 400]
            heads = parse(**scorer(part, n))
            for i, h in zip(part, heads):
                out[i] = [int(x) for x in h]
    return out


# ================================================================ the text
class Data:
    def __init__(self, rawdir, testfile):
        load = lambda p: [l.split() for l in open(p, encoding="utf-8") if l.strip()]
        train = G["cap"](load(rawdir + "/train.txt"), G["TRAIN_TOKENS"])
        C = G["Corpus"](train)
        cls = G["exchange"](C, K, G["ITERS"])
        gp = G["ground_proposals"](C, train, cls, K)
        vote = np.mean([G["ranks"](v) for v in gp.values()], axis=0)
        self.C, self.cls = C, cls
        self.vote_order = np.argsort(-vote, kind="stable")

        def enc(sents):
            out = []
            for s in sents:
                w = [C.id.get(t, C.UNK) for t in s if wordlike(t)]
                if w:
                    out.append(w)
            return out

        self.train_all = enc(train)
        self.train = [s for s in self.train_all if 2 <= len(s) <= MAXLEN][:TRAIN_PARSE]
        self.test = enc(load(testfile))
        full = np.concatenate([cls, [K]])             # UNK is its own class
        self.full = full

    def c(self, sent):
        return [int(self.full[w]) for w in sent]


# ================================================================ proposals
def chain(sents):
    return [[i + 1 if i + 1 < len(s) else -1 for i in range(len(s))] for s in sents]


def pmi_table(D, window=6):
    T = K + 1
    N = np.zeros((T, T))
    for s in D.train_all:
        c = D.c(s)
        for i in range(len(c)):
            for j in range(i + 1, min(i + 1 + window, len(c))):
                N[c[i], c[j]] += 1
    N += 0.5
    P = N / N.sum()
    return np.log(P / (P.sum(1, keepdims=True) * P.sum(0, keepdims=True)))


def word_pmi(D, window=6):
    pair, left, right, total = Counter(), Counter(), Counter(), 0
    for s in D.train_all:
        for i in range(len(s)):
            for j in range(i + 1, min(i + 1 + window, len(s))):
                pair[s[i], s[j]] += 1
                left[s[i]] += 1
                right[s[j]] += 1
                total += 1
    return pair, left, right, total


def pmi_trees(D, sents, lam, T, words=None, allowed=None):
    """Undirected: either end may be head. allowed(sent) -> boolean mask of tokens that may take children."""
    def scorer(part, n):
        arc = np.zeros((len(part), n, n))
        for b, i in enumerate(part):
            s, c = sents[i], D.c(sents[i])
            for x in range(n):
                for y in range(x + 1, n):
                    v = T[c[x], c[y]]
                    if words is not None:
                        pair, l, r, tot = words
                        if s[x] != D.C.UNK and s[y] != D.C.UNK:
                            exp = l[s[x]] * r[s[y]] / tot
                            v = math.log((pair[s[x], s[y]] + 5 * math.exp(v)) / (exp + 5))
                    v -= lam * math.log(y - x)
                    arc[b, x, y] = arc[b, y, x] = v
            if allowed is not None:
                m = allowed(s)
                if any(m):
                    arc[b][~np.array(m), :] = -1e6
        return dict(arc=arc)
    return run(sents, scorer)


def sides(D, ground):
    """For each ground word: does it bind forwards or backwards? The side whose neighbouring content
    class it narrows down more."""
    after, before = defaultdict(Counter), defaultdict(Counter)
    for s in D.train_all:
        content = [i for i, w in enumerate(s) if w not in ground]
        for i, w in enumerate(s):
            if w in ground:
                nxt = next((j for j in content if j > i), None)
                prv = next((j for j in reversed(content) if j < i), None)
                if nxt is not None:
                    after[w][int(D.full[s[nxt]])] += 1
                if prv is not None:
                    before[w][int(D.full[s[prv]])] += 1
    all_c = Counter()
    for s in D.train_all:
        all_c.update(int(D.full[w]) for w in s if w not in ground)
    tot = sum(all_c.values())

    def narrow(c):
        n = sum(c.values())
        if not n:
            return -1e9
        return sum(v / n * math.log(((v + 2 * all_c[k] / tot) / (n + 2)) / (all_c[k] / tot)) for k, v in c.items() if all_c[k])

    return {w: 1 if narrow(after[w]) >= narrow(before[w]) else 0 for w in ground}


def ground_trees(D, sents, ground, side, content_heads=None):
    """Ground words hang on the nearest content word on their side; content words chain to each other
    (or take the tree given by content_heads)."""
    out = []
    ctrees = None
    contents = [[i for i, w in enumerate(s) if w not in ground] for s in sents]
    if content_heads is not None:
        ctrees = content_heads([[s[i] for i in c] or [s[0]] for s, c in zip(sents, contents)])
    for n_, (s, c) in enumerate(zip(sents, contents)):
        if not c:
            out.append(chain([s])[0])
            continue
        h = [None] * len(s)
        for k, i in enumerate(c):
            if ctrees is None:
                h[i] = c[k + 1] if k + 1 < len(c) else -1
            else:
                p = ctrees[n_][k]
                h[i] = c[p] if p >= 0 else -1
        for i, w in enumerate(s):
            if w in ground:
                nxt = next((j for j in c if j > i), None)
                prv = next((j for j in reversed(c) if j < i), None)
                first, second = (nxt, prv) if side[w] else (prv, nxt)
                h[i] = first if first is not None else second
        out.append(h)
    return out


# ---------------------------------------------------------------- head-outward model with valence
class Model:
    def __init__(self, T):
        self.T = T
        self.att = np.zeros((T, 2, T))
        self.stop = np.zeros((T, 2, 2))
        self.cont = np.zeros((T, 2, 2))
        self.root = np.zeros(T)

    def count(self, c, heads, weight=1.0):
        kids = defaultdict(lambda: [[], []])
        for d, h in enumerate(heads):
            if h < 0:
                self.root[c[d]] += weight
            else:
                kids[h][int(d > h)].append(d)
        for h in range(len(c)):
            for side in (0, 1):
                k = len(kids[h][side])
                self.stop[c[h], side, int(k == 0)] += weight
                if k:
                    self.cont[c[h], side, 1] += weight
                    self.cont[c[h], side, 0] += weight * (k - 1)
                for d in kids[h][side]:
                    self.att[c[h], side, c[d]] += weight

    def logs(self, a=0.1):
        att = np.log((self.att + a) / (self.att + a).sum(2, keepdims=True))
        tot = self.stop + self.cont + 2 * a
        return att, np.log((self.stop + a) / tot), np.log((self.cont + a) / tot), \
            np.log((self.root + a) / (self.root + a).sum())

    def scorer(self, D, sents, logs, leaf=None):
        att, st, co, rt = logs

        def f(part, n):
            c = np.array([D.c(sents[i]) for i in part])
            x = np.arange(n)
            side = (x[None, :] > x[:, None]).astype(int)
            arc = att[c[:, :, None], side[None, :, :], c[:, None, :]]
            root = rt[c].copy()
            if leaf is not None:
                for b, i in enumerate(part):
                    m = np.array([w in leaf for w in sents[i]])
                    if not m.all():
                        arc[b][m, :] = -1e6
                        root[b][m] = -1e6
            return dict(arc=arc, stop=st[c], cont=co[c], root=root)
        return f

    def bits(self, D, sents, trees):
        """Bits per word to write down both the tree and the classes."""
        att, st, co, rt = self.logs()
        total, n = 0.0, 0
        for s, heads in zip(sents, trees):
            c = D.c(s)
            kids = defaultdict(lambda: [0, 0])
            for d, h in enumerate(heads):
                if h < 0:
                    total += rt[c[d]]
                else:
                    side = int(d > h)
                    total += att[c[h], side, c[d]]
                    kids[h][side] += 1
            for h in range(len(c)):
                for side in (0, 1):
                    k = kids[h][side]
                    if k:
                        total += co[c[h], side, 1] + (k - 1) * co[c[h], side, 0] + st[c[h], side, 0]
                    else:
                        total += st[c[h], side, 1]
            n += len(c)
        return float(-total / n / math.log(2))


def valence_model(D, iters=12, leaf=None):
    """Hard expectation-maximisation, started from the generic guess that near words attach."""
    m = Model(K + 1)
    for s in D.train:
        c, n = D.c(s), len(s)
        m.root[c] += 1 / n
        kids = np.zeros((n, 2))
        for d in range(n):
            w = np.array([0.0 if h == d else 1.0 / abs(h - d) for h in range(n)])
            if leaf is not None and s[d] is not None:
                mask = np.array([x not in leaf for x in s])
                if (w * mask).sum() > 0:
                    w *= mask
            w *= (n - 1) / n / w.sum()
            for h in range(n):
                if w[h]:
                    m.att[c[h], int(d > h), c[d]] += w[h]
                    kids[h, int(d > h)] += w[h]
        for h in range(n):
            for side in (0, 1):
                has = min(kids[h, side], 1.0)
                m.stop[c[h], side, 1] += 1 - has
                m.stop[c[h], side, 0] += has
                m.cont[c[h], side, 1] += has
                m.cont[c[h], side, 0] += max(kids[h, side] - has, 0)
    for _ in range(iters):
        trees = run(D.train, m.scorer(D, D.train, m.logs(), leaf))
        m = Model(K + 1)
        for s, t in zip(D.train, trees):
            m.count(D.c(s), t)
    return m


# ================================================================ all proposals, and their scores
def edges(h):
    return {frozenset((d, x)) for d, x in enumerate(h) if x >= 0}


def main(rawdir, testfile, outpath):
    t0 = time.time()
    D = Data(rawdir, testfile)
    note = lambda m: print(f"  {m} at {time.time() - t0:.0f}s", file=sys.stderr, flush=True)
    note("classes and ground")
    both = D.train[:3000], D.test            # every proposal parses learning text and test text
    P = {}

    def add(name, fn):
        P[name] = (fn(both[0]), fn(both[1]))

    add("chain", chain)
    add("chain_back", lambda ss: [[i - 1 for i in range(len(s))] for s in ss])
    T = pmi_table(D)
    W = word_pmi(D)
    for lam in (0.5, 1.5, 3.0):
        add(f"pmi{lam}", lambda ss, lam=lam: pmi_trees(D, ss, lam, T))
        add(f"wordpmi{lam}", lambda ss, lam=lam: pmi_trees(D, ss, lam, T, W))
    note("association trees")
    for m_ in (25, 50, 100, 200):
        ground = set(int(i) for i in D.vote_order[:m_])
        side = sides(D, ground)
        add(f"ground{m_}", lambda ss: ground_trees(D, ss, ground, side))
        add(f"ground{m_}_fwd", lambda ss: ground_trees(D, ss, ground, {w: 1 for w in ground}))
        add(f"ground{m_}_back", lambda ss: ground_trees(D, ss, ground, {w: 0 for w in ground}))
        add(f"ground{m_}_pmi", lambda ss: ground_trees(D, ss, ground, side, lambda cs: pmi_trees(D, cs, 1.5, T)))
        add(f"pmi1.5_leaf{m_}", lambda ss: pmi_trees(D, ss, 1.5, T, allowed=lambda s: [w not in ground for w in s]))
    # controls for the ground tree: same shape, ground chosen by frequency alone, or at random
    freq_set = set(range(100))
    rand_set = set(int(i) for i in np.random.default_rng(7).choice(D.C.V, 100, replace=False))
    for name, ground in (("control_freq100", freq_set), ("control_random100", rand_set)):
        side = sides(D, ground)
        add(name, lambda ss: ground_trees(D, ss, ground, side))
    note("ground trees")
    for name, leaf in (("valence", None), ("valence_leaf50", set(int(i) for i in D.vote_order[:50])),
                       ("valence_leaf100", set(int(i) for i in D.vote_order[:100]))):
        mod = valence_model(D, leaf=leaf)
        add(name, lambda ss: run(ss, mod.scorer(D, ss, mod.logs(), leaf)))
        note(name)
    # a vote of the trees: the tree whose edges the most proposals share
    base = [m_ for m_ in P if not m_.startswith("control_")]          # controls do not vote

    def vote(which):
        sents = both[which]

        def scorer(part, n):
            arc = np.zeros((len(part), n, n))
            for b, i in enumerate(part):
                for m_ in base:
                    for d, h in enumerate(P[m_][which][i]):
                        if h >= 0:
                            arc[b, h, d] += 1
                            arc[b, d, h] += 1
            return dict(arc=arc)
        return run(sents, scorer)

    P["vote"] = (vote(0), vote(1))
    note("vote")
    res = {}
    E = {m_: [edges(h) for h in P[m_][1]] for m_ in P}
    for name, (tr, te) in P.items():
        m = Model(K + 1)
        for s, t in zip(both[0], tr):
            m.count(D.c(s), t)
        agree = np.mean([sum(len(a & b) for a, b in zip(E[name], E[o])) / max(sum(map(len, E[o])), 1)
                         for o in base if o != name])
        res[name] = {"trees": te, "bits": m.bits(D, D.test, te), "agree": float(agree)}
    json.dump({"proposals": res, "words": [len(s) for s in D.test]}, open(outpath, "w"), separators=(",", ":"))
    note("done")


if __name__ == "__main__":
    main(*sys.argv[1:4])
