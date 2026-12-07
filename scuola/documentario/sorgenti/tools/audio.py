"""Colonna sonora, effetti e voce del documentario (numpy puro).
Scrive audio/music_dry.wav, audio/sfx.wav, audio/voice.wav, audio/ir.wav"""
import json, os, wave
import numpy as np

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
TL = json.load(open(f"{R}/timeline.json"))
SHOTS = json.load(open(f"{R}/shots.json"))
TOTAL = sum(s["dur"] for s in TL)
N = int(TOTAL * SR) + SR
rng = np.random.default_rng(7)
S = {s["id"]: s for s in TL}

def L(sid, i, off=0.0):
    s = S[sid]; return s["start"] + s["lines"][i]["start"] + off

def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)

def write(path, x):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = x[:, None]
    pk = np.max(np.abs(x)) or 1
    if pk > 0.99: x = x / pk * 0.99
    with wave.open(path, "wb") as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())

def read(path):
    with wave.open(path) as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        a = np.frombuffer(w.readframes(n), dtype="<i2").astype(np.float64) / 32768
    if ch > 1: a = a.reshape(-1, ch).mean(1)
    if sr != SR:
        t_new = np.arange(int(len(a) * SR / sr)) / SR
        a = np.interp(t_new, np.arange(len(a)) / sr, a)
    return a

def add(buf, t, x, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= len(buf): return
    x = x[: len(buf) - i]
    if x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        buf[i:i + len(x), 0] += x * gain * l * 1.414
        buf[i:i + len(x), 1] += x * gain * r * 1.414
    else:
        buf[i:i + len(x)] += x * gain

def env(n, a, r, sus=1.0):
    e = np.ones(n) * sus
    na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, sus, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e

# ---------------- strumenti ----------------
def pad_note(f, dur, a=1.8, r=2.0, bright=0.8):
    n = int((dur + r) * SR); t = np.arange(n) / SR
    out = np.zeros(n)
    for det in (-0.006, 0.0, 0.0065):
        ff = f * (1 + det)
        ph = rng.uniform(0, 2 * np.pi)
        for h in range(1, 7):
            if ff * h > 9000: break
            out += np.sin(2 * np.pi * ff * h * t + ph * h) * (bright ** h) / h
    lfo = 1 + 0.15 * np.sin(2 * np.pi * 0.13 * t + rng.uniform(0, 6))
    return out * lfo * env(n, a, r) / 3

def pad(buf, t0, dur, notes, gain=0.05, bright=0.75):
    for k, m in enumerate(notes):
        add(buf, t0, pad_note(mtof(m), dur, bright=bright), gain, pan=(k / max(len(notes) - 1, 1) - 0.5) * 1.2)

def pluck_tri(f, dur=0.9, decay=3.5):
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * 3 * f * t) / 9 + np.sin(2 * np.pi * 5 * f * t) / 25
    return x * np.exp(-t * decay) * env(n, 0.004, 0.05)

def ks(f, dur=2.5, damp=0.996, bright=0.5):
    P = int(SR / f); n = int(dur * SR)
    y = np.zeros(n + P + 1)
    y[:P] = rng.uniform(-1, 1, P)
    # schiarisce/scurisce il rumore iniziale
    for _ in range(int((1 - bright) * 6)): y[1:P] = 0.5 * (y[1:P] + y[:P - 1])
    y[P] = damp * y[0]
    i = P + 1
    while i < n + P:
        j = min(i + P, n + P)
        y[i:j] = damp * 0.5 * (y[i - P:j - P] + y[i - P - 1:j - P - 1])
        i = j
    out = y[P:P + n]
    return out * env(n, 0.002, 0.3)

def sub_pulse(f, dur=0.6):
    n = int(dur * SR); t = np.arange(n) / SR
    fr = f * (1 + 0.6 * np.exp(-t * 30))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 6)

def noise(n): return rng.standard_normal(n)

def onepole(x, coefs):
    y = np.zeros_like(x); s = 0.0
    for i in range(len(x)):
        s += coefs[i] * (x[i] - s); y[i] = s
    return y

