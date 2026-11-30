"""Split a UD treebank into what the inducer may see (tokens only) and what only the grader may see.

usage: python3 -I extract.py <ud-treebanks dir> <out dir> <Lang-Treebank>...

Givens declared here: the treebank's word segmentation, sentence breaks, and lowercasing.
raw/<lang>/{train,held}.txt : one sentence per line, space-separated forms. Nothing else.
gold/<lang>.tsv             : split, form, UPOS, lemma. The inducer never opens this.
"""
import glob, os, sys

ud, out, langs = sys.argv[1], sys.argv[2], sys.argv[3:]


def sentences(path):
    sent = []
    for line in open(path, encoding="utf-8"):
        line = line.rstrip("\n")
        if not line:
            if sent:
                yield sent
            sent = []
            continue
        c = line.split("\t")
        if line[0] == "#" or not c[0].isdigit():
            continue
        form = c[1].lower().replace(" ", "_")
        lemma = c[2].lower().split("+")[0].replace(" ", "_")
        sent.append((form, c[3], lemma))
    if sent:
        yield sent


for lang in langs:
    base = os.path.join(ud, "UD_" + lang)
    splits = {"train": glob.glob(base + "/*-ud-train*.conllu"),
              "held": glob.glob(base + "/*-ud-test*.conllu") + glob.glob(base + "/*-ud-dev*.conllu")}
    os.makedirs(os.path.join(out, "raw", lang), exist_ok=True)
    os.makedirs(os.path.join(out, "gold"), exist_ok=True)
    with open(os.path.join(out, "gold", lang + ".tsv"), "w", encoding="utf-8") as g:
        for split, files in splits.items():
            n = 0
            with open(os.path.join(out, "raw", lang, split + ".txt"), "w", encoding="utf-8") as r:
                for f in sorted(files):
                    for s in sentences(f):
                        r.write(" ".join(w[0] for w in s) + "\n")
                        for w in s:
                            g.write("\t".join((split,) + w) + "\n")
                        n += len(s)
            print(lang, split, n)
