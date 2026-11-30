# The candidate self-scores. Each takes {method: values} for one language and returns {method: score}.
import numpy as np


def _z(d):
    v = np.array(list(d.values()), float)
    return {k: (x - v.mean()) / (v.std() + 1e-12) for k, x in d.items()}


def _col(r, k):
    return {m: v[k] for m, v in r.items()}


def _sum(*ds):
    return {m: sum(d[m] for d in ds) for m in ds[0]}


def _neg(d):
    return {m: -x for m, x in d.items()}


def _lift(r):
    return {m: v["locality"] - r["identity"]["locality"] for m, v in r.items()}


FORM_LICENCES = {
    "locality": _lift,
    "newword": lambda r: _neg(_col(r, "newword")),
    "coh_beside": lambda r: _col(r, "coh_beside"),
    "coh_topic": lambda r: _col(r, "coh_topic"),
    "coh_both": lambda r: _sum(_col(r, "coh_beside"), _col(r, "coh_topic")),
    "z(coh_both)+z(newword)": lambda r: _sum(_z(_sum(_col(r, "coh_beside"), _col(r, "coh_topic"))), _z(_neg(_col(r, "newword")))),
    "z(coh_topic)+z(newword)": lambda r: _sum(_z(_col(r, "coh_topic")), _z(_neg(_col(r, "newword")))),
    "z(coh_beside)+z(newword)": lambda r: _sum(_z(_col(r, "coh_beside")), _z(_neg(_col(r, "newword")))),
    "z(coh_both)+z(locality)": lambda r: _sum(_z(_sum(_col(r, "coh_beside"), _col(r, "coh_topic"))), _z(_lift(r))),
}


def _at(r, k, m):
    return {n: v[k][m] for n, v in r.items()}


GROUND_LICENCES = {}
for _k in ("frame", "lex"):
    for _m in ("50", "100", "200"):
        GROUND_LICENCES[f"{_k}@{_m}"] = lambda r, k=_k, m=_m: _at(r, k, m)
    GROUND_LICENCES[f"{_k} mean"] = lambda r, k=_k: _sum(*[_at(r, k, m) for m in ("50", "100", "200")])
GROUND_LICENCES["z(frame)+z(lex)"] = lambda r: _sum(*[_z(_at(r, k, m)) for k in ("frame", "lex") for m in ("50", "100", "200")])
