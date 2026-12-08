import json, sys, time
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[2] if len(sys.argv) > 2 else "small", device="cpu", compute_type="int8", cpu_threads=4)
t0 = time.time()
import subprocess, numpy as np
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
segs, info = m.transcribe(audio, language="it", word_timestamps=True, vad_filter=False, beam_size=5,
                          initial_prompt="Induzione elettromagnetica, legge di Faraday-Neumann, salvavita, toroide, humbucker, pickup, milliampere, Ørsted.")
words = []
for s in segs:
    for w in s.words: words.append([round(w.start, 2), round(w.end, 2), w.word.strip()])
    print(f"{s.start:7.1f} {s.text}", flush=True)
json.dump(words, open(sys.argv[1] + ".words.json", "w"), ensure_ascii=False)
print("parole", len(words), "tempo", round(time.time() - t0), "s")
