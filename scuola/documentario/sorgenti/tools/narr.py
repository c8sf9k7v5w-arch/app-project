"""Sintetizza la narrazione frase per frase e scrive timeline.json."""
import json, wave, os, re, warnings
warnings.filterwarnings("ignore")
from piper import PiperVoice
try:
    from piper import SynthesisConfig
except ImportError:
    from piper.config import SynthesisConfig

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAY = [("Faraday-Neumann", "Faraday-Nòiman"), ("Neumann", "Nòiman"), ("humbucker", "àmbaker"), ("pickup", "pìcap"),
       ("Royal Institution", "ròial institiùscion"), ("Ørsted", "Èrsted")]
LEAD, GAP, TAIL = 0.9, 0.45, 1.1   # secondi

voice = PiperVoice.load(os.path.join(ROOT, "voice/paola.onnx"))
cfg = SynthesisConfig(length_scale=1.08, noise_scale=0.6, noise_w_scale=0.8)
os.makedirs(os.path.join(ROOT, "audio/lines"), exist_ok=True)
script = json.load(open(os.path.join(ROOT, "script.json")))
timeline, t = [], 0.0
for sc in script:
    entry = {"id": sc["id"], "chapter": sc.get("chapter", ""), "start": round(t, 3), "lines": []}
    for k in ("num", "title"):
        if k in sc: entry[k] = sc[k]
    if "card" in sc:
        entry["dur"] = sc["card"]
    else:
        lt = LEAD
        for i, line in enumerate(sc["lines"]):
            say = line
            for a, b in SAY: say = say.replace(a, b)
            path = os.path.join(ROOT, f"audio/lines/{sc['id']}_{i:02d}.wav")
            with wave.open(path, "wb") as wf:
                voice.synthesize_wav(say, wf, syn_config=cfg)
            with wave.open(path) as wf:
                d = wf.getnframes() / wf.getframerate()
            entry["lines"].append({"text": line, "start": round(lt, 3), "dur": round(d, 3), "wav": os.path.relpath(path, ROOT)})
            lt += d + GAP
        entry["dur"] = round(lt - GAP + TAIL, 3)
    t += entry["dur"]
    timeline.append(entry)
    print(f"{entry['id']:12} {entry['start']:7.1f}s  durata {entry['dur']:5.1f}s")
json.dump(timeline, open(os.path.join(ROOT, "timeline.json"), "w"), ensure_ascii=False, indent=1)
print("totale", round(t, 1), "s")
