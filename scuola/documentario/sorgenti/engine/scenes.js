// ---------- regia: inquadrature di ogni scena ----------
const at = (t0, shot, tr = "fade", fade) => Object.assign(shot, { t0, tr, fade });

// testo grande in stile titolo (Bebas)
function bigTitle(lines, o = {}) {
  return svgShot((lt, st, d, F) => {
    let s = DEFS;
    lines.forEach((ln, i) => {
      const a = (o.at || 0.3) + i * (o.step || 0.35), k = ss(a, a + 0.8, lt);
      const gl = lt < a + 0.5 && hash(F + i) > 0.6 ? (hash(F) - 0.5) * 40 : 0;
      s += `<g opacity="${k}" transform="translate(${gl} ${(1 - k) * 30})">`;
      if (ln.rgb) {
        s += T(ln.x ?? 960, ln.y, ln.size, ln.text, { a: ln.a || "middle", font: ln.font || "Bebas", w: 400, ls: ln.ls ?? 6, fill: "rgba(255,40,40,.7)", style: ln.style }).replace(`x="${ln.x ?? 960}"`, `x="${(ln.x ?? 960) - 4 - gl / 4}"`);
        s += T(ln.x ?? 960, ln.y, ln.size, ln.text, { a: ln.a || "middle", font: ln.font || "Bebas", w: 400, ls: ln.ls ?? 6, fill: "rgba(40,200,255,.7)", style: ln.style }).replace(`x="${ln.x ?? 960}"`, `x="${(ln.x ?? 960) + 4 + gl / 4}"`);
      }
      s += T(ln.x ?? 960, ln.y, ln.size, ln.text, { a: ln.a || "middle", font: ln.font || "Bebas", w: ln.w || 400, ls: ln.ls ?? 6, fill: ln.fill || "#fff", style: ln.style, filter: ln.glow ? "glow" : "" });
      s += `</g>`;
    });
    if (o.line) { const k = ss(0.5, 1.6, lt); s += `<line x1="${960 - 420 * k}" x2="${960 + 420 * k}" y1="${o.line}" y2="${o.line}" stroke="${C.copper}" stroke-width="3" filter="url(#glow)"/>`; }
    return s;
  }, o);
}

function chapterCard(num, title, img) {
  return layers(
    photo(img, { grade: "dark", from: [1.25, 2, 0], to: [1.1, -2, 0] }),
    svgShot((lt, st, d, F) => {
      let s = DEFS;
      const k1 = ss(0.2, 0.9, lt), k2 = ss(0.5, 1.4, lt), out = 1 - ss(d - 0.6, d, lt);
      const sweep = ss(0.1, 1.6, lt);
      s += `<rect x="${-400 + sweep * 2700}" y="0" width="260" height="1080" fill="rgba(255,190,120,.10)" transform="skewX(-18)"/>`;
      s += `<g opacity="${k1 * out}">${T(160, 430, 34, num.toUpperCase(), { font: "Mono", w: 500, ls: 14, fill: C.copper })}</g>`;
      s += `<line x1="160" x2="${160 + 260 * k1}" y1="462" y2="462" stroke="${C.copper}" stroke-width="4" opacity="${out}"/>`;
      const gl = lt < 1.2 && hash(F) > 0.7 ? (hash(F + 2) - 0.5) * 30 : 0;
      s += `<g opacity="${k2 * out}" transform="translate(${gl + (1 - k2) * -40} 0)">${T(156, 620, 170, title.toUpperCase(), { font: "Bebas", w: 400, ls: 6 })}</g>`;
      return s;
    }, { bgColor: "transparent" }),
  );
}

function panel(x, img, grade) {
  const p = photo(img, { grade, from: [1.15, 0, 0], to: [1.3, 0, 0] });
  return { build(r) { const d = el("div", "", r); Object.assign(d.style, { position: "absolute", left: x + "px", top: 0, width: "640px", height: "1080px", overflow: "hidden" }); p.build(d); }, update(...a) { p.update(...a); } };
}

// ---------------- SCENE ----------------
scene("apertura", (L, E) => [
  at(0, svgShot(dField({ k: (st) => ss(0.5, 3, st) }), {}), "cut"),
  at(L(1), photo("quadro", { grade: "cool", from: [1.3, 0, 3], to: [1.15, 0, -3] }), "glitch"),
  at(L(1, 2.2), photo("mic_palco", { grade: "night", from: [1.1, 0, 0], to: [1.25, 3, 0] }), "glitch"),
  at(L(1, 4.1), photo("chitarrista", { grade: "warm", from: [1.05, 0, 0], to: [1.2, -3, 2] }), "glitch"),
  at(L(2), clip("B", { from: 1, z0: 1.0, z1: 1.08 }), "flash"),
  at(L(3), kinetic("induzione elettromagnetica.", { x: 160, y: 430, size: 110, hl: ["induzione", "elettromagnetica"], bg: svgShot(dField({ k: () => 0.45, noMagnet: true })) }), "zoom"),
]);

