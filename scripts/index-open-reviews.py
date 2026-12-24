#!/usr/bin/env python3
"""Every openly licensed meta-analysis and systematic review in PubMed Central, by number: the way to the rest of the
open papers on 25-mixed. Writes pointers/open-reviews.tsv (PMC number, year, times cited).

Source: Europe PMC's public search (no key), CC BY or CC0 full texts only. Any one of them can be read at
https://pmc.ncbi.nlm.nih.gov/articles/<PMC number>/ ; check the licence printed in the paper before keeping it.
"""
import concurrent.futures as cf, datetime, json, os, time, urllib.parse, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
Q = '(PUB_TYPE:"meta-analysis" OR PUB_TYPE:"systematic review") AND OPEN_ACCESS:y AND IN_PMC:y AND (LICENSE:"cc by" OR LICENSE:"cc0")'
YEAR = datetime.date.today().year


def ask(query, cursor="*", size=1000):
    u = "https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + urllib.parse.urlencode(dict(query=query, format="json", resultType="lite", pageSize=size, cursorMark=cursor))
    for n in range(5):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Zenodotus live_priors corpus builder (non-commercial research)"}), timeout=60))
        except Exception:
            if n == 4:
                raise
            time.sleep(3 * 2 ** n)


def year(span):
    rows, cursor, q = {}, "*", f"{Q} AND PUB_YEAR:{span}"
    while True:
        d = ask(q, cursor)
        for r in d["resultList"]["result"]:
            if r.get("pmcid"):
                rows[r["pmcid"]] = (r.get("pubYear", "unknown"), r.get("citedByCount", "unknown"))
        if d.get("nextCursorMark") in (None, cursor) or not d["resultList"]["result"]:
            print(span, d["hitCount"], len(rows), flush=True)
            return rows
        cursor = d["nextCursorMark"]


total, rows = ask(Q, size=1)["hitCount"], {}
with cf.ThreadPoolExecutor(4) as pool:
    for part in pool.map(year, ["[1000 TO 2012]"] + [str(y) for y in range(2013, YEAR + 2)]):
        rows.update(part)
with open(os.path.join(ROOT, "pointers", "open-reviews.tsv"), "w") as f:
    f.write(f"# Europe PMC, {datetime.date.today()}; query: {Q}; {total} found, {len(rows)} listed\npmcid\tyear\tcited_by\n")
    f.writelines(f"{k}\t{y}\t{c}\n" for k, (y, c) in sorted(rows.items(), key=lambda x: int(x[0][3:])))
print(total, "found,", len(rows), "listed")
