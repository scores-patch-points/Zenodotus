"""Raw text in, codec out. No translation, annotation, lexicon, grammar or language name.

    python3 -I giverless.py TEXT [-o codec.json] [--held MORE_TEXT] [--tokens] [--k 32]

TEXT is plain UTF-8. With --tokens it is already one sentence per line, words separated by spaces.
Needs numpy. Every part of the codec carries its own score and a status:

    licensed  beat its controls on this text
    checked   agreed with something the text itself shows
    proposed  produced, but nothing in the text can test it
    gap       not produced, or did not beat its controls; the reason is given
"""
import argparse, hashlib, json, math, os, random, re, sys, time, unicodedata
from collections import Counter, defaultdict
import numpy as np

SEED = 7
TRAIN_TOKENS, HELD_TOKENS, LICENCE_REST, LICENCE_HELD = 100_000, 25_000, 100_000, 60_000
ITERS, CUT_SENTS = 10, 4000
TESTED_FROM, REFUSE_UNDER = 40_000, 5_000     # training tokens
BITS_MARGIN, COHERENCE_MARGIN = 0.02, 3.0     # how far above its controls a part must stand
ENDS = ".!?…।॥。！？؟۔։።"


# ================================================================ text to tokens
def word_char(ch):
    return unicodedata.category(ch)[0] in "LMN" or unicodedata.category(ch) == "Cf"


def unspaced_script(text):
    letters = [c for c in text[:200_000] if unicodedata.category(c)[0] == "L"]
    run = sum(0x0E00 <= ord(c) <= 0x0EFF or 0x1000 <= ord(c) <= 0x109F or 0x1780 <= ord(c) <= 0x17FF
              or 0x3040 <= ord(c) <= 0x30FF or 0x3400 <= ord(c) <= 0x9FFF for c in letters)
    return bool(letters) and run / len(letters) > 0.5


def tokenize(text):
    """Lowercase; a word is a run of letters, marks and digits (an apostrophe or hyphen between them
    stays inside); every other visible character is its own token; sentences end at end marks or at a
    blank line. A leading ---metadata--- block is dropped: it is someone telling us about the text."""
    text = re.sub(r"\A﻿?---\n.*?\n---\n", "", text, flags=re.S)
    sents = []
    for para in re.split(r"\n\s*\n", text.lower()):
        toks, cur = [], ""
        chars = " ".join(para.split())
        for i, ch in enumerate(chars):
            if word_char(ch) or (cur and ch in "'’-" and i + 1 < len(chars) and word_char(chars[i + 1])):
                cur += ch
                continue
            if cur:
                toks.append(cur)
                cur = ""
            if not ch.isspace():
                toks.append(ch)
                if ch in ENDS:
                    sents.append(toks)
                    toks = []
        if cur:
            toks.append(cur)
        if toks:
            sents.append(toks)
    return sents


def cap(sents, tokens):
    out, n = [], 0
    for s in sents:
        if n >= tokens:
            break
        out.append(s)
        n += len(s)
    return out


# ================================================================ counts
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
        u, n = np.unique(a * (self.V + 2) + b, return_counts=True)
        self.ba, self.bb, self.bn = u // (self.V + 2), u % (self.V + 2), n.astype(float)
        self.right = self._adj(self.ba, self.bb)
        self.left = self._adj(self.bb, self.ba)

    def _adj(self, key, other):
        order = np.argsort(key, kind="stable")
        start = np.searchsorted(key[order], np.arange(self.V + 3))
        return [(other[order][start[i]:start[i + 1]], self.bn[order][start[i]:start[i + 1]])
                for i in range(self.V + 2)]


def flog(x):
    return x * np.log(np.maximum(x, 1.0))


# ================================================================ word classes (licence: held-out bits)
def exchange(C, K, iters):
    T = K + 2
    cls = np.empty(C.V + 2, dtype=int)
    cls[:C.V] = np.minimum(np.arange(C.V), K - 1)
    cls[C.UNK], cls[C.BOS] = K, K + 1
    N = np.zeros((T, T))
    np.add.at(N, (cls[C.ba], cls[C.bb]), C.bn)
    n = np.bincount(cls, weights=C.count, minlength=T)
    idx = np.arange(K)
    for _ in range(iters):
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
        if moved == 0:
            break
    return cls[:C.V].copy()


