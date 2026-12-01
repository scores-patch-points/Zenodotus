"""Third preregistration (syntax): apply the bars to the unused languages. usage: python3 -I judge3.py"""
import json, os

here = os.path.dirname(os.path.abspath(__file__))
LANGS = ("Chinese-GSD Classical_Chinese-Kyoto Classical_Armenian-CAVaL Croatian-SET Czech-CAC Danish-DDT "
         "Galician-CTG Haitian_Creole-Adolphe Italian-ISDT Naija-NSC Norwegian-Bokmaal Old_Church_Slavonic-PROIEL "
         "Old_East_Slavic-TOROT Old_French-PROFITEROLE Scottish_Gaelic-ARCOSG Slovak-SNK Swedish-LinES Thai-TUD "
         "Urdu-UDTB Western_Armenian-ArmTDP").split()

rows, missing = [], []
for L in LANGS:
    try:
        rows.append((L, json.load(open(f"{here}/data/syn/{L}.scores.json"))))
    except OSError:
        missing.append(L)
adj = lambda r, k: max(r["chain"][k], r["chain_back"][k])
shown = ("ground100", "vote", "control_freq100", "control_random100", "ground100_fwd", "ground100_back", "valence_leaf100")
print("language | share of annotated links: adjacency | " + " | ".join(shown))
for L, r in rows:
    print(f"  {L:28s} {adj(r, 'uuas'):.3f} | " + " | ".join(f"{r[m]['uuas']:.3f}" for m in shown)
          + f"   directed {r['ground100']['das']:.3f} vs {adj(r, 'das'):.3f}")
n = len(rows)
mean = lambda f: sum(f(r) for _, r in rows) / n
print("\nmeans: adjacency %.3f" % mean(lambda r: adj(r, "uuas")), {m: round(mean(lambda r: r[m]["uuas"]), 3) for m in shown},
      "| directed: ground100 %.3f adjacency %.3f" % (mean(lambda r: r["ground100"]["das"]), mean(lambda r: adj(r, "das"))))
count = lambda f: sum(bool(f(r)) for _, r in rows)
bars = [("S1 ground tree beats adjacency", count(lambda r: r["ground100"]["uuas"] > adj(r, "uuas")), 15),
        ("S2 vote tree beats adjacency", count(lambda r: r["vote"]["uuas"] > adj(r, "uuas")), 17),
        ("S3 ground tree beats the frequency-only control", count(lambda r: r["ground100"]["uuas"] > r["control_freq100"]["uuas"]), 13),
        ("S4 ground tree beats the random-word control", count(lambda r: r["ground100"]["uuas"] > r["control_random100"]["uuas"]), 16),
        ("S6 ground tree's directed score beats adjacency's", count(lambda r: r["ground100"]["das"] > adj(r, "das")), 15)]
print()
for name, got, bar in bars:
    print(f"{name}: {got}/{n} (bar {bar}/{len(LANGS)}) -> {'MET' if got >= bar else 'NOT MET'}")
gap = mean(lambda r: r["ground100"]["uuas"] - adj(r, "uuas"))
print(f"S5 mean gain of the ground tree over adjacency {gap:+.3f} (bar +0.030) -> {'MET' if gap >= 0.03 else 'NOT MET'}")
if missing:
    print("missing:", missing)