scene("titolo", () => [
  at(0, layers(svgShot(dField({ k: () => 0.35, scale: 420, noMagnet: true })), bigTitle([
    { text: "INDUZIONE", y: 560, size: 300, ls: 30, rgb: true },
    { text: "IL SALVAVITA  ·  IL MICROFONO  ·  LA CHITARRA ELETTRICA", y: 680, size: 44, ls: 8, fill: C.copper },
    { text: "un documentario sulla legge di Faraday-Neumann", y: 760, size: 38, font: "Playfair", style: "italic", ls: 1, fill: "#cbd5e1" },
    { text: "MAURIZIO MONTINI  ·  5ª G", y: 890, size: 46, ls: 8 },
    { text: "Elaborato di Fisica  ·  8 dicembre 2026", y: 945, size: 30, font: "Inter", w: 500, ls: 2, fill: "#cbd5e1" },
  ], { at: 0.2, step: 0.6, line: 620, bgColor: "transparent" })), "flash"),
]);

scene("faraday", (L, E) => [
  at(0, layers(photo("faraday_ritratto", { grade: "warm", from: [1.05, 0, 4], to: [1.3, 0, -2], pos: "50% 25%" }),
    bigTitle([{ text: "LONDRA · 1831", x: 120, y: 230, size: 64, a: "start", ls: 10, fill: C.copper }], { at: 0.6, bgColor: "transparent" })), "fade"),
  at(L(0, 4.5), photo("faraday_ritratto", { grade: "warm", from: [1.5, 6, -8], to: [1.65, 6, -10], pos: "50% 25%",
    label: { small: "Il protagonista", big: "MICHAEL FARADAY · 1791–1867", left: "120px", bottom: "190px", at: 0.4 } }), "fade"),
  at(L(1), photo("faraday_statua", { grade: "bw", from: [1.4, 0, -10], to: [1.15, 0, 4], pos: "50% 30%" }), "fade"),
  at(L(2), clip("A", { from: 0, rate: 0.85, label: { small: "L'esperimento", big: "BOBINA + GALVANOMETRO", left: "300px", bottom: "190px", at: 0.5, until: 5 } }), "flash"),
  at(L(3), clip("C", { from: 0, rate: 1 }), "cut"),
  at(L(3, 2.6), clip("E", { from: 0, rate: 1 }), "cut"),
  at(L(4), clip("B", { from: 6, rate: 1, over: kinetic("Non conta il magnete: conta il cambiamento.", { x: 260, y: 820, size: 64, at: 2.6, hl: ["cambiamento"] }) }), "fade"),
]);

const fluxP = (L) => ({
  B: (st) => (st < L(5, 1) || st >= L(5, 7) ? 0.9 : 0.9 - 0.55 * Math.sin(Math.PI * (st - L(5, 1)) / 3) ** 2),
  S: (st) => (st < L(5, 7) || st >= L(5, 11) ? 1 : 1 - 0.35 * Math.sin(Math.PI * (st - L(5, 7)) / 2) ** 2),
  th: (st) => (st < L(1, 7) ? 0 : st < L(2) ? 0.55 * Math.sin((st - L(1, 7)) * 0.9) ** 2 : st < L(5, 11) ? 0 : 1.2 * Math.sin((st - L(5, 11)) * 0.8) ** 2),
});
scene("legge", (L, E) => {
  const P = fluxP(L);
  return [
    at(0, svgShot(dFlux({ ...P, formula: (st) => ss(L(1, 4), L(1, 5), st), scope: () => 0, tag: (st) => ({ op: ss(L(0, 3), L(0, 4), st), text: "Φ = QUANTE LINEE ATTRAVERSANO LA SPIRA" }) })), "zoom"),
    at(L(2), svgShot(dFormula({ ann: (st) => ss(L(2, 4), L(2, 5), st) })), "glitch"),
    at(L(3), svgShot(dFormula({ N: (st) => ss(L(3, 0.3), L(3, 1.3), st), ann: () => 1 })), "cut"),
    at(L(4), svgShot(dFormula({ N: () => 1, minus: (st) => ss(L(4, 0.5), L(4, 1.5), st), ann: () => 1 })), "cut"),
    at(L(5), svgShot(dFlux({ ...P, formula: () => 1, scope: (st) => ss(L(5, 0.5), L(5, 1.5), st),
      tag: (st) => { const r = st - L(5); return { op: ss(L(5, 1), L(5, 2), st), text: r < 7 ? "1 · CAMBIA IL CAMPO B" : r < 11 ? "2 · CAMBIA LA SUPERFICIE S" : "3 · CAMBIA L'ANGOLO θ" }; } })), "fade"),
  ];
});

