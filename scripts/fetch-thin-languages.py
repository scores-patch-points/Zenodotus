#!/usr/bin/env python3
"""More text for languages the library held almost nothing in but the Universal Declaration of Human Rights.
Read and chosen 2026-12-28. Each package names its host, licence and what was left out; the manifest
(manifests/thin-languages-manifest.json) lists every file, every refusal and every gap.

  package       language                 host and licence
  jv-wikisource Javanese (jv)            jv.wikisource.org dump: Kajawèn 1927 (Balai Pustaka), Candrakanta 1901, Serat Selarasa (1804 MS)
                                         public-domain works; Wikisource transcription CC BY-SA 4.0
  gdl           Javanese (jv), Pashto    Global Digital Library (content.digitallibrary.io) EPUBs, each book CC BY / BY-SA / BY-NC(-SA) 4.0
                (ps)                     as the library labels it; pictures not kept, credit pages kept in the manifest
  quc           K'iche' (quc)            Project Gutenberg #15309 Rabinal-Achi (Brasseur 1862, public domain);
                                         Multepal popolwuj-original (MIT): the K'iche' column of Ximénez's Popol Wuj manuscript
  yue           Cantonese (yue)          zh.wikisource (CC BY-SA 4.0, works public domain): 俗話傾談, 粵謳;
                                         Hambaanglaang graded readers (CC BY 4.0, written in Cantonese);
                                         HKCanCor, Luke Kang-Kwong (CC BY 4.0): the recorded conversations, not the radio programmes
  si-wikisource Sinhala (si)             wikisource.org (multilingual) dump: Saddharmaratnavaliya, 13th century; CC BY-SA 4.0 transcription
  gsw           Swiss German (gsw)       alemannic Wikisource (als.wikipedia.org, Text: pages) dump: Rudolf von Tavel 1901, Paul Haller 1912 and
                                         1916, Simon Gfeller 1927; public domain; CC BY-SA 4.0 transcription
  jeli          Bambara (bm)             RobotsMali jeli-asr (github.com/robotsmali-ai/jeli-asr, CC BY 4.0): griots' talk transcribed
                                         by hand, the source's own French beside it as .fr.txt
  langas        Guarani (gn)             LANGAS, Corpus diacrónico del guaraní (langas.cnrs.fr, CC BY-NC-SA 2.0 FR): letters by Guarani
                                         cabildos, caciques and townspeople, 1630-1813, with the period Spanish beside them as .es.txt
  gu-wikisource Gujarati (gu)            gu.wikisource dump: Meghani, Saurashtra ni Rasdhar 1 (1923); Gandhi, Maro jel no anubhav (1922);
                                         Ramanbhai Nilkanth, Bhadrambhadra (1900); public domain; CC BY-SA 4.0 transcription
  mk-wikisource Macedonian (mk)          mk.wikisource dump: Misirkov, За македонцките работи (1903, his own spelling, proofread pages);
                                         Chernodrinski, Македонска крвава свадба (1900)
  gutenberg-sv  Swedish (sv)             Project Gutenberg #48961 Ester Blenda Nordström, En piga bland pigor (1914); #31047 Strindberg,
                                         Tjensteqvinnans son (1886); public domain

Terms read 2026-12-28: robots.txt of every host used; licence files of each repository; GDL, Hambaanglaang and
LANGAS licence statements (see terms_read in the manifest). Wikimedia text comes from the public dumps, not the API.
Requests: one at a time, generic user agent, 1.5 s apart (3 s for LANGAS, a small institutional host).
Cap: whole works only, chosen by hand in this file; nothing is crawled.

    python3 scripts/fetch-thin-languages.py --cache <dir>            # build from what is cached
    python3 scripts/fetch-thin-languages.py --cache <dir> --fetch    # first fetch what is missing (about 340 MB, mostly dumps)
"""
import argparse, bz2, datetime, glob, hashlib, html, io, json, os, re, subprocess, sys, time, urllib.request, zipfile
import xml.etree.ElementTree as ET

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
MIXED = "25-mixed"   # LP24: works go to 25-mixed/<first two hex of sha256(name)>/name.txt (scripts/lib/mixed-shelf.mjs)
TODAY = datetime.date.today().isoformat()
UA = "Zenodotus live_priors corpus builder (non-commercial research)"
BYSA = ("CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/")
BY = ("CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/")
DUMPS = {w: f"https://dumps.wikimedia.org/{w}/latest/{w}-latest-pages-articles.xml.bz2" for w in ("jvwikisource", "mkwikisource", "guwikisource", "alswiki", "sourceswiki")}
GIT = {"jeli-asr": ("https://github.com/robotsmali-ai/jeli-asr", "de2a6028bbd48aa3b36fa326d906b360f38388fb"),
       "hkcancor": ("https://github.com/fcbond/hkcancor", "39aeadf920e0b5ca93d0ad7792c59e740e7bdd65"),
       "storybooks-hbl": ("https://github.com/global-asp/storybooks-hbl", "9dce398b0ebcf4431926dc4b12fd4ccf9e438a70")}
POPOL = ("https://raw.githubusercontent.com/Multepal/popolwuj-original/b97020ee7ae2c877e459dcdd3e3ca31162c3f740/xom-all-flat-mod-pnums-lbids.xml", "popol/xom.xml")
GUTENBERG = {15309: "pg15309.txt", 48961: "pg48961.txt", 31047: "pg31047.txt"}
ZHWS = {"1": "俗話傾談/卷1", "2": "俗話傾談/卷2", "3": "俗話傾談/卷3", "4": "俗話傾談/卷4", "5": "俗話傾談/卷5", "6": "俗話傾談/卷6", "yueou": "粵謳"}
UNSPACED = re.compile(r"[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af\u0e00-\u0e7f]")


def repo_words(text):
    """The repository's own count (scripts/lib/corpus-util.mjs countWords): Han and kana by character / 1.5."""
    n = len(UNSPACED.findall(text))
    return len(UNSPACED.sub(" ", text).split()) + round(n / 1.5)


def sha(b):
    return hashlib.sha256(b if isinstance(b, bytes) else b.encode("utf8")).hexdigest()


def emit(man, package, name, head, body, lang, translation=None, tlang=None, floor_note="a whole work as the holder publishes it"):
    """One work: name.txt in its own language, and the source's own translation beside it if there is one (LP24)."""
    for suffix, text, l, of in ((".txt", body, lang, None), (f".{tlang}.txt", translation, tlang, lang)):
        if not text or not text.strip():
            continue
        text = re.sub(r"\n{3,}", "\n\n", text.strip()) + "\n"
        words = repo_words(text)
        h = {"title": head["title"], **{k: v for k, v in head.items() if k != "title"}, "language": l,
             "translation_of": f"{of}, {name}.txt (the source's own translation)" if of else head.get("translation_of", "none"),
             "collection": MIXED, "retrieved": TODAY, "words": words}
        if words < 600:
            h["floor_exempt"] = floor_note
        path = f"{MIXED}/{hashlib.sha256(name.encode()).hexdigest()[:2]}/{name}{suffix}"
        os.makedirs(os.path.dirname(os.path.join(ROOT, path)), exist_ok=True)
        with open(os.path.join(ROOT, path), "w", encoding="utf8") as f:
            f.write("---\n" + "".join(f"{k}: {json.dumps(v, ensure_ascii=False)}\n" for k, v in h.items()) + "---\n\n" + text)
        man["pulled"].append({"file": path, "package": package, **h})


# ---------------------------------------------------------------- fetching (only with --fetch, only what is missing)

def get(url, out, pause=1.5):
    if os.path.exists(out):
        return
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    b = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=600).read()
    with open(out + ".part", "wb") as f:
        f.write(b)
    os.replace(out + ".part", out)
    time.sleep(pause)


