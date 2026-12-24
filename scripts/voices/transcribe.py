"""Hear each queued recording with two unlike models and record both hearings and where they differ.

  a = Whisper large-v3 (faster-whisper): an encoder-decoder that writes fluent text and can invent words in noise.
  b = Parakeet TDT 0.6b v3 (onnx-asr): a transducer that emits as it hears and tends to drop words instead.
Their mistakes have different causes, so agreement carries some weight. It is not proof: both can be wrong
together, most of all on dialect and names. Neither hearing is chosen as right, and no model edits another.

    python transcribe.py --queue ../../manifests/voices/dust-bowl-camps.json --root ../.. [--limit N]

Resumable: a recording whose two hearings exist with the same settings is skipped. Audio is held in --cache
while it is heard, then deleted unless --keep-audio; the library keeps its address and sha256, not the sound.
"""
import argparse, datetime, hashlib, json, os, subprocess, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import delta

UA = "Zenodotus live_priors corpus builder (non-commercial research)"
RATE = 16000
# Parakeet v3's own model card lists these 25 languages; anything else is a typed gap for b, never a guess.
PARAKEET = set("bg hr cs da nl en et fi fr de el hu it lv lt mt pl pt ro sk sl es sv ru uk".split())
ISO3 = {"eng": "en", "spa": "es", "fre": "fr", "fra": "fr", "ger": "de", "deu": "de", "ita": "it", "por": "pt", "pol": "pl", "rus": "ru", "ukr": "uk"}


class Whisper:
    name, repo = "whisper-large-v3", "Systran/faster-whisper-large-v3"

    def __init__(self, threads):
        import faster_whisper
        from huggingface_hub import snapshot_download
        path = snapshot_download(self.repo)
        self.m = faster_whisper.WhisperModel(path, device="auto", compute_type="int8", cpu_threads=threads)
        self.about = {"model": self.repo, "revision": os.path.basename(path), "runtime": "faster-whisper " + faster_whisper.__version__,
                      "settings": {"compute_type": "int8", "beam_size": 5, "vad_filter": True, "condition_on_previous_text": False, "temperature": 0.0}}

    def hear(self, wav, audio, lang):
        if lang and lang not in self.m.supported_languages:
            return None, {"gap": "language_not_supported", "language": lang}
        # no carry-over between windows, no sampling: a repeat gives the same text and one bad stretch cannot spread
        segs, info = self.m.transcribe(audio, language=lang, beam_size=5, vad_filter=True, word_timestamps=True,
                                       condition_on_previous_text=False, temperature=0.0)
        out = [{"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip(), "avg_logprob": round(s.avg_logprob, 3),
                "no_speech_prob": round(s.no_speech_prob, 3), "compression_ratio": round(s.compression_ratio, 2),
                "words": [{"text": w.word.strip(), "start": round(float(w.start), 2), "end": round(float(w.end), 2), "p": round(float(w.probability), 3)} for w in s.words or []]}
               for s in segs]
        return out, {"language": info.language, "language_probability": round(info.language_probability, 3)}


