"""Many proposals for word-form grouping and for ground; each scored by the text itself. Reads no annotation.

usage: python3 -I licence.py <raw/lang dir> <codec.json from induce.py> <out.json>
"""
import json, math, os, sys, time
from collections import Counter, defaultdict, deque
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
rawdir, codecpath, out = sys.argv[1], sys.argv[2], sys.argv[3]
sys.argv = ["induce.py", rawdir, os.devnull]
exec(open(here + "/induce.py", encoding="utf-8").read().split("# ---------------------------------------------------------------- run")[0])
t0 = time.time()
codec = json.load(open(codecpath, encoding="utf-8"))
assert codec["words"] == C.words

# licence text: everything the inducer did not learn from
rest = load(rawdir + "/train.txt")[len(train):]
text = cap(rest, 100_000) + cap(load(rawdir + "/held.txt"), 60_000)
V = C.V
cnt = C.count[:V]


# ================================================================ word forms
class Mirror:
    def __init__(self, C):
        self.__dict__.update(C.__dict__)
        self.words = [w[::-1] for w in C.words]


def candidates():
    M = Mirror(C)
    out = {"identity": list(range(V))}
    for n in (3, 4, 5, 6, 7, 8):
        out[f"prefix{n}"] = prefix_groups(C, n)
        out[f"suffix{n}"] = prefix_groups(M, n)
    out["mdl"] = mdl_stems(C)
    out["mdl~"] = mdl_stems(M)
    X = context_vectors(C, np.random.default_rng(SEED))     # only orders the links, as in induce.py
    for prod in (5, 10, 20, 50, 100):
        for stem in (2, 3, 4):
            out[f"rules{prod}s{stem}"] = rule_paradigms(C, X, stem, 6, prod, -1.0)
        out[f"rules{prod}s3~"] = rule_paradigms(M, X, 3, 6, prod, -1.0)
    return out


def stream_ids():
    return [C.id.get(w, -1) for s in text for w in s]


def locality_features(ids, g, W=50):
    """For each known token: unigram share, share of the window that is this word, and the pull of
    OTHER forms of its group seen in the window."""
    size = np.bincount(g, weights=cnt, minlength=max(g) + 1)
    inv = [1.0 / (size[g[i]] - cnt[i]) if size[g[i]] - cnt[i] > 0 else 0.0 for i in range(V)]
    total = cnt.sum()
    word, group, win = defaultdict(int), defaultdict(float), deque()
    U, R, G = [], [], []
    for w in ids:
        if w >= 0:
            k = g[w]
            U.append((cnt[w] + 0.1) / (total + 0.1 * V))
            R.append(word[w] / W)
            G.append(cnt[w] * max(group[k] - word[w] * inv[w], 0.0) / W)
        win.append(w)
        if w >= 0:
            word[w] += 1
            group[g[w]] += inv[w]
        if len(win) > W:
            v = win.popleft()
            if v >= 0:
                word[v] -= 1
                group[g[v]] -= inv[v]
    return np.array([U, R, G])


def mix_bits(F):
    """Fit mixture weights on the first half, charge bits on the second."""
    half = F.shape[1] // 2
    A, B = F[:, :half], F[:, half:]
    lam = np.array([0.8, 0.1, 0.1])
    for _ in range(40):
        p = lam[:, None] * A
        lam = (p / p.sum(0)).mean(1)
    return float(-np.log2(lam @ B + 1e-300).mean())


def locality_gain(g, ids, shuffled):
    """Bits saved because other forms of the word turn up NEARBY, beyond what the same window drawn
    from anywhere would save."""
    return mix_bits(locality_features(shuffled, g)) - mix_bits(locality_features(ids, g))


def newword_bits(g, words, newtypes, mirrored):
    """Bits per character to spell unseen words from the grouping's stems and endings."""
    ws = [w[::-1] for w in words] if mirrored else words
    members = defaultdict(list)
    for i, k in enumerate(g):
        members[k].append(ws[i])
    stems, ends = Counter(), Counter()
    for m in members.values():
        stem = os.path.commonprefix(m) if len(m) > 1 else m[0]
        if not stem:
            for w in m:
                stems[w] += 1
                ends[""] += 1
            continue
        stems[stem] += 1
        for w in m:
            ends[w[len(stem):]] += 1
    chars = Counter(ch for w in words for ch in w + "#")
    ct = sum(chars.values())
    cp = {ch: n / (ct + 1) for ch, n in chars.items()}

    def spell(s):
        p = 1.0
        for ch in s + "#":
            p *= cp.get(ch, 1 / (ct + 1))
        return p

    def table(tab):
        T, K = sum(tab.values()), len(tab)
        return lambda s: (tab.get(s, 0) + (K * spell(s))) / (T + K)

    ps, pe = table(stems), table(ends)
    bits_, n = 0.0, 0
    for w in newtypes:
        w = w[::-1] if mirrored else w
        p = sum(ps(w[:j]) * pe(w[j:]) for j in range(1, len(w) + 1))
        bits_ -= math.log2(p + 1e-300)
        n += len(w) + 1
    return bits_ / n


