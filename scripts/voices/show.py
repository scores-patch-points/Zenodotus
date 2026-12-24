"""Write each recording as one readable transcript: python show.py HEARINGS_DIR OUT_DIR [ID...]

Where the two hearings agree there is one text. Where they differ and the difference makes a difference to the
reading (judge.mjs), both are shown in place. Where it makes none, hearing a's wording stands in the text and
hearing b's is listed at the end, so nothing is dropped. The full record stays in HEARINGS_DIR and is not touched.
Needs PANINI_READER and a throwaway PHAROS in the environment; without a reader every difference is shown.
"""
import concurrent.futures, json, os, subprocess, sys, unicodedata
from rapidfuzz.distance import Indel
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import delta

HERE = os.path.dirname(os.path.abspath(__file__))


def spans(text):
    """[(token, start, end)], the tokens exactly as delta.tokens cuts them."""
    out, i = [], 0
    while i < len(text):
        n = 1  # the longest stretch from here that is still one token, or no token at all
        if not delta.tokens(text[i]):
            i += 1
            continue
        while i + n < len(text) and len(delta.tokens(text[i:i + n + 1])) == 1 and (
                delta.tokens(text[i:i + n + 1]) != delta.tokens(text[i:i + n]) or text[i + n] in "'\u2019"):
            n += 1
        while text[i + n - 1] in "'\u2019":
            n -= 1
        out.append((delta.tokens(text[i:i + n])[0], i, i + n))
        i += n
    return out


def lay(segments):
    """The hearing as one text, its tokens, and the time of each token (its word's, else its segment's)."""
    text, toks, times = "", [], []
    for s in segments:
        part = unicodedata.normalize("NFC", s["text"].strip())
        if not part:
            continue
        text += " " if text else ""
        found = [(t, a + len(text), b + len(text)) for t, a, b in spans(part)]
        byword = [w["start"] for w in s.get("words") or [] for _ in delta.tokens(w["text"])]
        times += byword if len(byword) == len(found) else [s["start"]] * len(found)
        toks += found
        text += part
    return text, toks, times


def places(ta, a, tb, b, times_a, times_b):
    rows, cur = [], None
    for op in Indel.opcodes([x[0] for x in a], [x[0] for x in b]):
        if op.tag == "equal":
            cur = None
            continue
        if cur is None:
            cur = [op.src_start, op.src_end, op.dest_start, op.dest_end]
            rows.append(cur)
        cur[1], cur[3] = max(cur[1], op.src_end), max(cur[3], op.dest_end)
    out = []
    for i, j, k, l in rows:
        if j > i:
            start, end = a[i][1], a[j - 1][2]
        else:  # only b heard something: it goes before a's next word
            start = end = a[i][1] if i < len(a) else len(ta)
        t = times_a[i:j] + times_b[k:l]
        said = tb[b[k][1]:b[l - 1][2]] if l > k else ""
        out.append({"start": start, "end": end, "a": ta[start:end], "b": said, "at": min(t),
                    "other": said if j > i else said + " " if start < len(ta) else " " + said})
    return out


def judge(language, text, rows):
    if not rows:
        return []
    if not os.environ.get("PANINI_READER"):
        return [{"differs": True, "why": "no reader was given"}] * len(rows)
    r = subprocess.run(["node", os.path.join(HERE, "judge.mjs")], input=json.dumps({"language": language, "text": text, "places": rows}), capture_output=True, text=True)
    if r.returncode or "\n@@" not in r.stdout:
        return [{"differs": True, "why": "the reader could not read this: " + (r.stderr.strip().splitlines() or ["no answer"])[-1][:160]}] * len(rows)
    return json.loads(r.stdout.rsplit("\n@@", 1)[1])


def clock(s):
    return f"{int(s) // 60}:{int(s) % 60:02d}"


def render(rec, text, rows, verdicts):
    o, h = rec["original"], rec["hearings"]
    body, at = "", 0
    for p, v in zip(rows, verdicts):
        if v["differs"]:
            gap = "" if p["end"] > p["start"] else (" " if p["start"] < len(text) else "")
            lead = " " if p["start"] == len(text) and p["start"] and p["end"] == p["start"] else ""
            body += text[at:p["start"]] + lead + f"[{p['a'] or '–'} | {p['b'] or '–'}]" + gap
            at = p["end"]
    body += text[at:]
    shown = sum(v["differs"] for v in verdicts)
    small = [(p, v) for p, v in zip(rows, verdicts) if not v["differs"]]
    unsure = [(p, v) for p, v in zip(rows, verdicts) if v["differs"] and v["why"] != "changes the reading"]
    lines = [f"# {rec['title']}", "", f"{rec['from']}. {clock(rec['seconds'])} long. Spoken to: {rec['spoken_to']}.", "",
             f"- Original: {o['item']}", f"- Sound: {o['sound']}", f"- Archive copy: {o.get('archive_copy') or 'none found'}", f"- sha256 of the sound: {o['sha256']}",
             "- Written down by two speech models. " + ("Checked by a person." if rec["checked_by_a_person"] else "Not checked by a person."), "",
             f"One text where the two agree. `[a | b]` where they differ in a way that changes the reading: a is {h['a']['model']}, b is {h['b']['model']}, and – means that one heard nothing there. {shown} of {len(rows)} differences are shown this way.", "", "---", "", body, "", "---", ""]
    if unsure:
        lines += [f"Of those shown, {len(unsure)} are shown because it could not be told whether they matter:", ""] + [f"- {clock(p['at'])} [{p['a'] or '–'} | {p['b'] or '–'}]: {v['why']}" for p, v in unsure] + [""]
    if small:
        lines += ["Differences that leave the reading the same. The text above has a's wording:", ""] + [f"- {clock(p['at'])} {p['a'] or '–'} | {p['b'] or '–'}" for p, _ in small] + [""]
    return "\n".join(lines)


def one(path, out):
    rec = json.load(open(path, encoding="utf-8"))
    segs = [rec["hearings"][k].get("segments") for k in "ab"]
    if None in segs:
        return rec["id"], "gap: " + str(rec["delta"].get("gap")), 0, 0
    (ta, a, wa), (tb, b, wb) = lay(segs[0]), lay(segs[1])
    rows = places(ta, a, tb, b, wa, wb)
    verdicts = judge(rec["language_given"] or rec["hearings"]["a"].get("language"), ta, rows)
    with open(os.path.join(out, rec["id"] + ".md"), "w", encoding="utf-8") as f:
        f.write(render(rec, ta, rows, verdicts))
    return rec["id"], len(rows), sum(v["differs"] for v in verdicts), sum(v["differs"] and v["why"] != "changes the reading" for v in verdicts)


def main():
    src, out, only = sys.argv[1], sys.argv[2], set(sys.argv[3:])
    os.makedirs(out, exist_ok=True)
    todo = [f for f in sorted(os.listdir(src)) if f.endswith(".json") and (f[:-5] in only if only else not os.path.exists(os.path.join(out, f[:-5] + ".md")))]
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        for r in pool.map(lambda f: one(os.path.join(src, f), out), todo):
            print(r[0], "differences", r[1], "shown", r[2], "of them could not tell", r[3], flush=True)


if __name__ == "__main__":
    main()
