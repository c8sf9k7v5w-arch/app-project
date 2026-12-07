const pptxgen = require("pptxgenjs");
const { applyTheme } = require("/root/.claude/skills/synced/bbc3aa3a-00d7-4fdb-82d9-c82ae57eced7_81fa2f26-0fda-4906-b517-151fbf0b37ff/pptx/scripts/apply_theme.js");

const OUT = process.argv[2] || "deck.pptx";

const THEME = {
  name: "Induzione",
  headFontFace: "Georgia",
  bodyFontFace: "Arial",
  colors: {
    dk1: "0B1D3A", lt1: "FFFFFF", dk2: "3A4A63", lt2: "EEF3F8",
    accent1: "D9822B", accent2: "1FA3D1", accent3: "E63946", accent4: "2A9D8F",
    accent5: "8D99AE", accent6: "F4A261", hlink: "1FA3D1", folHlink: "8D99AE",
  },
};
const H = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10 x 5.625
pres.title = "Applicazioni dell'induzione elettromagnetica";
pres.subject = "Il salvavita, il microfono e la chitarra elettrica";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = { text1: H.dk1, text2: H.dk2, background1: H.lt1, background2: H.lt2, accent1: H.accent1, accent2: H.accent2, accent3: H.accent3, accent4: H.accent4, accent5: H.accent5, accent6: H.accent6 };

// ---------- registro animazioni (post-processate in animate.py) ----------
const ANIM = [];
let cur = null, grp = null, uid = 0;
function wrap(s) {
  for (const [m, idx] of [["addShape", 1], ["addText", 1], ["addChart", 2], ["addTable", 1]]) {
    const orig = s[m].bind(s);
    s[m] = (...a) => {
      if (m === "addText" && a[1] && a[1].placeholder) {
        const ph = PH[s._master][a[1].placeholder];
        return orig(a[0], Object.assign({ isTextBox: true, margin: 0, align: "left", fontFace: "Arial", objectName: "Titolo " + a[1].placeholder }, ph));
      }
      const o = a[idx];
      if (o && !o.placeholder && grp) { if (!o.objectName) o.objectName = "Elemento " + (++uid); grp.names.push(o.objectName); }
      return orig(...a);
    };
  }
}
function newSlide(opts, transition = "push") {
  const s = pres.addSlide(opts);
  s._master = opts.masterName;
  s.background = { color: BG[opts.masterName] };
  if (opts.masterName !== "TITOLO") s.slideNumber = { x: 9.2, y: 5.2, w: 0.5, h: 0.3, fontSize: 10, color: H.accent5, fontFace: "Arial", align: "right" };
  if (opts.masterName === "CONTENUTO") s.addText("Induzione elettromagnetica · Salvavita, microfono, chitarra", { x: 0.5, y: 5.2, w: 6, h: 0.3, fontSize: 10, color: H.accent5, margin: 0, fontFace: "Arial", isTextBox: true, objectName: "Piè di pagina" }); cur = { transition, groups: [], loops: [] }; ANIM.push(cur); grp = null; wrap(s); return s; }
function step(eff = "float", gap) { grp = { eff, names: [], gap }; cur.groups.push(grp); }
function stopAnim() { grp = null; }
function addLoop(type, names, extra = {}) { cur.loops.push(Object.assign({ type, names }, extra)); }

// ---------- Layouts (solo sfondo: titoli e numeri sono caselle di testo, per compatibilità con Keynote) ----------
const BG = { TITOLO: H.dk1, SEZIONE: H.dk1, CONTENUTO: H.lt1 };
for (const t of Object.keys(BG)) pres.defineSlideMaster({ title: t, background: { color: BG[t] } });
const PH = {
  TITOLO: {
    title: { x: 0.6, y: 1.3, w: 8.8, h: 1.5, fontSize: 38, bold: true, color: H.lt1, valign: "bottom", fontFace: "Georgia" },
    body: { x: 0.6, y: 3.0, w: 8.8, h: 0.6, fontSize: 20, color: H.accent6, valign: "top" },
  },
  SEZIONE: {
    body: { x: 0.6, y: 1.4, w: 3, h: 0.5, fontSize: 18, color: H.accent6, bold: true, valign: "top" },
    title: { x: 0.6, y: 2.0, w: 8.8, h: 1.0, fontSize: 40, bold: true, color: H.lt1, valign: "middle", fontFace: "Georgia" },
  },
  CONTENUTO: {
    title: { x: 0.5, y: 0.3, w: 9, h: 0.7, fontSize: 28, bold: true, color: H.dk1, valign: "middle", fontFace: "Georgia" },
  },
};
// ---------- helpers ----------
const shadow = () => ({ type: "outer", blur: 6, offset: 2, angle: 90, color: "000000", opacity: 0.15 });
function card(s, x, y, w, h, name, fill = C.background2) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: fill }, line: { color: fill }, shadow: shadow(), objectName: name });
}
function badge(s, x, y, d, label, fill, name) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill }, objectName: name });
  s.addText(label, { x, y, w: d, h: d, align: "center", valign: "middle", fontSize: d > 0.6 ? 20 : 14, fontFace: "Arial", bold: true, color: C.background1, margin: 0, isTextBox: true, objectName: name + " testo" });
}
function sub(str) { // "I₁" -> runs con pedice vero (i caratteri ₁₂ mancano in molti font)
  const out = []; str.split(/([₁₂])/).forEach((p) => { if (!p) return; if (p === "₁" || p === "₂") out.push({ text: p === "₁" ? "1" : "2", options: { subscript: true } }); else out.push({ text: p }); });
  return out;
}
function txt(s, text, o) { s.addText(typeof text === "string" && /[₁₂]/.test(text) ? sub(text) : text, Object.assign({ isTextBox: true, margin: 0, color: C.text1, fontSize: 14, valign: "top", fontFace: "Arial" }, o)); }
function arrow(s, x1, y1, x2, y2, color, name, w = 2) {
  s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: x2 < x1, flipV: y2 < y1, line: { color, width: w, endArrowType: "triangle" }, objectName: name });
}
function coil(s, x, y, n, w, h, name, seq = false) {
  for (let i = 0; i < n; i++) if (seq) step("fade", 150), s.addShape(pres.shapes.OVAL, { x: x + i * (w / n) * 0.75, y, w: w / n * 1.4, h, fill: { type: "none" }, line: { color: C.accent1, width: 2.5 }, objectName: `${name} spira ${i + 1}` }); else s.addShape(pres.shapes.OVAL, { x: x + i * (w / n) * 0.75, y, w: w / n * 1.4, h, fill: { type: "none" }, line: { color: C.accent1, width: 2.5 }, objectName: `${name} spira ${i + 1}` });
}