def fetch(c):
    for w, u in DUMPS.items():
        get(u, os.path.join(c, w + ".xml.bz2"))
    for d, (u, commit) in GIT.items():
        p = os.path.join(c, "gh", d)
        if not os.path.exists(p):
            subprocess.check_call(["git", "clone", "-q", u, p])
            subprocess.check_call(["git", "-C", p, "checkout", "-q", commit])
    get(POPOL[0], os.path.join(c, POPOL[1]))
    for n, f in GUTENBERG.items():
        get(f"https://www.gutenberg.org/cache/epub/{n}/pg{n}.txt", os.path.join(c, f))
    for k, t in ZHWS.items():
        get("https://zh.wikisource.org/w/api.php?action=query&format=json&formatversion=2&prop=revisions&rvprop=ids|timestamp|content&rvslots=main&titles="
            + urllib.parse.quote(t), os.path.join(c, "zhws", k + ".json"), 5)
    get("https://www.langas.cnrs.fr/script/langasAPI.php?corpus=1", os.path.join(c, "langas", "corpus1.json"), 3)
    for x in langas_list(c):
        for q in ("extraits", "fiche_document"):
            get(f"https://www.langas.cnrs.fr/script/langasAPI.php?{q}={x['fiche_document_id']}", os.path.join(c, "langas", f"{q}-{x['fiche_document_id']}.json"), 3)
    for lang in GDL_LANGS:
        get(f"https://content.digitallibrary.io/wp-json/content-api/v1/books?language={lang}&per_page=1000", os.path.join(c, "gdl", f"list-{lang}.json"))
        for b in gdl_books(c, lang):
            out = os.path.join(c, "gdl", "epub-text", f"{lang}-{b['h5pId']}.json")
            if os.path.exists(out):
                continue
            raw = urllib.request.urlopen(urllib.request.Request(b["epubUrl"], headers={"User-Agent": UA}), timeout=300).read()
            z = zipfile.ZipFile(io.BytesIO(raw))   # text only: the pictures are not kept
            json.dump(dict(sha256=sha(raw), bytes=len(raw), files={n: z.read(n).decode("utf8", "replace") for n in z.namelist() if n.endswith((".xhtml", ".opf"))}),
                      open(out, "w"), ensure_ascii=False)
            time.sleep(1.5)


def dump_pages(c, wiki, pattern):
    """{title: [ns, revid, timestamp, wikitext]} for the pages of a dump whose title matches, cached beside the dump."""
    cache = os.path.join(c, f"{wiki}-{sha(pattern)[:12]}.json")
    if os.path.exists(cache):
        return json.load(open(cache))
    rx, out = re.compile(pattern), {}
    for _, el in ET.iterparse(bz2.open(os.path.join(c, wiki + ".xml.bz2")), events=("end",)):
        if el.tag.rsplit("}", 1)[-1] != "page":
            continue
        t = el.find("{*}title").text
        if rx.search(t):
            r = el.find("{*}revision")
            out[t] = [el.find("{*}ns").text, r.find("{*}id").text, r.find("{*}timestamp").text, r.find("{*}text").text or ""]
        el.clear()
    json.dump(out, open(cache, "w"), ensure_ascii=False)
    return out


# ---------------------------------------------------------------- wiki markup to plain text

KEEP_LAST = {"center", "c", "block center", "big", "larger", "x-larger", "xx-larger", "small", "smaller", "sc", "u", "nowrap", "right", "left",
             "align", "jawa", "javanese", "fs", "font-size", "uc", "lang", "sm", "x-smaller", "bold", "i", "hi", "float right", "float left",
             "rh", "centre", "ts?", "dhr?", "tooltip"}
DROP = {"header", "header2", "nop", "reflist", "rule", "clear", "ts", "css image crop", "digarap", "sastra", "javanese script", "jawa-div",
        "block center/s", "block center/e", "pagequality", "runningheader", "defaultsort", "autor-js-70", "јс-70", "автор-јс-70", "dhr",
        "custom rule", "smallrefs", "references", "pd-old", "textquality", "anchor", "dotted toc page listing", "toc", "-", "missing table",
        "img float", "overfloat image", "shoulder heading", "multicol", "multicol-break", "multicol-end", "nopt", "bar", "dotted tab", "header3",
        "clear left", "clear right", "c/s", "c/e", "hws", "hwe", "sm/s", "sm/e", "blank line", "nbsp", "spaces", "gap"}
DROPPED = {}


def template(inner):
    parts = inner.split("|")
    name = parts[0].strip().lower().replace("_", " ")
    args = [p for p in parts[1:] if "=" not in p.split("|")[0][:25] or not re.match(r"^\s*[\w\- ]+\s*=", p)]
    if name in ("gap", "nbsp", "spaces"):
        return " "
    if name == "*":                       # 俗話傾談: the author's own comment between the lines
        return "〔" + "|".join(parts[1:]).strip() + "〕"
    if name in ("સ-મ", "rh", "running header"):
        return " ".join(p.strip() for p in parts[1:] if p.strip() and "=" not in p[:12])
    if name.startswith("jawa") and name != "jawa-div":
        return args[-1] if args else ""
    if name in ("jawa-div",):
        return "|".join(parts[1:])
    if name in KEEP_LAST or name.startswith(("block center", "font", "larger", "smaller")):
        return args[-1] if args else ""
    if name in DROP or name.startswith(("header", "dhr", "c/", "block center/", "pd-", "author")):
        return ""
    DROPPED[name] = DROPPED.get(name, 0) + 1
    return ""


def wiki_plain(t):
    t = re.sub(r"<noinclude>.*?</noinclude>", "", t, flags=re.S)
    t = re.sub(r"<!--.*?-->", "", t, flags=re.S)
    t = re.sub(r"<ref[^>/]*/>|<ref[^>]*>.*?</ref>", "", t, flags=re.S)
    t = re.sub(r"<gallery[^>]*>.*?</gallery>", "", t, flags=re.S)
    t = re.sub(r"<pages[^>]*/?>", "", t)
    t = re.sub(r"<section[^>]*/>", "", t)
    t = re.sub(r"__[A-Z]+__", "", t)
    while True:
        t2 = re.sub(r"\{\{([^{}]*)\}\}", lambda m: template(m.group(1)), t)
        if t2 == t:
            break
        t = t2
    t = re.sub(r"\[\[(?:[^\]|:]*:)?(?:Image|File|Datei|Barkas|ચિત્ર|Слика|Податотека|Category|Kategori|Kategorie|Категорија|વર્ગ|Category)[^\]]*(\]\][^\[]*?)?\]\]", "", t, flags=re.I)
    t = re.sub(r"\[\[(?:Category|Kategori|Kategorie|Категорија|વર્ગ):[^\]]*\]\]", "", t, flags=re.I)
    t = re.sub(r"\[\[[^\]|]*\|([^\]]*)\]\]", r"\1", t)
    t = re.sub(r"\[\[:?([^\]]*)\]\]", r"\1", t)
    t = re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", t)
    t = re.sub(r"<br\s*/?>", "\n", t, flags=re.I)
    t = re.sub(r"</?[a-zA-Z][^>]*>", "", t)
    t = t.replace("'''", "").replace("''", "")
    t = re.sub(r"^(=+)\s*(.*?)\s*\1\s*$", r"\2", t, flags=re.M)
    lines = []
    for ln in t.split("\n"):
        s = ln.strip()
        if re.match(r"^(\{\||\|\}|\|-|\|\+)", s):
            continue
        if s.startswith(("|", "!")):
            s = re.sub(r'^[|!]\s*(?:[a-z\-]+="[^"]*"\s*)*\|?', "", s)
            lines.extend(x.strip() for x in re.split(r"\|\|", s))
            continue
        lines.append(ln.rstrip())
    t = html.unescape("\n".join(lines)).replace("\u00a0", " ")
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def pages_text(pages, index, lo, hi, digits=None):
    """Join proofread scan pages lo..hi of an index (Page: namespace, any local name)."""
    by = {}
    for k, v in pages.items():
        if index + "/" not in k:
            continue
        n = k.rsplit("/", 1)[1]
        if digits:
            n = n.translate(digits)
        if n.isdigit():
            by[int(n)] = v
    got = [n for n in range(lo, hi + 1) if n in by]
    missing = [n for n in range(lo, hi + 1) if n not in by]
    text = "\n\n".join(wiki_plain(by[n][3]) for n in got)
    text = re.sub(r"(\S)-\n\n(\S)", r"\1\2", text)          # a word broken over a page turn
    return text, [by[n] for n in got], missing


def wikihead(wiki, title, rev, url_base, extra):
    return dict(title=extra.pop("title"), source=f"{wiki} (Wikimedia dump)", source_url=url_base + urllib.parse.quote(title.replace(" ", "_")),
                source_revision=rev, received_format="wikitext from the Wikimedia dump, markup removed by this script", **extra)


# ---------------------------------------------------------------- packages