def whoosh(dur=1.4, up=True):
    n = int(dur * SR); t = np.linspace(0, 1, n)
    sweep = (t if up else 1 - t)
    c = 0.01 + 0.25 * sweep ** 2
    x = onepole(noise(n), c) - onepole(noise(n) * 0, c)
    e = np.sin(np.pi * t) ** 2 if not up else t ** 2.2 * (1 - np.exp(-(1 - t) * 40))
    return x * e * 2.5

def impact(big=1.0):
    n = int(2.5 * SR); t = np.arange(n) / SR
    fr = 30 + 45 * np.exp(-t * 5)
    boom = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 2.2)
    nb = onepole(noise(int(0.4 * SR)), np.full(int(0.4 * SR), 0.08)) * np.exp(-np.arange(int(0.4 * SR)) / SR * 14) * 3
    boom[: len(nb)] += nb
    return boom * big

def glitch():
    n = int(0.3 * SR); x = np.zeros(n)
    for k in range(6):
        a, b = int(rng.uniform(0, n * 0.8)), 0
        b = a + int(rng.uniform(0.01, 0.05) * SR)
        f = rng.uniform(200, 2000); tt = np.arange(b - a) / SR
        x[a:b] += np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 + noise(b - a) * 0.3
    return np.round(x * 6) / 6 * env(n, 0.005, 0.05)

def zap(dur=0.9):
    n = int(dur * SR); x = np.zeros(n)
    for k in range(140):
        i = int(rng.uniform(0, 1) ** 1.8 * (n - 200)); L_ = int(rng.uniform(20, 160))
        x[i:i + L_] += noise(L_) * rng.uniform(0.3, 1)
    t = np.arange(n) / SR
    return (x + 0.4 * np.sign(np.sin(2 * np.pi * 120 * t)) * np.exp(-t * 4)) * np.exp(-t * 2.5)

def hum(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 50 * t) + 0.6 * np.sin(2 * np.pi * 100 * t) + 0.35 * np.sin(2 * np.pi * 150 * t) + 0.2 * np.sin(2 * np.pi * 250 * t)
    return x