// ================= SLIDE 1: titolo =================
pres.addSection({ title: "Introduzione" });
let s = newSlide({ masterName: "TITOLO", sectionTitle: "Introduzione" }, "fade");
s.addText("Applicazioni dell'induzione elettromagnetica", { placeholder: "title" });
s.addText("Il salvavita · Il microfono · La chitarra elettrica", { placeholder: "body" });
// motivo: bobina di rame
coil(s, 6.4, 4.25, 8, 2.4, 0.9, "Bobina decorativa", true);
step("float");
txt(s, "Esposizione orale · Fisica", { x: 0.6, y: 4.6, w: 5, h: 0.4, fontSize: 14, color: C.accent5 });
s.addNotes("Buongiorno a tutti. Oggi vi presento tre oggetti che usiamo ogni giorno, il salvavita di casa, il microfono e la chitarra elettrica, e vi mostro che funzionano tutti grazie allo stesso fenomeno fisico: l'induzione elettromagnetica. Prima vediamo il principio, poi i tre esempi uno alla volta, e alla fine un piccolo esperimento e qualche domanda per voi.");

// ================= SLIDE 2: principio =================
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "Introduzione" });
s.addText("Il principio dell'induzione", { placeholder: "title" });
// schema magnete -> bobina -> galvanometro
step("float");
card(s, 0.5, 1.25, 4.6, 3.7, "Schema esperimento Faraday", C.background2);
s.addShape(pres.shapes.RECTANGLE, { x: 0.8, y: 2.6, w: 0.6, h: 0.6, fill: { color: C.accent3 }, line: { color: C.accent3 }, objectName: "Magnete polo N" });
s.addShape(pres.shapes.RECTANGLE, { x: 1.4, y: 2.6, w: 0.6, h: 0.6, fill: { color: C.accent2 }, line: { color: C.accent2 }, objectName: "Magnete polo S" });
txt(s, "N", { objectName: "Magnete N testo", x: 0.8, y: 2.6, w: 0.6, h: 0.6, align: "center", valign: "middle", bold: true, color: C.background1, fontSize: 18 });
txt(s, "S", { objectName: "Magnete S testo", x: 1.4, y: 2.6, w: 0.6, h: 0.6, align: "center", valign: "middle", bold: true, color: C.background1, fontSize: 18 });
arrow(s, 1.0, 2.3, 1.9, 2.3, H.dk1, "Freccia movimento magnete");
txt(s, "muovo il magnete", { x: 0.7, y: 1.85, w: 2.0, h: 0.35, fontSize: 12, color: C.text2 });
coil(s, 2.5, 2.35, 6, 1.5, 1.1, "Bobina");
s.addShape(pres.shapes.LINE, { x: 2.7, y: 3.45, w: 0, h: 0.85, line: { color: C.text2, width: 1.5 }, objectName: "Filo 1" });
s.addShape(pres.shapes.LINE, { x: 4.0, y: 3.45, w: 0, h: 0.85, line: { color: C.text2, width: 1.5 }, objectName: "Filo 2" });
s.addShape(pres.shapes.LINE, { x: 2.7, y: 4.3, w: 0.4, h: 0, line: { color: C.text2, width: 1.5 }, objectName: "Filo 3" });
s.addShape(pres.shapes.LINE, { x: 3.6, y: 4.3, w: 0.4, h: 0, line: { color: C.text2, width: 1.5 }, objectName: "Filo 4" });
badge(s, 3.1, 4.05, 0.5, "G", C.text1, "Galvanometro");
txt(s, "l'ago si sposta!", { x: 2.6, y: 4.6, w: 2.2, h: 0.3, fontSize: 12, color: C.text2, align: "center" });
// formula
step("zoom");
txt(s, "Legge di Faraday-Neumann-Lenz", { x: 5.5, y: 1.25, w: 4, h: 0.4, fontSize: 15, bold: true, fontFace: THEME.headFontFace });
card(s, 5.5, 1.75, 4.0, 1.0, "Box formula", C.text1);
txt(s, "f.e.m. = − ΔΦ / Δt", { x: 5.5, y: 1.75, w: 4.0, h: 1.0, align: "center", valign: "middle", fontSize: 28, bold: true, color: C.background1 });
step("float");
txt(s, [
  { text: "Φ = B · S · cos θ", options: { bold: true, breakLine: true } },
  { text: "flusso del campo magnetico attraverso la bobina", options: { breakLine: true } },
  { text: "Conta la variazione: ", options: { bold: true } },
  { text: "un magnete fermo non induce nulla", options: { breakLine: true } },
  { text: "Il segno − (legge di Lenz): ", options: { bold: true } },
  { text: "la corrente indotta si oppone alla variazione che l'ha generata" },
], { x: 5.5, y: 2.95, w: 4.0, h: 2.0, fontSize: 14, paraSpaceAfter: 6 });
stopAnim();
addLoop("motion", ["Magnete polo N", "Magnete polo S", "Magnete N testo", "Magnete S testo"]);
addLoop("pulse", ["Galvanometro", "Galvanometro testo"]);
s.addNotes("Nel 1831 Faraday scoprì che se avvicino o allontano un magnete da una bobina collegata a un galvanometro, l'ago si sposta: nella bobina circola corrente, anche se non c'è nessuna pila. La legge di Faraday-Neumann-Lenz dice che la forza elettromotrice indotta è uguale a meno la variazione del flusso magnetico nel tempo. Il flusso è B per S per il coseno dell'angolo. Il punto chiave è che serve una variazione: se il magnete è fermo non succede niente. Il segno meno è la legge di Lenz: la corrente indotta si oppone sempre alla causa che l'ha prodotta.");