scene("cap1", (L, E, tl) => [at(0, chapterCard("Capitolo 1", "Il salvavita", "quadro"), "flash")]);

scene("salvavita1", (L, E) => [
  at(0, photo("quadro", { grade: "cool", from: [1.05, 0, 0], to: [1.35, 0, 8], label: { small: "Il quadro elettrico", big: "DI CASA", left: "120px", bottom: "190px", at: 1 } }), "fade"),
  at(L(0, 5), photo("rcd_cc0", { grade: "cine", from: [1.1, 0, 0], to: [1.6, -2, -12], label: { small: "Interruttore differenziale", big: "IL SALVAVITA", right: "120px", bottom: "190px", at: 1.2 } }), "zoom"),
  at(L(1), photo("rcd_ge", { grade: "cine", from: [1.2, 0, 0], to: [1.05, 0, 0] }), "fade"),
  at(L(1, 5), photo("alta_tensione", { grade: "night", from: [1.1, 0, 0], to: [1.3, 0, 3] }), "glitch"),
  at(L(2), svgShot(dBody(), { bgImg: "alta_tensione" }), "fade"),
  at(L(3), layers(photo("rcd_4poli", { grade: "cool", from: [1.2, 0, 0], to: [1.4, 0, -4] }),
    bigTitle([{ text: "30 mA", y: 560, size: 230, ls: 2, fill: C.copper, glow: true, rgb: true, font: "Inter", w: 800 }, { text: "soglia di intervento negli impianti di casa", y: 650, size: 40, font: "Inter", ls: 1, w: 500 }], { at: 0.3, step: 0.5, bgColor: "rgba(5,7,12,.55)" })), "flash"),
]);

const toroidState = (L) => (st) => {
  const trip = ss(L(6, 6.5), L(6, 7.3), st);
  return { show: ss(L(1, -0.5), L(1, 0.5), st), cancel: ss(L(2, 0), L(2, 1), st) * (1 - trip), fault: ss(L(3, 2), L(3, 3), st) * (1 - trip),
    net: ss(L(4, 0.5), L(4, 1.8), st) * (1 - trip), coil: ss(L(6, 0), L(6, 1), st), trip };
};
scene("salvavita2", (L, E) => [
  at(0, photo("rcd_aperto", { grade: "cine", from: [1.05, 0, 0], to: [1.6, 4, 2] }), "fade"),
  at(L(1, -0.6), svgShot(dToroid({ state: toroidState(L), scope: (st) => ss(L(5, 0), L(5, 1), st) })), "zoom"),
]);

scene("salvavita3", (L, E) => [
  at(0, svgShot(dACDC({ dc: (st) => ss(2.5, 3.5, st), dcStart: 4.5 })), "fade"),
  at(L(1, 6), photo("quadro", { grade: "cool", from: [1.4, 0, 6], to: [1.2, 0, 0] }), "fade"),
  at(L(2), layers(photo("rcd_cc0", { grade: "cine", from: [1.3, -4, -6], to: [2.2, -6, -14] }),
    bigTitle([{ text: "TASTO  T  =  TEST", x: 160, y: 900, size: 90, a: "start", ls: 6, fill: C.copper, glow: true }], { at: 1.5, bgColor: "transparent" })), "fade"),
]);

scene("cap2", () => [at(0, chapterCard("Capitolo 2", "Il microfono", "mic_liftarn"), "flash")]);

scene("microfono1", (L, E) => [
  at(0, svgShot(dWaves()), "fade"),
  at(L(1), photo("mic_palco", { grade: "night", from: [1.05, 0, 0], to: [1.4, 5, 0], label: { small: "Il microfono", big: "DINAMICO", left: "120px", bottom: "190px", at: 3.5 } }), "fade"),
  at(L(1, 6), photo("mic_liftarn", { grade: "cool", from: [1.1, 0, 0], to: [1.3, 0, -3] }), "glitch"),
]);

