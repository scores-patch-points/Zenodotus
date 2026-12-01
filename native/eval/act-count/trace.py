#!/usr/bin/env python3
"""trace.py -- for each capacity registered on a cell with no reading entry: which running door can reach its module,
who calls its function, and does anything on the way write that cell to the shared log? Static, read-only.
usage: python3 -I trace.py <capacities.json> <count.json> <out.json>"""
import json, os, re, sys

CAPS, COUNT, OUT = sys.argv[1:4]
W = __import__("os").environ.get("WORKSPACE", ".")
caps = json.load(open(CAPS))
never = json.load(open(COUNT))["cells_never_written"]

IMPORT = re.compile(r"""(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']""")     # regex-ok: import specifiers
WRITE = re.compile(r"\b(weave|weaveMany|weaveUnchained|recordRead|recordAct|logToPharos|appendEntry)\(")  # regex-ok: call names

def resolve(frm, spec):
    if not spec.startswith("."):
        return None
    p = os.path.normpath(os.path.join(os.path.dirname(frm), spec))
    for c in (p, p + ".js", p + ".mjs", os.path.join(p, "index.js")):
        if os.path.isfile(c):
            return c
    return None

def closure(entries):
    seen, stack = set(), [os.path.join(W, e) for e in entries if os.path.isfile(os.path.join(W, e))]
    while stack:
        f = stack.pop()
        if f in seen:
            continue
        seen.add(f)
        src = open(f, encoding="utf-8", errors="replace").read()
        for m in IMPORT.finditer(src):
            t = resolve(f, m.group(1))
            if t and t not in seen:
                stack.append(t)
    return seen

DOORS = {
    "reading doors (khora)": ["khora-clone/native/reading.js", "khora-clone/native/the-fold/read-process.mjs"],
    # chat/engine.mjs loads khora modules by path (its K() helper); those are added by hand so the static walk sees them
    "chat (khora-chat server)": ["khora-chat/native/chat/server.mjs"] + ["khora-chat/native/" + x for x in ("adapters/text/karaka-total.mjs", "adapters/text/gender-from-corpus.js", "adapters/text/negation.js", "adapters/text/name-prior.js", "adapters/text/referents-in-order.mjs", "kernel/entity-kind-induction.js", "adapters/text/text-mereology.mjs", "reading.js")],
    "demo server": ["khora-chat/native/demo/server.mjs"],
}
cl = {k: closure(v) for k, v in DOORS.items()}
text = {}
def src(f):
    if f not in text:
        text[f] = open(f, encoding="utf-8", errors="replace").read()
    return text[f]

def find_module(name):
    out = []
    for root in ("khora-clone/native", "khora-chat/native"):
        base = os.path.join(W, root)
        cands = [os.path.join(base, name), os.path.join(base, "organs", name), os.path.join(base, "kernel", name), os.path.join(base, "the-fold", name), os.path.join(base, "adapters", name)]
        hit = [c for c in cands if os.path.isfile(c)]
        if not hit:
            for dp, dn, fn in os.walk(base):
                if "node_modules" in dp or "legacy" in dp:
                    continue
                if os.path.basename(name) in fn:
                    hit.append(os.path.join(dp, os.path.basename(name)))
        out += hit[:2]
    return out

all_files = []
for root in ("khora-clone/native", "khora-chat/native"):
    for dp, dn, fn in os.walk(os.path.join(W, root)):
        if "node_modules" in dp or "legacy" in dp:
            continue
        all_files += [os.path.join(dp, f) for f in fn if f.endswith((".js", ".mjs"))]

rows = []
for cap in caps:
    if cap["cell"] not in never:
        continue
    mods = find_module(cap["module"])
    r = {"cell": cap["cell"], "id": cap["id"], "module": cap["module"], "fn": cap["fn"], "files_found": [os.path.relpath(m, W) for m in mods]}
    fns = [x.strip() for x in re.split(r"[+/,]| and ", cap["fn"]) if x.strip()]  # regex-ok: splits a list of identifiers
    reach = [k for k, s in cl.items() if any(m in s for m in mods)]
    r["module_reachable_from"] = reach
    importers, test_importers, callers_in_doors = [], [], set()
    for f in all_files:
        if f in mods:
            continue
        s = src(f)
        imports_it = any(resolve(f, m.group(1)) in mods for m in IMPORT.finditer(s))
        if not imports_it:
            continue
        rel = os.path.relpath(f, W)
        (test_importers if (".test." in rel or "/tests/" in rel or "/eval/" in rel) else importers).append(rel)
        calls = [fn for fn in fns if re.search(r"\b" + re.escape(fn) + r"\b\s*\(", s)]  # regex-ok: call sites of an identifier
        if calls:
            for k, c in cl.items():
                if f in c:
                    callers_in_doors.add((k, rel, calls[0]))
    r["importers"] = sorted(set(importers))
    r["test_or_eval_importers"] = len(set(test_importers))
    r["called_inside_a_door"] = sorted(callers_in_doors)
    r["module_writes_log"] = any(WRITE.search(src(m)) for m in mods)
    writers_of_cell = []
    for f in all_files:
        rel = os.path.relpath(f, W)
        if ".test." in rel or "/tests/" in rel or "/eval/" in rel:
            continue
        s = src(f)
        if WRITE.search(s) and cap["cell"] in s:
            writers_of_cell.append(rel)
    r["code_that_writes_this_cell"] = sorted(set(writers_of_cell))
    if not mods:
        r["class"] = "module not found"
    elif not r["importers"]:
        r["class"] = "unwired (only tests or eval import it)" if test_importers else "unwired (nothing imports it)"
    elif not callers_in_doors:
        r["class"] = "imported, but no door calls it"
    else:
        r["class"] = "called inside a door; no entry for this cell"
    rows.append(r)
json.dump({"doors": DOORS, "door_sizes": {k: len(v) for k, v in cl.items()}, "rows": rows}, open(OUT, "w"), indent=1, ensure_ascii=False)
print("door closures (files):", {k: len(v) for k, v in cl.items()})
for r in sorted(rows, key=lambda x: (x["cell"], x["id"])):
    c = "; ".join(f"{k.split()[0]}:{f.split('/')[-1]}->{fn}" for k, f, fn in r["called_inside_a_door"][:3])
    print(f"{r['cell']:<12} {r['id']:<16} {r['class']:<46} importers={len(r['importers'])} test={r['test_or_eval_importers']} mod_writes={r['module_writes_log']} cellwriters={len(r['code_that_writes_this_cell'])} | {c}")