// ================= SLIDE 3: tre applicazioni =================
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "Introduzione" });
s.addText("Tre oggetti, una sola legge", { placeholder: "title" });
const tre = [
  ["1", "Il salvavita", "Cambia la corrente nei fili: se fase e neutro non sono uguali nasce un flusso che fa scattare l'interruttore", C.accent3],
  ["2", "Il microfono", "Il suono muove una bobina dentro un magnete: il flusso cambia al ritmo della voce", C.accent2],
  ["3", "La chitarra elettrica", "La corda d'acciaio vibra sopra un magnete: il flusso nel pickup cambia alla frequenza della nota", C.accent1],
];
tre.forEach(([n, t, d, col], i) => {
  const x = 0.5 + i * 3.1;
  step("float");
  card(s, x, 1.3, 2.8, 3.5, "Card " + t);
  badge(s, x + 0.3, 1.55, 0.7, n, col, "Numero " + t);
  txt(s, t, { x: x + 0.3, y: 2.4, w: 2.3, h: 0.7, valign: "bottom", fontSize: 16, bold: true, fontFace: THEME.headFontFace });
  txt(s, d, { x: x + 0.3, y: 3.2, w: 2.3, h: 1.5, fontSize: 14, color: C.text2 });
});
s.addNotes("I tre oggetti che vedremo sembrano diversissimi: uno ci protegge dalla scossa, uno trasforma la voce in segnale elettrico, uno trasforma la vibrazione di una corda in musica. Ma in tutti e tre c'è una bobina in cui il flusso magnetico cambia, e quindi si genera una forza elettromotrice. Cambia solo cosa fa variare il flusso.");

// ================= SEZIONE SALVAVITA =================
pres.addSection({ title: "Il salvavita" });
s = newSlide({ masterName: "SEZIONE", sectionTitle: "Il salvavita" }, "vortex");
s.addText("PARTE 1", { placeholder: "body" });
s.addText("Il salvavita", { placeholder: "title" });
step("float");
txt(s, "L'interruttore differenziale che ci salva dalla scossa", { x: 0.6, y: 3.1, w: 8, h: 0.5, fontSize: 18, color: C.accent5 });
s.addNotes("Partiamo dal salvavita, che tutti abbiamo nel quadro elettrico di casa.");

// SLIDE: cos'è
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "Il salvavita" });
s.addText("Cos'è il salvavita", { placeholder: "title" });
step("fade");
txt(s, [
  { text: "Nome tecnico: ", options: { bold: true } }, { text: "interruttore differenziale", options: { breakLine: true } },
  { text: "Controlla che tutta la corrente che entra in casa dalla ", options: {} }, { text: "fase", options: { bold: true } },
  { text: " torni indietro dal ", options: {} }, { text: "neutro", options: { bold: true, breakLine: true } },
  { text: "Se una parte si perde (dispersione), per esempio attraverso il corpo di una persona verso terra, ", options: {} },
  { text: "apre il circuito in una frazione di secondo", options: { bold: true, breakLine: true } },
  { text: "È obbligatorio negli impianti domestici italiani" },
], { x: 0.5, y: 1.3, w: 5.0, h: 3.6, fontSize: 15, paraSpaceAfter: 10 });
const stats = [["30 mA", "soglia di intervento negli impianti di casa", C.accent3], ["< 0,3 s", "tempo massimo di intervento (molto meno con correnti più alte)", C.accent1]];
stats.forEach(([v, l, col], i) => {
  const y = 1.3 + i * 1.85;
  step("zoom");
  card(s, 6.0, y, 3.5, 1.6, "Stat " + v);
  txt(s, v, { x: 6.25, y: y + 0.15, w: 3.0, h: 0.75, fontSize: 40, bold: true, color: col, fontFace: THEME.headFontFace });
  txt(s, l, { x: 6.25, y: y + 0.9, w: 3.0, h: 0.6, fontSize: 12, color: C.text2 });
});
s.addNotes("Il nome tecnico del salvavita è interruttore differenziale. Il suo compito è confrontare la corrente che va verso gli apparecchi sul filo di fase con quella che torna indietro sul neutro. In condizioni normali sono identiche. Se invece una parte della corrente scappa verso terra, ad esempio perché una persona tocca un filo scoperto, le due correnti diventano diverse e il salvavita stacca la corrente. Negli impianti di casa la soglia è di 30 milliampere e l'intervento avviene in una frazione di secondo.");

