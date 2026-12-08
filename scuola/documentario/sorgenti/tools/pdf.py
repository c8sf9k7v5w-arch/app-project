import json, html, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(f"{R}/timeline.json")); M = json.load(open(f"{R}/media.json"))
src = open(f"{R}/engine/scenes.js").read()
used = [m for m in M if f'"{m[0]}"' in src]
fmt = lambda t: f"{int(t//60)}:{int(t%60):02d}"
titles = {"apertura": "Apertura", "faraday": "Prologo · Michael Faraday e l'esperimento del 1831", "legge": "Prologo · La legge di Faraday-Neumann",
  "salvavita1": "Capitolo 1 · Il salvavita: a cosa serve", "salvavita2": "Capitolo 1 · Il salvavita: come funziona", "salvavita3": "Capitolo 1 · Il salvavita: corrente continua e tasto T",
  "microfono1": "Capitolo 2 · Il microfono: il suono", "microfono2": "Capitolo 2 · Il microfono dinamico: come funziona", "microfono3": "Capitolo 2 · Microfono e altoparlante",
  "chitarra1": "Capitolo 3 · La chitarra elettrica", "chitarra2": "Capitolo 3 · Il pickup", "chitarra3": "Capitolo 3 · Humbucker e corde di nylon", "finale": "Epilogo"}
body = ""
for s in TL:
    if s["id"] not in titles: continue
    body += f'<h3><span class="tc">{fmt(s["start"])}</span> {html.escape(titles[s["id"]])}</h3>'
    body += "".join(f"<p>{html.escape(l['text'])}</p>" for l in s["lines"])
