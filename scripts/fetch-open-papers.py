#!/usr/bin/env python3
"""Good open papers from every field of science: 05-academic-papers/open-papers.

Two parts. `major/`: about 40 of the most cited open papers in each of 26 fields, whatever kind of paper they are; a reader
can draw the methods out of good work. Beside it, about 300 more chosen by kind (meta-analyses, trials, replications,
proofs, null results, retraction notices ...), because the most cited papers alone would show few of those.

Where from: PubMed Central's open-access dataset (pmc-oa-opendata.s3.amazonaws.com), which NLM publishes for reuse.
A paper is stored only when three things agree: OpenAlex or Europe PMC lists it as CC BY or public domain, PMC's own
record says CC BY or CC0, and the licence printed inside the paper itself says so, with no NC or ND anywhere in it.
Text only. Figures are left out, and so is any caption or table that says it is used by permission.

    python3 scripts/fetch-open-papers.py [--cache ~/.cache/zenodotus/methods-papers]

OpenAlex allows about $0.10 a day without a key (one search is $0.001), so answers are cached and never asked twice.
"""
import argparse, collections, concurrent.futures as cf, datetime, hashlib, json, os, re, sys, time
import urllib.parse, urllib.request
import xml.etree.ElementTree as ET

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SHELF = "05-academic-papers/open-papers"
S3 = "https://pmc-oa-opendata.s3.amazonaws.com/"
UA = {"User-Agent": "Zenodotus live_priors corpus builder (non-commercial research)"}
TODAY = datetime.date.today().isoformat()
# kind: (how many, what the title must say). The numbers are a balance of kinds, not a measure of worth.
OPENALEX = {
    "meta-analysis": (45, '"meta-analysis"'),
    "systematic-review": (25, '"systematic review"'),
    "randomised-trial": (30, '"randomized controlled trial" OR "randomised controlled trial"'),
    "registered-report": (25, '"registered report" OR "registered replication"'),
    "replication": (25, '"replication study" OR "direct replication" OR "conceptual replication"'),
    "cohort": (20, '"cohort study"'),
    "field-study": (20, '"field experiment" OR "field study"'),
    "qualitative": (20, '"qualitative study" OR "interview study" OR "ethnography"'),
    "simulation": (20, '"simulation study" OR "agent-based model"'),
    "proof": (20, '"theorem" OR "conjecture"'),
    "null-result": (15, '"null results" OR "negative results" OR "null findings"'),
}
EUROPEPMC = {
    "methods-paper": (20, 'PUB_TYPE:"methods-article"'),
    "retraction-notice": (15, 'PUB_TYPE:"Retraction of Publication"'),
}
# elsewhere "theorem" is a figure of speech, and "negative results" are test results
FIELDS = {"proof": {"Mathematics", "Computer Science", "Physics and Astronomy", "Economics, Econometrics and Finance", "Decision Sciences", "Engineering"}}
DROP = {"null-result": re.compile(r"(?i)false.negative|(breast|lung|gastric) cancer|lymph node")}
OK = re.compile(r"creativecommons\.org/(licenses/by/\d|publicdomain/(zero|mark)/)")
BAD = re.compile(r"creativecommons\.org/licenses/by-|(?i:non-?commercial|no.?derivatives)")
PERMISSION = re.compile(r"(?i)with (the )?(kind )?permission|used by permission|reproduced from|©|copyright")


def get(url, tries=4):
    for n in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read().decode("utf8", "replace")
        except Exception as e:
            if n == tries - 1 or getattr(e, "code", 0) in (403, 404):
                raise
            time.sleep(3 * 2 ** n)


def spread(pool, quota, per_journal=3):
    """Take turns over the fields, most cited first; a cap on any one journal, no period over half."""
    out, journals, periods = [], collections.Counter(), collections.Counter()
    period = lambda y: 0 if (y or 0) < 2013 else 1 if y < 2019 else 2
    want = quota * 2      # spares for papers whose own licence says no
    while len(out) < want and any(pool.values()):
        for f in sorted(pool):
            while pool[f]:
                r = pool[f].pop(0)
                if journals[r["journal"]] >= per_journal or periods[period(r["year"])] >= want * .5:
                    continue
                journals[r["journal"]] += 1
                periods[period(r["year"])] += 1
                out.append(r)
                break
            if len(out) >= want:
                break
    return out