def jv_wikisource(c, man):
    p = dump_pages(c, "jvwikisource", r"^(Kajawen 0(06|21|26|31|34|35)|Candrakanta/1901/06|ꦱꦼꦫꦠ꧀ꦱꦺꦭꦫꦱ/0[1-5])$")
    lic = dict(license="public domain work; Wikisource transcription " + BYSA[0], license_url=BYSA[1], license_tier="open")
    base = "https://jv.wikisource.org/wiki/"
    for k in sorted(p):
        if not k.startswith("Kajawen"):
            continue
        no = k.split()[1]
        text = wiki_plain(p[k][3]).replace("[Grafik]", "")
        emit(man, "jv-wikisource", f"jv-kajawen-1927-{no}", wikihead("jv.wikisource.org", k, p[k][1], base, dict(
            title=f"Kajawèn, ăngka {int(no)} (1927)", author="the editors of Kajawèn and their correspondents, Balai Pustaka, Weltevreden", sha256=sha(p[k][3]), **lic,
            attribution="Kajawèn (Balai Pustaka, 1927); transcribed by jv.wikisource contributors", language_basis="read: Javanese, krama and ngoko, Latin spelling of the time",
            date="1927", date_basis="the masthead of the issue", place_by="Weltevreden (Batavia), Java", place_about="Java and the world", perspective_by="Javanese editors and readers writing to them",
            perspective_about="news, stories, poems in tembang, letters, advice", voice="a weekly magazine in Javanese: many writers", voice_basis="the issue itself",
            cultural_note="A colonial government publisher's magazine; written in Javanese for Javanese readers.", privacy_note="published 1927; no living people")), text, "jv")
    k = "Candrakanta/1901/06"
    emit(man, "jv-wikisource", "jv-candrakanta-1901-06", wikihead("jv.wikisource.org", k, p[k][1], base, dict(
        title="Candrakanta, 1901, issue of 1 Mulud Dal 1831 (20 June 1901)", author="Pahêman Radyapustaka, Surakarta; editor Ngabèhi Wirapustaka, and correspondents", sha256=sha(p[k][3]), **lic,
        attribution="Candrakanta (Radyapustaka, Surakarta, 1901); transcribed by jv.wikisource contributors", language_basis="read: Javanese, mostly krama",
        date="1901-06-20", date_basis="the masthead", place_by="Surakarta, Java", place_about="Surakarta and Java", perspective_by="the Radyapustaka society and its correspondents",
        perspective_about="news, language, letters", voice="a monthly paper in Javanese", voice_basis="the issue itself", cultural_note="none", privacy_note="published 1901")), wiki_plain(p[k][3]).replace("§", ""), "jv")
    parts = sorted(k for k in p if k.startswith("ꦱꦼꦫꦠ꧀"))
    text = "\n\n".join(wiki_plain(p[k][3]) for k in parts)
    emit(man, "jv-wikisource", "jv-serat-selarasa-pupuh-1-5", wikihead("jv.wikisource.org", "ꦱꦼꦫꦠ꧀ꦱꦺꦭꦫꦱ", ",".join(p[k][1] for k in parts), base, dict(
        title="Serat Selarasa, pupuh 1-5 (manuscript of 1804, British Library MSS Jav 28)", author="unknown (court poem; the manuscript is dated 1804)", sha256=sha("".join(p[k][3] for k in parts)), **lic,
        attribution="British Library MSS Jav 28; transcribed into Unicode Javanese script by jv.wikisource contributors", language_basis="read: Javanese in Javanese script, verse in tembang (macapat)",
        script="Javanese (Java)", date="1804", date_basis="the manuscript's date as Wikisource gives it (Javanese year 1804 in the header)", place_by="Java", place_about="unknown",
        perspective_by="a court poet", perspective_about="the story of Selarasa", voice="sung verse, a narrator", voice_basis="the text", cultural_note="Pupuh 1-5 of 40; the rest is at the source.",
        privacy_note="none")), text, "jv")


GDL_LANGS = ("ps", "jav-ce", "jav-ea", "jv")
GDL_CAP = {"ps": 45, "jav-ce": 30, "jav-ea": 12, "jv": 2}


def gdl_books(c, lang):
    def level(x):
        v = [int(a["name"][6:]) for a in x.get("topic") or [] if re.match(r"Level \d", a["name"])]
        return max(v or [0])
    seen, out = set(), []
    for x in sorted(json.load(open(os.path.join(c, "gdl", f"list-{lang}.json")))["books"], key=lambda x: (-level(x), int(x["h5pId"]))):
        lic = [a["name"] for a in x.get("license") or []]
        if len(out) >= GDL_CAP[lang] or not lic or any("ND" in a for a in lic) or x["title"].strip() in seen:
            continue
        seen.add(x["title"].strip())
        out.append(x)
    return out


CREDIT = re.compile(r"Story Attribution|This book was made possible|Some rights reserved|creativecommons\\.org|Asia Foundation|Let.s Read|Dipersembah|Meena Communication Initiative|digawa menyang sampeyan|Brought to you by|Kaaturake dening|Diaturake dening|Room to Read|Pratham Books|StoryWeaver|African Storybook|Sebagian hak cipta|CC-?BY")


def latin_share(s):
    letters = [ch for ch in s if ch.isalpha()]
    return sum(ch < "\u0250" for ch in letters) / max(1, len(letters))


def gdl(c, man):
    lic_url = {"CC BY 4.0": BY[1], "CC BY-SA 4.0": BYSA[1], "CC BY-NC 4.0": "https://creativecommons.org/licenses/by-nc/4.0/",
               "CC BY-NC-SA 4.0": "https://creativecommons.org/licenses/by-nc-sa/4.0/"}
    for lang in GDL_LANGS:
        for b in gdl_books(c, lang):
            f = os.path.join(c, "gdl", "epub-text", f"{lang}-{b['h5pId']}.json")
            if not os.path.exists(f):
                man["rejected"].append({"id": f"gdl {lang} {b['h5pId']}", "title": b["title"], "reason": "the EPUB the library served was not a readable zip"})
                continue
            d = json.load(open(f))
            pages = sorted((k for k in d["files"] if re.match(r"OEBPS/\d+\.xhtml$", k)), key=lambda k: int(re.sub(r"\D", "", k)))
            texts = [[html.unescape(re.sub(r"<[^>]+>", "", p)).replace("\u00ad", "").strip() for p in re.findall(r"<p[^>]*>(.*?)</p>", d["files"][k], flags=re.S)] for k in pages]
            body, credit = [], ""
            for i, t in enumerate(texts[1:], 1):          # page 1 is the title page
                cut = next((j for j, x in enumerate(t) if CREDIT.search(x) or (lang == "ps" and latin_share(x) > 0.5)), None)
                body.append("\n".join(x for x in t[:cut] if x))
                if cut is not None:
                    credit = "\n".join(t[cut:]) + "\n" + "\n".join("\n".join(x) for x in texts[i + 1:])
                    break
            opf = d["files"].get("OEBPS/package.opf", "")
            roles = re.findall(r'<dc:contributor id="(contrib_\d+)">([^<]*)</dc:contributor>\s*<meta refines="#\1"[^>]*>([^<]*)</meta>', opf)
            publisher = (re.findall(r"<dc:publisher>([^<]*)</dc:publisher>", opf) or ["unknown"])[0]
            lic = [a["name"] for a in b.get("license") or []][0]
            lic_norm = re.sub(r"\s+", " ", lic.replace("CC-", "CC ").replace("-4.0", " 4.0")).strip()
            orig = re.search(r"Based on the original story:? ?'([^']*)',? by ([^.]*)\.", credit)
            transl = re.search(r"translated by ([^.]*?)\. The ©", credit)
            text = "\n\n".join(x for x in body if x.strip())
            name = f"gdl-{lang}-{b['h5pId']}"
            if repo_words(text) < 60:
                man["rejected"].append({"id": name, "title": b["title"], "reason": "almost no text: the words are in the pictures"})
                continue
            emit(man, "gdl", name, dict(
                title=b["title"].strip(), author="; ".join(f"{n.strip()} ({r.strip()})" for _, n, r in roles) or "unknown", source="Global Digital Library", source_url=b["postLink"],
                sha256=d["sha256"], received_format="EPUB (text pages only; pictures and credit pages not kept)", license=lic_norm, license_url=lic_url.get(lic_norm, "unknown"),
                license_tier="nc" if "NC" in lic_norm else "open", attribution=f"{publisher}, via the Global Digital Library; credits as the book gives them: " + (re.sub(r"\s+", " ", credit)[:1500] or "none printed"),
                language_basis=f"the library's language label '{lang}', read: " + ({"ps": "Pashto in Arabic script", "jv": "Javanese"}.get(lang) or ("Central Javanese" if lang == "jav-ce" else "East Javanese")),
                script="Arabic" if lang == "ps" else "Latin", date=b.get("lastChanged", "unknown")[:4], date_basis="the year the library last changed the book; first written earlier",
                place_by="Afghanistan" if lang == "ps" and "درخت" in opf + credit else "unknown", place_about="unknown", perspective_by="children's book writers and translators",
                perspective_about="a children's story", voice="a children's book narrator", voice_basis="the book",
                translation_of=(f"'{orig.group(1)}' by {orig.group(2)}" if orig else ("a book in another language: the credits say it is translated" if transl or "ژباړ" in opf else "none stated")),
                cultural_note="A children's book; most are translations into the language, not written in it.", privacy_note="none"), text, "ps" if lang == "ps" else "jv")