cred = "".join(f"<li><i>{html.escape(t)}</i> — {html.escape(a)} — {html.escape(l)} ({html.escape(site)})</li>" for k, u, t, a, l, site in used)
tot = sum(s["dur"] for s in TL)
page = f"""<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><style>
@font-face {{ font-family: Inter; src: url(../fonts/Inter.ttf); font-weight: 100 900; }}
@font-face {{ font-family: Playfair; src: url(../fonts/Playfair.ttf); font-weight: 400 900; }}
@font-face {{ font-family: Bebas; src: url(../fonts/BebasNeue.ttf); }}
@page {{ size: A4; margin: 18mm 18mm 20mm; }}
body {{ font-family: Inter; font-size: 10.5pt; line-height: 1.5; color: #1b2433; }}
h1 {{ font-family: Bebas; font-size: 44pt; letter-spacing: .06em; margin: 0; color: #0B1D3A; }}
.sub {{ font-family: Playfair; font-style: italic; font-size: 15pt; color: #C8702A; margin: 2px 0 16px; }}
h2 {{ font-family: Bebas; font-size: 20pt; letter-spacing: .05em; color: #0B1D3A; margin: 22px 0 6px; border-bottom: 2px solid #F2994A; padding-bottom: 2px; }}
h3 {{ font-size: 11pt; margin: 14px 0 4px; color: #0B1D3A; }}
.tc {{ display: inline-block; background: #0B1D3A; color: #fff; font-size: 9pt; padding: 1px 6px; border-radius: 4px; margin-right: 6px; }}
p {{ margin: 0 0 5px; }}
.box {{ background: #EEF3F8; border-radius: 8px; padding: 10px 14px; margin: 8px 0; }}
.f {{ font-family: Playfair; font-style: italic; font-size: 16pt; text-align: center; margin: 6px 0; }}
table {{ border-collapse: collapse; width: 100%; font-size: 9.5pt; margin-top: 6px; }}
td, th {{ border: 1px solid #cfd8e3; padding: 5px 7px; vertical-align: top; text-align: left; }} th {{ background: #0B1D3A; color: #fff; }}
li {{ margin-bottom: 3px; font-size: 9.5pt; }}
</style></head><body>
<h1>INDUZIONE</h1><div class="sub">Il salvavita, il microfono e la chitarra elettrica — un documentario sulla legge di Faraday-Neumann</div>
<p style="font-size:12pt;margin:0 0 10px"><b>Maurizio Montini</b> · classe 5ª G · Elaborato di Fisica · 8 dicembre 2026</p><div class="box">Video documentario di {fmt(tot)} minuti (1920×1080) che spiega tre applicazioni dell'induzione elettromagnetica,
collegando ogni esempio alla legge di Faraday-Neumann. Questo documento contiene la struttura del video, il testo completo della narrazione e le fonti delle immagini e dei filmati usati.</div>
<h2>La legge di Faraday-Neumann</h2>
<div class="f">Φ = B · S · cos θ &nbsp;&nbsp;&nbsp;&nbsp; ε = − N · ΔΦ / Δt</div>
<p>Quando il flusso magnetico Φ attraverso un circuito cambia nel tempo, nel circuito nasce una forza elettromotrice indotta ε, proporzionale alla rapidità della variazione e al numero di spire N. Il segno meno indica che la corrente indotta si oppone alla variazione che l'ha prodotta. Il flusso può cambiare se cambia il campo B, la superficie S o l'orientamento θ.</p>
<table><tr><th></th><th>Salvavita</th><th>Microfono dinamico</th><th>Chitarra elettrica</th></tr>
<tr><td><b>Cosa fa cambiare il flusso</b></td><td>La differenza tra corrente di fase e di neutro (dispersione), alternata a 50 Hz (il verso si inverte 100 volte al secondo)</td><td>La bobina mobile che si muove nel campo del magnete, trascinata dal diaframma: le spire tagliano le linee di campo</td><td>La corda d'acciaio magnetizzata che vibra sopra il pickup</td></tr>
<tr><td><b>Dove nasce la f.e.m.</b></td><td>Bobina di rilevazione avvolta sul toroide</td><td>Bobina mobile</td><td>Bobina del pickup (migliaia di spire)</td></tr>
<tr><td><b>Risultato</b></td><td>Il relè apre il circuito (deve scattare entro 30 mA di dispersione)</td><td>Segnale elettrico di pochi millivolt, copia dell'onda sonora</td><td>Segnale alla stessa frequenza della nota (es. La = 110 Hz)</td></tr>
<tr><td><b>Curiosità</b></td><td>Con una dispersione in corrente continua il flusso è costante: nessuna f.e.m.</td><td>L'altoparlante fa il contrario: corrente → movimento</td><td>L'humbucker annulla il ronzio a 50 Hz; con corde di nylon non c'è segnale</td></tr></table>
<h2>Struttura e testo della narrazione</h2>{body}
<h2>Bibliografia (contenuti di fisica)</h2><ul>
<li>J. D. Cutnell, K. W. Johnson, D. Young, S. Stadler, <i>La fisica di Cutnell e Johnson</i>, vol. 3 – <i>Induzione e onde elettromagnetiche, Relatività, Atomi e nuclei</i>, 2ª edizione, Zanichelli — capitolo sull'induzione elettromagnetica (libro di testo in adozione).</li>
<li>D. Halliday, R. Resnick, J. Walker, <i>Fondamenti di fisica</i>, Casa Editrice Ambrosiana — capitolo sull'induzione elettromagnetica.</li>
<li>Norma CEI 64-8, <i>Impianti elettrici utilizzatori</i> — interruttori differenziali e soglia di 30 mA negli impianti domestici.</li>
<li>Norma IEC 60479-1, <i>Effects of current on human beings and livestock</i> — effetti della corrente sul corpo umano.</li>
<li>Wikipedia in lingua italiana, voci “Legge di Faraday-Neumann-Lenz”, “Interruttore differenziale”, “Microfono”, “Pick-up (musica)”.</li>
</ul>
<h2>Fonti e licenze delle immagini</h2>
<p><b>Filmato d'archivio:</b> “Electromagnetism”, Carpenter-Goldman Laboratories, Prelinger Archives su Internet Archive — pubblico dominio.</p>
<p><b>Fotografie</b> (tutte con licenza libera; nel video sono state modificate con ritagli, correzione del colore ed effetti):</p><ul>{cred}</ul>
<p><b>Voce narrante:</b> Maurizio Montini. <b>Musica ed effetti sonori:</b> generati appositamente per il video. <b>Caratteri:</b> Bebas Neue, Inter, Playfair Display, JetBrains Mono (SIL Open Font License). Schemi animati e grafica realizzati appositamente.</p>
</body></html>"""
open(f"{R}/out/scheda.html", "w").write(page)