// SLIDE: come funziona (schema toroide)
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "Il salvavita" });
s.addText("Come funziona: il toroide", { placeholder: "title" });
step("float");
card(s, 0.5, 1.25, 4.8, 3.7, "Schema toroide");
s.addShape(pres.shapes.OVAL, { x: 1.95, y: 1.75, w: 1.9, h: 1.9, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "Toroide di ferro" });
s.addShape(pres.shapes.OVAL, { x: 2.45, y: 2.25, w: 0.9, h: 0.9, fill: { color: C.background2 }, line: { color: C.background2 }, objectName: "Foro del toroide" });
// fili
s.addShape(pres.shapes.LINE, { x: 0.8, y: 2.45, w: 4.2, h: 0, line: { color: C.accent3, width: 3, endArrowType: "triangle" }, objectName: "Filo fase" });
s.addShape(pres.shapes.LINE, { x: 0.8, y: 2.95, w: 4.2, h: 0, line: { color: C.accent2, width: 3, beginArrowType: "triangle" }, objectName: "Filo neutro" });
txt(s, "Fase I₁ →", { x: 0.8, y: 2.1, w: 1.3, h: 0.3, fontSize: 12, bold: true, color: C.accent3 });
txt(s, "← I₂ Neutro", { x: 3.8, y: 3.05, w: 1.3, h: 0.3, fontSize: 12, bold: true, color: C.accent2, align: "right" });
// bobina di rilevazione e relè
coil(s, 2.35, 3.85, 4, 0.8, 0.4, "Bobina di rilevazione");
s.addShape(pres.shapes.LINE, { x: 2.9, y: 3.6, w: 0, h: 0.25, line: { color: C.accent1, width: 2 }, objectName: "Collegamento toroide bobina" });
arrow(s, 3.3, 4.05, 3.9, 4.05, H.dk1, "Freccia verso relè");
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 3.95, y: 3.8, w: 1.1, h: 0.5, rectRadius: 0.08, fill: { color: C.text1 }, line: { color: C.text1 }, objectName: "Relè" });
txt(s, "relè", { objectName: "Relè testo", x: 3.95, y: 3.8, w: 1.1, h: 0.5, align: "center", valign: "middle", fontSize: 13, bold: true, color: C.background1 });
txt(s, "bobina", { x: 1.0, y: 3.9, w: 1.2, h: 0.3, fontSize: 12, color: C.text2, align: "right" });
// passi
const passi = [
  ["Normale", "I₁ = I₂: i due campi magnetici si annullano, flusso nel toroide nullo"],
  ["Dispersione", "I₁ ≠ I₂: rimane un campo magnetico che varia (corrente alternata a 50 Hz)"],
  ["Induzione", "Il flusso variabile induce una f.e.m. nella bobina avvolta sul toroide"],
  ["Sgancio", "La corrente indotta attiva il relè, che apre i contatti: luce spenta, persona salva"],
];
passi.forEach(([t, d], i) => {
  const y = 1.25 + i * 0.93;
  step("float");
  badge(s, 5.6, y + 0.05, 0.45, String(i + 1), i === 3 ? C.accent3 : C.accent1, "Passo " + (i + 1));
  txt(s, t, { x: 6.2, y, w: 3.3, h: 0.3, fontSize: 15, bold: true });
  txt(s, d, { x: 6.2, y: y + 0.3, w: 3.3, h: 0.6, fontSize: 12, color: C.text2 });
});
stopAnim();
addLoop("pulse", ["Relè", "Relè testo"], { repeat: 3 });
s.addNotes("Ecco il cuore del salvavita. Il filo di fase e il filo di neutro passano entrambi dentro un anello di ferro, chiamato toroide. Le due correnti vanno in versi opposti, quindi i campi magnetici che creano nel ferro si annullano: il flusso è zero. Se c'è una dispersione, la corrente di ritorno è più piccola di quella di andata: rimane un campo magnetico non compensato. Siccome la corrente di casa è alternata a 50 hertz, questo flusso cambia continuamente, e per la legge di Faraday induce una forza elettromotrice in una piccola bobina avvolta sul toroide. Quella corrente indotta comanda un relè che apre i contatti e stacca tutto. Attenzione a un limite: se una persona isolata da terra tocca contemporaneamente fase e neutro, la corrente che va e quella che torna restano uguali e il salvavita non se ne accorge. Per questo non bisogna mai lavorare sull'impianto con la corrente inserita.");

