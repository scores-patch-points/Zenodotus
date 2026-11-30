"""Induce a codec from raw tokens alone. No gloss, no parallel text, no treebank labels, no language name.

usage: python3 -I induce.py <raw/lang dir> <codec.json> [--k 32]

Reads only train.txt and held.txt. The licence is internal: bits per held-out token.
"""
import json, math, sys, time
from collections import Counter, defaultdict
import numpy as np

raw, outpath = sys.argv[1], sys.argv[2]
K = int(sys.argv[sys.argv.index("--k") + 1]) if "--k" in sys.argv else 32
SEED = 7


def load(p):
    return [l.split() for l in open(p, encoding="utf-8") if l.strip()]


def cap(sents, tokens):
    out, n = [], 0
    for s in sents:
        if n >= tokens:
            break
        out.append(s)
        n += len(s)
    return out


TRAIN_TOKENS, HELD_TOKENS, ITERS, CUT_SENTS = 100_000, 25_000, 10, 4000
train = cap(load(raw + "/train.txt"), TRAIN_TOKENS)
held = cap(load(raw + "/held.txt"), HELD_TOKENS)


def note(stage):
    print(f"{stage} at {time.time() - t0:.0f}s", file=sys.stderr, flush=True)


# ---------------------------------------------------------------- vocabulary and counts
class Corpus:
    def __init__(self, sents):
        c = Counter(w for s in sents for w in s)
        self.words = [w for w, n in c.most_common() if n >= 2]
        self.id = {w: i for i, w in enumerate(self.words)}
        self.V = len(self.words)
        self.UNK, self.BOS = self.V, self.V + 1
        stream = [self.BOS]
        for s in sents:
            stream.extend(self.id.get(w, self.UNK) for w in s)
            stream.append(self.BOS)
        self.stream = np.array(stream)
        self.count = np.bincount(self.stream[:-1], minlength=self.V + 2).astype(float)
        a, b = self.stream[:-1], self.stream[1:]
        key = a * (self.V + 2) + b
        u, n = np.unique(key, return_counts=True)
        self.ba, self.bb, self.bn = u // (self.V + 2), u % (self.V + 2), n.astype(float)
        self.right = self._adj(self.ba, self.bb)
        self.left = self._adj(self.bb, self.ba)

    def _adj(self, key, other):
        order = np.argsort(key, kind="stable")
        start = np.searchsorted(key[order], np.arange(self.V + 3))
        return [(other[order][start[i]:start[i + 1]], self.bn[order][start[i]:start[i + 1]])
                for i in range(self.V + 2)]


C = Corpus(train)
V = C.V


def flog(x):
    return x * np.log(np.maximum(x, 1.0))


# ---------------------------------------------------------------- 1. classes by exchange
def exchange(C, K, iters, snapshots):
    T = K + 2                                   # word classes, UNK, boundary
    cls = np.empty(C.V + 2, dtype=int)
    cls[:C.V] = np.minimum(np.arange(C.V), K - 1)
    cls[C.UNK], cls[C.BOS] = K, K + 1
    N = np.zeros((T, T))
    np.add.at(N, (cls[C.ba], cls[C.bb]), C.bn)
    n = np.bincount(cls, weights=C.count, minlength=T)
    out, idx = {}, np.arange(K)
    for it in range(1, iters + 1):
        moved = 0
        for w in range(C.V):
            a = cls[w]
            ro, rn = C.right[w]
            lo, ln = C.left[w]
            keep = ro != w
            s = rn[~keep].sum()
            r = np.bincount(cls[ro[keep]], weights=rn[keep], minlength=T)
            keep = lo != w
            l = np.bincount(cls[lo[keep]], weights=ln[keep], minlength=T)
            cw = C.count[w]
            N[a, :] -= r; N[:, a] -= l; N[a, a] -= s; n[a] -= cw
            J, I = np.nonzero(r)[0], np.nonzero(l)[0]
            A = N[:K][:, J]
            B = N[I][:, :K]
            d = (flog(A + r[J]) - flog(A)).sum(1) + (flog(B + l[I][:, None]) - flog(B)).sum(0)
            diag = N[idx, idx]
            d -= flog(diag + r[:K]) - flog(diag)
            d -= flog(diag + l[:K]) - flog(diag)
            d += flog(diag + r[:K] + l[:K] + s) - flog(diag)
            d -= 2 * (flog(n[:K] + cw) - flog(n[:K]))
            b = int(np.argmax(d))
            if d[b] <= d[a] + 1e-9:
                b = a
            moved += b != a
            N[b, :] += r; N[:, b] += l; N[b, b] += s; n[b] += cw
            cls[w] = b
        if it in snapshots:
            out[it] = cls[:C.V].copy()
        if moved == 0:
            break
    for it in snapshots:
        out.setdefault(it, cls[:C.V].copy())
    return out