def riser(dur=2.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 200 * 2 ** (t / dur * 3)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 + onepole(noise(n), np.linspace(0.02, 0.5, n)) * 1.5
    return x * (t / dur) ** 2

# ---------------- MUSICA ----------------
music = np.zeros((N, 2))
D3, F3, A3, Bb2, C3, G2, E3 = 50, 53, 57, 46, 48, 43, 52
DM = [38, 50, 53, 57, 62]; BB = [34, 46, 50, 53, 58]; FM = [41, 48, 53, 57, 60]; CM = [36, 48, 52, 55, 60]; GM = [43, 50, 55, 58, 62]; AM = [45, 52, 57, 61, 64]
DMAJ = [38, 50, 54, 57, 62, 66]

def section(t0, t1, chords, seg, gain=0.05, bright=0.7, arp=None, arp_gain=0.035, bpm=100, bass=None, guitar=False):
    t, k = t0, 0
    while t < t1 - 0.5:
        d = min(seg, t1 - t)
        ch = chords[k % len(chords)]
        pad(music, t, d, ch, gain, bright)
        if arp is not None:
            step = 60 / bpm / 2
            notes = [m + 12 * arp for m in ch[1:]]
            pat = [0, 1, 2, 3, 2, 1, 0, 2]
            j = 0; tt = t
            while tt < t + d - 0.05:
                m = notes[pat[j % len(pat)] % len(notes)]
                x = ks(mtof(m - 12), 1.6, 0.994, 0.6) if guitar else pluck_tri(mtof(m))
                add(music, tt, x, arp_gain * (0.85 + 0.3 * rng.uniform()), pan=np.sin(j * 0.9) * 0.6)
                tt += step; j += 1
        if bass is not None:
            beat = 60 / bpm; tt = t
            while tt < t + d - 0.05:
                add(music, tt, sub_pulse(mtof(ch[0])), bass); tt += beat
        t += d; k += 1

ap = S["apertura"]; ti = S["titolo"]
section(0.5, ti["start"], [DM, BB], 9, gain=0.05, bright=0.55)
for tt in np.arange(2.0, ti["start"] - 1, 1.25): add(music, tt, sub_pulse(mtof(26), 0.5), 0.18)
pad(music, ti["start"], ti["dur"] + 1.5, [26, 38, 50, 57, 64, 69], 0.07, 0.8)
section(S["faraday"]["start"], S["cap1"]["start"], [DM, BB, FM, CM], 6.5, gain=0.042, bright=0.6, arp=1, arp_gain=0.026, bpm=96)
section(S["salvavita1"]["start"], S["cap2"]["start"], [DM, GM, AM, DM], 6.0, gain=0.042, bright=0.55, arp=0, arp_gain=0.02, bpm=110, bass=0.09)
section(S["microfono1"]["start"], S["cap3"]["start"], [FM, CM, DM, BB], 6.0, gain=0.04, bright=0.7, arp=1, arp_gain=0.03, bpm=104)
section(S["chitarra1"]["start"], S["finale"]["start"], [DM, BB, FM, CM], 6.0, gain=0.038, bright=0.6, arp=1, arp_gain=0.05, bpm=104, bass=0.07, guitar=True)
fi = S["finale"]
section(fi["start"], L("finale", 1), [BB, FM], 4.5, gain=0.055, bright=0.75, arp=1, arp_gain=0.028, bpm=100)
pad(music, L("finale", 1), (fi["start"] + fi["dur"]) - L("finale", 1) + 2, DMAJ, 0.065, 0.85)
co = S["coda"]
section(co["start"], co["start"] + co["dur"], [FM, BB, FM, DMAJ], 6.0, gain=0.05, bright=0.65, arp=1, arp_gain=0.022, bpm=88)
fade_n = int(4 * SR); end = int((co["start"] + co["dur"]) * SR)
music[end - fade_n:end] *= np.linspace(1, 0, fade_n)[:, None]; music[end:] = 0
write(f"{R}/audio/music_dry.wav", music)

# ---------------- EFFETTI ----------------
sfx = np.zeros((N, 2))
add(sfx, ti["start"] - 2.0, riser(2.0), 0.18)
for sh in SHOTS:
    T, tr, sc = sh["T"], sh["tr"], sh["scene"]
    if tr == "glitch": add(sfx, T - 0.02, glitch(), 0.16, pan=rng.uniform(-0.5, 0.5))
    elif tr == "flash":
        big = sc in ("titolo", "cap1", "cap2", "cap3")
        add(sfx, T - 1.2, whoosh(1.25, True), 0.20 if big else 0.12)
        add(sfx, T, impact(1.0 if big else 0.6), 0.55 if big else 0.32)
    elif tr == "zoom": add(sfx, T - 0.6, whoosh(1.2, False), 0.10)
# scatto del salvavita
t_trip = L("salvavita2", 6, 6.5)
add(sfx, t_trip, zap(), 0.22); add(sfx, t_trip, impact(0.5), 0.25)
# plettrate sulla corda del La (110 Hz)
for t0 in [L("chitarra2", 2, 1.5), L("chitarra2", 2, 6.5), L("chitarra2", 3, 1), L("chitarra2", 3, 7), L("chitarra2", 4, 1), L("chitarra2", 4, 6)]:
    add(sfx, t0, ks(110, 3.0, 0.997, 0.7), 0.16, pan=-0.1)
# ronzio a 50 Hz che poi si annulla con l'humbucker
h0, h1 = S["chitarra3"]["start"] + 0.3, L("chitarra3", 2, 4.5)
hh = hum(h1 - h0 + 1.0) * env(int((h1 - h0 + 1.0) * SR), 1.5, 1.2)
add(sfx, h0, hh, 0.05)
write(f"{R}/audio/sfx.wav", sfx)

# ---------------- VOCE ----------------
voice = np.zeros(N)
for s in TL:
    for ln in s["lines"]:
        a = read(f"{R}/{ln['wav']}")
        i = int((s["start"] + ln["start"]) * SR)
        voice[i:i + len(a)] += a[: N - i]
write(f"{R}/audio/voice.wav", voice)

# risposta all'impulso per il riverbero
n = int(3.2 * SR); t = np.arange(n) / SR
ir = np.stack([noise(n), noise(n)], 1) * np.exp(-t * 2.1)[:, None]
ir[:200] *= np.linspace(0, 1, 200)[:, None]
write(f"{R}/audio/ir.wav", ir * 0.5)
print("audio pronto, durata", round(TOTAL, 1), "s")
