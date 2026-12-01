# dl_stanza.py <lang> — downloads the five processors needed for the run-3 tagging (tokenize, mwt, pos, lemma, depparse) into data/stanza_resources
import sys, os, stanza
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "stanza_resources")
lang = sys.argv[1]
import json
res = json.load(open(os.path.join(d, "resources.json")))
procs = [p for p in ["tokenize", "mwt", "pos", "lemma", "depparse"] if p in res[lang]]
print(lang, "processors", procs, flush=True)
stanza.download(lang, model_dir=d, processors=",".join(procs), verbose=False)
print("done", lang, flush=True)