class Parakeet:
    name, repo = "parakeet-tdt-0.6b-v3", "istupakov/parakeet-tdt-0.6b-v3-onnx"

    def __init__(self, threads):
        import importlib.metadata as md
        import onnx_asr, onnxruntime
        from huggingface_hub import HfApi
        so = onnxruntime.SessionOptions()
        so.intra_op_num_threads = threads
        self.m = onnx_asr.load_model("nemo-parakeet-tdt-0.6b-v3", quantization="int8", sess_options=so).with_vad(onnx_asr.load_vad("silero"))
        self.about = {"model": self.repo, "derived_from": "nvidia/parakeet-tdt-0.6b-v3 (CC BY 4.0)", "revision": HfApi().model_info(self.repo).sha,
                      "runtime": "onnx-asr " + md.version("onnx-asr"), "settings": {"quantization": "int8", "vad": "silero"}}

    def hear(self, wav, audio, lang):
        if lang and lang not in PARAKEET:
            return None, {"gap": "language_not_supported", "language": lang}
        return [{"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()} for s in self.m.recognize(wav)], {}


def fetch(url, dest):
    for n in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=120) as r, open(dest, "wb") as f:
                while chunk := r.read(1 << 20):
                    f.write(chunk)
            return
        except urllib.error.HTTPError as e:
            if e.code in (403, 404):
                raise
        except OSError:
            pass
        time.sleep(10 * (n + 1))
    raise OSError("could not fetch " + url)


def write(path, obj):
    with open(path + ".part", "w", encoding="utf8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.write("\n")
    os.replace(path + ".part", path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--queue", required=True)
    ap.add_argument("--root", required=True)
    ap.add_argument("--cache", default=os.path.expanduser("~/.cache/zenodotus-voices"))
    ap.add_argument("--limit", type=int, default=10**9)
    ap.add_argument("--threads", type=int, default=max(1, (os.cpu_count() or 2) - 1))
    ap.add_argument("--keep-audio", action="store_true")
    ap.add_argument("--no-fetch", action="store_true", help="hear only what is already in --cache; the holder is not contacted from here")
    a = ap.parse_args()
    q = json.load(open(a.queue, encoding="utf8"))
    known = os.path.join(a.root, "manifests", "voices", "originals.json")
    originals = json.load(open(known, encoding="utf8")) if os.path.exists(known) else {}
    out = os.path.join(a.root, "manifests", "voices", "hearings")
    os.makedirs(out, exist_ok=True)
    os.makedirs(a.cache, exist_ok=True)
    engines, done, failed, waiting, unlinked = None, 0, 0, 0, 0
    for row in q["items"]:
        if done >= a.limit:
            break
        path = os.path.join(out, row["id"] + ".json")
        if os.path.exists(path):
            continue
        if row["audio"] not in originals or not row["url"].startswith("http"):
            unlinked += 1        # LP25: no transcript without the way back to its original; run find-originals.py
            continue
        if a.no_fetch and not os.path.exists(os.path.join(a.cache, row["id"] + ".src")):
            waiting += 1
            continue
        engines = engines or [Whisper(a.threads), Parakeet(a.threads)]
        mp3, wav = os.path.join(a.cache, row["id"] + ".src"), os.path.join(a.cache, row["id"] + ".wav")
        try:
            if not os.path.exists(mp3):
                fetch(row["audio"], mp3 + ".part")
                os.replace(mp3 + ".part", mp3)
                time.sleep(1)
            sha = hashlib.sha256(open(mp3, "rb").read()).hexdigest()
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-ac", "1", "-ar", str(RATE), "-c:a", "pcm_s16le", wav], check=True)
            import numpy as np, wave
            with wave.open(wav) as w:
                audio = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
            # a language the models do not know is a gap, never heard as if it were the nearest one they do know
            lang = None if row["language"] == "unknown" else ISO3.get(row["language"], row["language"])
            basis = "the holder's record" if lang else "guessed by hearing a"
            rec = {"schema": "TwoHearings@1", "id": row["id"], "from": q["name"], "spoken_to": q["spoken_to"], "title": row["title"], "source_url": row["url"], 
                   "original": {"held_by": q["name"], "item": row["url"], "sound": row["audio"], **originals[row["audio"]], "sha256": sha, "bytes": os.path.getsize(mp3),
                                "note": "to transcribe again: fetch the sound, or the archive copy if it is gone, and compare the sha256"},
                   "seconds": round(len(audio) / RATE, 2), "language_given": lang, "language_basis": basis, "heard_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
                   "checked_by_a_person": False, "hearings": {}}
            heard = {}
            for key, e in zip("ab", engines):
                t = time.time()
                segs, more = e.hear(wav, audio, lang)
                lang = lang or more.get("language")      # with no language on record, b is held to what a guessed
                rec["hearings"][key] = {**e.about, **more, "took_seconds": round(time.time() - t, 1), "segments": segs}
                heard[key] = None if segs is None else delta.timed(segs)
            rec["delta"] = delta.compare(heard["a"], heard["b"]) if None not in (heard["a"], heard["b"]) else {"gap": "no_hearing" if heard["a"] is heard["b"] else "one_hearing_only"}
            if row.get("library_transcript"):
                words, labels = delta.library_words(os.path.join(a.root, row["library_transcript"]), row["people"])
                rec["against_library_transcript"] = {"file": row["library_transcript"], "speaker_labels_removed": labels,
                                                     **{k: delta.against(h, words) for k, h in heard.items() if h is not None}}
            write(path, rec)
            done += 1
            d = rec["delta"]
            print(row["id"], f"{rec['seconds']:.0f}s", "agreement", d.get("agreement"), "places", len(d.get("places", [])), flush=True)
        except Exception as e:  # one bad recording is written down and does not stop the rest
            failed += 1
            print("FAILED", row["id"], type(e).__name__, e, flush=True)
        finally:
            for f in [wav] + ([] if a.keep_audio else [mp3]):
                if os.path.exists(f):
                    os.remove(f)
    print(f"DONE {done} heard, {failed} failed, {waiting} waiting for their sound, {unlinked} waiting for a link to their original", flush=True)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
