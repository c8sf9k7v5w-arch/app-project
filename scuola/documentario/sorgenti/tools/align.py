"""Allinea le frasi del copione alla registrazione (trascrizione Whisper con tempi per parola)."""
import json, re, unicodedata
from rapidfuzz import fuzz
R = "/tmp/claude-0/s/086552416584/scratchpad/doc"
W = json.load(open(f"{R}/rec/voce.wav.words.json"))
script = json.load(open(f"{R}/script.json"))
NUM = {"centodieci": "110", "cinquanta": "50", "trenta": "30", "dieci": "10", "cento": "100", "duecento": "200"}
def norm(s):
    s = unicodedata.normalize("NFKD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"[^a-z0-9 ]", " ", s.replace("'", " "))
    return " ".join(NUM.get(w, w) for w in s.split())
tw = [norm(w[2]) for w in W]
lines = [(sc["id"], i, t) for sc in script for i, t in enumerate(sc.get("lines", []))]
cands = []
for (sid, i, text) in lines:
    target = norm(text); n = len(target.split()); cs = []
    for a in range(len(W)):
        if fuzz.ratio(tw[a], target.split()[0]) < 50 and fuzz.ratio(" ".join(tw[a:a + 3]), " ".join(target.split()[:3])) < 55: continue
        for L in range(max(2, int(n * 0.75)), int(n * 1.3) + 2):
            b = a + L
            if b > len(W): break
            sc_ = fuzz.ratio(" ".join(tw[a:b]), target)
            if sc_ >= 70: cs.append((sc_, a, b))
    # tiene il migliore per ogni inizio
    best = {}
    for s_, a, b in cs:
        if a not in best or s_ > best[a][0]: best[a] = (s_, a, b)
    cands.append(sorted(best.values(), key=lambda x: x[1]))
# programmazione dinamica: ordine monotono, massimo punteggio, a parità preferisce riprese successive
import math
NEG = -1e9
dp = [dict() for _ in lines]; back = [dict() for _ in lines]
for k, cs in enumerate(cands):
    for j, (s_, a, b) in enumerate(cs):
        val = s_ + a * 0.004  # leggera preferenza per le riprese più tardive
        if k == 0: dp[k][j] = val; continue
        bestp, bj = NEG, None
        for pj, (ps, pa, pb) in enumerate(cands[k - 1]):
            if pb <= a + 0 and dp[k - 1].get(pj, NEG) > bestp: bestp, bj = dp[k - 1][pj], pj
        if bj is None:
            # frase precedente mancante: salta
            continue
        dp[k][j] = bestp + val; back[k][j] = bj
    if not dp[k]: print("NESSUNA CORRISPONDENZA:", lines[k])
k = len(lines) - 1
j = max(dp[k], key=dp[k].get); sel = [None] * len(lines)
while k >= 0:
    sel[k] = cands[k][j]; j = back[k].get(j); k -= 1
out = []
for (sid, i, text), (s_, a, b) in zip(lines, sel):
    heard = " ".join(w[2] for w in W[a:b])
    out.append({"id": sid, "i": i, "text": text, "heard": heard, "score": s_, "t0": W[a][0], "t1": W[b - 1][1],
                "prev_end": W[a - 1][1] if a > 0 else 0, "next_start": W[b][0] if b < len(W) else W[-1][1] + 1})
    flag = "  <<<" if s_ < 88 else ""
    print(f"{sid:11} {i} {W[a][0]:6.1f}-{W[b-1][1]:6.1f} {s_:5.1f}{flag}\n   COPIONE: {text}\n   SENTITO: {heard}")
json.dump(out, open(f"{R}/rec/align.json", "w"), ensure_ascii=False, indent=1)