def quc(c, man):
    raw = open(os.path.join(c, GUTENBERG[15309]), "rb").read()
    t = raw.decode("utf8").replace("\r\n", "\n")
    t = t[t.index("*** START OF"):t.index("*** END OF")]
    t = t[t.index("\n", t.index("[Transcriber's note")):]
    t = t[t.index("]\n") + 2:] if "]\n" in t[:3000] else t
    t = t.split("\n", 1)[1]
    emit(man, "quc", "quc-rabinal-achi", dict(
        title="Rabinal-Achi, vepeu Xahoh Tun (the dance-drama of the Rabinal warrior)", author="the people of Rabinal, as dictated by Bartolo Ziz in 1850; written down and edited by Charles Étienne Brasseur de Bourbourg",
        source="Project Gutenberg #15309, from Brasseur de Bourbourg, Grammaire de la langue quichée (Paris, 1862)", source_url="https://www.gutenberg.org/ebooks/15309", sha256=sha(raw),
        received_format="plain text (UTF-8); Gutenberg's header, licence and transcriber's note removed", license="public domain", license_url="https://www.gutenberg.org/policy/license.html", license_tier="pd",
        attribution="Project Gutenberg volunteers (Miranda van de Heijning, Andrea Ball and the Online Distributed Proofreading Team) from BnF/Gallica scans",
        language_basis="read: K'iche' (Achi of Rabinal) in Brasseur's 19th-century spelling; Gutenberg labels it 'Mayan Languages'", date="1850 (dictated); 1862 (printed)",
        date_basis="Brasseur's account in the book", place_by="Rabinal, Baja Verapaz, Guatemala", place_about="Rabinal and K'iche' country before the Spanish", perspective_by="the Achi people of Rabinal, through one teller and a French priest",
        perspective_about="a captured K'iche' warrior and the lords of Rabinal", voice="speeches of a sacred dance-drama", voice_basis="the play's own speaker headings",
        cultural_note="Rabinal Achí is performed to this day in Rabinal and is on UNESCO's list of intangible heritage. This is the 1850 telling written down by an outsider, in his spelling.",
        privacy_note="none", original="the dictation is lost; the printed book: https://gallica.bnf.fr (Brasseur 1862), and the play as it is still danced in Rabinal"), t, "quc")
    # Popol Wuj: the K'iche' column of Ximénez's manuscript (Newberry Ayer MS 1515), as Multepal encoded it
    raw = open(os.path.join(c, POPOL[1]), "rb").read()
    root = ET.fromstring(raw)
    ns = "{http://www.tei-c.org/ns/1.0}"
    col = [d for d in root.iter(ns + "div") if d.get("{http://www.w3.org/XML/1998/namespace}lang") == "quc"][0]
    paras = []
    for p in col.iter(ns + "p"):
        for bad in list(p.iter(ns + "note")):
            bad.text, bad.tail = "", bad.tail
            for ch in list(bad):
                bad.remove(ch)
        for ch in p.iter(ns + "choice"):       # keep the manuscript's abbreviation, drop the editors' expansion
            for e in ch.findall(ns + "expan") + ch.findall(ns + "corr"):
                e.text = ""
                for x in list(e):
                    e.remove(x)
        s = "".join(p.itertext())
        s = re.sub(r"\s*[–-]\s*\n\s*", "", s) if False else s
        s = re.sub(r"\s+", " ", s).strip()
        s = re.sub(r" ?– ", "", s)
        if s:
            paras.append(s)
    emit(man, "quc", "quc-popol-wuj-ximenez-kiche-column", dict(
        title="Popol Wuj (Are u xe oher tzih varal Quiche ubi), the K'iche' column of Francisco Ximénez's copy", author="K'iche' authors of the 16th century (the 'Nim Chokoj' of the Kaweq, Nija'ib and Ajaw K'iche'); copied by Francisco Ximénez, 1701-1703",
        source="Multepal, popolwuj-original (a TEI encoding of Newberry Library VAULT Ayer MS 1515, vol. 2, based on the Ohio State University transcription)", source_url="https://github.com/Multepal/popolwuj-original",
        source_commit="b97020ee7ae2c877e459dcdd3e3ca31162c3f740", sha256=sha(raw), received_format="TEI XML; the K'iche' column only, margin notes and the encoders' expansions left out, line-end hyphens joined",
        license="MIT (the encoding); the 1701-1703 manuscript text is public domain", license_url="https://github.com/Multepal/popolwuj-original/blob/master/LICENSE", license_tier="open",
        attribution="Multepal project (University of Virginia and partners), from the transcription published by The Ohio State University Libraries",
        language_basis="the TEI header (xml:lang quc) and read: colonial K'iche' in Ximénez's alphabet (ꜩ, ꜫ for the glottal letters)", date="c. 1554-1558 (composed); 1701-1703 (this copy)", date_basis="scholarly consensus; Ximénez's copy is dated by the Newberry Library",
        place_by="Santa Cruz del Quiché, then Chichicastenango, Guatemala", place_about="the K'iche' world from creation to the 16th century", perspective_by="K'iche' lineage heads writing their own book after the conquest",
        perspective_about="creation, the Hero Twins, the K'iche' lineages", voice="a collective K'iche' narrator ('we shall write')", voice_basis="the opening lines",
        cultural_note="The library already holds Brasseur's 1861 edition (11-multi-language/mayan-originals), as uncorrected OCR mixed with French. This is the manuscript's own K'iche' column, a second witness of the same work.",
        privacy_note="none", original="Newberry Library VAULT Ayer MS 1515, digitised: https://www.newberry.org (Ayer MS 1515)"), "\n\n".join(paras), "quc")


