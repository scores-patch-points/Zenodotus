#!/usr/bin/env python3
"""Spoken accounts that already have a human transcript and an open licence. Three packages, read 2026-12-23:

  naija       SUD_Naija-NSC (github.com/surfacesyntacticud/SUD_Naija-NSC), CC BY-SA 4.0: Nigerian Pidgin
              conversations and life stories recorded across Nigeria by the NaijaSynCor project.
  multicast   Multi-CAST 2507, University of Bamberg, CC BY 4.0: narratives in 20 mostly small languages.
              Autobiographical (AN) and traditional (TN) narratives; retellings of a shown film or book are left out.
  nena        NENA corpus v0.2 (github.com/CambridgeSemiticsLab/nena_corpus), CC BY 4.0: Christian Neo-Aramaic.

The speakers' own language is one file; a translation supplied by the source is a second file that says it is a
translation. Speaker facts are copied from the source's own records. Nothing is guessed. Texts under the 600-word
floor are kept because each is a whole account as the holder publishes it (floor_exempt).

    python3 scripts/fetch-open-spoken.py --cache ~/.cache/zenodotus/open-voices
      (needs: the two git repositories cloned there as naija/ and nena/, and the Bamberg zip unpacked as mc/)
"""
import argparse, csv, datetime, glob, hashlib, json, os, subprocess, sys
import xml.etree.ElementTree as ET

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
MIXED = "25-mixed"   # works are mixed, not sorted by people or language: scripts/lib/mixed-shelf.mjs, LP24
TODAY = datetime.date.today().isoformat()
ISO = dict(arta="atz", bora="boa", chirag="dar", cypgreek="el", english="en", jinghpaw="kac", kalamang="kgv", mandarin="zh", matukar="mjk",
           nafsan="erk", nkurd="kmr", persian="fa", sanzhi="dar", sumbawa="smw", tabasaran="tab", teop="tio", tondano="tdn", tulil="tuh",
           uruangnirin="urn", veraa="vra")
GLOTTO = dict(arta="arta1239", bora="bora1263", chirag="chir1284", cypgreek="cypr1249", english="sout3282", jinghpaw="kach1280", kalamang="kara1499", mandarin="mand1415",
              matukar="matu1261", nafsan="sout2856", nkurd="nort2641", persian="tehr1242", sanzhi="sanz1248", sumbawa="sumb1241", tabasaran="taba1259", teop="teop1238",
              tondano="tond1251", tulil="taul1251", uruangnirin="urua1244", veraa="vera1241")   # the package's README; ISO codes checked on glottolog.org, 2026-12-23
CAST_SOUND = "https://doi.org/10.48564/unibafd-"      # each corpus's recordings, by the DOI its README gives
CAST = dict(arta="c0jd0-7qt52", bora="zcyz8-x7f04", chirag="gryr8-j8p15", english="4nays-jwa80", jinghpaw="jav5f-paa07", kalamang="z9wt8-jwd54", mandarin="bxcvm-m9e27",
            matukar="0sa31-g8r71", nafsan="jq8x6-d8p78", nkurd="6sbd4-r0868", persian="37wvv-n0j98", sanzhi="fahwc-1ha62", sumbawa="p63kx-vzd97", tabasaran="vqjky-k8g84",
            teop="03n2z-bm579", tondano="1nkkj-f9352", tulil="h1wq5-wzh05", uruangnirin="jyv7d-5hk35", veraa="es22h-1j872")
_o = os.path.join(ROOT, "manifests", "voices", "originals.json")
ORIGINALS = json.load(open(_o, encoding="utf8")) if os.path.exists(_o) else {}


def original(sound):
    """The way back to the recording a transcript was made from (LP25)."""
    o = ORIGINALS.get(sound) or {"archive_copy": None, "gap": "not looked for yet: scripts/voices/find-originals.py"}
    return {"sound": sound, "archive_copy": o["archive_copy"] or f"gap: {o['gap']}, {o.get('looked', TODAY)}"}


KIND = {"AN": "autobiographical narrative", "TN": "traditional narrative"}