# ---------------------------------------------------------------- 2. other proposers
def kmeans(X, K, rng, iters=40):
    cent = X[rng.choice(len(X), K, replace=False)].copy()
    for _ in range(iters):
        lab = np.argmax(2 * X @ cent.T - (cent ** 2).sum(1), axis=1)
        for k in range(K):
            m = lab == k
            cent[k] = X[m].mean(0) if m.any() else X[rng.integers(len(X))]
    return lab


def context_vectors(C, rng, top=500, dim=50):
    M = np.zeros((C.V, 2 * top), dtype=np.float32)
    for off, a, b in ((0, C.ba, C.bb), (top, C.bb, C.ba)):
        m = (a < C.V) & ((b < top) | (b == C.BOS))
        col = np.where(b[m] == C.BOS, top - 1, b[m])
        np.add.at(M, (a[m], off + col), C.bn[m])
    tot = M.sum()
    pr, pc = M.sum(1, keepdims=True) / tot, (M.sum(0, keepdims=True) ** 0.75)
    pc /= pc.sum()
    P = np.maximum(np.log((M / tot + 1e-12) / (pr * pc + 1e-12)), 0).astype(np.float32)
    Q, _ = np.linalg.qr(P @ rng.standard_normal((2 * top, dim + 10)).astype(np.float32))
    for _ in range(2):
        Q, _ = np.linalg.qr(P @ (P.T @ Q))
    U, S, _ = np.linalg.svd(Q.T @ P, full_matrices=False)
    X = (Q @ U[:, :dim]) * np.sqrt(S[:dim])
    return X / (np.linalg.norm(X, axis=1, keepdims=True) + 1e-9)


def suffix_onehot(C, n=300):
    suf = Counter(w[-3:] for w in C.words)
    sid = {s: i for i, (s, _) in enumerate(suf.most_common(n))}
    X = np.zeros((C.V, n), dtype=np.float32)
    for i, w in enumerate(C.words):
        if w[-3:] in sid:
            X[i, sid[w[-3:]]] = 1
    return X


def suffix_classes(C, K):
    mass = Counter()
    for i, w in enumerate(C.words):
        mass[w[-2:]] += C.count[i]
    sid = {s: i for i, (s, _) in enumerate(mass.most_common(K - 1))}
    return np.array([sid.get(w[-2:], K - 1) for w in C.words])


def freq_classes(C, K):
    cum = np.cumsum(C.count[:C.V]) - C.count[:C.V]
    # equal token mass per bucket; heavy words take a bucket each
    cls, k, filled, total = np.zeros(C.V, dtype=int), 0, 0.0, C.count[:C.V].sum()
    for i in range(C.V):
        cls[i] = k
        filled += C.count[i]
        if filled >= (total - cum[i] - C.count[i] + filled) / max(K - k, 1) and k < K - 1:
            k, filled = k + 1, 0.0
    return cls


# ---------------------------------------------------------------- licence: held-out bits per token
def bits(C, cls, K, sents, a=0.1):
    T = K + 2
    full = np.concatenate([cls, [K, K + 1]])
    N = np.zeros((T, T))
    np.add.at(N, (full[C.ba], full[C.bb]), C.bn)
    n = np.bincount(full, weights=C.count, minlength=T)
    size = np.bincount(full, minlength=T)
    trans = np.log2((N + a) / (N.sum(1, keepdims=True) + a * T))
    emit = np.log2((C.count + a) / (n[full] + a * size[full]))
    emit[C.BOS] = 0.0
    stream = [C.BOS]
    for s in sents:
        stream.extend(C.id.get(w, C.UNK) for w in s)
        stream.append(C.BOS)
    st = np.array(stream)
    lp = trans[full[st[:-1]], full[st[1:]]] + emit[st[1:]]
    return float(-lp.sum() / (len(st) - 1))


# ---------------------------------------------------------------- 3. paradigms (which forms are one word)
def prefix_groups(C, n):
    g = {}
    return [g.setdefault(w[:n], len(g)) for w in C.words]