// SLIDE: perché 30 mA (grafico)
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "Il salvavita" });
s.addText("Perché proprio 30 mA?", { placeholder: "title" });
step("wipe");
s.addChart(pres.charts.BAR, [{ name: "Corrente (mA)", labels: ["Soglia di percezione", "Non si riesce a lasciare la presa", "Rischio di arresto respiratorio", "Rischio di fibrillazione cardiaca"], values: [1, 10, 30, 50] }], {
  x: 0.5, y: 1.2, w: 5.6, h: 3.8, barDir: "bar", catAxisOrientation: "maxMin",
  chartColors: [H.accent5, H.accent6, H.accent1, H.accent3],
  showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: '0" mA"', dataLabelFontSize: 12, dataLabelColor: H.dk1, dataLabelFontFace: "Arial",
  catAxisLabelColor: H.dk2, catAxisLabelFontSize: 11, catAxisLabelFontFace: "Arial", valAxisHidden: true,
  valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false,
  showTitle: true, title: "Effetti della corrente sul corpo (valori indicativi)", titleFontSize: 13, titleColor: H.dk1, titleFontFace: "Arial", valAxisMaxVal: 62, objectName: "Grafico effetti corrente",
});
step("zoom");
card(s, 6.5, 1.3, 3.0, 3.5, "Box tasto test");
badge(s, 6.75, 1.55, 0.6, "T", C.accent3, "Icona tasto test");
txt(s, "Il tasto di prova", { x: 6.75, y: 2.3, w: 2.6, h: 0.4, fontSize: 16, bold: true, fontFace: THEME.headFontFace });
txt(s, "Premendo «T» si crea una piccola dispersione finta: se il salvavita scatta, funziona. Andrebbe provato una volta al mese.", { x: 6.75, y: 2.75, w: 2.55, h: 1.9, fontSize: 13, color: C.text2 });
stopAnim();
addLoop("pulse", ["Icona tasto test", "Icona tasto test testo"], { repeat: 3 });
s.addNotes("Perché la soglia è proprio 30 milliampere? Il grafico mostra valori indicativi degli effetti della corrente alternata sul corpo umano. Già un milliampere si sente; verso i 10 milliampere i muscoli si contraggono e non si riesce più a staccare la mano; intorno ai 30 milliampere c'è rischio di arresto respiratorio e, oltre circa 50 milliampere, di fibrillazione del cuore, che è la cosa più pericolosa. Il salvavita interviene prima che si arrivi alle situazioni più gravi. Ogni salvavita ha anche un tasto T di prova, che simula una dispersione: andrebbe premuto ogni tanto per verificare che funzioni.");

// ================= SEZIONE MICROFONO =================
pres.addSection({ title: "Il microfono" });
s = newSlide({ masterName: "SEZIONE", sectionTitle: "Il microfono" }, "vortex");
s.addText("PARTE 2", { placeholder: "body" });
s.addText("Il microfono", { placeholder: "title" });
step("float");
txt(s, "Dalla voce al segnale elettrico", { x: 0.6, y: 3.1, w: 8, h: 0.5, fontSize: 18, color: C.accent5 });
s.addNotes("Passiamo al microfono, in particolare al microfono dinamico, quello usato sui palchi e nei karaoke.");

// SLIDE: microfono dinamico (flusso a 4 passi)
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "Il microfono" });
s.addText("Il microfono dinamico, passo per passo", { placeholder: "title" });
const mic = [
  ["Onda sonora", "La voce crea variazioni di pressione nell'aria", C.accent5],
  ["Membrana", "Un disco sottile vibra seguendo le onde", C.accent2],
  ["Bobina mobile", "Attaccata alla membrana, si muove avanti e indietro dentro un magnete", C.accent1],
  ["Segnale", "Il flusso cambia: nasce una f.e.m. che riproduce la forma del suono", C.accent4],
];
mic.forEach(([t, d, col], i) => {
  const x = 0.5 + i * 2.35;
  step("float");
  card(s, x, 1.4, 2.0, 2.6, "Passo microfono " + t);
  badge(s, x + 0.65, 1.6, 0.7, String(i + 1), col, "Numero passo " + t);
  txt(s, t, { x: x + 0.1, y: 2.45, w: 1.8, h: 0.4, fontSize: 14, bold: true, align: "center", fontFace: THEME.headFontFace });
  txt(s, d, { x: x + 0.15, y: 2.9, w: 1.7, h: 1.0, fontSize: 12, color: C.text2, align: "center" });
  if (i < 3) arrow(s, x + 2.03, 2.7, x + 2.32, 2.7, H.accent1, "Freccia " + (i + 1));
});
step("wipe");
card(s, 0.5, 4.25, 9.0, 0.75, "Box chiave", C.text1);
txt(s, [{ text: "Idea chiave: ", options: { bold: true, color: C.accent6 } }, { text: "più veloce si muove la bobina, più grande è la f.e.m. Il segnale elettrico è una «copia» dell'onda sonora.", options: { color: C.background1 } }], { x: 0.75, y: 4.25, w: 8.5, h: 0.75, fontSize: 14, valign: "middle" });
s.addNotes("Quando parliamo creiamo nell'aria delle onde di pressione. Queste colpiscono una membrana sottilissima, che vibra. Alla membrana è incollata una piccola bobina, che si trova nel campo di un magnete permanente. Quando la bobina si muove, il flusso magnetico che la attraversa cambia, e quindi si genera una forza elettromotrice. Più veloce è il movimento, più grande è la tensione. Il risultato è un segnale elettrico che ha la stessa forma dell'onda sonora: è una copia elettrica della voce, che poi viene amplificata.");