def topic_vectors(sents, dim=50, buckets=2000):
    """Which words share a stretch of about 100 tokens (not which words they sit beside)."""
    rng = np.random.default_rng(SEED)
    M = np.zeros((V, buckets), dtype=np.float32)
    n = seen_ = 0
    for s in sents:
        for w in s:
            i = C.id.get(w)
            if i is not None:
                M[i, n % buckets] += 1
        seen_ += len(s)
        if seen_ >= 100:
            n, seen_ = n + 1, 0
    M = np.log1p(M)
    M *= np.log(buckets / (1 + (M > 0).sum(0, keepdims=True))).astype(np.float32)
    Q, _ = np.linalg.qr(M @ rng.standard_normal((buckets, dim + 10)).astype(np.float32))
    for _ in range(2):
        Q, _ = np.linalg.qr(M @ (M.T @ Q))
    U_, S_, _ = np.linalg.svd(Q.T @ M, full_matrices=False)
    return (Q @ U_[:, :dim]) * np.sqrt(S_[:dim])


def banded(X, width=200):
    """Unit vectors with the mean of each frequency band taken out, so that two random words of any
    frequency agree by nothing on average."""
    X = X / (np.linalg.norm(X, axis=1, keepdims=True) + 1e-9)
    for a in range(0, V, width):
        X[a:a + width] -= X[a:a + width].mean(0)
    return X / (np.linalg.norm(X, axis=1, keepdims=True) + 1e-9)


def coherence(g, X, rng):
    """How far above chance (in standard errors) the words of a group agree with their group mates."""
    members = defaultdict(list)
    for i, k in enumerate(g):
        members[k].append(i)
    vals = []
    for m in members.values():
        if len(m) > 1:
            S_ = X[m] @ X[m].T
            vals.extend((S_.sum(1) - np.diag(S_)) / (len(m) - 1))
    if not vals:
        return 0.0, 0.0
    pairs_ = rng.integers(V, size=(20000, 2))
    null = (X[pairs_[:, 0]] * X[pairs_[:, 1]]).sum(1)
    mean = float(np.mean(vals))
    return float((mean - null.mean()) / null.std() * math.sqrt(len(vals))), mean


def forms():
    cands = candidates()
    vb = banded(context_vectors(C, np.random.default_rng(SEED)))
    vt = banded(topic_vectors(train + text))
    # control: the same vectors handed to the wrong words (swapped only among words of like frequency)
    nrng = np.random.default_rng(SEED + 2)
    perm = np.concatenate([a + nrng.permutation(min(200, V - a)) for a in range(0, V, 200)])
    vbn, vtn = vb[perm], vt[perm]
    res = {}
    for name, g in cands.items():
        g = [int(x) for x in np.unique(g, return_inverse=True)[1]]
        rng_ = np.random.default_rng(SEED)
        res[name] = {"groups": g,
                     "coh_beside": coherence(g, vb, rng_)[0],       # same draws, same order, as in development
                     "coh_topic": coherence(g, vt, rng_)[0],
                     "null_beside": coherence(g, vbn, np.random.default_rng(SEED))[0],
                     "null_topic": coherence(g, vtn, np.random.default_rng(SEED))[0]}
    return res


# ================================================================ ground
def z(v):
    return (v - v.mean()) / (v.std() + 1e-9)


def class_openness(cls, K):
    """Singletons are placed in the class their one pair of neighbours fits best; a class that keeps
    taking in once-only words is open."""
    full = np.concatenate([cls, [K, K + 1]])
    N = np.zeros((K + 2, K + 2))
    np.add.at(N, (full[C.ba], full[C.bb]), C.bn)
    out_ = np.log((N + 0.1) / (N.sum(1, keepdims=True) + 0.1 * (K + 2)))
    once = Counter()
    seen = Counter(w for s in train for w in s)
    for s in train:
        for t, w in enumerate(s):
            if seen[w] == 1:
                a = full[C.id.get(s[t - 1], C.UNK)] if t else K + 1
                b = full[C.id.get(s[t + 1], C.UNK)] if t + 1 < len(s) else K + 1
                once[int(np.argmax(out_[a, :K] + out_[:K, b]))] += 1
    tokens = np.bincount(cls, weights=cnt, minlength=K)
    return np.array([once[k] / (tokens[k] + once[k] + 1e-9) for k in range(K)])


