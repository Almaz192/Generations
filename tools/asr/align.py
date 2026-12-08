"""Free local word timings for a voiceover (replaces paid Scribe runs): faster-whisper with word timestamps.

  <ROOT>/Generations/tools/asr/venv/Scripts/python.exe <ROOT>/Generations/tools/asr/align.py voice.wav words.json [--text script.txt] [--model base.en]
  (the venv and models are not in git: python -m venv tools/asr/venv, then
   tools/asr/venv/Scripts/pip install -r tools/asr/requirements.txt -- see the setup skill)

Writes words.json in the engine format {"words":[{"w","start","end"}]}. With --text, the recognised words are replaced
by the script's words (same count after a greedy alignment), so spelling/punctuation follow the script and captions
match the narration exactly; timings stay from the audio. Tags like [confident] in the script are skipped.
The model is downloaded once from Hugging Face into tools/asr/models (CPU, int8).
"""
import argparse, difflib, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))

def norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio"); ap.add_argument("out")
    ap.add_argument("--text", help="the exact narration text (to copy spelling/punctuation)")
    ap.add_argument("--model", default="base.en")
    a = ap.parse_args()
    from faster_whisper import WhisperModel
    m = WhisperModel(a.model, device="cpu", compute_type="int8", download_root=os.path.join(HERE, "models"))
    segs, _ = m.transcribe(a.audio, word_timestamps=True, language="en", beam_size=5, vad_filter=False)
    rec = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words if w.word.strip()]
    words = [{"w": w, "start": round(s, 3), "end": round(e, 3)} for w, s, e in rec]
    if a.text:
        txt = re.sub(r"\[[^\]]*\]", " ", open(a.text, encoding="utf-8").read()).split()
        A = [norm(w) for w, _, _ in rec]; Bn = [norm(w) for w in txt]
        sm = difflib.SequenceMatcher(None, A, Bn, autojunk=False)
        out = []
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op == "equal" or (op == "replace" and i2 - i1 == j2 - j1):
                for k in range(i2 - i1):
                    _, s, e = rec[i1 + k]; out.append({"w": txt[j1 + k], "start": round(s, 3), "end": round(e, 3)})
            elif op == "replace" or op == "insert":
                # spread the script words over the recognised span (or squeeze them at the gap)
                s = rec[i1][1] if i1 < len(rec) else rec[-1][2]
                e = rec[i2 - 1][2] if i2 > i1 else s + 0.05 * (j2 - j1)
                n = j2 - j1
                for k in range(n):
                    out.append({"w": txt[j1 + k], "start": round(s + (e - s) * k / n, 3), "end": round(s + (e - s) * (k + 1) / n, 3)})
            # "delete": recognised words not in the script are dropped
        words = out
    json.dump({"words": words}, open(a.out, "w", encoding="utf-8"), indent=0, ensure_ascii=False)
    print(f"{a.out}: {len(words)} words, last ends {words[-1]['end']:.2f}s")

if __name__ == "__main__":
    main()