// SLIDE: microfono vs altoparlante (confronto)
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "Il microfono" });
s.addText("Microfono e altoparlante: due gemelli", { placeholder: "title" });
const cols = [
  ["Microfono", "suono → corrente", ["Il suono muove la bobina", "Il movimento nel campo magnetico induce corrente", "Fenomeno: induzione elettromagnetica"], C.accent2],
  ["Altoparlante", "corrente → suono", ["La corrente passa nella bobina", "Il magnete esercita una forza sulla bobina", "Fenomeno: forza su un filo percorso da corrente"], C.accent1],
];
cols.forEach(([t, sub, items, col], i) => {
  const x = 0.5 + i * 4.65;
  step("float");
  card(s, x, 1.3, 4.35, 3.0, "Colonna " + t);
  txt(s, t, { x: x + 0.3, y: 1.5, w: 3.8, h: 0.45, fontSize: 20, bold: true, color: col, fontFace: THEME.headFontFace });
  txt(s, sub, { x: x + 0.3, y: 1.95, w: 3.8, h: 0.35, fontSize: 14, italic: true, color: C.text2 });
  txt(s, items.map((it, j) => ({ text: it, options: { bullet: true, breakLine: j < items.length - 1 } })), { x: x + 0.3, y: 2.45, w: 3.8, h: 1.7, fontSize: 14, paraSpaceAfter: 6 });
});
step("fade");
txt(s, [{ text: "Curiosità: ", options: { bold: true } }, { text: "collegando un altoparlante all'ingresso di un amplificatore funziona (male) come microfono. I microfoni «a condensatore» invece non usano l'induzione ma un condensatore." }], { x: 0.5, y: 4.45, w: 9.0, h: 0.65, fontSize: 13, color: C.text2 });
s.addNotes("Il microfono dinamico ha la stessa struttura di un altoparlante: magnete, bobina e membrana. Nel microfono il movimento genera corrente, ed è induzione. Nell'altoparlante succede il contrario: una corrente nella bobina, immersa nel campo del magnete, subisce una forza e muove la membrana, producendo suono. Infatti se collegate un altoparlante all'ingresso di un amplificatore funziona come un microfono, anche se non benissimo. Attenzione però: non tutti i microfoni sono dinamici; quelli a condensatore, usati negli studi e negli smartphone in versione miniaturizzata, funzionano con un principio diverso.");

// ================= SEZIONE CHITARRA =================
pres.addSection({ title: "La chitarra elettrica" });
s = newSlide({ masterName: "SEZIONE", sectionTitle: "La chitarra elettrica" }, "vortex");
s.addText("PARTE 3", { placeholder: "body" });
s.addText("La chitarra elettrica", { placeholder: "title" });
step("float");
txt(s, "Una corda che vibra diventa un segnale", { x: 0.6, y: 3.1, w: 8, h: 0.5, fontSize: 18, color: C.accent5 });
s.addNotes("Infine la chitarra elettrica, che a differenza di quella classica non ha bisogno di una cassa armonica per farsi sentire.");

// SLIDE: pickup (schema)
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "La chitarra elettrica" });
s.addText("Il pickup della chitarra", { placeholder: "title" });
step("float");
card(s, 0.5, 1.25, 4.6, 3.7, "Schema pickup");
// corda che vibra
s.addShape(pres.shapes.LINE, { x: 0.8, y: 1.9, w: 4.0, h: 0, line: { color: C.text2, width: 2 }, objectName: "Corda a riposo" });
s.addShape(pres.shapes.CUSTOM_GEOMETRY, { x: 0.8, y: 1.55, w: 4.0, h: 0.7, line: { color: C.accent1, width: 2, dashType: "dash" }, fill: { type: "none" }, objectName: "Corda vibrante",
  points: Array.from({ length: 41 }, (_, k) => ({ x: 4.0 * k / 40, y: 0.35 - 0.35 * Math.sin(Math.PI * k / 40) })) });
txt(s, "corda d'acciaio che vibra", { x: 0.8, y: 1.3, w: 4.0, h: 0.3, fontSize: 12, color: C.text2, align: "center" });
// magneti polari
for (let i = 0; i < 6; i++) {
  s.addShape(pres.shapes.RECTANGLE, { x: 1.15 + i * 0.58, y: 2.6, w: 0.3, h: 0.7, fill: { color: C.accent3 }, line: { color: C.accent3 }, objectName: "Magnete polare " + (i + 1) });
}
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.95, y: 2.5, w: 3.7, h: 0.9, rectRadius: 0.15, fill: { type: "none" }, line: { color: C.accent1, width: 4 }, objectName: "Bobina pickup" });
txt(s, "magneti (uno per corda)", { x: 0.8, y: 3.45, w: 4.0, h: 0.3, fontSize: 12, color: C.accent3, align: "center", bold: true });
txt(s, "bobina: migliaia di spire di filo di rame sottilissimo", { x: 0.8, y: 3.8, w: 4.0, h: 0.5, fontSize: 12, color: C.accent1, align: "center", bold: true });
arrow(s, 2.8, 4.35, 2.8, 4.75, H.dk1, "Freccia verso amplificatore");
txt(s, "all'amplificatore", { x: 2.95, y: 4.45, w: 1.8, h: 0.3, fontSize: 12, color: C.text2 });
const pk = [
  ["La corda si magnetizza", "Il magnete sotto la corda la trasforma in un piccolo magnete"],
  ["Vibrando cambia il flusso", "Avvicinandosi e allontanandosi, fa variare il campo nella bobina"],
  ["Nasce la f.e.m.", "Una tensione alternata con la stessa frequenza della nota suonata"],
];
pk.forEach(([t, d], i) => {
  const y = 1.3 + i * 1.2;
  step("float");
  badge(s, 5.6, y, 0.55, String(i + 1), C.accent1, "Passo pickup " + (i + 1));
  txt(s, t, { x: 6.35, y: y - 0.02, w: 3.2, h: 0.35, fontSize: 16, bold: true });
  txt(s, d, { x: 6.35, y: y + 0.35, w: 3.2, h: 0.7, fontSize: 13, color: C.text2 });
});
stopAnim();
addLoop("vibrate", ["Corda vibrante"]);
s.addNotes("Sotto le corde della chitarra elettrica c'è il pickup: una serie di piccoli magneti permanenti, uno per corda, con intorno una bobina di migliaia di spire di filo di rame sottilissimo. Le corde sono d'acciaio, quindi il magnete le magnetizza. Quando pizzico una corda, questa vibra avvicinandosi e allontanandosi dal pickup, e il flusso magnetico nella bobina cambia. Per la legge di Faraday nasce una forza elettromotrice alternata, che ha la stessa frequenza della vibrazione della corda, cioè della nota. Questo segnale va all'amplificatore e poi alla cassa.");