def frame_gain(score, cls, K, m, ids_by_sent):
    """Take the m top-scored words as the frame. How much of a non-frame word's class is told by the
    nearest frame word on each side (fraction of its uncertainty removed, on licence text)?"""
    frame = set(np.argsort(-score, kind="stable")[:m].tolist())
    BOS, EOS = -2, -3

    def triples(sents):
        for ids in sents:
            left, pending = BOS, []
            for w in ids:
                if w in frame:
                    for l, c in pending:
                        yield l, w, c
                    left, pending = w, []
                elif w >= 0:
                    pending.append((left, int(cls[w])))
            for l, c in pending:
                yield l, EOS, c

    lr, l_, r_, uni = defaultdict(Counter), defaultdict(Counter), defaultdict(Counter), Counter()
    for l, r, c in triples(train_ids):
        lr[(l, r)][c] += 1
        l_[l][c] += 1
        r_[r][c] += 1
        uni[c] += 1
    U = np.array([uni[k] + 0.5 for k in range(K)])
    U /= U.sum()
    cache = {}

    def dist(table, key, back, a=5.0):
        d = a * back
        c = table.get(key)
        if c:
            for k, n in c.items():
                d[k] += n
        return d / d.sum()

    base = ours = 0.0
    n = 0
    for l, r, c in triples(ids_by_sent):
        p = cache.get((l, r))
        if p is None:
            b = dist(l_, l, U.copy()) * dist(r_, r, U.copy()) / U
            p = cache[(l, r)] = dist(lr, (l, r), b / b.sum())
        base -= math.log2(U[c])
        ours -= math.log2(p[c])
        n += 1
    return (base - ours) / base if base else 0.0


def lex_gain(score, cls, K, m, sents_ids):
    """Bits saved on the next word's class when the m top-scored words are remembered by name."""
    frame = np.argsort(-score, kind="stable")[:m]
    ctx = cls.copy()
    ctx[frame] = K + 2 + np.arange(m)
    T = K + 2 + m

    def pairs_(ss):
        a, b = [], []
        for ids in ss:
            prev = K + 1
            for w in ids:
                cur_c = int(cls[w]) if w >= 0 else K
                a.append(prev)
                b.append(cur_c)
                prev = int(ctx[w]) if w >= 0 else K
        return np.array(a), np.array(b)

    a, b = pairs_(train_ids)
    N = np.zeros((T, K + 1))
    np.add.at(N, (a, b), 1)
    full = np.concatenate([cls, [K, K + 1]])
    back = np.zeros((T, K + 1))
    base = np.zeros((K + 3, K + 1))
    tomap = np.concatenate([np.arange(K + 2), full[frame]])
    np.add.at(base, tomap, N)
    back = (base[tomap] + 0.1) / (base[tomap].sum(1, keepdims=True) + 0.1 * (K + 1))
    P = (N + 5 * back) / (N.sum(1, keepdims=True) + 5)
    ha, hb = pairs_(sents_ids)
    return float(np.mean(np.log2(P[ha, hb]) - np.log2(back[ha, hb])))


def ground():
    K = codec["K"]
    cls = np.array(codec["classes"]["exchange"])
    g = {k: np.array(v) for k, v in codec["ground"].items()}
    logf = np.log(cnt)
    size = np.log(np.bincount(cls, minlength=K) + 1.0)[cls]
    op = class_openness(cls, K)[cls]
    g["anti_perturb"] = -g["perturb"]
    g["small_class"] = -size + 1e-3 * z(logf)
    g["closed"] = -op + 1e-6 * z(logf)
    g["freq_closed"] = z(logf) - z(op)
    g["freq_small"] = z(logf) - z(size)
    g["short_closed"] = -z(np.array([len(w) for w in C.words], float)) - z(op)
    g["freq_short_closed"] = z(logf) - z(np.array([len(w) for w in C.words], float)) - z(op)
    held_ids = [[C.id.get(w, -1) for w in s] for s in text]
    res = {}
    for name, s in g.items():
        res[name] = {"score": [round(float(x), 5) for x in s],
                     "lex": {str(m): lex_gain(s, cls, K, m, held_ids) for m in (50, 100, 200)}}
    return res


train_ids = [[C.id.get(w, -1) for w in s] for s in train]
F = forms()
note("forms")
G = ground()
note("ground")
json.dump({"words": C.words, "count": [int(x) for x in cnt], "forms": F, "ground": G,
           "licence_tokens": sum(map(len, text))},
          open(out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
