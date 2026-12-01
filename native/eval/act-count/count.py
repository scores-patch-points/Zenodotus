#!/usr/bin/env python3
"""count.py -- which of the 27 cells do the local reading logs actually hold, at which whole?
Read-only. usage: python3 -I count.py <dir of converted binary logs> <out.json>
A cell is what the entry itself declares. A WHOLE is what the entry's address is scoped to (the whole that minted the id);
that is a fact about the address, not about the evidence the entry used. Protocol entries, engineering notes and other
tools' logs are counted separately and are not reading acts."""
import json, os, glob, collections, re, sys

CONV, OUT = sys.argv[1:3]
HOME = os.path.expanduser("~/.pharos")
files = [f for f in glob.glob(HOME + "/**/*.jsonl", recursive=True) if "chatter" not in f]
files += [f for f in glob.glob(CONV + "/*.jsonl") if "superseded" not in f]

PROTOCOL = {"kind", "frame:protocol", "holon"}
NOTES = {"pin", "finding", "inventory", "question", "assignment", "decision", "prompted-turn", "ant-record"}
MEDIA_WRITERS = {"operator-director", "slate-vfx-scale", "slate-gui"}
OPS = ["NUL", "SIG", "INS", "SEG", "CON", "SYN", "DEF", "EVA", "REC"]
GRAINS = ["Ground", "Figure", "Pattern"]
CELLS = [f"{o}·{g}" for o in OPS for g in GRAINS]

HEX16 = re.compile(r"^[0-9a-f]{16}:")                      # regex-ok: a content hash used as an address prefix
def whole(kind, addr):
    a = str(addr)
    for pre, w in (("sha256:", "document"), ("doc:", "document"), ("note:", "document"), ("gap:", "document"),
                   ("chunk:", "passage"), ("thread:", "thread"), ("assessment:thread:", "thread"), ("candidate:thread:", "thread"),
                   ("void:", "turn"), ("thought:", "turn"), ("verdict:", "turn"), ("utterance:", "turn"), ("empty:", "turn"),
                   ("run:", "corpus"), ("index:", "corpus"), ("vault:", "corpus"), ("lemma:", "corpus"), ("clitic-", "corpus"),
                   ("ref:", "word-keyed (every document)"), ("edge:", "word-keyed (every document)"), ("being:", "word-keyed (every document)"),
                   ("karaka:", "word-keyed (every document)"), ("sign:", "word-keyed (every document)"), ("part_of:", "word-keyed (every document)"),
                   ("lex:", "word-keyed (every document)"), ("name:", "word-keyed (every document)"), ("one:", "word-keyed (every document)"),
                   ("bind:", "offset only (no whole)"), ("binding:", "opaque hash"), ("candidate:", "opaque hash"), ("assessment:", "opaque hash"), ("profile:", "document")):
        if a.startswith(pre):
            return w
    if HEX16.match(a):
        return "document"
    return "other: " + a.split(":")[0]

by_class = collections.Counter()
read = collections.Counter()          # (whole, cell) -> entries
kinds = collections.defaultdict(collections.Counter)  # cell -> kind
writers = collections.defaultdict(set)
other_cells = collections.defaultdict(collections.Counter)
for f in sorted(files):
    for line in open(f, encoding="utf-8", errors="replace"):
        try:
            e = json.loads(line)
        except Exception:
            continue
        if "cell" not in e:
            continue
        k, c, b, a = e.get("kind"), e["cell"], str(e.get("by")), e.get("addr")
        base = re.sub(r"-\d+$", "", b)                    # regex-ok: strips a process id from a writer name
        if k in ("kind", "holon") or (k == "frame" and str(a).startswith("frame:")):
            cls = "protocol"
        elif base in MEDIA_WRITERS:
            cls = "other tools (video, scale)"
        elif k in NOTES:
            cls = "engineering notes"
        else:
            cls = "reading"
        by_class[cls] += 1
        if cls != "reading":
            other_cells[cls][c] += 1
            continue
        w = whole(k, a)
        read[(w, c)] += 1
        kinds[c][k] += 1
        writers[c].add(base)

wholes = sorted({w for w, _ in read}, key=lambda w: -sum(v for (x, _), v in read.items() if x == w))
tot = sum(read.values())
written = sorted({c for _, c in read}, key=CELLS.index)
res = {"classes": dict(by_class), "reading_entries": tot, "cells_written": written, "cells_never_written": [c for c in CELLS if c not in written],
       "per_whole": {}, "cells": {c: {"entries": sum(v for (w, x), v in read.items() if x == c), "kinds": dict(kinds[c]), "writers": sorted(writers[c])} for c in written}}
for w in wholes:
    cs = {c: v for (x, c), v in read.items() if x == w}
    n = sum(cs.values())
    res["per_whole"][w] = {"entries": n, "distinct_cells": len(cs), "cells": {c: cs[c] for c in CELLS if c in cs},
                           "grain_share": {g: round(sum(v for c, v in cs.items() if c.endswith(g)) / n, 4) for g in GRAINS}}
res["grain_share_all"] = {g: round(sum(v for (_, c), v in read.items() if c.endswith(g)) / tot, 4) for g in GRAINS}
res["other_classes_cells"] = {k: dict(v) for k, v in other_cells.items()}
json.dump(res, open(OUT, "w"), indent=1, ensure_ascii=False)

print("entries by class:", dict(by_class))
print(f"reading entries {tot}; distinct cells written {len(written)} of 27")
print("never written by any reading entry:", " ".join(res["cells_never_written"]))
print("grain share, all reading entries:", res["grain_share_all"])
print("\nwhole (what the address is scoped to) | entries | cells | cells written (entries)")
for w, v in res["per_whole"].items():
    print(f"- {w:<28} {v['entries']:>7}  {v['distinct_cells']:>2}  " + ", ".join(f"{c} {n}" for c, n in sorted(v["cells"].items(), key=lambda kv: -kv[1])))
print("\nmatrix (rows operator, columns grain): reading entries")
print("      " + "".join(f"{g:>10}" for g in GRAINS))
for o in OPS:
    print(f"{o:<5} " + "".join(f"{sum(v for (_, c), v in read.items() if c == f'{o}·{g}'):>10}" for g in GRAINS))
print("\nwho writes each cell (kinds):")
for c in written:
    print(f"  {c:<12} {', '.join(f'{k}({n})' for k, n in kinds[c].most_common(4))}  [{', '.join(sorted(writers[c]))}]")
