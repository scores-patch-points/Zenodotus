"""Where two hearings of one recording agree and differ.

Neither hearing is taken as right. compare() lines up the words of two transcripts by their longest common run in order and
returns every place they differ, with the time where it is known. against() does the same with a human
transcript, which is a yardstick made by people, not the truth either.

Words are cut by Unicode category, never by a language's word list: letters, marks and digits run together,
everything else ends a word. Scripts written without spaces are cut per character. This is alignment of
strings to locate differences; it reads no meaning.
"""
import unicodedata
import xml.etree.ElementTree as ET
from rapidfuzz.distance import Indel, Levenshtein

UNSPACED = ("CJK", "HIRAGANA", "KATAKANA", "THAI", "LAO", "KHMER", "MYANMAR", "TIBETAN")


def tokens(text):
    out, cur = [], ""
    for ch in unicodedata.normalize("NFC", text).casefold():
        cat = unicodedata.category(ch)
        if cat[0] == "L" and unicodedata.name(ch, "").startswith(UNSPACED):
            if cur:
                out.append(cur)
            out.append(ch)
            cur = ""
        elif cat[0] in "LMN":
            cur += ch
        elif ch in "'\u2019" and cur:
            continue  # don't and dont are one word here
        else:
            if cur:
                out.append(cur)
            cur = ""
    if cur:
        out.append(cur)
    return out


def timed(segments):
    """[(word, start, end)] from segments that carry words or only text (then the segment's times)."""
    out = []
    for s in segments:
        parts = s.get("words") or [{"text": s["text"], "start": s["start"], "end": s["end"]}]
        for p in parts:
            out += [(t, p["start"], p["end"]) for t in tokens(p["text"])]
    return out


def compare(a, b):
    """a, b: [(word, start, end)]. agreement = 2 * words in common, in order / all words heard by both.

    The words in common are the longest common run-in-order, whose length does not depend on which side is
    named first. (A plain edit path was tried and does depend on it: ties are broken by order.)
    """
    wa, wb = [x[0] for x in a], [x[0] for x in b]
    same, places, open_place = 0, [], None
    for op in Indel.opcodes(wa, wb):
        if op.tag == "equal":
            same += op.src_end - op.src_start
            open_place = None
            continue
        if open_place is None:  # everything between two agreed words is one place
            open_place = {"a": [], "b": []}
            places.append(open_place)
        open_place["a"] += a[op.src_start:op.src_end]
        open_place["b"] += b[op.dest_start:op.dest_end]
    rows = []
    for p in places:
        t = [x for x in p["a"] + p["b"] if x[1] is not None]
        rows.append({"a": " ".join(x[0] for x in p["a"]), "b": " ".join(x[0] for x in p["b"]),
                     "start": round(min(x[1] for x in t), 2) if t else None, "end": round(max(x[2] for x in t), 2) if t else None})
    total = len(wa) + len(wb)
    return {"words_a": len(wa), "words_b": len(wb), "same": same,
            "only_a": sum(1 for r in rows if not r["b"]), "only_b": sum(1 for r in rows if not r["a"]), "unlike": sum(1 for r in rows if r["a"] and r["b"]),
            "agreement": round(2 * same / total, 4) if total else None, "places": rows}


def against(hearing, human_words):
    """Word error rate of a hearing with the human transcript as reference: errors over human words."""
    if not human_words:
        return None
    errors = Levenshtein.distance([x[0] for x in hearing], human_words)
    return {"human_words": len(human_words), "errors": errors, "word_error_rate": round(errors / len(human_words), 4)}


LABELS = {"unidentified", "unknown", "interviewer", "interviewee", "woman", "man", "speaker", "voice", "other", "male", "female", "elderly"}


def library_words(path, people):
    """Spoken words in a Library of Congress TEI transcript.

    Text in <hi> is the transcriber's note. A label before the first colon goes only if every word in it is a
    listed person's name or a plain speaker label; the labels removed are returned so this can be checked.
    """
    names = LABELS | {t for p in people for t in tokens(p)}
    words, removed = [], {}
    for body in [ET.parse(path).getroot().find(".//text")]:
        for p in body.iter("p") if body is not None else []:
            text = (p.text or "") + "".join(c.tail or "" for c in p)
            head, colon, rest = text.partition(":")
            label = tokens(head)
            if colon and 0 < len(label) <= 6 and all(t in names for t in label):
                removed[head.strip()] = removed.get(head.strip(), 0) + 1
                text = rest
            words += tokens(text)
    return words, removed
