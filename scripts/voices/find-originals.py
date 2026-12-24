#!/usr/bin/env python3
"""Where the original of every transcribed work can be got again, so it can be transcribed afresh one day (LP25).

For each sound address in the queues (manifests/voices/<collection>.json) and in manifests/spoken-accounts-manifest.json this asks the
Internet Archive's public look-up whether it holds a copy, and writes manifests/voices/originals.json: address -> archive copy.
It only looks; it saves nothing to the archive. No copy is written as a gap with the date it was looked for, and is asked again
on another day. Where the holder gives a recording more than one address, a copy of any of them counts, and says which. Answers that found a copy are not asked twice.

    python3 scripts/voices/find-originals.py
"""
import concurrent.futures as cf, datetime, glob, json, os, time, urllib.parse, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OUT = os.path.join(ROOT, "manifests", "voices", "originals.json")
UA = "Zenodotus live_priors corpus builder (non-commercial research)"


def look(url):
    today = datetime.date.today().isoformat()
    for n in range(4):
        try:
            u = "https://archive.org/wayback/available?" + urllib.parse.urlencode({"url": url})
            d = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=40))
            c = d.get("archived_snapshots", {}).get("closest") or {}
            if c.get("available") and c.get("status") == "200":
                # "id_" after the date asks for the file as it was received, without the archive's page around it
                return {"archive_copy": c["url"].replace("http://", "https://", 1).replace(c["timestamp"] + "/", c["timestamp"] + "id_/", 1), "looked": today}
            return {"archive_copy": None, "gap": "no copy found at the Internet Archive", "looked": today}
        except Exception as e:
            err = type(e).__name__
            time.sleep(4 * 2 ** n)
    return {"archive_copy": None, "gap": f"the look-up did not answer ({err})", "looked": today}


def main():
    have = json.load(open(OUT, encoding="utf8")) if os.path.exists(OUT) else {}
    want, also, today = set(), {}, datetime.date.today().isoformat()
    for f in glob.glob(os.path.join(ROOT, "manifests", "voices", "*.json")):
        q = json.load(open(f, encoding="utf8"))
        for x in q.get("items", []):
            want.add(x["audio"])
            also[x["audio"]] = x.get("also_at", [])
    m = json.load(open(os.path.join(ROOT, "manifests", "spoken-accounts-manifest.json"), encoding="utf8"))
    want |= {p["sound"] for p in m["pulled"] if p.get("sound", "unknown") != "unknown"}
    settled = lambda h: h and (h.get("archive_copy") or (h["looked"] == today and "did not answer" not in h["gap"]))
    ask = sorted(u for u in want if not settled(have.get(u)))

    def either(u):
        first = look(u)
        for other in [] if first["archive_copy"] else also.get(u, []):
            r = look(other)
            if r["archive_copy"]:
                return {**r, "archive_copy_of": other}
        return first
    with cf.ThreadPoolExecutor(4) as pool:
        for u, r in zip(ask, pool.map(either, ask)):
            have[u] = r
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT + ".part", "w", encoding="utf8") as f:
        json.dump(dict(sorted(have.items())), f, ensure_ascii=False, indent=1)
        f.write("\n")
    os.replace(OUT + ".part", OUT)
    print(len(want), "originals,", sum(bool(have[u]["archive_copy"]) for u in want), "with an archive copy,", len(ask), "asked")


if __name__ == "__main__":
    main()