def suffix_classes(C, K):
    mass = Counter()
    for i, w in enumerate(C.words):
        mass[w[-2:]] += C.count[i]
    sid = {s: i for i, (s, _) in enumerate(mass.most_common(K - 1))}
    return np.array([sid.get(w[-2:], K - 1) for w in C.words])


def freq_classes(C, K):
    cum = np.cumsum(C.count[:C.V]) - C.count[:C.V]
    cls, k, filled, total = np.zeros(C.V, dtype=int), 0, 0.0, C.count[:C.V].sum()
    for i in range(C.V):
        cls[i] = k
        filled += C.count[i]
        if filled >= (total - cum[i] - C.count[i] + filled) / max(K - k, 1) and k < K - 1:
            k, filled = k + 1, 0.0
    return cls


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
    return float(-(trans[full[st[:-1]], full[st[1:]]] + emit[st[1:]]).sum() / (len(st) - 1))


def classes_part(C, train, held, K):
    ours = exchange(C, K, ITERS)
    srng = np.random.default_rng(SEED + 1)
    SC = Corpus([list(srng.permutation(s)) for s in train])
    sc = exchange(SC, K, ITERS)
    controls = {"word order shuffled": np.array([sc[SC.id[w]] for w in C.words]),
                "frequency buckets": freq_classes(C, K), "last two letters": suffix_classes(C, K),
                "random": np.random.default_rng(SEED).permutation(ours)}
    score = bits(C, ours, K, held)
    ctl = {k: bits(C, v, K, held) for k, v in controls.items()}
    margin = min(ctl.values()) - score
    return ours, {"score": {"held_out_bits_per_token": round(score, 4),
                            "controls": {k: round(v, 4) for k, v in ctl.items()},
                            "margin_over_best_control": round(margin, 4), "margin_needed": BITS_MARGIN},
                  "passed": bool(margin >= BITS_MARGIN)}


# ================================================================ word forms (licence: shared contexts)
def context_vectors(C, rng, top=500, dim=50):
    top = min(top, C.V)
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


def topic_vectors(C, sents, dim=50, buckets=2000):
    rng = np.random.default_rng(SEED)
    M = np.zeros((C.V, buckets), dtype=np.float32)
    n = seen = 0
    for s in sents:
        for w in s:
            i = C.id.get(w)
            if i is not None:
                M[i, n % buckets] += 1
        seen += len(s)
        if seen >= 100:
            n, seen = n + 1, 0
    M = np.log1p(M)
    M *= np.log(buckets / (1 + (M > 0).sum(0, keepdims=True))).astype(np.float32)
    Q, _ = np.linalg.qr(M @ rng.standard_normal((buckets, dim + 10)).astype(np.float32))
    for _ in range(2):
        Q, _ = np.linalg.qr(M @ (M.T @ Q))
    U, S, _ = np.linalg.svd(Q.T @ M, full_matrices=False)
    return (Q @ U[:, :dim]) * np.sqrt(S[:dim])


def banded(X, width=200):
    X = X / (np.linalg.norm(X, axis=1, keepdims=True) + 1e-9)
    for a in range(0, len(X), width):
        X[a:a + width] -= X[a:a + width].mean(0)
    return X / (np.linalg.norm(X, axis=1, keepdims=True) + 1e-9)


def coherence(g, X, rng):
    members = defaultdict(list)
    for i, k in enumerate(g):
        members[k].append(i)
    vals = []
    for m in members.values():
        if len(m) > 1:
            S = X[m] @ X[m].T
            vals.extend((S.sum(1) - np.diag(S)) / (len(m) - 1))
    if not vals:
        return 0.0
    pairs = rng.integers(len(X), size=(20000, 2))
    null = (X[pairs[:, 0]] * X[pairs[:, 1]]).sum(1)
    return float((float(np.mean(vals)) - null.mean()) / null.std() * math.sqrt(len(vals)))


def prefix_groups(C, n):
    g = {}
    return [g.setdefault(w[:n], len(g)) for w in C.words]