def emit(man, coll, name, head, lines, lang, translation=None):
    for suffix, body, l, of in ((".txt", lines, lang, None), (".en.txt", translation, "en", lang)):
        if not body or not any(body):
            continue
        text = "\n".join(body) + "\n"
        words = len(text.split())
        h = {**head, "language": l, "translation_of": f"{of}, {name}.txt (the source's own translation)" if of else "none"}
        h.update(collection=MIXED, retrieved=TODAY, words=words)
        if words < 600:
            h["floor_exempt"] = "a whole account as the holder publishes it"
        path = f"{MIXED}/{hashlib.sha256(name.encode()).hexdigest()[:2]}/{name}{suffix}"
        os.makedirs(os.path.dirname(os.path.join(ROOT, path)), exist_ok=True)
        with open(os.path.join(ROOT, path), "w", encoding="utf8") as f:
            f.write("---\n" + "".join(f"{k}: {json.dumps(v, ensure_ascii=False)}\n" for k, v in h.items()) + "---\n\n" + text)
        man["pulled"].append({"file": path, "package": coll, **h})


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def rev(d):
    return subprocess.check_output(["git", "-C", d, "rev-parse", "HEAD"], text=True).strip()


def naija_title(name):
    """ABJ_NOU_01_Death-Of-A-Brother_D is place, set, number, title, kind of talk."""
    parts = [x for x in name.split("_")[2:-1] if not x.isdigit()]
    return " ".join(parts).replace("-", " ") or name


def naija(c, man):
    d = os.path.join(c, "naija")
    lic = ("CC BY-SA 4.0", "https://github.com/surfacesyntacticud/SUD_Naija-NSC/blob/master/LICENSE.txt")
    for p in sorted(glob.glob(d + "/*.conllu") + glob.glob(d + "/non_gold/*.conllu")):
        name, own, eng, people, sound, m = os.path.basename(p)[:-7], [], [], {}, None, {}
        for line in open(p, encoding="utf8"):
            line = line.rstrip("\n")
            if line.startswith("# ") and " = " in line:
                k, v = line[2:].split(" = ", 1)
                m[k] = v
            elif not line and m:
                who = m.get("speaker_id", "unknown")
                people.setdefault(who, {k[8:]: v for k, v in m.items() if k.startswith("speaker_") and k != "speaker_id"})
                sound = sound or m.get("sound_url")
                own.append(f"{who}: {m.get('text_orthographic') or m.get('text', '')}")
                if m.get("text_en"):
                    eng.append(f"{who}: {m['text_en']}")
                m = {}
        emit(man, "nigeria-naija", name, dict(title=naija_title(name), source="NaijaSynCor / SUD_Naija-NSC", source_url="https://github.com/surfacesyntacticud/SUD_Naija-NSC",
             source_commit=rev_naija, sha256=sha(p), sound=sound or "unknown", original=original(sound), license=lic[0], license_url=lic[1], license_tier="open", attribution="NaijaSynCor project (SUD_Naija-NSC)",
             spoken_to="each other, or a NaijaSynCor recorder; some are broadcasts, as the title says", written_down_by="the NaijaSynCor project", speakers=people,
             date="unknown", place_by="see speakers" if any(people.values()) else "unknown", transcript_basis="human, checked grammar" if "/non_gold/" not in p else "human transcript, machine grammar"), own, "pcm", eng)


def multicast(c, man):
    d = os.path.join(c, "mc", "annotations", "2507")
    for r in csv.DictReader(open(d + "/mc_metadata.tsv", encoding="utf8"), delimiter="\t"):
        name = f"{r['corpus']}-{r['text']}"
        if r["type"] not in KIND:
            man["rejected"].append({"id": name, "reason": "a retelling of something shown to the speaker, not an account", "type": r["type"]})
            continue
        files = sorted(glob.glob(f"{d}/{r['corpus']}/xml/mc_{r['corpus']}_{r['text']}.xml") + glob.glob(f"{d}/{r['corpus']}/xml/mc_{r['corpus']}_{r['text']}_*.xml"))
        units = [u for p in files for u in ET.parse(p).getroot().iter("unit")]
        if not units:
            man["rejected"].append({"id": name, "reason": "no annotation file found"})
            continue
        own = [(u.findtext("utterance") or "").strip() for u in units]
        eng = [(u.findtext("utterance_translation") or "").strip() for u in units]
        if not any(own):
            man["rejected"].append({"id": name, "reason": "no running text in the file"})
            continue
        emit(man, "multicast", name, dict(title=f"{r['corpus']}: {r['text']}", kind=KIND[r["type"]], glottocode=GLOTTO[r["corpus"]], original={"sound": CAST_SOUND + CAST[r["corpus"]], "archive_copy": "the University of Bamberg's own archive, under this DOI; look for the text's name"} if r["corpus"] in CAST else {"sound": "gap: the corpus says no audio files are available"}, source="Multi-CAST 2507, University of Bamberg", source_url="https://doi.org/10.48564/unibafd-nzvjx-4x932",
             sha256=[sha(p) for p in files], license="CC BY 4.0", license_url="https://creativecommons.org/licenses/by/4.0/legalcode", license_tier="open",
             attribution="Haig & Schnell (eds.) 2015, Multi-CAST 2507; the corpus's own annotators are named in its README", spoken_to="a linguist, usually in the speaker's own community",
             written_down_by="the linguist and community co-workers", speakers={r["speaker"]: {"gender": r["gender"], "age": r["age"], "born": r["born"]}}, date=r["recorded"], voice="first-person" if r["type"] == "AN" else "reported"),
             own, ISO[r["corpus"]], eng)


