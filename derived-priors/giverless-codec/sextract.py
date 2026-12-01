"""Test sentences for syntax. usage: python3 -I sextract.py <ud-treebanks dir> <out dir> <Lang-Treebank>...

syn/<lang>.test.txt : the sentences, tokens only (what the inducer may see)
syn/<lang>.gold.txt : for each, the head of every word-like token among the word-like tokens (0 = root)
Word-like = contains a letter, mark or digit: decided from the characters, not from the annotation.
Kept: test and dev sentences with 3 to 15 word-like tokens, at most 1500, evenly spread.
"""
import glob, os, sys, unicodedata

ud, out, langs = sys.argv[1], sys.argv[2], sys.argv[3:]
wordlike = lambda f: any(unicodedata.category(c)[0] in "LMN" for c in f)

for lang in langs:
    sents = []
    for path in sorted(glob.glob(f"{ud}/UD_{lang}/*-ud-test*.conllu") + glob.glob(f"{ud}/UD_{lang}/*-ud-dev*.conllu")):
        cur = []
        for line in open(path, encoding="utf-8"):
            c = line.rstrip("\n").split("\t")
            if not line.strip():
                if cur:
                    sents.append(cur)
                cur = []
            elif line[0] != "#" and c[0].isdigit():
                cur.append((int(c[0]), c[1].lower().replace(" ", "_"), int(c[6]) if c[6].isdigit() else -1))
        if cur:
            sents.append(cur)
    kept = []
    for s in sents:
        head = {i: h for i, _, h in s}
        ids = [i for i, f, _ in s if wordlike(f)]
        if not 3 <= len(ids) <= 15 or any(h < 0 for h in head.values()):
            continue
        pos = {i: n + 1 for n, i in enumerate(ids)}
        gold = []
        for i in ids:
            h, seen = head[i], set()
            while h and h not in pos and h not in seen:       # a head that is punctuation: climb past it
                seen.add(h)
                h = head.get(h, 0)
            gold.append(pos.get(h, 0))
        kept.append((" ".join(f for _, f, _ in s), " ".join(map(str, gold))))
    kept = kept[:: max(1, -(-len(kept) // 1500))]
    os.makedirs(out + "/syn", exist_ok=True)
    for k, name in ((0, "test"), (1, "gold")):
        with open(f"{out}/syn/{lang}.{name}.txt", "w", encoding="utf-8") as f:
            f.write("".join(x[k] + "\n" for x in kept))
    print(lang, "syntax test sentences", len(kept))