def mdl_stems(C, rounds=8):
    chars = len({ch for w in C.words for ch in w})
    cbits = math.log2(max(chars, 2))
    split = [len(w) for w in C.words]
    stems, sufs = Counter(w for w in C.words), Counter({"": C.V})
    rng = np.random.default_rng(SEED)
    for _ in range(rounds):
        for i in rng.permutation(C.V):
            w = C.words[i]
            for tab, m in ((stems, w[:split[i]]), (sufs, w[split[i]:])):
                tab[m] -= 1
                if not tab[m]:
                    del tab[m]
            best, bj = 1e18, len(w)
            tot = C.V - 1
            for j in range(min(2, len(w)), len(w) + 1):
                cost = 0.0
                for tab, m in ((stems, w[:j]), (sufs, w[j:])):
                    k = tab.get(m, 0)
                    cost += -math.log2(k / (tot + 1)) if k else math.log2(tot + 1) + cbits * (len(m) + 1)
                if cost < best:
                    best, bj = cost, j
            split[i] = bj
            stems[w[:bj]] += 1
            sufs[w[bj:]] += 1
    g = {}
    return [g.setdefault(w[:split[i]], len(g)) for i, w in enumerate(C.words)]


def rule_paradigms(C, X, minstem, maxsuf, minprod, sim=-1.0):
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


class Mirror:
    def __init__(self, C):
        self.__dict__.update(C.__dict__)
        self.words = [w[::-1] for w in C.words]


def forms_part(C, train, licence_text):
    V, M = C.V, Mirror(C)
    cands = {"identity": list(range(V))}
    for n in (3, 4, 5, 6, 7, 8):
        cands[f"prefix{n}"] = prefix_groups(C, n)
        cands[f"suffix{n}"] = prefix_groups(M, n)
    cands["mdl"] = mdl_stems(C)
    cands["mdl~"] = mdl_stems(M)
    X = context_vectors(C, np.random.default_rng(SEED))
    for prod in (5, 10, 20, 50, 100):
        for stem in (2, 3, 4):
            cands[f"rules{prod}s{stem}"] = rule_paradigms(C, X, stem, 6, prod)
        cands[f"rules{prod}s3~"] = rule_paradigms(M, X, 3, 6, prod)
    vb = banded(context_vectors(C, np.random.default_rng(SEED)))
    vt = banded(topic_vectors(C, train + licence_text))
    nrng = np.random.default_rng(SEED + 2)
    perm = np.concatenate([a + nrng.permutation(min(200, V - a)) for a in range(0, V, 200)])
    real, null = {}, {}
    for name, g in cands.items():
        g = [int(x) for x in np.unique(g, return_inverse=True)[1]]
        cands[name] = g
        rng = np.random.default_rng(SEED)
        beside = coherence(g, vb, rng)
        real[name] = coherence(g, vt, rng) + 0.5 * beside
        null[name] = (coherence(g, vt[perm], np.random.default_rng(SEED))
                      + 0.5 * coherence(g, vb[perm], np.random.default_rng(SEED)))
    pick = max(real, key=real.get)
    control = max(null.values())
    groups = defaultdict(list)
    for i, k in enumerate(cands[pick]):
        groups[k].append(C.words[i])
    margin = real[pick] - control
    return {"method": pick, "groups": sorted((g for g in groups.values() if len(g) > 1), key=len, reverse=True),
            "score": {"shared_context_z": round(real[pick], 2), "best_wrong_word_control_z": round(control, 2),
                      "margin": round(margin, 2), "margin_needed": COHERENCE_MARGIN,
                      "proposals": {k: round(v, 2) for k, v in sorted(real.items(), key=lambda kv: -kv[1])}},
            "passed": bool(margin >= COHERENCE_MARGIN)}


# ================================================================ ground (a vote among proposals)
def ranks(v):
    v = np.asarray(v, float)
    order = np.argsort(v, kind="stable")
    r = np.empty(len(v))
    r[order] = np.arange(len(v))
    for x in np.unique(v):
        r[v == x] = r[v == x].mean()
    return r


