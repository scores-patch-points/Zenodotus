"""Checks for giverless.py. usage: python3 -I check.py same <Lang>... | noise <Lang>

same : on the treebank text the experiments used, the one command must give the same classes, the
       same grouping and the same ground vote.
noise: handed the same words in random order, and handed made-up words, it must not license.
"""
import json, os, sys
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
g = {"__name__": "giverless", "__file__": here + "/giverless.py"}
exec(compile(open(here + "/giverless.py", encoding="utf-8").read(), "giverless.py", "exec"), g)
load = lambda p: [l.split() for l in open(p, encoding="utf-8") if l.strip()]
failed = []


def check(ok, what):
    print(("  ok    " if ok else "  FAIL  ") + what, flush=True)
    if not ok:
        failed.append(what)


mode, langs = sys.argv[1], sys.argv[2:]
for L in langs:
    train, held = load(f"{here}/data/raw/{L}/train.txt"), load(f"{here}/data/raw/{L}/held.txt")
    print("==", L, mode, flush=True)
    if mode == "same":
        c = g["build"](train, held)
        old = json.load(open(f"{here}/data/{L}.codec.json", encoding="utf-8"))
        lic = json.load(open(f"{here}/data/{L}.licence.json", encoding="utf-8"))
        words, ex = old["words"], old["classes"]["exchange"]
        want = [[w for w, k in zip(words, ex) if k == j] for j in range(old["K"])]
        P = c["parts"]
        check(P["classes"]["classes"] == want, "same word classes")
        check(abs(P["classes"]["score"]["held_out_bits_per_token"] - old["bits"]["exchange"]) < 1e-3, "same held-out bits")
        F = lic["forms"]
        score = {m: v["coh_topic"] + 0.5 * v["coh_beside"] for m, v in F.items()}
        pick = max(score, key=score.get)
        check(P["forms"]["method"] == pick, f"same grouper picked ({P['forms']['method']} / {pick})")
        groups = {}
        for w, k in zip(words, F[pick]["groups"]):
            groups.setdefault(k, []).append(w)
        check(sorted(map(tuple, P["forms"]["groups"])) == sorted(tuple(v) for v in groups.values() if len(v) > 1), "same groups")
        vote = np.mean([g["ranks"](v["score"]) for v in lic["ground"].values()], axis=0)
        got = dict(P["ground"]["ranked_words"])
        d = max(abs(got[w] - vote[i] / (len(words) - 1)) for i, w in enumerate(words))
        check(d < 1e-3, f"same ground vote (largest difference {d:.5f})")
    else:
        rng = np.random.default_rng(1)
        flat = [w for s in train + held for w in s]
        rng.shuffle(flat)

        def refill(tokens):
            out, i = [], 0
            for s in train + held:
                out.append(tokens[i:i + len(s)])
                i += len(s)
            return out

        letters = sorted({ch for w in flat[:20000] for ch in w})
        types = sorted(set(flat))
        made = {w: "".join(rng.choice(letters, size=len(w))) for w in types}
        cases = {"same words, random order": refill([str(w) for w in flat]),
                 "made-up words, random order": refill([made[str(w)] for w in flat])}
        for name, sents in cases.items():
            c = g["build"](sents[:len(train)], sents[len(train):])
            P = c["parts"]
            print(" ", name, {k: v["status"] for k, v in P.items()})
            for part in ("classes", "forms"):
                s = P[part]["score"]
                margin = s.get("margin_over_best_control", s.get("margin"))
                check(P[part]["status"] == "gap", f"{name}: {part} refused (margin {margin})")
            check(P["ground"]["status"] == "gap", f"{name}: ground not offered")
print("FAILED:" if failed else "all checks passed", failed if failed else "")
sys.exit(1 if failed else 0)