def from_openalex(kind, quota, words):
    pool = {}
    for domain in (1, 2, 3, 4):   # life, social, physical, health
        q = {"filter": f"locations.source.id:S2764455111,best_oa_location.license:cc-by|public-domain,is_retracted:false,primary_topic.domain.id:{domain},title.search:{words}",
             "sort": "cited_by_count:desc", "per-page": 100, "select": "id,ids,title,publication_year,cited_by_count,language,primary_topic,primary_location"}
        for w in json.loads(get("https://api.openalex.org/works?" + urllib.parse.urlencode(q)))["results"]:
            m = re.search(r"(\d+)/?$", w["ids"].get("pmcid") or "")
            field = ((w.get("primary_topic") or {}).get("field") or {}).get("display_name")
            if not m or not field or (kind in FIELDS and field not in FIELDS[kind]) or (kind in DROP and DROP[kind].search(w["title"] or "")):
                continue
            pool.setdefault(field, []).append(dict(pmcid="PMC" + m[1], title=w["title"], year=w["publication_year"], cited=w["cited_by_count"], field=field,
                                                   journal=((w["primary_location"] or {}).get("source") or {}).get("display_name")))
        time.sleep(1)
    return spread(pool, quota)


def from_field(kind, quota, field):
    """The most cited open papers of one field; at most an eighth of them from one journal (before the licence check)."""
    pool = []
    for page in (1, 2):
        q = {"filter": f"locations.source.id:S2764455111,best_oa_location.license:cc-by|public-domain,is_retracted:false,primary_topic.field.id:{field}",
             "sort": "cited_by_count:desc", "per-page": 100, "page": page, "select": "id,ids,title,publication_year,cited_by_count,primary_topic,primary_location"}
        for w in json.loads(get("https://api.openalex.org/works?" + urllib.parse.urlencode(q)))["results"]:
            m = re.search(r"(\d+)/?$", w["ids"].get("pmcid") or "")
            if m:
                pool.append(dict(pmcid="PMC" + m[1], title=w["title"], year=w["publication_year"], cited=w["cited_by_count"], field=w["primary_topic"]["field"]["display_name"],
                                 journal=((w["primary_location"] or {}).get("source") or {}).get("display_name")))
        time.sleep(1)
    return spread({"one": pool}, quota, quota // 4)


def from_europepmc(kind, quota, query):
    q = {"query": f'{query} AND OPEN_ACCESS:y AND LICENSE:"cc by" AND SRC:MED AND IN_PMC:y', "sort": "CITED desc", "pageSize": 1000, "format": "json", "resultType": "lite"}
    pool = {"unknown": []}
    for r in json.loads(get("https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + urllib.parse.urlencode(q)))["resultList"]["result"]:
        if r.get("pmcid"):
            pool["unknown"].append(dict(pmcid=r["pmcid"], title=r.get("title"), year=int(r["pubYear"]), cited=r.get("citedByCount"), field="unknown", journal=r.get("journalTitle")))
    return spread(pool, quota * 2 if kind == "retraction-notice" else quota)


def read_paper(pmcid, cache):
    """(record, None) or (None, why not). The licence printed in the paper decides."""
    versions = sorted(set(re.findall(r"<Prefix>(PMC\d+\.\d+)/", get(f"{S3}?list-type=2&prefix={pmcid}.&delimiter=/"))), key=lambda v: -int(v.split(".")[1]))
    if not versions:
        return None, "not in PMC's open dataset"
    v = versions[0]           # the newest version only: an older one may have been corrected
    meta = json.loads(get(f"{S3}metadata/{v}.json"))
    if meta["license_code"] not in ("CC BY", "CC0"):
        return None, f"PMC's record says {meta['license_code']}"
    if meta["is_retracted"]:
        return None, "retracted"
    f = os.path.join(cache, v + ".xml")
    if not os.path.exists(f):
        x = get(f"{S3}{v}/{v}.xml")
        with open(f, "w", encoding="utf8") as h:
            h.write(x)
    x = open(f, encoding="utf8").read()
    front = re.search(r"<article-meta.*?</article-meta>", x, re.S)
    licence = " ".join(re.findall(r"<license\b.*?</license>", front[0], re.S)) if front else ""
    if not OK.search(licence) or BAD.search(licence):
        return None, "the licence printed in the paper does not say CC BY or public domain"
    if "<body" not in x:
        return None, "no full text"
    art = ET.fromstring(x)
    am = art.find(".//article-meta")
    plain = lambda e: " ".join("".join(e.itertext()).split()) if e is not None else None
    held_back = [0]
    body = []
    for part, head in ((am.find("abstract"), "Abstract"), (art.find("body"), None)):
        if part is not None:
            if head:
                body.append("## " + head)
            walk(part, body, 2, held_back)
    for sub in art.findall("sub-article"):     # published peer review, where the journal prints it
        body.append("## " + (plain(sub.find(".//article-title")) or "Published with the paper"))
        if sub.find("body") is not None:
            walk(sub.find("body"), body, 3, held_back)
    people = []
    for c in am.findall(".//contrib[@contrib-type='author']"):
        n = c.find(".//name")
        people.append(" ".join(filter(None, (n.findtext("given-names"), n.findtext("surname")))) if n is not None else plain(c.find("collab")) or "unknown")
    lic_url = re.search(r"https?://creativecommons\.org/[\w./-]+", licence)
    lic_el = am.find(".//license")
    return dict(version=v, doi=am.findtext("article-id[@pub-id-type='doi']") or "unknown", title=plain(am.find(".//article-title")) or None, authors=people or ["unknown"],
                language=art.get("{http://www.w3.org/XML/1998/namespace}lang") or "unknown", licence=meta["license_code"], licence_url=lic_url[0].rstrip(".") if lic_url else "unknown",
                licence_said=plain(lic_el), references=len(art.findall(".//ref-list/ref")), held_back=held_back[0], sha256=hashlib.sha256(x.encode("utf8")).hexdigest(), text="\n\n".join(body)), None


def words_of(e):
    """Running text of an element; a formula is given as TeX where the paper carries it."""
    out = [e.text or ""]
    for c in e:
        tag = c.tag.split("}")[-1]
        if tag in ("inline-formula", "disp-formula"):
            tex = c.find(".//tex-math")
            if tex is not None and tex.text:
                t = re.sub(r"(?s).*\\begin\{document\}|\\end\{document\}.*", "", tex.text).strip()
                out.append(f" {t} ")
            else:
                out.append(" " + "".join(c.itertext()) + " ")
        elif tag not in ("fig", "table-wrap", "graphic", "inline-graphic", "media", "object-id"):
            out.append(words_of(c))
        out.append(c.tail or "")
    return "".join(out)


def walk(e, out, depth, held_back):
    for c in e:
        tag = c.tag.split("}")[-1]
        if tag == "title":
            out.append("#" * min(depth, 6) + " " + " ".join(words_of(c).split()))
        elif tag in ("p", "disp-formula", "disp-quote", "verse-group", "preformat"):
            t = words_of(c) if tag != "disp-formula" else words_of_formula(c)
            if t.strip():
                out.append(" ".join(t.split()))
            for inner in c.iter():
                if inner is not c and inner.tag in ("table-wrap", "fig"):
                    walk_float(inner, out, held_back)
        elif tag in ("table-wrap", "fig"):
            walk_float(c, out, held_back)
        elif tag in ("list", "def-list"):
            for i in c.iter():
                if i.tag in ("list-item", "def-item"):
                    out.append("- " + " ".join(words_of(i).split()))
        elif tag in ("sec", "boxed-text", "fig-group", "table-wrap-group", "statement", "app", "abstract"):
            walk(c, out, depth + 1 if tag == "sec" else depth, held_back)


def words_of_formula(c):
    shell = ET.Element("p")
    shell.append(c)
    keep, c.tail = c.tail, None
    t = words_of(shell)
    c.tail = keep
    return t


def walk_float(c, out, held_back):
    everything = " ".join("".join(c.itertext()).split())
    if PERMISSION.search(everything):
        held_back[0] += 1
        out.append(f"[{'Table' if c.tag == 'table-wrap' else 'Figure'} left out: it says it is someone else's, used by permission.]")
        return
    cap = c.find("caption")
    label = " ".join(filter(None, (c.findtext("label"), " ".join(words_of(cap).split()) if cap is not None else "")))
    out.append(("Table: " if c.tag == "table-wrap" else "Figure (picture not held): ") + label)
    rows = ["\t".join(" ".join(words_of(d).split()) for d in tr if d.tag in ("td", "th")) for tr in c.iter("tr")]
    if rows:
        out.append("\n".join(rows))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", default=os.path.expanduser("~/.cache/zenodotus/methods-papers"))
    cache = ap.parse_args().cache
    os.makedirs(os.path.join(cache, "candidates"), exist_ok=True)
    man = dict(source="PubMed Central Open Access Subset, U.S. National Library of Medicine", source_url=S3, license="per paper: CC BY or public domain, as printed in the paper",
               fetched_at=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), chosen_by="scripts/fetch-open-papers.py: citation order within a field, spread over fields, journals and years",
               note="NLM is the source of these texts, not their endorser. This copy is not kept current: check PMC for corrections and retractions.",
               wanted={}, pulled=[], rejected=[], gaps=[])
    seen = set()
    kinds = {**{k: (from_openalex, *v) for k, v in OPENALEX.items()}, **{k: (from_europepmc, *v) for k, v in EUROPEPMC.items()},
             **{f"major/{f}": (from_field, 40, f) for f in range(11, 37)}}   # OpenAlex's 26 fields
    for kind, (find, quota, query) in kinds.items():
        f = os.path.join(cache, "candidates", kind.replace("/", "-") + ".json")
        if not os.path.exists(f):
            c = find(kind, quota, query)
            json.dump(c, open(f, "w", encoding="utf8"), ensure_ascii=False, indent=1)
        cands = [c for c in json.load(open(f, encoding="utf8")) if c["pmcid"] not in seen]

        def attempt(c):
            try:
                return read_paper(c["pmcid"], cache)
            except Exception as e:
                return None, f"could not be read: {type(e).__name__} {e}"[:200]
        with cf.ThreadPoolExecutor(8) as pool:
            got = list(zip(cands, pool.map(attempt, cands)))
        good = [(c, r) for c, (r, why) in got if r]
        man["rejected"] += [dict(id=c["pmcid"], kind=kind, title=c["title"], reason=why) for c, (r, why) in got if not r]
        if kind != "retraction-notice":      # the library's floor; a notice is whole at any length
            man["rejected"] += [dict(id=c["pmcid"], kind=kind, title=c["title"], reason="under the 600-word floor") for c, r in good if len(r["text"].split()) < 600]
            good = [g for g in good if len(g[1]["text"].split()) >= 600]
        if kind == "retraction-notice":      # the longest notices are the ones that say what went wrong
            good.sort(key=lambda g: -len(g[1]["text"]))
        man["wanted"][kind] = quota
        for c, r in good[:quota]:
            seen.add(c["pmcid"])
            n = len(r["text"].split())
            folder = "major/" + re.sub(r"[^a-z]+", "-", c["field"].lower()) if kind.startswith("major/") else kind
            path = f"{SHELF}/{folder}/{r['version']}.txt"
            h = dict(title=r["title"] or c["title"] or "unknown", authors=r["authors"], journal=c["journal"] or "unknown", year=c["year"], doi=r["doi"], pmcid=r["version"], kind="major" if kind.startswith("major/") else kind, field=c["field"], cited_by=c["cited"],
                     source="PubMed Central (U.S. National Library of Medicine)", source_url=f"https://pmc.ncbi.nlm.nih.gov/articles/{r['version'].split('.')[0]}/", sha256=r["sha256"],
                     license=r["licence"], license_url=r["licence_url"], license_said=r["licence_said"], license_tier="open", changes="text taken out of the publisher's XML; pictures and the reference list left out",
                     references=r["references"], left_out_as_third_party=r["held_back"], retraction_status=f"not marked retracted in PMC on {TODAY}" if kind != "retraction-notice" else "this is the notice, not the retracted paper",
                     language=r["language"], collection=f"{SHELF}/{folder}", retrieved=TODAY, words=n)
            if n < 600:
                h["floor_exempt"] = "a whole notice as published"
            os.makedirs(os.path.join(ROOT, SHELF, folder), exist_ok=True)
            with open(os.path.join(ROOT, path), "w", encoding="utf8") as o:
                o.write("---\n" + "".join(f"{k}: {json.dumps(v, ensure_ascii=False)}\n" for k, v in h.items()) + "---\n\n" + r["text"] + "\n")
            man["pulled"].append({"file": path, **h})
        kept = min(len(good), quota)
        if kept < quota:
            man["gaps"].append(dict(kind=kind, type="fewer_than_wanted", wanted=quota, got=kept))
        print(f"{kind:18} {kept}/{quota}  tried {len(cands)}", flush=True)
    with open(os.path.join(ROOT, "manifests", "open-papers-manifest.json"), "w", encoding="utf8") as o:
        json.dump(man, o, ensure_ascii=False, indent=1)
    print(len(man["pulled"]), "papers,", sum(p["words"] for p in man["pulled"]), "words,", len(man["rejected"]), "refused")


if __name__ == "__main__":
    main()
