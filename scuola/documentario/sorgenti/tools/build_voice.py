"""Ritaglia la voce registrata frase per frase e ricostruisce la timeline del video."""
import json, os, subprocess, wave
import numpy as np
R = "/tmp/claude-0/s/086552416584/scratchpad/doc"
A = {(x["id"], x["i"]): x for x in json.load(open(f"{R}/rec/align.json"))}
script = json.load(open(f"{R}/script.json"))
# --- correzioni manuali: intervalli [inizio, fine] nella registrazione e testo dei sottotitoli ---
RANGES = {
    ("salvavita2", 0): [[258.1, 261.38]],
    ("salvavita2", 3): [[285.3, 294.18]],
    ("chitarra1", 0): [[500.0, 512.0]],
    ("chitarra3", 0): [[685.38, 701.46]],
    ("finale", 0): [[759.4, 765.6]],
}
TEXT = {
    ("salvavita2", 0): "Ma come fa a capire che qualcosa non va? Guardiamo all'interno.",
    ("salvavita3", 2): "Il tasto T crea una piccola dispersione finta. Premerlo ogni tanto serve a verificare che tutto il meccanismo funzioni.",
    ("microfono1", 1): "Un microfono deve trasformare queste piccole variazioni di pressione in un segnale elettrico. Il microfono dinamico, quello che si usa sui palchi di tutto il mondo, lo fa proprio con l'induzione elettromagnetica.",
    ("chitarra2", 3): "Ecco di nuovo la legge di Faraday-Neumann: nella bobina nasce una forza elettromotrice alternata, con la stessa frequenza della corda. Se la corda della chitarra vibra 110 volte al secondo, anche il segnale oscilla 110 volte al secondo.",
    ("chitarra3", 0): "C'è però un problema. Le bobine dei pickup captano anche campi magnetici variabili dei cavi elettrici, e anche i campi magnetici variabili dei trasformatori vicini, che producono un fastidioso ronzio a 50 hertz.",
    ("chitarra3", 3): "E con le corde di nylon, una chitarra elettrica resta muta. Il nylon non è ferromagnetico, non si magnetizza, e la sua vibrazione non cambia il flusso nella bobina.",
}
DIGITS = [("centodieci volte", "110 volte"), ("dieci milliampere", "10 milliampere"), ("cinquanta milliampere", "50 milliampere"), ("trenta milliampere", "30 milliampere"),
          ("cinquanta oscillazioni", "50 oscillazioni"), ("cento volte", "100 volte"), ("cinquanta hertz", "50 hertz"), ("Quasi duecento anni", "Quasi 200 anni")]
LEAD, GAP, TAIL = 0.9, 0.55, 1.1

w = wave.open(f"{R}/rec/voce.wav"); SR = w.getframerate()
audio = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768

def trim(a, b):
    """stringe [a,b] attorno al parlato e aggiunge un piccolo margine"""
    seg = audio[int(a * SR):int(b * SR)]; h = int(0.02 * SR)
    rms = np.array([np.sqrt(np.mean(seg[i:i + h] ** 2)) for i in range(0, max(len(seg) - h, 1), h)])
    on = np.where(rms > 0.008)[0]
    if len(on) == 0: return a, b
    return max(a, a + on[0] * 0.02 - 0.06), min(b, a + (on[-1] + 1) * 0.02 + 0.10)

os.makedirs(f"{R}/audio/user", exist_ok=True)
timeline, t, out_script = [], 0.0, []
for sc in script:
    entry = {"id": sc["id"], "chapter": sc.get("chapter", ""), "start": round(t, 3), "lines": []}
    for k in ("num", "title"):
        if k in sc: entry[k] = sc[k]
    if "card" in sc:
        entry["dur"] = sc["card"]
    else:
        lt = LEAD
        for i, text in enumerate(sc["lines"]):
            key = (sc["id"], i); x = A[key]
            if key in RANGES: rngs = RANGES[key]
            else: rngs = [[max(x["prev_end"] + 0.02, x["t0"] - 0.15), min(x["next_start"] - 0.02, x["t1"] + 0.3)]]
            pieces = []
            for a, b in rngs:
                a, b = trim(a, b)
                pieces.append(audio[int(a * SR):int(b * SR)])
                pieces.append(np.zeros(int(0.22 * SR)))
            clip = np.concatenate(pieces[:-1])
            fade = int(0.01 * SR); clip[:fade] *= np.linspace(0, 1, fade); clip[-fade:] *= np.linspace(1, 0, fade)
            path = f"audio/user/{sc['id']}_{i:02d}.wav"
            with wave.open(f"{R}/{path}", "wb") as o:
                o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(clip, -1, 1) * 32767).astype("<i2").tobytes())
            d = len(clip) / SR
            text = TEXT.get(key, text)
            for a_, b_ in DIGITS: text = text.replace(a_, b_)
            entry["lines"].append({"text": text, "start": round(lt, 3), "dur": round(d, 3), "wav": path})
            lt += d + GAP
        entry["dur"] = round(lt - GAP + TAIL, 3)
    t += entry["dur"]
    timeline.append(entry)
    print(f"{entry['id']:12} {entry['start']:7.1f}s  durata {entry['dur']:5.1f}s")
json.dump(timeline, open(f"{R}/timeline.json", "w"), ensure_ascii=False, indent=1)
print("totale", round(t, 1), "s")