def yue(c, man):
    lic = dict(license="public domain work; Wikisource transcription " + BYSA[0], license_url=BYSA[1], license_tier="open")
    vols = []
    for k in ("1", "2", "3", "4", "5", "6"):
        d = json.load(open(os.path.join(c, "zhws", k + ".json")))
        pg = d["query"]["pages"][0]
        r = pg["revisions"][0]
        vols.append((pg["title"], r["revid"], r["slots"]["main"]["content"]))
    text = "\n\n".join(wiki_plain(t) for _, _, t in vols)
    emit(man, "yue", "yue-suwa-kingtaam", dict(
        title="俗話傾談 (Sukwaa Kingtaam, Stories in plain talk), volumes 1-6", author="邵彬儒 (Shiu Ban-jyu, also given as 邵紀棠), a Guangdong story-teller and preacher of morals",
        source="zh.wikisource.org", source_url="https://zh.wikisource.org/wiki/" + urllib.parse.quote("俗話傾談"), source_revision=",".join(str(r) for _, r, _ in vols),
        sha256=sha("".join(t for _, _, t in vols)), received_format="wikitext from the MediaWiki API, markup removed by this script", **lic,
        attribution="zh.wikisource contributors", language_basis="read: written Cantonese in the dialogue and many narrative turns (佢, 唔, 嘅, 咁), mixed with literary Chinese narration",
        script="Han (traditional)", date="1870 (first printed, Guangzhou)", date_basis="the usual date for the first edition (同治九年); not stated on the page",
        place_by="Guangzhou region, Guangdong", place_about="Guangdong and elsewhere in Qing China", perspective_by="a moralising story-teller", perspective_about="families, marriage, money, filial duty",
        voice="a narrator who comments; characters speak Cantonese", voice_basis="the text; 〔…〕 marks the author's own interlinear comments",
        cultural_note="One of the earliest books written largely in Cantonese. Narration is often in literary Chinese; the speech is Cantonese.", privacy_note="none"), text, "yue")
    d = json.load(open(os.path.join(c, "zhws", "yueou.json")))
    pg = d["query"]["pages"][0]
    r = pg["revisions"][0]
    emit(man, "yue", "yue-jyut-au", dict(
        title="粵謳 (Jyut Au, Cantonese love songs)", author="招子庸 (Ziu Zi-jung, 1786-1847)", source="zh.wikisource.org", source_url="https://zh.wikisource.org/wiki/" + urllib.parse.quote("粵謳"),
        source_revision=str(r["revid"]), sha256=sha(r["slots"]["main"]["content"]), received_format="wikitext from the MediaWiki API, markup removed by this script", **lic,
        attribution="zh.wikisource contributors", language_basis="read: songs in written Cantonese", script="Han (traditional)", date="1828", date_basis="the usual date of the first printing; not stated on the page",
        place_by="Guangzhou", place_about="the Pearl River and its singing girls", perspective_by="a scholar-official writing in the voice of singers", perspective_about="love and parting",
        voice="sung verse", voice_basis="the text", cultural_note="Songs of the Pearl River flower-boats; many are in the voice of the women who sang them.", privacy_note="none"),
        re.sub(r"(\n[^\n]{1,14}){8,}\s*$", "", wiki_plain(r["slots"]["main"]["content"])), "yue", floor_note="a whole song-book as the holder publishes it")
    # Hambaanglaang: graded readers written in Cantonese (not the translated 'p' series)
    g = os.path.join(c, "gh", "storybooks-hbl", "stories", "yue")
    for f in sorted(glob.glob(g + "/[0-9]*/index.html")):
        raw = open(f, "rb").read()
        s = raw.decode("utf8")
        fm = dict(re.findall(r'^(\w+): "(.*)"$', s.split("---")[1], flags=re.M))
        if fm.get("translation") or fm.get("license") != "by":
            man["rejected"].append({"id": "hbl " + fm.get("id", f), "reason": "a translation or not CC BY"})
            continue
        body = re.findall(r"\{% include textcol_start.html %\}(.*?)\{% include textcol_end.html %\}", s, flags=re.S)
        text = "\n\n".join(re.sub(r"[ \t]+\n", "\n", re.sub(r"<[^>]+>", "", x)).strip() for x in body)
        emit(man, "yue", f"yue-hambaanglaang-{fm['id']}", dict(
            title=fm["title"], author=fm.get("text", "unknown"), source="Hambaanglaang (hambaanglaang.hk), via global-asp/storybooks-hbl", source_url=f"https://global-asp.github.io/storybooks-hbl/stories/yue/{fm['id']}/",
            source_commit=GIT["storybooks-hbl"][1], sha256=sha(raw), received_format="Jekyll HTML page; page layout removed", license=f"CC BY {fm.get('license_version', '4')}.0",
            license_url=f"https://creativecommons.org/licenses/by/{fm.get('license_version', '4')}.0/", license_tier="open",
            attribution=f"Text: {fm.get('text')}; illustration: {fm.get('illustration')}; Hambaanglaang, Hong Kong", language_basis="the page's language field (yue) and read: written Cantonese",
            script="Han (traditional)", date="unknown", date_basis="not stated", place_by="Hong Kong", place_about="Hong Kong", perspective_by="Hong Kong writers for children learning to read Cantonese",
            perspective_about="a child's day", voice="a children's story narrator", voice_basis="the book", cultural_note=f"A graded reader, level {fm.get('level', '?')}, written in Cantonese.", privacy_note="none"),
            text, "yue", floor_note="a whole children's book as the holder publishes it")
    # HKCanCor: recorded conversations, 1997-1998
    h = os.path.join(c, "gh", "hkcancor", "data", "utf8")
    for f in sorted(glob.glob(h + "/FC-*")):
        name = os.path.basename(f)
        raw = open(f, "rb").read()
        s = raw.decode("utf8")
        if "/FC-R" in f:
            man["rejected"].append({"id": "hkcancor " + name, "reason": "a radio programme: the broadcaster's rights were not cleared by the corpus licence, so left out"})
            continue
        info = re.findall(r"^\s*\d+-(\S+)$", s.split("INFO-END")[0], flags=re.M)
        people = {x.split("-")[0]: dict(zip(("sex", "age", "from"), x.split("-")[1:])) for x in info[4:] if re.match(r"^[A-Z]-", x)}
        dr = [x[3:] for x in info if x.startswith("DR-")]
        lines = []
        for sent in re.findall(r"<sent>(.*?)</sent>", s, flags=re.S):
            who = re.search(r"<sent_head>\s*(\S+?):?\s*</sent_head>", sent)
            toks = [ln.strip().split("/")[0] for ln in re.search(r"<sent_tag>(.*?)</sent_tag>", sent, flags=re.S).group(1).split("\n") if ln.strip()]
            if toks:
                lines.append(f"{who.group(1) if who else '?'}: " + " ".join(toks))
        date = "unknown"
        if dr and dr[0] != "000000":
            date = f"19{dr[0][4:]}-{dr[0][2:4]}-{dr[0][:2]}"
        emit(man, "yue", f"yue-hkcancor-{name.split('_')[0].lower()}", dict(
            title=f"Hong Kong Cantonese Corpus, conversation {name.split('_')[0]}", author="the speakers, unnamed (letters only)", source="HKCanCor, Luke Kang-Kwong and May L. Y. Wong, via github.com/fcbond/hkcancor",
            source_url="https://github.com/fcbond/hkcancor", source_commit=GIT["hkcancor"][1], sha256=sha(raw), received_format="the corpus's tagged format; words kept with the corpus's own spaces between them, tags and romanisation dropped",
            license=BY[0], license_url=BY[1], license_tier="open", attribution="K. K. Luke and May L. Y. Wong, The Hong Kong Cantonese Corpus: Design and Uses (Journal of Chinese Linguistics, 2015)",
            language_basis="the corpus and read: spontaneous Hong Kong Cantonese", script="Han (traditional)", date=date, date_basis="the recording date in the file (DDMMYY)",
            place_by="Hong Kong", place_about="everyday life in Hong Kong", perspective_by="Hong Kong people talking with each other", perspective_about="whatever they talked about",
            voice="conversation", voice_basis="the transcript", speakers=people, spoken_to="each other, recorded for the corpus", written_down_by="the HKCanCor project",
            transcript_basis="human, word-segmented", cultural_note="Talk recorded 1997-1998; spaces mark the corpus's word boundaries, which written Chinese does not use.",
            privacy_note="speakers are letters with sex, age and place of origin only, as published", original="gap: the sound of most conversations is not published; only the monologue sample is (https://github.com/fcbond/hkcancor/tree/master/sample), 2026-12-28"),
            "\n".join(lines), "yue", floor_note="a whole recorded conversation as the corpus publishes it")


def si_wikisource(c, man):
    p = dump_pages(c, "sourceswiki", r"^සද්ධර්ම රත්නාවලිය/සද්ධර්ම රත්නාවලිය- i+v?$")
    parts = sorted(p, key=lambda k: ["i", "ii", "iii", "iv"].index(k.rsplit("- ", 1)[1]))
    out = []
    for k in parts:
        t = wiki_plain(p[k][3])
        keep = []
        for ln in t.split("\n"):
            s = ln.strip()
            if re.match(r"^\d*\s*[\t ]*(සද්ධර්ම\S*\s?රත්නාවලි\s?ය|\d+\.?\s+[^\t]{0,40}\t+\s*\d+)\s*\d*$", s) or re.match(r"^\d+$", s):
                continue                                                  # running heads and page numbers of the printed edition
            if re.match(r"^\t*\d+\.?\s*[^\t]{0,40}\t{2,}\d+\s*$", ln):
                continue
            keep.append(ln.strip())
        x = "\n".join(keep)
        x = re.sub(r"(?<=[\u0D80-\u0DFF])\d(?=[\s,.]|$)", "", x, flags=re.M)   # footnote marks fused to words
        out.append(x)
    emit(man, "si-wikisource", "si-saddharmaratnavaliya", dict(
        title="සද්ධර්ම රත්නාවලිය (Saddharmaratnāvaliya)", author="ධර්මසේන (Dharmasena Thera), 13th century", source="Wikisource (multilingual, wikisource.org)",
        source_url="https://wikisource.org/wiki/" + urllib.parse.quote("සද්ධර්ම රත්නාවලිය"), source_revision=",".join(p[k][1] for k in parts), sha256=sha("".join(p[k][3] for k in parts)),
        received_format="wikitext from the Wikimedia dump; running heads, page numbers and footnote marks of the printed edition removed; the editor's introduction (ප්‍රස්තාවනා) left out",
        license="public domain work; Wikisource transcription " + BYSA[0], license_url=BYSA[1], license_tier="open", attribution="wikisource.org contributors, from an unnamed printed edition",
        language_basis="read: classical Sinhala prose with Pali verses", script="Sinhala", date="13th century", date_basis="the author's period as usually given",
        place_by="Sri Lanka", place_about="India in the Buddha's time", perspective_by="a Buddhist monk retelling stories for lay people", perspective_about="the stories behind the Dhammapada verses",
        voice="a preacher-narrator", voice_basis="the text", cultural_note="Typed from print: some conjunct letters are garbled by an old font conversion (e.g. ප්රු for ප්‍ර). The edition's own footnotes were not separable and some may remain.",
        privacy_note="none"), "\n\n".join(out), "si")