scene("microfono2", (L, E) => [
  at(0, photo("mic_punta", { grade: "cine", from: [1.0, 0, 0], to: [2.2, 8, 0] }), "fade"),
  at(L(0, 3.2), svgShot(dMic({
    parts: (st, n) => [ss(L(2), L(2, 1), st), ss(L(0, 3.4), L(0, 4.4), st), ss(L(1), L(1, 1), st), ss(L(3), L(3, 1), st)][n],
    amp: (st) => ss(L(2, 0.5), L(2, 1.5), st), scope: (st) => ss(L(3, 2), L(3, 3), st),
  })), "zoom"),
]);

scene("microfono3", (L, E) => [
  at(0, svgShot(dMic({ speaker: (st) => ss(0.3, 1.2, st), scope: () => 0 })), "fade"),
  at(L(1), bigTitle([
    { text: "MICROFONO", x: 520, y: 470, size: 120, ls: 6, fill: C.cyan },
    { text: "movimento → corrente", x: 520, y: 560, size: 40, font: "Mono", ls: 1, w: 500 },
    { text: "ALTOPARLANTE", x: 1400, y: 470, size: 120, ls: 6, fill: C.copper },
    { text: "corrente → movimento", x: 1400, y: 560, size: 40, font: "Mono", ls: 1, w: 500 },
    { text: "due facce della stessa medaglia", y: 760, size: 56, font: "Playfair", style: "italic", ls: 0 },
  ], { at: 0.3, step: 0.5 }), "glitch"),
]);

scene("cap3", () => [at(0, chapterCard("Capitolo 3", "La chitarra elettrica", "chitarrista"), "flash")]);

scene("chitarra1", (L, E) => [
  at(0, photo("chitarrista", { grade: "warm", from: [1.0, 0, 0], to: [1.25, -4, 2] }), "fade"),
  at(L(0, 6), photo("strato", { grade: "cine", from: [1.2, 0, -10], to: [1.0, 0, 10], pos: "50% 50%" }), "fade"),
  at(L(1), photo("corde", { grade: "cine", from: [1.0, 0, 0], to: [1.5, -6, -6], label: { small: "Sotto le corde", big: "I PICKUP", left: "120px", bottom: "190px", at: 0.8 } }), "zoom"),
]);

scene("chitarra2", (L, E) => {
  const plucks = [L(2, 1.5), L(2, 6.5), L(3, 1), L(3, 7), L(4, 1), L(4, 6)];
  return [
    at(0, photo("pickup_p100", { grade: "cine", from: [1.0, 0, 0], to: [1.3, 4, 0] }), "fade"),
    at(L(0, 4), photo("rame", { grade: "warm", from: [1.3, 0, 0], to: [1.1, 0, 0], label: { small: "Bobina", big: "MIGLIAIA DI SPIRE", right: "120px", bottom: "190px", at: 0.4 } }), "glitch"),
    at(L(1), photo("magneti", { grade: "cool", from: [1.1, 0, 0], to: [1.35, 0, 0], label: { small: "Il magnete del pickup", big: "MAGNETIZZA LE CORDE", left: "120px", bottom: "190px", at: 1.5 } }), "fade"),
    at(L(1, 6.5), svgShot(dPickup({ pluckTimes: plucks, parts: (st, n) => [1, ss(L(1, 7), L(1, 8), st)][n], scope: (st) => ss(L(2, 2), L(2, 3), st),
      gain: (st) => lerp(0.35, 1, ss(L(4, 3), L(4, 6), st)),
      counter: (st) => {
        if (st < L(3)) return { op: 0 };
        if (st < L(4)) return { op: ss(L(3, 5), L(3, 6), st) * (1 - ss(L(4, -0.5), L(4), st)), top: "corda del La", big: "110 Hz", font: "Inter" };
        const n = Math.round(lerp(1, 7000, ease(ss(L(4, 3), L(4, 7), st))));
        return { op: ss(L(4, 1), L(4, 2), st), top: "f.e.m. ∝ numero di spire", big: n.toLocaleString("it-IT") + (n === 1 ? " SPIRA" : " SPIRE") };
      } })), "zoom"),
  ];
});

scene("chitarra3", (L, E) => [
  at(0, photo("humbucker_bn", { grade: "bw", from: [1.05, 0, 0], to: [1.3, 0, 0], label: { small: "Il problema", big: "IL RONZIO", left: "120px", bottom: "190px", at: 3.5 } }), "fade"),
  at(L(1), photo("humbucker_gibson", { grade: "warm", from: [1.0, 0, 0], to: [1.4, 6, 0], label: { small: "La soluzione", big: "HUMBUCKER", right: "120px", bottom: "190px", at: 1 } }), "glitch"),
  at(L(2), svgShot(dHum({ a: (st) => ss(L(2, 0), L(2, 1), st), b: (st) => ss(L(2, 1.5), L(2, 2.5), st), c: (st) => ss(L(2, 5), L(2, 6), st) })), "zoom"),
  at(L(3), svgShot(dNylon()), "glitch"),
]);

