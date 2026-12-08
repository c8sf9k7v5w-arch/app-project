import json, wave, subprocess, numpy as np
R = "/tmp/claude-0/s/086552416584/scratchpad/doc"
def load(p):
    w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768, w.getframerate()
M, SR = load(f"{R}/rec/voce.wav"); r16, _ = load(f"{R}/rec/r16.wav"); r17, _ = load(f"{R}/rec/r17.wav")
def onset(x, a, b, thr=0.008):
    s = x[int(a * SR):int(b * SR)]; h = int(0.01 * SR)
    r = np.array([np.sqrt(np.mean(s[i:i + h] ** 2)) for i in range(0, len(s) - h, h)])
    idx = np.where(r > thr)[0]
    return a + idx[0] * 0.01 - 0.05, a + (idx[-1] + 1) * 0.01 + 0.08
def cut(x, a, b):
    a, b = onset(x, a, b); y = x[int(a * SR):int(b * SR)].copy(); n = int(0.012 * SR)
    y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n); return y
def speech_rms(y):
    h = int(0.02 * SR); r = np.array([np.sqrt(np.mean(y[i:i + h] ** 2)) for i in range(0, len(y) - h, h)]); return np.sqrt(np.mean(r[r > 0.01] ** 2))
ref = speech_rms(M[int(130 * SR):int(330 * SR)])
match = lambda y: y * (ref / speech_rms(y))
gap = lambda s: np.zeros(int(s * SR))
NEW = {
    ("salvavita1", 2): match(cut(r17, 0.0, 14.9)),
    ("salvavita1", 3): match(cut(r17, 14.95, 23.5)),
    ("microfono2", 0): np.concatenate([cut(M, 397.1, 400.4), gap(0.3), match(cut(r16, 0.0, 5.7))]),
}
TL = json.load(open(f"{R}/timeline.json"))
for s in TL:
    for i, l in enumerate(s["lines"]):
        k = (s["id"], i)
        if k not in NEW: continue
        x = NEW[k]; d = len(x) / SR
        end = s["lines"][i + 1]["start"] - 0.12 if i + 1 < len(s["lines"]) else s["dur"] - 0.35
        room = end - l["start"]
        path = f"{R}/audio/user/{s['id']}_{i:02d}_new.wav"
        with wave.open(path, "wb") as o:
            o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
        if d > room:
            f = d / room
            assert f < 1.08, (k, f)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-af", f"atempo={f:.4f}", path + ".tmp.wav"], check=True)
            subprocess.run(["mv", path + ".tmp.wav", path], check=True)
        print(k, "durata", round(d, 2), "spazio", round(room, 2), "accelerata" if d > room else "")
        l["wav"] = path.replace(R + "/", "")
json.dump(TL, open(f"{R}/timeline.json", "w"), ensure_ascii=False, indent=1)