def gsw(c, man):
    p = dump_pages(c, "alswiki", r"^Text:(Rudolf von Tavel/Jä gäll, so geit’s/Kapitel \d+|Paul Haller/(Marie und Robert|’s Juramareili)|Simon Gfeller/Ämmegrund/Kapitel \d)$")
    lic = dict(license="public domain work; transcription " + BYSA[0], license_url=BYSA[1], license_tier="open")
    base = "https://als.wikipedia.org/wiki/"
    works = [("gsw-tavel-jae-gaell-so-geits", "Rudolf von Tavel/Jä gäll, so geit’s/Kapitel", "Jä gäll, so geit’s. E luschtigi Gschicht uus truuriger Zyt", "Rudolf von Tavel (1866-1934)",
              "1901 (Francke, Bern)", "Bern and the Bernese countryside around 1798", "Bernese German (Bärndütsch)", "a novel of Bern at the fall of the old republic", "Bern"),
             ("gsw-gfeller-aemmegrund", "Simon Gfeller/Ämmegrund/Kapitel", "Ämmegrund. Mundartgschichte", "Simon Gfeller (1868-1943)", "1927 (Francke, Bern)", "the Emmental",
              "Emmental Bernese German", "stories of farm life", "Emmental, canton of Bern"),
             ("gsw-haller-marie-und-robert", "Paul Haller/Marie und Robert", "Marie und Robert. Schauspiel in drei Akten", "Paul Haller (1882-1920)", "1916 (Francke, Bern)",
              "a factory village in Aargau", "Aargau Swiss German; stage directions in standard German", "a play of factory workers and an innkeeper's wife", "Aargau"),
             ("gsw-haller-s-juramareili", "Paul Haller/’s Juramareili", "’s Juramareili. Gedicht in Aargauer Mundart", "Paul Haller (1882-1920)", "1912 (Sauerländer, Aarau)",
              "the Aargau Jura", "Aargau Swiss German", "a verse tale", "Aargau")]
    for name, key, title, author, date, about, basis, what, place in works:
        ks = sorted((k for k in p if k.startswith("Text:" + key)), key=lambda k: int(re.sub(r"\D", "", k.rsplit("/", 1)[1]) or 0))
        text = "\n\n".join(wiki_plain(p[k][3]) for k in ks)
        text = re.sub(r"^\*?\s*(Verlag|Ort|Uflag|Erschynigsjohr|Uruffierig): .*$", "", text, flags=re.M)
        text = re.sub(r"\[S\. \d+\] ?", "", text)                        # page numbers of the printed book
        text = re.sub(r"\n(Weblink|Weblinks|Text)\s*(\n|$)", "\n", text)   # the wiki's own headings
        text = re.sub(r"Beispiele für die Aussprache:.*?(?=\n\n[^\n]*\n[^\n]*\n)", "", text, count=1, flags=re.S) if "Juramareili" in key else text
        emit(man, "gsw", name, wikihead("als.wikipedia.org (alemannic Wikisource)", ks[0], ",".join(p[k][1] for k in ks), base, dict(
            title=title, author=author, sha256=sha("".join(p[k][3] for k in ks)), **lic, attribution="alemannic Wikisource contributors", language_basis="read: " + basis,
            date=date, date_basis="the edition the page names", place_by=place, place_about=about, perspective_by="a Swiss writer in his own dialect", perspective_about=what,
            voice="a narrator and characters speaking dialect" if "play" not in what else "characters' speech", voice_basis="the text", cultural_note="none", privacy_note="none")), text, "gsw")


JELI_KEEP = (1, 3, 4, 5, 7, 9, 10, 13, 16, 23, 24, 25, 27, 28, 29)   # Bambara (not Maninka) and the cleaner transcripts


def jeli(c, man):
    d = os.path.join(c, "gh", "jeli-asr")
    meta = json.load(open(os.path.join(d, "jeli", "meta.json")))
    for n in range(1, 31):
        key = f"griots_r{n}"
        m = meta.get(key, {})
        if n not in JELI_KEEP:
            man["rejected"].append({"id": "jeli " + key, "dialect": m.get("dialect", "unknown"), "reason": "Maninka, not Bambara" if "aninka" in m.get("dialect", "") else "transcript left for a later pass: more marks of revision in progress"})
            continue
        raw = open(os.path.join(d, "revision", key + ".tsv"), "rb").read()
        bm, fr = [], []
        for row in raw.decode("utf8").split("\n"):
            cols = row.split("\t")
            if len(cols) >= 4 and cols[0].strip().isdigit():
                bm.append(cols[2].strip())
                fr.append(cols[3].strip())
        emit(man, "jeli", f"bm-jeli-griots-r{n}", dict(
            title=f"Jeli-ASR griot recording {n}: {m.get('theme_en', 'unknown')}", author="a griot (jeli), unnamed; " + {"M": "a man", "F": "a woman"}.get(m.get("gender"), "unknown"),
            source="Jeli-ASR, RobotsMali", source_url="https://github.com/robotsmali-ai/jeli-asr", source_commit=GIT["jeli-asr"][1], sha256=sha(raw),
            received_format="tab-separated transcript (start ms, end ms, Bambara, French); time stamps dropped, one segment a line", license=BY[0], license_url=BY[1], license_tier="open",
            attribution="RobotsMali, Jeli-ASR (github.com/robotsmali-ai/jeli-asr)", language_basis=f"the dataset's dialect note: {m.get('dialect', 'unknown')}; read: Bambara",
            date="unknown", date_basis="not stated", place_by="Mali", place_about="Mali", perspective_by="a griot speaking to an audience", perspective_about=m.get("theme_en", "unknown"),
            voice="spoken: a griot's talk or tale", voice_basis="the transcript", spoken_to="an audience at the recording, with responses such as 'Unhun'", written_down_by="Jeli-ASR transcribers",
            transcript_basis="human transcript, still being revised by the source (marks such as [Donc] and > are theirs)", speakers={"griot": {"sex": m.get("gender", "unknown")}},
            cultural_note="Griots are the keepers of speech in Mande society; this is talk in that role, not private speech.", privacy_note="the source does not name the speaker; a griot may name himself in the talk, and that is kept as the source published it. Consent is the source's record, not checked here",
            original=f"https://zenodo.org/records/7296317 (griots_r{n}.zip, the sound)"), "\n".join(bm), "bm", "\n".join(fr), "fr")


def langas_list(c):
    s = open(os.path.join(c, "langas", "corpus1.json")).read()
    return json.loads(s[s.index("{"):])["data"]


LANGAS_SKIP = {"1": "a decree of the Buenos Aires assembly, put into Guarani by the state", "40": "a dictionary (Montoya's Tesoro)", "73": "a Jesuit's translation of a Spanish devotional book",
               "101": "a pastoral letter of an archbishop", "108": "an account book", "37": "a list of office-holders"}


def langas(c, man):
    for x in langas_list(c):
        i = x["fiche_document_id"]
        if i in LANGAS_SKIP or x["amp_nom"].startswith("Belgrano") or x["sp_titre_court"].startswith("Tesoro"):
            man["rejected"].append({"id": f"langas {i}", "title": x["sp_titre_court"], "reason": LANGAS_SKIP.get(i, "written by Manuel Belgrano or the state, not by Guarani speakers")})
            continue
        raw = open(os.path.join(c, "langas", f"extraits-{i}.json"), "rb").read()
        s = raw.decode("utf8")
        rows = sorted(json.loads(s[s.index("{"):])["data"], key=lambda r: int(r["numero_ordre"]))
        fs = open(os.path.join(c, "langas", f"fiche_document-{i}.json")).read()
        fiche = json.loads(fs[fs.index("{"):])["data"][0]
        clean = lambda v: html.unescape(re.sub(r"<[^>]+>", " ", v or "")).replace("\u00a0", " ").strip()
        gn = [clean(r["text_translit"]) for r in rows]
        es = [clean(r["text_transcri_ori"]) for r in rows]
        gn = [re.sub(r"\s+", " ", g) for g in gn if g]
        es = [re.sub(r"\s+", " ", e) for e in es if e]
        if repo_words(" ".join(gn)) < 20:
            man["rejected"].append({"id": f"langas {i}", "title": x["sp_titre_court"], "reason": "no Guarani text in the corpus's modern-spelling field"})
            continue
        emit(man, "langas", f"gn-langas-{int(i):03d}", dict(
            title=x["sp_titre_court"], author=x["amp_nom"] or "unknown", source="LANGAS, Corpus diacrónico del guaraní en línea (siglos XVI-XIX), CNRS",
            source_url=f"https://www.langas.cnrs.fr/#/consulter_document?fiche_document_id={i}", sha256=sha(raw),
            received_format="JSON from the LANGAS API; the modern-spelling (transliterated) Guarani field, line by line. The original spelling is at the source.",
            license="CC BY-NC-SA 2.0 FR", license_url="https://creativecommons.org/licenses/by-nc-sa/2.0/fr/", license_tier="nc",
            attribution="LANGAS (2012-), Corpus diacrónico del guaraní en línea (XVI-XIX). http://www.langas.cnrs.fr", language_basis="the corpus (corpus_langue guarani) and read: colonial (mission) Guarani in modern spelling",
            date=fiche.get("sp_date_emission") or x["sp_date_ecriture"] or "unknown", date_basis="the corpus record", place_by=fiche.get("sp_lieu_ecriture") or "unknown",
            place_about="the Guarani mission towns and the Spanish colonial government", perspective_by="Guarani town councils, caciques and townspeople writing in their own language",
            perspective_about="their towns, their land, colonial orders", voice="a letter in the first person (often 'we', the cabildo)", voice_basis="the text",
            cultural_note="Mission Guarani of the 17th-19th centuries, ancestor of today's Paraguayan Guarani. The Spanish beside it is the translation made at the time, not ours.",
            privacy_note="written 1630-1813"), "\n".join(gn), "gn", "\n".join(es), "es", floor_note="a whole letter as the holder publishes it")