scene("finale", (L, E) => [
  at(0, layers(
    panel(0, "rcd_cc0", "cine"), panel(640, "mic_palco", "night"), panel(1280, "chitarrista", "warm"),
    svgShot((lt) => {
      let s = DEFS;
      [[320, "SALVA VITE", 0.4], [960, "CATTURA LA VOCE", 2.2], [1600, "RIEMPIE UNO STADIO", 4.2]].forEach(([x, t, a]) => { s += `<g opacity="${ss(a, a + 0.8, lt)}">${T(x, 880, 64, t, { a: "middle", font: "Bebas", w: 400, ls: 4, filter: "glow" })}</g>`; });
      s += `<line x1="640" x2="640" y1="0" y2="1080" stroke="#000" stroke-width="8"/><line x1="1280" x2="1280" y1="0" y2="1080" stroke="#000" stroke-width="8"/>`;
      return s;
    }, { bgColor: "transparent" })), "fade"),
  at(L(1), svgShot(dFormula({ N: () => 1, ann: () => 0 }), { bgColor: "radial-gradient(ellipse at 50% 45%, #1a2d4f 0%, #05070c 70%)" }), "flash"),
  at(L(2), clip("A", { from: 0.5, rate: 0.6, over: kinetic("Basta sapere dove guardare.", { x: 260, y: 840, size: 70, at: 6.5, hl: ["guardare"] }) }), "fade"),
]);

scene("coda", (L, E, tl) => [
  at(0, svgShot((lt, st, d) => {
    let s = DEFS;
    const y0 = 1150 - lt * 116;
    const rows = [
      ["t", "INDUZIONE"], ["s", "Il salvavita, il microfono e la chitarra elettrica"], ["g", ""],
      ["h", "Elaborato di Fisica"], ["p", "Maurizio Montini · classe 5ª G"], ["p", "8 dicembre 2026"], ["g", ""],
      ["h", "Narrazione"], ["p", "Voce sintetica italiana (Piper TTS, voce “Paola”)"], ["g", ""],
      ["h", "Musica ed effetti sonori"], ["p", "Composti e generati appositamente per questo video"], ["g", ""],
      ["h", "Filmato d'epoca"], ["p", "“Electromagnetism”, Carpenter-Goldman Laboratories"], ["p", "Prelinger Archives · Internet Archive · pubblico dominio"], ["g", ""],
      ["h", "Fotografie (modificate: colori, ritagli, effetti)"], ...CREDITS.map((c) => ["p", c]), ["g", ""],
      ["h", "Caratteri"], ["p", "Bebas Neue, Inter, Playfair Display, JetBrains Mono (SIL Open Font License)"], ["g", ""], ["g", ""],
      ["s", "“Non conta il magnete: conta il cambiamento.”"],
    ];
    let y = y0;
    for (const [k, t] of rows) {
      if (k === "t") { s += T(960, y, 150, t, { a: "middle", font: "Bebas", w: 400, ls: 20, filter: "glow" }); y += 90; }
      else if (k === "s") { s += T(960, y, 40, t, { a: "middle", font: "Playfair", style: "italic", w: 500, fill: C.copper }); y += 70; }
      else if (k === "h") { s += T(960, y, 30, t.toUpperCase(), { a: "middle", font: "Mono", w: 600, ls: 6, fill: C.copper }); y += 48; }
      else if (k === "p") { s += T(960, y, 26, t, { a: "middle", font: "Inter", w: 400, fill: "#e2e8f0" }); y += 38; }
      else y += 40;
    }
    return s;
  }, { bgColor: "radial-gradient(ellipse at 50% 45%, #0f2340 0%, #05070c 70%)" }), "fade"),
  at(tl.dur - 8, layers(svgShot(dField({ k: () => 0.3, scale: 420, noMagnet: true })), bigTitle([
    { text: "INDUZIONE", y: 430, size: 200, ls: 24, rgb: true },
    { text: "MAURIZIO MONTINI  ·  5ª G", y: 600, size: 64, ls: 8, fill: C.copper },
    { text: "Elaborato di Fisica  ·  8 dicembre 2026", y: 680, size: 38, font: "Inter", w: 500, ls: 2, fill: "#e2e8f0" },
    { text: "Grazie per la visione", y: 800, size: 40, font: "Playfair", style: "italic", ls: 0, fill: "#cbd5e1" },
  ], { at: 0.3, step: 0.5, line: 525, bgColor: "transparent" })), "fade", 1.2),
]);

initScenes();