def mdl_stems(C, rounds=8):
    """Two-morph description length over word types: each type is stem+suffix, choose cheapest."""
    V_, chars = C.V, len({ch for w in C.words for ch in w})
    cbits = math.log2(max(chars, 2))
    split = [len(w) for w in C.words]
    stems, sufs = Counter(w for w in C.words), Counter({"": C.V})
    rng = np.random.default_rng(SEED)
    for _ in range(rounds):
        for i in rng.permutation(V_):
            w = C.words[i]
            for tab, m in ((stems, w[:split[i]]), (sufs, w[split[i]:])):
                tab[m] -= 1
                if not tab[m]:
                    del tab[m]
            best, bj = 1e18, len(w)
            ns, nf = sum(stems.values()) if False else V_ - 1, V_ - 1
            for j in range(min(2, len(w)), len(w) + 1):
                cost = 0.0
                for tab, m, tot in ((stems, w[:j], ns), (sufs, w[j:], nf)):
                    k = tab.get(m, 0)
                    cost += -math.log2(k / (tot + 1)) if k else math.log2(tot + 1) + cbits * (len(m) + 1)
                if cost < best:
                    best, bj = cost, j
            split[i] = bj
            stems[w[:bj]] += 1
            sufs[w[bj:]] += 1
    g = {}
    return [g.setdefault(w[:split[i]], len(g)) for i, w in enumerate(C.words)]


def rule_paradigms(C, X, minstem=3, maxsuf=6, minprod=5, sim=0.3):
    """Link two forms when they differ by an ending swap that recurs on many stems (sim=-1: no context check)."""
    bystem = defaultdict(list)
    for i, w in enumerate(C.words):
        for j in range(max(minstem, len(w) - maxsuf), len(w) + 1):
            bystem[w[:j]].append((i, w[j:]))
    prod = Counter()
    for stem, ms in bystem.items():
        if 1 < len(ms) <= 60:
            sufs = sorted({s for _, s in ms})
            for x in range(len(sufs)):
                for y in range(x + 1, len(sufs)):
                    prod[(sufs[x], sufs[y])] += 1
    links = []
    for stem, ms in bystem.items():
        if 1 < len(ms) <= 60:
            for x in range(len(ms)):
                for y in range(x + 1, len(ms)):
                    (i, s), (j, t) = ms[x], ms[y]
                    if s == t or (s and t and s[0] == t[0]):
                        continue
                    p = prod[(s, t) if s < t else (t, s)]
                    if p >= minprod:
                        c = float(X[i] @ X[j])
                        if c >= sim:
                            links.append((c * math.log(p) * len(stem), i, j))
    # strongest links first; refuse merges that would make a giant blob
    par, size = list(range(C.V)), [1] * C.V

    def find(a):
        while par[a] != a:
            par[a] = par[par[a]]
            a = par[a]
        return a

    for _, i, j in sorted(links, reverse=True):
        a, b = find(i), find(j)
        if a != b and size[a] + size[b] <= 40:
            par[b] = a
            size[a] += size[b]
    return [find(i) for i in range(C.V)]


# ---------------------------------------------------------------- 4. ground versus figure
def ground_scores(C, sents):
    cnt = C.count[:C.V]
    logf = np.log(cnt)
    length = np.array([len(w) for w in C.words], dtype=float)
    # dispersion: in how many of the chunks does the word turn up, against a Poisson expectation
    chunks = [set()]
    size = 0
    for s in sents:
        chunks[-1].update(C.id[w] for w in s if w in C.id)
        size += len(s)
        if size >= 2000:
            chunks.append(set())
            size = 0
    df = np.zeros(C.V)
    for ch in chunks:
        df[list(ch)] += 1
    expect = len(chunks) * (1 - np.exp(-cnt / len(chunks)))
    disp = df / expect
    # neighbour freedom: distinct neighbours for its count (a frame word meets many things)
    div = np.array([len(C.left[i][0]) + len(C.right[i][0]) for i in range(C.V)]) / (2 * cnt)
    # perturbation: delete the word; how much better or worse do its neighbours predict each other
    big = {(int(a), int(b)): n for a, b, n in zip(C.ba, C.bb, C.bn)}
    total = len(C.stream)
    uni = C.count / C.count.sum()
    pert = np.zeros(C.V)
    st = C.stream
    for t in range(1, len(st) - 1):
        w = st[t]
        if w < C.V:
            a, b = int(st[t - 1]), int(st[t + 1])

            def p(x, y):
                return (big.get((x, y), 0) + 0.5 * uni[y]) / (C.count[x] + 0.5)

            # subtract this occurrence so a token never vouches for itself
            pa = (big.get((a, int(w)), 1) - 1 + 0.5 * uni[w]) / (C.count[a] - 1 + 0.5)
            pb = (big.get((int(w), b), 1) - 1 + 0.5 * uni[b]) / (C.count[w] - 1 + 0.5)
            pert[w] += math.log(p(a, b)) - math.log(pa * pb / uni[b])
    pert /= cnt

    def z(v):
        return (v - v.mean()) / (v.std() + 1e-9)

    return {"freq": logf, "short": -length, "disp": z(logf) + z(disp), "diverse": z(logf) + z(div),
            "perturb": pert, "freq_short": z(logf) - z(length),
            "freq_short_disp": z(logf) - z(length) + z(disp)}