def gu_wikisource(c, man):
    p = dump_pages(c, "guwikisource", r"^પૃષ્ઠ:(Rasdhar 1|Bhadram bhadra book|Maro Jel No Anubhav)\.pdf/")
    D = str.maketrans("૦૧૨૩૪૫૬૭૮૯", "0123456789")
    lic = dict(license="public domain work; Wikisource transcription " + BYSA[0], license_url=BYSA[1], license_tier="open")
    works = [("gu-meghani-saurashtra-ni-rasdhar-1", "Rasdhar 1.pdf", 15, 186, "સૌરાષ્ટ્રની રસધાર ૧ (Saurashtra ni Rasdhar, part 1)", "ઝવેરચંદ મેઘાણી (Jhaverchand Meghani, 1896-1947)",
              "1923 (first edition); the scan transcribed is a later reprint", "Saurashtra (Kathiawar)", "folk tales and histories of Saurashtra, retold from what Meghani heard",
              "Meghani gathered these from Charans, bards and villagers and retold them; the later publishers' prefaces and the author's prefaces are left out, the stories kept"),
             ("gu-gandhi-maro-jel-no-anubhav", "Maro Jel No Anubhav.pdf", 14, 112, "મારો જેલનો અનુભવ (My experience of jail)", "મોહનદાસ કરમચંદ ગાંધી (Mohandas K. Gandhi, 1869-1948)",
              "1922 (this printing); written 1908-1909", "the jails of the Transvaal, South Africa", "his own imprisonment in South Africa", "A first-person account."),
             ("gu-nilkanth-bhadrambhadra", "Bhadram bhadra book.pdf", 6, 214, "ભદ્રંભદ્ર (Bhadrambhadra)", "રમણભાઈ નીલકંઠ (Ramanbhai Nilkanth, 1868-1928)", "1900",
              "Gujarat and Bombay", "a satirical novel of an orthodox pedant", "The later editors' prefaces and introduction (pages 1-5, 8-13) are left out; the author's own preface is kept.")]
    for name, index, lo, hi, title, author, date, about, what, note in works:
        text, got, missing = pages_text(p, index, lo, hi, D)
        if "Bhadram" in index:
            t2, g2, m2 = pages_text(p, index, 14, hi, D)
            t1, g1, _ = pages_text(p, index, 6, 7, D)
            text, got, missing = t1 + "\n\n" + t2, g1 + g2, m2
        if missing:
            man["gaps"].append({"id": name, "gap": f"scan pages not transcribed at the source: {missing}"})
        emit(man, "gu-wikisource", name, dict(
            title=title, author=author, source="gu.wikisource.org (Wikimedia dump), proofread scan pages", source_url="https://gu.wikisource.org/wiki/" + urllib.parse.quote("સૂચિ:" + index),
            source_revision=",".join(g[1] for g in got), sha256=sha("".join(g[3] for g in got)), received_format=f"wikitext of scan pages {lo}-{hi} from the Wikimedia dump, markup removed by this script",
            **lic, attribution="gu.wikisource contributors", language_basis="read: Gujarati", script="Gujarati", date=date, date_basis="the book and its scan",
            place_by="Gujarat" if "Gandhi" not in author else "written in jail and after, South Africa", place_about=about, perspective_by=author.split(" (")[0], perspective_about=what,
            voice="first person" if "Gandhi" in author else "a narrator", voice_basis="the text", cultural_note=note, privacy_note="none"), text, "gu")


def mk_wikisource(c, man):
    p = dump_pages(c, "mkwikisource", r"^(Page:За македонските работи - Крсте Петков Мисирков\.djvu/\d+|Македонска крвава свадба)$")
    lic = dict(license="public domain work; Wikisource transcription " + BYSA[0], license_url=BYSA[1], license_tier="open")
    text, got, missing = pages_text(p, "За македонските работи - Крсте Петков Мисирков.djvu", 2, 155)
    if missing:
        man["gaps"].append({"id": "mk-misirkov", "gap": f"pages not transcribed: {missing}"})
    emit(man, "mk-wikisource", "mk-misirkov-za-makedonckite-raboti", dict(
        title="За македонцките работи (On Macedonian Matters)", author="Крсте Петков Мисирков (Krste Petkov Misirkov, 1874-1926)", source="mk.wikisource.org (Wikimedia dump), proofread scan pages",
        source_url="https://mk.wikisource.org/wiki/" + urllib.parse.quote("Индекс:За македонските работи - Крсте Петков Мисирков.djvu"), source_revision=",".join(g[1] for g in got),
        sha256=sha("".join(g[3] for g in got)), received_format="wikitext of scan pages 2-155 from the Wikimedia dump, markup removed by this script", **lic, attribution="mk.wikisource contributors",
        language_basis="read: Macedonian in Misirkov's own 1903 spelling (і, ј, н' and the like), not today's", script="Cyrillic", date="1903 (Sofia)", date_basis="the book",
        place_by="Sofia, Bulgaria", place_about="Macedonia under Ottoman rule", perspective_by="a Macedonian scholar", perspective_about="Macedonian nationhood, language and politics after the Ilinden uprising",
        voice="essays in the first person", voice_basis="the text", cultural_note="The modern-spelling version on the same site opens with a summary of unknown authorship; this is the 1903 text instead.", privacy_note="none"), text, "mk")
    k = "Македонска крвава свадба"
    t = p[k][3]
    t = t[t.index("|текст=") + 7:] if "|текст=" in t else t
    t = re.sub(r"^\s*<small>.*?</small>", "", t, flags=re.S)
    t = re.split(r"\n==\s*Поврзано", t)[0]
    t = t[t.index("ЛИЦА"):] if "ЛИЦА" in t else t                      # the wiki's own contents list before the play
    emit(man, "mk-wikisource", "mk-chernodrinski-makedonska-krvava-svadba", wikihead("mk.wikisource.org", k, p[k][1], "https://mk.wikisource.org/wiki/", dict(
        title="Македонска крвава свадба (Macedonian Bloody Wedding)", author="Војдан Чернодрински (Vojdan Chernodrinski, 1875-1951)", sha256=sha(p[k][3]), **lic, attribution="mk.wikisource contributors",
        language_basis="read: Macedonian dialect speech in modern Macedonian letters", script="Cyrillic", date="1900", date_basis="the page's note ('Издадена е во 1900 година')",
        place_by="Sofia, Bulgaria", place_about="a Macedonian village under Ottoman rule", perspective_by="a Macedonian playwright", perspective_about="a village girl taken by an Ottoman bey",
        voice="a play: characters' speech, songs and stage directions", voice_basis="the text", cultural_note="The editors' introduction on the page is left out.", privacy_note="none")), wiki_plain(t), "mk")