def ground_proposals(C, sents, cls, K):
    cnt = C.count[:C.V]
    logf = np.log(cnt)
    length = np.array([len(w) for w in C.words], dtype=float)
    chunks, size = [set()], 0
    for s in sents:
        chunks[-1].update(C.id[w] for w in s if w in C.id)
        size += len(s)
        if size >= 2000:
            chunks.append(set())
            size = 0
    df = np.zeros(C.V)
    for ch in chunks:
        df[list(ch)] += 1
    disp = df / (len(chunks) * (1 - np.exp(-cnt / len(chunks))))
    div = np.array([len(C.left[i][0]) + len(C.right[i][0]) for i in range(C.V)]) / (2 * cnt)
    big = {(int(a), int(b)): n for a, b, n in zip(C.ba, C.bb, C.bn)}
    uni = C.count / C.count.sum()
    pert = np.zeros(C.V)
    st = C.stream
    for t in range(1, len(st) - 1):
        w = st[t]
        if w < C.V:
            a, b = int(st[t - 1]), int(st[t + 1])
            direct = (big.get((a, b), 0) + 0.5 * uni[b]) / (C.count[a] + 0.5)
            pa = (big.get((a, int(w)), 1) - 1 + 0.5 * uni[w]) / (C.count[a] - 1 + 0.5)
            pb = (big.get((int(w), b), 1) - 1 + 0.5 * uni[b]) / (C.count[w] - 1 + 0.5)
            pert[w] += math.log(direct) - math.log(pa * pb / uni[b])
    pert /= cnt

    def z(v):
        return (v - v.mean()) / (v.std() + 1e-9)

    r5 = lambda v: np.array([round(float(x), 5) for x in v])
    g = {k: r5(v) for k, v in {
        "freq": logf, "short": -length, "disp": z(logf) + z(disp), "diverse": z(logf) + z(div), "perturb": pert,
        "freq_short": z(logf) - z(length), "freq_short_disp": z(logf) - z(length) + z(disp)}.items()}
    # classes that keep taking in once-only words are open
    full = np.concatenate([cls, [K, K + 1]])
    N = np.zeros((K + 2, K + 2))
    np.add.at(N, (full[C.ba], full[C.bb]), C.bn)
    out = np.log((N + 0.1) / (N.sum(1, keepdims=True) + 0.1 * (K + 2)))
    seen = Counter(w for s in sents for w in s)
    once = Counter()
    for s in sents:
        for t, w in enumerate(s):
            if seen[w] == 1:
                a = full[C.id.get(s[t - 1], C.UNK)] if t else K + 1
                b = full[C.id.get(s[t + 1], C.UNK)] if t + 1 < len(s) else K + 1
                once[int(np.argmax(out[a, :K] + out[:K, b]))] += 1
    tokens = np.bincount(cls, weights=cnt, minlength=K)
    op = np.array([once[k] / (tokens[k] + once[k] + 1e-9) for k in range(K)])[cls]
    small = np.log(np.bincount(cls, minlength=K) + 1.0)[cls]
    more = {"anti_perturb": -g["perturb"], "small_class": -small + 1e-3 * z(logf), "closed": -op + 1e-6 * z(logf),
            "freq_closed": z(logf) - z(op), "freq_small": z(logf) - z(small),
            "short_closed": -z(length) - z(op), "freq_short_closed": z(logf) - z(length) - z(op)}
    g.update({k: r5(v) for k, v in more.items()})
    return g


def ground_part(C, sents, cls, K):
    g = ground_proposals(C, sents, cls, K)
    R = {k: ranks(v) for k, v in g.items()}
    vote = np.mean(list(R.values()), axis=0)
    M = np.corrcoef(np.array(list(R.values())))
    agree = float((M.sum() - len(M)) / (len(M) * (len(M) - 1)))
    order = np.argsort(-vote, kind="stable")
    return {"method": "average rank of %d proposals" % len(g),
            "ranked_words": [[C.words[i], round(float(vote[i] / (C.V - 1)), 4)] for i in order],
            "score": {"mean_agreement_between_proposals": round(agree, 3)}}


# ================================================================ word breaks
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
        return out, [0.0] + [sum(out[k].values()) / len(out[k]) for k in range(1, n + 1)]

    F, fm = entropy(table(lines))
    B, bm = entropy(table([l[::-1] for l in lines]))
    result = []
    for line in lines:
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
        result.append([i + 1 for i, v in enumerate(score)
                       if v > 0 and (i == 0 or v >= score[i - 1]) and (i == len(score) - 1 or v >= score[i + 1])])
    return result