// SLIDE: dalla corda al segnale (grafico onda) + curiosità
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "La chitarra elettrica" });
s.addText("Dalla vibrazione al suono", { placeholder: "title" });
const labels = [], vals = [];
for (let i = 0; i <= 80; i++) { const t = i / 80 * 0.04; labels.push((t * 1000).toFixed(0)); vals.push(+(Math.exp(-t * 40) * Math.sin(2 * Math.PI * 110 * t)).toFixed(3)); }
step("wipe");
s.addChart(pres.charts.LINE, [{ name: "Tensione indotta", labels, values: vals }], {
  x: 0.5, y: 1.2, w: 5.4, h: 3.8, chartColors: [H.accent1], lineSize: 2, lineDataSymbol: "none",
  showTitle: true, title: "Segnale del pickup: corda La (110 Hz) che si smorza", titleFontSize: 13, titleColor: H.dk1, titleFontFace: "Arial",
  showCatAxisTitle: true, catAxisTitle: "tempo (ms)", catAxisTitleFontSize: 11, catAxisTitleColor: H.dk2,
  showValAxisTitle: true, valAxisTitle: "tensione (u.a.)", valAxisTitleFontSize: 11, valAxisTitleColor: H.dk2,
  catAxisLabelColor: H.dk2, valAxisLabelColor: H.dk2, catAxisLabelFontSize: 10, valAxisLabelFontSize: 10, catAxisLabelFontFace: "Arial", valAxisLabelFontFace: "Arial",
  catAxisLabelFrequency: 20, valGridLine: { color: "E2E8F0", size: 0.5 }, catGridLine: { style: "none" }, showLegend: false, valAxisLabelFormatCode: "0.0", objectName: "Grafico segnale pickup",
});
const curio = [
  ["Corde d'acciaio, non di nylon", "Il nylon non si magnetizza: con corde di nylon il pickup non «sente» nulla"],
  ["Humbucker = «anti-ronzio»", "Due bobine avvolte in verso opposto e con magneti invertiti: il ronzio a 50 Hz si cancella, il suono della corda no"],
],
  cy = [1.3, 3.1];
curio.forEach(([t, d], i) => {
  step("float");
  card(s, 6.2, cy[i], 3.3, 1.6, "Curiosità " + (i + 1));
  txt(s, t, { x: 6.4, y: cy[i] + 0.15, w: 2.9, h: 0.4, fontSize: 15, bold: true, color: C.accent1 });
  txt(s, d, { x: 6.4, y: cy[i] + 0.55, w: 2.9, h: 1.0, fontSize: 13, color: C.text2 });
});
s.addNotes("Il grafico mostra un segnale simulato del pickup quando si pizzica la corda di La, che vibra a 110 volte al secondo: è un'oscillazione che si smorza piano piano, proprio come il suono che si spegne. Due curiosità. Primo: servono corde d'acciaio; se montate corde di nylon su una chitarra elettrica non si sente niente, perché il nylon non si magnetizza. Secondo: i pickup chiamati humbucker, cioè 'che bloccano il ronzio', hanno due bobine avvolte in verso opposto con magneti invertiti. Il ronzio della rete elettrica a 50 hertz entra in entrambe e si annulla, mentre il segnale della corda si somma. È ancora la legge di Lenz al lavoro.");

