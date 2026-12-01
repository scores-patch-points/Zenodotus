# tag.py <in.jsonl> <out.jsonl> <textfield> — tags each record's text with Stanza; writes the record plus toks [form, lemma, upos, feats, head, deprel].
import sys, os, json, time
import stanza
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "stanza_resources")
res = json.load(open(os.path.join(D, "resources.json")))
inp, outp, field = sys.argv[1], sys.argv[2], sys.argv[3]
gpu = len(sys.argv) > 4 and sys.argv[4] == "gpu"
recs = [json.loads(l) for l in open(inp, encoding="utf-8")]
byl = {}
for i, r in enumerate(recs): byl.setdefault(r["slang"], []).append(i)
out = [None] * len(recs); t0 = time.time(); done = 0
for lang, idxs in byl.items():
    if lang not in res or not os.path.isdir(os.path.join(D, lang)):
        print("no model for", lang, len(idxs), flush=True); continue
    procs = [p for p in ["tokenize", "mwt", "pos", "lemma", "depparse"] if p in res[lang]]
    nlp = stanza.Pipeline(lang, dir=D, processors=",".join(procs), tokenize_no_ssplit=True, download_method=None, use_gpu=gpu, verbose=False)
    for b in range(0, len(idxs), 64):
        chunk = idxs[b:b + 64]
        docs = nlp([stanza.Document([], text=recs[i][field]) for i in chunk])
        for i, doc in zip(chunk, docs):
            toks = []; off = 0
            for s in doc.sentences:
                for w in s.words:
                    head = w.head + off if w.head and w.head > 0 else 0
                    toks.append([w.text, w.lemma or "_", w.upos or "X", w.feats or "_", head, w.deprel or "dep"])
                off += len(s.words)
            r = dict(recs[i]); r["toks"] = toks; out[i] = r
        done += len(chunk)
        print(f"{lang} {done}/{len(recs)} {time.time()-t0:.0f}s", flush=True)
    del nlp
with open(outp, "w", encoding="utf-8") as f:
    for i, r in enumerate(out):
        if r is None: r = dict(recs[i]); r["toks"] = []
        f.write(json.dumps(r, ensure_ascii=False) + "\n")
print("wrote", outp, len(out), f"{time.time()-t0:.0f}s")