def sv_gutenberg(c, man):
    for n, title, author, date, about, what, voice in (
            (48961, "En piga bland pigor", "Ester Blenda Nordström (1891-1948)", "1914", "a farm in Södermanland", "a month working as a farm maid, under another name", "first person: a reporter who lived it"),
            (31047, "Tjensteqvinnans son: En själs utvecklingshistoria (1849-1867)", "August Strindberg (1849-1912)", "1886", "Stockholm, 1849-1867", "his own childhood and youth", "third person about himself (autobiography)")):
        raw = open(os.path.join(c, GUTENBERG[n]), "rb").read()
        t = raw.decode("utf8").replace("\r\n", "\n")
        t = t[t.index("\n", t.index("*** START OF")):t.index("*** END OF")]
        t = re.sub(r"^\s*Produced by[^\n]*(\n[^\n]+)*\n", "", t, count=1)
        t = t.split("\nEnd of Project Gutenberg")[0]
        t = re.split(r"\n\s*(Noteringar:|ERRATA/TRYCKFEL:)\s*\n", t)[0]   # the Gutenberg transcriber's notes at the end
        t = t.split("På Wahlström & Widstrands förlag utkomma")[0]          # the publisher's list of other books
        emit(man, "gutenberg-sv", f"sv-gutenberg-{n}", dict(
            title=title, author=author, source=f"Project Gutenberg #{n}", source_url=f"https://www.gutenberg.org/ebooks/{n}", sha256=sha(raw),
            received_format="plain text (UTF-8); Gutenberg's header and licence removed", license="public domain", license_url="https://www.gutenberg.org/policy/license.html", license_tier="pd",
            attribution="Project Gutenberg volunteers", language_basis="Gutenberg's label (Swedish) and read", date=date, date_basis="the title page", place_by="Sweden", place_about=about,
            perspective_by=author.split(" (")[0], perspective_about=what, voice=voice, voice_basis="the text", cultural_note="none", privacy_note="none"), t, "sv")


TERMS = [
    ("https://dumps.wikimedia.org/legal.html", "Wikimedia dumps: text under CC BY-SA (and GFDL); attribute the contributors. The works themselves here are public domain."),
    ("https://content.digitallibrary.io/robots.txt", "allows all; each GDL book carries its own Creative Commons licence, which is copied into each file"),
    ("https://www.gutenberg.org/policy/license.html", "public-domain US texts; remove the Gutenberg header and trademark when redistributing"),
    ("https://www.gutenberg.org/robots.txt", "plain-text cache files fetched one at a time, as the policy for robots asks"),
    ("https://github.com/robotsmali-ai/jeli-asr/blob/main/LICENSE", "CC BY 4.0 for the dataset; the README says the transcripts are still being revised"),
    ("https://github.com/fcbond/hkcancor/blob/master/data/LICENSE", "CC BY 4.0 for the transcriptions; the README splits spontaneous talk from radio programmes"),
    ("https://github.com/global-asp/storybooks-hbl/stories/yue", "each story's own front matter gives its licence (CC BY 3.0 or 4.0) and who wrote, drew or translated it"),
    ("https://hambaanglaang.hk/robots.txt", "allows all but the WordPress admin paths"),
    ("https://github.com/Multepal/popolwuj-original/blob/master/LICENSE", "MIT licence for the encoded edition"),
    ("https://www.langas.cnrs.fr/", "home page shows CC BY-NC-SA 2.0 FR for the corpus and asks to be cited as given in attribution; no robots.txt (404)"),
    ("https://zh.wikisource.org/robots.txt", "API reads allowed; spaced 5 s apart after a 429"),
]
REJECTED = [
    {"id": "ArchiMob (Swiss German)", "reason": "Zenodo release says CC BY-NC-ND: no ND texts"},
    {"id": "UNM K'iche' Maya Oral History Project", "reason": "CC BY-NC-ND"},
    {"id": "Elizabeth Wood, Cuentos de Chichicastenango (K'iche')", "reason": "all rights reserved"},
    {"id": "MINEDUC/USAID K'iche' readers", "reason": "no licence printed"},
    {"id": "ElLibrero/popol-wuj (K'iche' text)", "reason": "the K'iche' column is Allen J. Christenson's transcription, used by permission and outside the CC BY licence"},
    {"id": "StoryWeaver (Sinhala, Gujarati, Macedonian, Guarani, Bambara)", "reason": "story text API answers 401: needs a login"},
    {"id": "GDL pbu and pbt (Pakistan Reading Project)", "reason": "pages are pictures only: no text"},
    {"id": "Bayelemabaga (Bambara-French)", "reason": "a CC BY-SA label over 264 third-party books and periodicals, the Bible among them: rights of the underlying texts unclear"},
    {"id": "Jojajovai (Guarani-Spanish)", "reason": "MIT over scraped news and books: underlying rights unclear"},
    {"id": "Hugging Face scraped sets for these languages", "reason": "self-declared licences over scraped text: unclear"},
    {"id": "Rajavaliya (Sinhala), wikisource.org", "reason": "a modern critical edition with its apparatus: edition rights unclear"},
    {"id": "Saddharmalankaraya (Sinhala), wikisource.org", "reason": "an edition's variant readings and footnotes are mixed into the text"},
    {"id": "Darmagandhul (Javanese), jv.wikisource", "reason": "the prose version transcribed is the 4th printing of 1959 (Sadu-Budi, Sala); who made the prose rendering and when is not stated, so its rights are unclear"},
    {"id": "Rangsang Tuban (Javanese), jv.wikisource", "reason": "the Latin transliteration is uncorrected OCR on many pages"},
    {"id": "Simon Gfeller, Heimisbach (Swiss German)", "reason": "the transcription is of the 1941 edition, still in copyright in the United States"},
    {"id": "Simon Gfeller, Em Hag no; and works of 1931-1942", "reason": "published after 1930: still in copyright in the United States"},
    {"id": "Za makedonskite raboti, modern-spelling pages", "reason": "open with summaries of unknown authorship; the 1903 text was taken instead"},
    {"id": "Martulkov memoir (Macedonian)", "reason": "first published after the Second World War; in copyright"},
    {"id": "AILI 2020 (Paraguayan Indigenous languages)", "reason": "reproduction allowed with citation but declared collective property; mostly other languages"},
    {"id": "Paĩ Tavyterã recordings, Zenodo 14590687 and 14590675", "reason": "a different language (Paĩ Tavyterã, pta), not Paraguayan Guarani"},
    {"id": "Selma Lagerlöf, Bannlyst (Swedish)", "reason": "not needed: two Swedish works are enough here"},
]
GAPS = [
    {"language": "quc", "gap": "no openly licensed modern K'iche' prose found: only the two colonial-era works"},
    {"language": "gn", "gap": "no openly licensed modern Paraguayan Guarani prose found; what is here is mission Guarani, 1630-1813"},
    {"language": "si", "gap": "no openly licensed modern Sinhala prose found that could be read without a login"},
    {"language": "ps", "gap": "Pashto here is children's books, mostly translated; the variety (northern or southern) is not stated by the library"},
    {"language": "bm", "gap": "the jeli-asr transcripts are still under revision by their makers; 15 of 26 Bambara recordings are taken"},
]


ap = argparse.ArgumentParser()
ap.add_argument("--cache", required=True)
ap.add_argument("--fetch", action="store_true")
a = ap.parse_args()
import urllib.parse
if a.fetch:
    fetch(a.cache)
man = dict(source="Thin languages: Javanese, K'iche', Cantonese, Sinhala, Swiss German, Bambara, Pashto, Gujarati, Guarani, Macedonian, Swedish",
           license="per file: public domain, CC BY 4.0, CC BY-SA 4.0, MIT, or CC BY-NC(-SA)", fetched_at=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
           dumps={w: dict(url=u, sha256=hashlib.sha256(open(os.path.join(a.cache, w + ".xml.bz2"), "rb").read()).hexdigest()) for w, u in DUMPS.items() if os.path.exists(os.path.join(a.cache, w + ".xml.bz2"))},
           terms_read=[{"url": u, "date": "2026-12-28", "summary": s} for u, s in TERMS], pulled=[], rejected=list(REJECTED), gaps=list(GAPS))
for f in (jv_wikisource, gdl, quc, yue, si_wikisource, gsw, jeli, langas, gu_wikisource, mk_wikisource, sv_gutenberg):
    f(a.cache, man)
with open(os.path.join(ROOT, "manifests", "thin-languages-manifest.json"), "w", encoding="utf8") as f:
    json.dump(man, f, ensure_ascii=False, indent=1)
by = {}
for x in man["pulled"]:
    if x["translation_of"].endswith("(the source's own translation)"):
        continue
    k = (x["language"], x["package"])
    by[k] = [by.get(k, [0, 0])[0] + 1, by.get(k, [0, 0])[1] + x["words"]]
for k, v in sorted(by.items()):
    print(*k, v[0], "files", v[1], "words")
print("templates dropped:", sorted(DROPPED.items(), key=lambda x: -x[1])[:40], file=sys.stderr)