def breaks_against_spaces(sents):
    sents = sents[:CUT_SENTS]
    cuts = boundaries(sents)
    rnd = random.Random(SEED)
    tp = npred = ntrue = rtp = 0
    for s, cut in zip(sents, cuts):
        true, at = set(), 0
        for w in s[:-1]:
            at += len(w)
            true.add(at)
        L = at + len(s[-1])
        c = set(cut)
        tp += len(c & true)
        npred += len(c)
        ntrue += len(true)
        if L > 1:
            rtp += len(set(rnd.sample(range(1, L), len(c))) & true)
    f1 = lambda t: 2 * t / (npred + ntrue) if npred + ntrue else 0.0
    return f1(tp), f1(rtp)


# ================================================================ the codec
def build(train_all, held_all=None, K=32, log=lambda m: None):
    """train_all, held_all: lists of token lists. Returns the codec as a dict."""
    if held_all is None:
        total = sum(map(len, train_all))
        train = cap(train_all, min(TRAIN_TOKENS, int(total * 0.8)))
        held_all = train_all[len(train):]
        licence_text = cap(held_all, LICENCE_REST + LICENCE_HELD)
    else:
        train = cap(train_all, TRAIN_TOKENS)
        licence_text = cap(train_all[len(train):], LICENCE_REST) + cap(held_all, LICENCE_HELD)
    held = cap(held_all, HELD_TOKENS)
    n_train, n_held = sum(map(len, train)), sum(map(len, held))
    sizes = {"training_tokens": n_train, "held_out_tokens": n_held, "licence_tokens": sum(map(len, licence_text))}
    codec = {"schema": "GiverlessCodec@1", "sizes": sizes, "parts": {}}
    if n_train < REFUSE_UNDER or n_held < REFUSE_UNDER // 5:
        why = f"{n_train} training and {n_held} held-out tokens; at least {REFUSE_UNDER} and {REFUSE_UNDER // 5} are needed"
        codec["parts"] = {p: {"status": "gap", "gap": {"code": "too_little_text", "reason": why}}
                          for p in ("word_breaks", "classes", "forms", "ground", "syntax", "names")}
        return codec
    C = Corpus(train)
    sizes["word_types_seen_twice"] = C.V
    K = min(K, max(C.V // 4, 2))
    parts = codec["parts"]

    f1, rnd = breaks_against_spaces(train)
    parts["word_breaks"] = {"score": {"f1_against_the_texts_own_spacing": round(f1, 3), "random_cuts_f1": round(rnd, 3),
                                      "margin_needed": 0.15},
                            "passed": bool(f1 >= rnd + 0.15)}
    log("word breaks")
    cls, c = classes_part(C, train, held, K)
    c["K"] = K
    c["classes"] = [[C.words[i] for i in np.nonzero(cls == k)[0]] for k in range(K)]
    parts["classes"] = c
    log("word classes")
    parts["forms"] = forms_part(C, train, licence_text)
    log("word forms")
    parts["ground"] = ground_part(C, train, cls, K)
    log("ground")

    means = {"word_breaks": "cuts found without the spaces agree with the spaces far better than random cuts",
             "classes": "the classes predict unseen text better than the cheap controls; it does not say what any class is",
             "forms": "grouped words keep similar company far beyond chance; it does not show they are forms of one word "
                      "(in Chinese the groups are phrases sharing a core)",
             "ground": "proposals agreeing with each other; nothing in the text tests it"}
    for name, m in means.items():
        parts[name]["means"] = m
    tested = n_train >= TESTED_FROM
    for name, pass_status in (("word_breaks", "checked"), ("classes", "licensed"), ("forms", "licensed")):
        p = parts[name]
        p["status"] = pass_status if p.pop("passed") else "gap"
        if p["status"] == "gap":
            p["gap"] = {"code": "not_above_control", "reason": "did not stand far enough above its control on this text"}
    g = parts["ground"]
    # a vote cannot test itself; with nothing under it (no word order found) it is not offered
    if parts["classes"]["status"] == "gap":
        g["status"] = "gap"
        g["gap"] = {"code": "no_order_found", "reason": "word classes did not beat their controls, so there is nothing to call ground"}
    else:
        g["status"] = "proposed"
    parts["syntax"] = {"status": "gap", "gap": {"code": "not_established",
                       "reason": "trees from text did not hold up (RESULTS-3.md); who does what to whom was not attempted"}}
    parts["names"] = {"status": "gap", "gap": {"code": "not_decidable_from_text",
                                               "reason": "renumbering the classes changes no score; a name needs an outside anchor or a prediction made in advance"}}
    if not tested:
        for name in ("word_breaks", "classes", "forms", "ground"):
            parts[name]["warning"] = f"only {n_train} training tokens; the methods were tested from about {TESTED_FROM}"
    return codec


def main():
    ap = argparse.ArgumentParser(description="Raw text in, codec out.")
    ap.add_argument("text")
    ap.add_argument("-o", "--out")
    ap.add_argument("--held", help="a second file to score on (default: the end of TEXT)")
    ap.add_argument("--tokens", action="store_true", help="input is one sentence per line, words separated by spaces")
    ap.add_argument("--k", type=int, default=32, help="number of word classes (tested: 32)")
    a = ap.parse_args()
    t0 = time.time()
    unspaced = []

    def read(path):
        raw = open(path, "rb").read()
        text = raw.decode("utf-8", errors="replace")
        if a.tokens:
            sents = [l.split() for l in text.split("\n") if l.strip()]
        else:
            sents = tokenize(text)
            if unspaced_script(text):
                unspaced.append(path)
                sents = sents[:20_000]
                # punctuation already breaks the text: cut only inside each unbroken run of letters
                runs = sorted({t for s in sents for t in s if word_char(t[0])})
                counted = [[t] for s in sents for t in s if word_char(t[0])]
                cut_of = {r[0]: c for r, c in zip(counted, boundaries(counted))}
                split = {t: [t[x:y] for x, y in zip([0] + cut_of[t], cut_of[t] + [len(t)])] for t in runs}
                sents = [[w for t in s for w in split.get(t, [t])] for s in sents]
        return sents, hashlib.sha256(raw).hexdigest()

    train, sha = read(a.text)
    held = read(a.held)[0] if a.held else None
    codec = build(train, held, a.k, log=lambda m: print(f"  {m} done at {time.time() - t0:.0f}s", file=sys.stderr, flush=True))
    codec["input"] = {"file": os.path.basename(a.text), "sha256": sha}
    codec["givens"] = ["text is read as lowercased words"] + (
        ["word and sentence breaks as supplied (--tokens)"] if a.tokens else
        ["words split at spaces and punctuation; sentences at end marks and blank lines"])
    if unspaced:
        p = codec["parts"]["word_breaks"]
        p.clear()
        p.update({"status": "proposed", "means": "nothing in unspaced text shows whether the cuts are right",
                  "warning": "unspaced script: words were cut by the codec itself and every later part rests on those "
                             "cuts; this path has not been tested against annotation"})
    out = a.out or os.path.splitext(a.text)[0] + ".codec.json"
    with open(out, "w", encoding="utf-8") as f:
        json.dump(codec, f, ensure_ascii=False, separators=(",", ":"))
    print(f"codec written to {out} in {time.time() - t0:.0f}s   {codec['sizes']}")
    for name, p in codec["parts"].items():
        extra = p.get("gap", {}).get("reason", "")
        s = p.get("score", {})
        if name == "word_breaks" and s:
            extra = f"F1 {s['f1_against_the_texts_own_spacing']} against the text's own spacing, random cuts {s['random_cuts_f1']}"
        if name == "classes" and s:
            extra = f"{s['held_out_bits_per_token']} bits per unseen token, best control {min(s['controls'].values())}"
        if name == "forms" and s:
            extra = f"{p['method']}: shared-context score {s['shared_context_z']}, wrong-word control {s['best_wrong_word_control_z']}"
        if name == "ground" and p["status"] == "proposed":
            extra = "top words: " + " ".join(w for w, _ in p["ranked_words"][:12])
        print(f"  {name:12s} {p['status']:9s} {extra}")
        if p.get("warning"):
            print(f"  {'':22s} warning: {p['warning']}")


if __name__ == "__main__":
    main()