# ---------------------------------------------------------------- 0. word boundaries from an unspaced stream
def boundaries(sents, n=3):
    lines = ["".join(s) for s in sents]

    def table(ls):
        t = [defaultdict(Counter) for _ in range(n + 1)]
        for s in ls:
            s = "^" * n + s + "$"
            for i in range(n, len(s)):
                for k in range(1, n + 1):
                    t[k][s[i - k:i]][s[i]] += 1
        return t

    def entropy(t):
        out = [dict() for _ in range(n + 1)]
        for k in range(1, n + 1):
            for ctx, c in t[k].items():
                tot = sum(c.values())
                out[k][ctx] = -sum(v / tot * math.log2(v / tot) for v in c.values())
        mean = [0.0] + [sum(out[k].values()) / len(out[k]) for k in range(1, n + 1)]
        return out, mean

    F, fm = entropy(table(lines))
    B, bm = entropy(table([l[::-1] for l in lines]))
    result = []
    for s in sents:
        line = "".join(s)
        L = len(line)
        f, b = "^" * n + line, "^" * n + line[::-1]
        score = []
        for i in range(1, L):
            v = 0.0
            for k in range(1, n + 1):
                v += F[k].get(f[n + i - k:n + i], fm[k]) - fm[k]
                j = L - i
                v += B[k].get(b[n + j - k:n + j], bm[k]) - bm[k]
            score.append(v)
        cut = [i + 1 for i, v in enumerate(score)
               if v > 0 and (i == 0 or v >= score[i - 1]) and (i == len(score) - 1 or v >= score[i + 1])]
        result.append(cut)
    return result


# ---------------------------------------------------------------- run
t0 = time.time()
rng = np.random.default_rng(SEED)
methods = {}
ex = exchange(C, K, ITERS, (1, 3, ITERS))
note("exchange")
methods["exchange1"], methods["exchange3"], methods["exchange"] = ex[1], ex[3], ex[ITERS]
X = context_vectors(C, rng)
methods["svd"] = kmeans(X, K, np.random.default_rng(SEED))
Xs = np.hstack([X, 0.5 * suffix_onehot(C)])
methods["svd_suffix"] = kmeans(Xs, K, np.random.default_rng(SEED))
methods["suffix2"] = suffix_classes(C, K)
methods["freq"] = freq_classes(C, K)
methods["random"] = np.random.default_rng(SEED).permutation(methods["exchange"])
licence = {m: bits(C, c, K, held) for m, c in methods.items()}

# shuffle control: same words, order inside each sentence destroyed, then induce again
srng = np.random.default_rng(SEED + 1)
shuffled = [list(srng.permutation(s)) for s in train]
SC = Corpus(shuffled)
assert SC.V == C.V
sc = exchange(SC, K, ITERS, (ITERS,))[ITERS]
note("shuffle control")
remap = np.array([sc[SC.id[w]] for w in C.words])
methods["exchange_shuffled"] = remap
licence["exchange_shuffled"] = bits(C, remap, K, held)     # read on the real corpus counts

paradigms = {f"prefix{n}": prefix_groups(C, n) for n in (3, 4, 5, 6, 7, 8)}
paradigms["identity"] = list(range(V))
paradigms["mdl"] = mdl_stems(C)
paradigms["rules"] = rule_paradigms(C, X, minstem=3, maxsuf=6, minprod=50, sim=-1.0)   # fixed on English

note("paradigms")
ground = {k: [round(float(x), 5) for x in v] for k, v in ground_scores(C, train).items()}
note("ground")
cuts = boundaries(train[:CUT_SENTS])

json.dump({"K": K, "words": C.words, "count": [int(x) for x in C.count[:V]],
           "classes": {m: [int(x) for x in c] for m, c in methods.items()},
           "bits": licence, "paradigms": {k: [int(x) for x in v] for k, v in paradigms.items()},
           "ground": ground, "cuts": cuts, "seconds": round(time.time() - t0, 1)},
          open(outpath, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(outpath, "V", V, "seconds", round(time.time() - t0, 1), {m: round(b, 3) for m, b in licence.items()})
