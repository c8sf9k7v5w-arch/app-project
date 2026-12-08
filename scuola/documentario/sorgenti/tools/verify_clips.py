import json, glob, wave, numpy as np, re
from faster_whisper import WhisperModel
from rapidfuzz import fuzz
m = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4)
TL = json.load(open("timeline.json"))
bad = re.compile(r"aspetta|ripar|riprend|vaffan|porc|cazz|no,|minchia|merda", re.I)
for s in TL:
    for i, l in enumerate(s["lines"]):
        w = wave.open(l["wav"]); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        if w.getframerate() != 16000:
            import subprocess
            a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", l["wav"], "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout, np.int16).astype(np.float32) / 32768
        txt = " ".join(x.text.strip() for x in m.transcribe(a, language="it", beam_size=5)[0])
        sc = fuzz.ratio(txt.lower(), l["text"].lower())
        flag = " <<< PAROLE SOSPETTE" if bad.search(txt) else (" <<<" if sc < 85 else "")
        print(f"{s['id']} {i} {sc:.0f}{flag} | {txt}", flush=True)