def nena(c, man):
    d = os.path.join(c, "nena", "texts", "v0.2")
    for p in sorted(glob.glob(d + "/*/*.nena")):
        lines, head = open(p, encoding="utf8").read().split("\n"), {}
        dialect, name = os.path.basename(os.path.dirname(p)), os.path.basename(p)[:-5]
        body = lines
        for i, l in enumerate(lines):
            if " = " in l and not l.startswith("("):
                k, v = l.split(" = ", 1)
                head[k.strip()] = v.strip()
            elif l.startswith("("):
                body = lines[i:]
                break
        emit(man, "neo-aramaic", f"{dialect}-{name.replace(' ', '-').replace('/', '-')}", dict(title=head.get("title", name), dialect=dialect, source="NENA corpus v0.2, Cambridge Semitics Lab", source_url="https://github.com/CambridgeSemiticsLab/nena_corpus",
             source_commit=rev_nena, original={"sound": "https://nena.ames.cam.ac.uk/ (search by title or text_id; marked copyright, so linked and not copied)", "archive_copy": "gap: the recording's own address was not found"}, sha256=sha(p), license="CC BY 4.0", license_url="https://github.com/CambridgeSemiticsLab/nena_corpus/blob/master/LICENSE", license_tier="open", attribution="Geoffrey Khan and the NENA corpus, University of Cambridge",
             spoken_to="Geoffrey Khan, a linguist", written_down_by="Geoffrey Khan", speakers=head.get("informant", "unknown"), place_by=head.get("place", "unknown"), date="unknown", source_text=head.get("source", "unknown"), text_id=head.get("text_id", "unknown")),
             [l for l in body], "cld" if dialect.startswith("Urmi") else "aii")


ap = argparse.ArgumentParser()
ap.add_argument("--cache", required=True)
cache = ap.parse_args().cache
for need in ("naija/LICENSE.txt", "mc/LICENCE.txt", "nena/LICENSE"):
    if not os.path.exists(os.path.join(cache, need)):
        sys.exit(f"missing {need} under {cache}: see the top of this script")
rev_naija, rev_nena = rev(os.path.join(cache, "naija")), rev(os.path.join(cache, "nena"))
man = dict(source="Open spoken accounts with human transcripts: NaijaSynCor, Multi-CAST, NENA", license="per file: CC BY-SA 4.0 or CC BY 4.0", fetched_at=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
           terms_read=[{"url": u, "date": "2026-12-23", "summary": s} for u, s in (("naija/LICENSE.txt", "CC BY-SA 4.0 for the treebank; the sound files' licence was not found, so only their addresses are kept"), ("mc/LICENCE.txt", "CC BY 4.0 for recordings, transcripts, annotations and all materials"), ("nena/LICENSE", "CC BY 4.0 for the repository; the sound on the Cambridge site is marked copyright and is not used"))],
           pulled=[], rejected=[], gaps=[])
for f in (naija, multicast, nena):
    f(cache, man)
with open(os.path.join(ROOT, "manifests", "spoken-accounts-manifest.json"), "w", encoding="utf8") as f:
    json.dump(man, f, ensure_ascii=False, indent=1)
own = [p for p in man["pulled"] if p["translation_of"] == "none"]
print(len(own), "accounts,", len(man["pulled"]) - len(own), "translations,", sum(p["words"] for p in own), "words in the speakers' own languages;", len(man["rejected"]), "left out")