// ================= CONCLUSIONE =================
pres.addSection({ title: "Conclusione" });
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "Conclusione" });
s.addText("A confronto", { placeholder: "title" });
const hdr = (t) => ({ text: t, options: { bold: true, color: H.lt1, fill: { color: H.dk1 } } });
const rows = [
  [hdr(""), hdr("Salvavita"), hdr("Microfono"), hdr("Chitarra elettrica")],
  [{ text: "Cosa fa variare il flusso", options: { bold: true } }, "Differenza tra corrente di fase e di neutro", "Bobina che si muove con la membrana", "Corda magnetizzata che vibra"],
  [{ text: "Dove si induce la f.e.m.", options: { bold: true } }, "Bobina sul toroide", "Bobina mobile", "Bobina del pickup"],
  [{ text: "A cosa serve", options: { bold: true } }, "Staccare la corrente e salvare vite", "Trasformare il suono in segnale", "Trasformare la vibrazione in musica"],
];
step("fade");
s.addTable(rows, { x: 0.5, y: 1.3, w: 9.0, colW: [2.1, 2.3, 2.3, 2.3], fontSize: 13, fontFace: "Arial", color: H.dk1, border: { type: "solid", pt: 0.75, color: "D5DDE8" }, fill: { color: H.lt2 }, valign: "middle", rowH: [0.45, 0.85, 0.65, 0.85], margin: 0.08, objectName: "Tabella confronto" });
step("zoom");
txt(s, "In tutti e tre: un flusso magnetico che cambia nel tempo → una forza elettromotrice indotta", { x: 0.5, y: 4.55, w: 9.0, h: 0.45, fontSize: 15, bold: true, color: C.accent1 });
s.addNotes("Riassumendo in una tabella: in tutti e tre i casi c'è una bobina e un flusso magnetico che cambia. Nel salvavita il flusso nasce dalla differenza tra le correnti, nel microfono dal movimento della bobina, nella chitarra dalla vibrazione della corda. Il risultato è sempre una forza elettromotrice indotta, ma usata per scopi completamente diversi.");

// SLIDE: esperimento
s = newSlide({ masterName: "CONTENUTO", sectionTitle: "Conclusione" });
s.addText("Esperimento: induciamo una corrente", { placeholder: "title" });
step("float");
card(s, 0.5, 1.3, 3.4, 3.6, "Box materiali");
txt(s, "Materiale", { x: 0.75, y: 1.5, w: 3.0, h: 0.4, fontSize: 18, bold: true, fontFace: THEME.headFontFace });
const mat = ["Filo di rame smaltato (circa 10 m)", "Un tubo di cartone (rotolo di carta)", "Un magnete al neodimio", "Un multimetro (scala dei millivolt)", "Facoltativo: chitarra elettrica + amplificatore"];
txt(s, mat.map((m, j) => ({ text: m, options: { bullet: true, breakLine: j < mat.length - 1 } })), { x: 0.75, y: 2.0, w: 3.0, h: 2.8, fontSize: 13, paraSpaceAfter: 6 });
const exp = [
  ["Costruisco la bobina", "Avvolgo 200–300 spire sul tubo, raschio lo smalto alle estremità e le collego al multimetro"],
  ["Muovo il magnete", "Lo infilo ed estraggo velocemente: l'ago/il numero cambia"],
  ["Osservo", "Magnete fermo = zero; più veloce = più tensione; verso opposto = segno opposto"],
];
exp.forEach(([t, d], i) => {
  const y = 1.35 + i * 1.2;
  step("float");
  badge(s, 4.3, y, 0.55, String(i + 1), C.accent4, "Passo esperimento " + (i + 1));
  txt(s, t, { x: 5.05, y: y - 0.02, w: 4.45, h: 0.35, fontSize: 16, bold: true });
  txt(s, d, { x: 5.05, y: y + 0.35, w: 4.45, h: 0.7, fontSize: 13, color: C.text2 });
});
s.addNotes("Per rendere tutto concreto propongo un piccolo esperimento. Avvolgo circa 200-300 spire di filo di rame smaltato su un tubo di cartone, raschio lo smalto alle estremità e le collego a un multimetro sulla scala dei millivolt. Quando infilo ed estraggo velocemente un magnete al neodimio, il multimetro segna una tensione. Osserviamo tre cose: con il magnete fermo non succede nulla; più veloce lo muovo, più tensione ottengo; se inverto il verso il segno cambia, ed è la legge di Lenz. Se possibile, posso anche portare una chitarra elettrica e mostrare che con un oggetto di plastica davanti al pickup non si sente nulla, mentre con un cacciavite d'acciaio si sente un 'tunk' dall'amplificatore.");

// SLIDE finale: domande
s = newSlide({ masterName: "TITOLO", sectionTitle: "Conclusione" }, "ripple");
s.addText("Domande per voi", { placeholder: "title" });
s.addText("Provate a rispondere usando la legge di Faraday", { placeholder: "body" });
const qq = ["Perché il salvavita non scatta se la corrente che va e quella che torna sono uguali?", "Perché, se la membrana del microfono resta ferma, non esce nessun segnale?", "Perché le corde di nylon non funzionano su una chitarra elettrica?"];
qq.forEach((q, i) => {
  step("float");
  badge(s, 0.6, 3.75 + i * 0.5, 0.38, String(i + 1), C.accent1, "Domanda " + (i + 1));
  txt(s, q, { x: 1.15, y: 3.75 + i * 0.5, w: 8.2, h: 0.38, fontSize: 15, color: C.background1, valign: "middle" });
});
s.addNotes("Concludo con tre domande per la classe. Risposte: 1) perché i due campi magnetici si annullano, il flusso nel toroide è nullo e non c'è nessuna variazione da indurre. 2) perché se la membrana è ferma anche la bobina è ferma: il flusso resta costante e la f.e.m. è zero. 3) perché il nylon non è un materiale ferromagnetico, quindi non si magnetizza e la sua vibrazione non cambia il flusso nel pickup. Grazie per l'attenzione!");

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  require("fs").writeFileSync(OUT + ".anim.json", JSON.stringify(ANIM, null, 1));
  console.log("written", OUT);
})();
