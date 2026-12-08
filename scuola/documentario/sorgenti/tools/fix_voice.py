"""Sostituisce tre frasi della voce senza cambiare la durata delle scene."""
import json, wave, numpy as np
R = "/tmp/claude-0/s/086552416584/scratchpad/doc"
w = wave.open(f"{R}/rec/voce.wav"); SR = w.getframerate()
A = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
seg = lambda a, b: A[int(a * SR):int(b * SR)].copy()
def xjoin(parts, xf=0.012, gap=0.0):
    out = parts[0]; n = int(xf * SR)
    for p in parts[1:]:
        if gap: out = np.concatenate([out, np.zeros(int(gap * SR))]); out = np.concatenate([out, p]); continue
        out[-n:] = out[-n:] * np.linspace(1, 0, n) + p[:n] * np.linspace(0, 1, n); out = np.concatenate([out, p[n:]])
    return out
def fades(x, f=0.012):
    n = int(f * SR); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x
NEW = {
    # 2:30 – prima metà dalla prima ripresa, seconda metà dalla ripetizione corretta
    ("salvavita1", 1): xjoin([fades(seg(147.50, 152.42)), fades(seg(162.28, 168.50))], gap=0.30),
    # 5:21 – "bobina mobile" non più troncata
    ("microfono2", 0): fades(seg(397.22, 404.82)),
    # 8:42 – "Un" accorciato (tolto il tratto centrale della "n" trascinata)
    ("finale", 0): fades(xjoin([seg(759.58, 759.78), seg(759.88, 765.50)])),
}
TL = json.load(open(f"{R}/timeline.json"))
for s in TL:
    for i, l in enumerate(s["lines"]):
        k = (s["id"], i)
        if k not in NEW: continue
        x = NEW[k]; d = len(x) / SR
        nxt = s["lines"][i + 1]["start"] if i + 1 < len(s["lines"]) else s["dur"]
        room = nxt - l["start"] - 0.1
        print(k, "vecchia", l["dur"], "nuova", round(d, 2), "spazio", round(room, 2))
        assert d <= room, "la frase non entra"
        path = f"audio/user/{s['id']}_{i:02d}_fix.wav"
        with wave.open(f"{R}/{path}", "wb") as o:
            o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
        l["wav"] = path   # stessa posizione e durata dei sottotitoli
json.dump(TL, open(f"{R}/timeline.json", "w"), ensure_ascii=False, indent=1)
