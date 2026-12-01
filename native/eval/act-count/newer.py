#!/usr/bin/env python3
"""newer.py -- which of the silent cells does code newer than the local checkouts name in files that write the log?
Reads files from GitHub through `gh api` (nothing is saved to disk). usage: python3 -I newer.py <count.json> <out.json>"""
import json, re, subprocess, sys

never = json.load(open(sys.argv[1]))["cells_never_written"]
CELL = re.compile(r"(NUL|SIG|INS|SEG|CON|SYN|DEF|EVA|REC)·(Ground|Figure|Pattern)")           # regex-ok: cell ids
WRITE = re.compile(r"\b(weave|weaveMany|weaveUnchained|recordRead|recordAct|logToPharos|appendEntry|put)\(")  # regex-ok: call names
W = __import__("os").environ.get("WORKSPACE", ".")

def sh(*a):
    return subprocess.run(a, capture_output=True, text=True).stdout

targets = []
SKIP = ("eval/", "native/eval/", "test", "identity/", "node_modules/", "legacy/")
for repo, local, ref in (("khora", "khora-clone", "ccr-40ad7623-3d1ajm"), ("Zenodotus", "Zenodotus", "main"), ("penelope", "penelope", "main"), ("janus", "janus", "main"), ("pharos", "pharos", "main")):
    # compare the remote tree with the local checkout's tree by blob hash, so no file list is capped
    j = json.loads(sh("gh", "api", f"repos/scores-patch-points/{repo}/git/trees/{ref}?recursive=1") or "{}")
    here = {}
    for line in sh("git", "-C", f"{W}/{local}", "ls-tree", "-r", "HEAD").splitlines():
        meta, path = line.split("\t", 1); here[path] = meta.split()[2]
    files = [t["path"] for t in j.get("tree", []) if t["type"] == "blob" and t["path"].endswith((".js", ".mjs")) and here.get(t["path"]) != t["sha"]
             and ".test." not in t["path"] and not t["path"].startswith(SKIP) and "/tests/" not in t["path"] and "/eval/" not in t["path"] and "legacy" not in t["path"]]
    base = sh("git", "-C", f"{W}/{local}", "rev-parse", "--short", "HEAD").strip()
    targets.append((repo, ref, base, j.get("truncated"), files))
out = {"never": never, "repos": [], "hits": []}
for repo, ref, base, truncated, files in targets:
    out["repos"].append({"repo": repo, "ref": ref, "local_head": base, "tree_truncated": truncated, "code_files_read": len(files)})
    print(f"{repo}: {ref} against local {base}: new or changed code files {len(files)} (remote tree truncated: {truncated})")
    for f in files:
        src = sh("gh", "api", f"repos/scores-patch-points/{repo}/contents/{f}?ref={ref}", "-H", "Accept: application/vnd.github.raw+json")
        if not WRITE.search(src):
            continue
        cells = sorted({m.group(0) for m in CELL.finditer(src)} & set(never))
        if cells:
            lines = [(i, l.strip()[:150]) for i, l in enumerate(src.splitlines(), 1) if any(c in l for c in cells)]
            out["hits"].append({"repo": repo, "file": f, "silent_cells": cells, "lines": lines[:6]})
for h in out["hits"]:
    print(f"\n{h['repo']}/{h['file']}  silent cells named: {h['silent_cells']}")
    for i, l in h["lines"][:4]:
        print(f"   L{i}: {l}")
json.dump(out, open(sys.argv[2], "w"), indent=1, ensure_ascii=False)
