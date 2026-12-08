// ---------- schemi animati in SVG ----------
const DEFS_REAL = `<defs>
  <filter id="glow" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2320" height="1480"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="glow2" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2320" height="1480"><feGaussianBlur stdDeviation="14" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8592a6"/><stop offset=".5" stop-color="#3b4658"/><stop offset="1" stop-color="#1c2330"/></linearGradient>
  <linearGradient id="cu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf9a"/><stop offset=".5" stop-color="#F2994A"/><stop offset="1" stop-color="#9a4f12"/></linearGradient>
  <marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker>
</defs>`;
const DEFS = "";
document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute">${DEFS_REAL}</svg>`);
const T = (x, y, s, txt, o = {}) => `<text x="${x}" y="${y}" font-size="${s}" fill="${o.fill || "#fff"}" font-family="${o.font || "Inter"}" font-weight="${o.w || 600}" text-anchor="${o.a || "start"}" opacity="${o.op ?? 1}" ${o.ls ? `letter-spacing="${o.ls}"` : ""} ${o.style ? `font-style="${o.style}"` : ""} ${o.filter ? `filter="url(#${o.filter})"` : ""}>${txt}</text>`;
const fade = (lt, a, f = 0.6) => ss(a, a + f, lt);

// oscilloscopio: flusso Φ e f.e.m. = −ΔΦ/Δt calcolata numericamente
function scope(x, y, w, h, phi, t, o = {}) {
  const span = o.span || 3, n = 160, dt = span / n, eS = o.eScale || 0.35;
  let p1 = "", p2 = "";
  for (let i = 0; i <= n; i++) {
    const tt = t - span + i * dt, px = x + 30 + (w - 60) * i / n;
    const ph = phi(tt), e = -(phi(tt) - phi(tt - 0.02)) / 0.02 * eS;
    p1 += `${i ? "L" : "M"}${px.toFixed(1)},${(y + h * 0.27 - clamp(ph, -1.2, 1.2) * h * 0.17).toFixed(1)}`;
    p2 += `${i ? "L" : "M"}${px.toFixed(1)},${(y + h * 0.75 - clamp(e, -1.3, 1.3) * h * 0.17).toFixed(1)}`;
  }
  const eNow = -(phi(t) - phi(t - 0.02)) / 0.02 * eS;
  return `<g opacity="${o.op ?? 1}">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="rgba(6,12,24,.82)" stroke="rgba(148,163,184,.35)"/>
    ${[0.27, 0.75].map((k) => `<line x1="${x + 30}" x2="${x + w - 30}" y1="${y + h * k}" y2="${y + h * k}" stroke="rgba(148,163,184,.25)" stroke-dasharray="4 6"/>`).join("")}
    <line x1="${x + 20}" x2="${x + w - 20}" y1="${y + h / 2}" y2="${y + h / 2}" stroke="rgba(148,163,184,.25)"/>
    ${T(x + 30, y + 40, 22, "Φ  flusso magnetico", { fill: C.cyan, font: "Mono", w: 500 })}
    ${T(x + 30, y + h / 2 + 40, 22, "f.e.m. = − ΔΦ / Δt", { fill: C.copper, font: "Mono", w: 500 })}
    <path d="${p1}" fill="none" stroke="${C.cyan}" stroke-width="4" filter="url(#glow)"/>
    <path d="${p2}" fill="none" stroke="${C.copper}" stroke-width="4" filter="url(#glow)"/>
    <circle cx="${x + w - 30}" cy="${y + h * 0.75 - clamp(eNow, -1.3, 1.3) * h * 0.17}" r="7" fill="${C.copper}" filter="url(#glow)"/>
    ${o.note ? T(x + w - 30, y + h - 18, 18, o.note, { fill: C.grey, font: "Mono", w: 400, a: "end" }) : ""}
  </g>`;
}

// linee di campo di un dipolo, con flusso animato
function dipole(cx, cy, sc, t, op = 1, o = {}) {
  let s = "";
  const ks = o.ks || [0.35, 0.55, 0.8, 1.1, 1.5, 2.0, 2.7];
  ks.forEach((k, j) => {
    for (const sy of [1, -1]) {
      let d = "";
      for (let i = 0; i <= 60; i++) {
        const th = 0.08 + (Math.PI - 0.16) * i / 60, r = k * Math.sin(th) ** 2;
        const x = cx + r * Math.cos(th) * sc, y = cy - sy * r * Math.sin(th) * sc;
        d += `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
      }
      const col = j % 2 ? C.cyan : C.copper;
      s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.4" stroke-opacity="${0.75 * op}" stroke-dasharray="14 18" stroke-dashoffset="${t * 60}" filter="url(#glow)"/>`;
    }
  });
  return s;
}

// ---- 1. flusso attraverso una spira ----
function dFlux(p) {
  // p: { B, S, th, showFormula, scope } funzioni del tempo
  return (lt, st) => {
    const B = p.B(st), S = p.S(st), th = p.th(st);
    const cx = 700, cy = 560, ry = 230 * Math.sqrt(S), rx = (14 + 150 * Math.abs(Math.cos(th))) * Math.sqrt(S);
    let s = DEFS;
    const nL = 15, lineOp = clamp(B);
    for (let i = 0; i < nL; i++) {
      const y = 250 + i * 44, inside = Math.abs(y - cy) < ry * 0.98;
      const vis = clamp(B * nL - i * 0.0) ; // tutte visibili, opacità ∝ B
      s += `<line x1="120" x2="1220" y1="${y}" y2="${y}" stroke="${inside ? C.copper : "#5b6b85"}" stroke-width="${inside ? 3.2 : 2}" stroke-opacity="${(inside ? 0.95 : 0.55) * lineOp}" stroke-dasharray="22 16" stroke-dashoffset="${-st * 80}" marker-end="url(#arr)" ${inside ? 'filter="url(#glow)"' : ""}/>`;
    }
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="rgba(242,153,74,${0.08 * Math.abs(Math.cos(th))})" stroke="url(#cu)" stroke-width="16"/>`;
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#ffd6a8" stroke-width="2" opacity=".6"/>`;
    s += T(150, 220, 26, "linee del campo magnetico B →", { fill: C.grey, font: "Mono", w: 400 });
    s += T(cx, cy + ry + 70, 28, "spira (superficie S)", { fill: C.copper, a: "middle", font: "Mono", w: 500 });
    if (p.formula) {
      const k = p.formula(st);
      s += `<g opacity="${k}">${T(1290, 230, 62, "Φ = B · S · cos θ", { font: "Playfair", style: "italic", w: 600, filter: "glow" })}</g>`;
      const val = B * S * Math.cos(th);
      s += `<g opacity="${k}">${T(1290, 290, 26, `B = ${B.toFixed(2)}   S = ${S.toFixed(2)}   θ = ${Math.round(th * 180 / Math.PI)}°`, { fill: C.grey, font: "Mono", w: 400 })}${T(1290, 335, 30, `Φ = ${val.toFixed(2)}`, { fill: C.cyan, font: "Mono", w: 600 })}</g>`;
    }
    if (p.scope) s += scope(1290, 400, 520, 460, (tt) => p.B(tt) * p.S(tt) * Math.cos(p.th(tt)), st, { op: p.scope(st), eScale: 0.45, span: 4 });
    if (p.tag) { const tg = p.tag(st); if (tg) s += `<g opacity="${tg.op}">${T(700, 150, 44, tg.text, { fill: C.copper, a: "middle", font: "Bebas", w: 400, ls: 3, filter: "glow" })}</g>`; }
    return s;
  };
}

// ---- 2. formula grande ----
function dFormula(p) {
  return (lt, st) => {
    const kN = p.N ? p.N(st) : 0, kMinus = p.minus ? p.minus(st) : 0, kAnn = p.ann ? p.ann(st) : 0;
    const k0 = fade(lt, 0.2, 0.9);
    let s = DEFS;
    const cx = 960, cy = 520, sh = (1 - k0) * 30;
    const minusCol = kMinus > 0 ? `rgb(${lerp(255, 239, kMinus)},${lerp(255, 68, kMinus)},${lerp(255, 68, kMinus)})` : "#fff";
    s += `<g opacity="${k0}" transform="translate(0 ${sh})">`;
    s += T(560, cy + 40, 150, "ε", { font: "Playfair", style: "italic", w: 600, a: "middle", filter: "glow" });
    s += T(690, cy + 40, 130, "=", { font: "Playfair", w: 400, a: "middle" });
    s += T(800, cy + 40, 150, "−", { font: "Playfair", w: 400, a: "middle", fill: minusCol, filter: kMinus > 0.3 ? "glow2" : "" });
    const nx = 920;
    s += `<g opacity="${kN}">${T(nx, cy + 40, 140, "N", { font: "Playfair", style: "italic", w: 600, a: "middle", fill: C.cyan, filter: "glow" })}</g>`;
    const fx = lerp(960, 1140, kN);
    s += T(fx, cy - 30, 120, "ΔΦ", { font: "Playfair", style: "italic", w: 600, a: "middle", fill: C.copper, filter: "glow" });
    s += `<line x1="${fx - 130}" x2="${fx + 130}" y1="${cy + 10}" y2="${cy + 10}" stroke="#fff" stroke-width="7"/>`;
    s += T(fx, cy + 140, 120, "Δt", { font: "Playfair", style: "italic", w: 600, a: "middle" });
    s += `</g>`;
    s += `<g opacity="${k0}">${T(960, 200, 34, "LEGGE DI FARADAY-NEUMANN", { a: "middle", font: "Mono", w: 500, ls: 8, fill: C.grey })}</g>`;
    if (kAnn > 0) {
      const ann = [[560, 700, "forza elettromotrice", "#fff"], [fx, 760, "variazione del flusso / tempo", C.copper]];
      if (kN > 0.5) ann.push([nx, 330, "numero di spire", C.cyan]);
      if (kMinus > 0.5) ann.push([800, 270, "si oppone alla variazione", C.red]);
      for (const [x, y, t, col] of ann) s += `<g opacity="${kAnn}">${T(x, y, 30, t, { a: "middle", fill: col, font: "Mono", w: 500 })}</g>`;
    }
    return s;
  };
}

// ---- 3. toroide del salvavita ----
function dToroid(p) {
  // p.state(st) -> { show, cancel, fault, net, coil, trip } valori 0..1
  return (lt, st) => {
    const S = p.state(st);
    const cx = 760, cy = 520, R = 230;
    let s = DEFS;
    const tripK = S.trip, flowF = 1 - tripK;
    // fili
    const yF = 480, yN = 560;
    const leak = S.fault;
    s += `<line x1="120" x2="1260" y1="${yF}" y2="${yF}" stroke="${C.red}" stroke-width="10" stroke-linecap="round"/>`;
    s += `<line x1="120" x2="1260" y1="${yN}" y2="${yN}" stroke="${C.blue}" stroke-width="10" stroke-linecap="round"/>`;
    s += `<line x1="120" x2="1260" y1="${yF}" y2="${yF}" stroke="#ffd0d0" stroke-width="6" stroke-dasharray="6 28" stroke-dashoffset="${-st * 160 * flowF}" stroke-linecap="round" opacity="${flowF}"/>`;
    s += `<line x1="120" x2="1260" y1="${yN}" y2="${yN}" stroke="#d6e4ff" stroke-width="6" stroke-dasharray="6 ${28 + leak * 40}" stroke-dashoffset="${st * 160 * flowF * (1 - leak * 0.45)}" stroke-linecap="round" opacity="${flowF}"/>`;
    s += T(130, yF - 24, 26, "FASE →", { fill: C.red, font: "Mono", w: 600 });
    s += T(130, yN + 50, 26, "← NEUTRO", { fill: "#7fb0ff", font: "Mono", w: 600 });
    // toroide (sopra i fili, visto di fronte, i fili passano dentro)
    const net = S.net * Math.sin(st * 2 * Math.PI * 1.1);   // flusso alternato (rallentato)
    const glow = Math.abs(net);
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="url(#metal)" stroke-width="70" opacity="${S.show}"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${C.copper}" stroke-width="70" opacity="${glow * 0.75 * S.show}" filter="url(#glow2)"/>`;
    // ripassa i fili davanti alla metà inferiore per l'effetto "passano dentro"
    s += `<path d="M ${cx - R - 40} ${yF} L ${cx - R + 40} ${yF}" stroke="${C.red}" stroke-width="10" opacity="${S.show}"/>`;
    // campi dei due fili: frecce circolari lungo il toroide
    if (S.cancel > 0) {
      const a = st * 1.5;
      for (let i = 0; i < 6; i++) {
        const an = a + i * Math.PI / 3, an2 = -a + i * Math.PI / 3 + 0.5;
        const p1 = [cx + R * Math.cos(an), cy + R * Math.sin(an)], p2 = [cx + R * Math.cos(an2), cy + R * Math.sin(an2)];
        s += `<circle cx="${p1[0]}" cy="${p1[1]}" r="10" fill="${C.red}" opacity="${S.cancel * (1 - S.net)}" filter="url(#glow)"/>`;
        s += `<circle cx="${p2[0]}" cy="${p2[1]}" r="10" fill="${C.blue}" opacity="${S.cancel * (1 - S.net)}" filter="url(#glow)"/>`;
      }
      s += `<g opacity="${S.cancel * (1 - S.net)}">${T(cx, cy - R - 70, 40, "i due campi si annullano:  Φ = 0", { a: "middle", fill: "#fff", font: "Mono", w: 600 })}</g>`;
    }
    if (S.net > 0) s += `<g opacity="${S.net}">${T(cx, cy - R - 70, 40, "Φ ≠ 0  e oscilla a 50 Hz", { a: "middle", fill: C.copper, font: "Mono", w: 600, filter: "glow" })}</g>`;
    // dispersione verso terra attraverso una persona
    if (leak > 0) {
      const lx = 1150;
      s += `<g opacity="${leak}">
        <line x1="${lx}" y1="${yF}" x2="${lx}" y2="760" stroke="${C.red}" stroke-width="8" stroke-dasharray="6 20" stroke-dashoffset="${-st * 120 * flowF}"/>
        <circle cx="${lx}" cy="700" r="26" fill="none" stroke="#fff" stroke-width="5"/>
        <line x1="${lx}" y1="726" x2="${lx}" y2="820" stroke="#fff" stroke-width="5"/><line x1="${lx - 40}" y1="760" x2="${lx + 40}" y2="760" stroke="#fff" stroke-width="5"/>
        <line x1="${lx}" y1="820" x2="${lx - 30}" y2="880" stroke="#fff" stroke-width="5"/><line x1="${lx}" y1="820" x2="${lx + 30}" y2="880" stroke="#fff" stroke-width="5"/>
        <line x1="${lx - 50}" y1="900" x2="${lx + 50}" y2="900" stroke="${C.grey}" stroke-width="5"/><line x1="${lx - 32}" y1="915" x2="${lx + 32}" y2="915" stroke="${C.grey}" stroke-width="5"/><line x1="${lx - 14}" y1="930" x2="${lx + 14}" y2="930" stroke="${C.grey}" stroke-width="5"/>
        ${T(lx + 60, 780, 26, "dispersione", { fill: C.red, font: "Mono", w: 600 })}${T(lx + 60, 815, 26, "verso terra", { fill: C.red, font: "Mono", w: 600 })}
      </g>`;
    }
    // bobina di rilevazione e relè
    if (S.coil > 0) {
      for (let i = 0; i < 7; i++) {
        const an = Math.PI / 2 + (i - 3) * 0.09;
        const x = cx + R * Math.cos(an), y = cy + R * Math.sin(an);
        s += `<ellipse cx="${x}" cy="${y}" rx="12" ry="46" transform="rotate(${an * 180 / Math.PI + 90} ${x} ${y})" fill="none" stroke="${C.copper}" stroke-width="6" opacity="${S.coil}" ${glow > 0.3 ? 'filter="url(#glow)"' : ""}/>`;
      }
      const relayX = 280, relayY = 850;
      s += `<g opacity="${S.coil}">
        <path d="M ${cx - 30} ${cy + R + 30} L ${cx - 30} ${relayY + 40} L ${relayX + 120} ${relayY + 40}" fill="none" stroke="${C.copper}" stroke-width="5"/>
        <rect x="${relayX - 120}" y="${relayY}" width="240" height="90" rx="14" fill="#101a2c" stroke="${glow > 0.3 ? C.copper : C.grey}" stroke-width="4"/>
        ${T(relayX, relayY + 58, 34, "RELÈ", { a: "middle", font: "Bebas", w: 400, ls: 4, fill: glow > 0.3 ? C.copper : "#fff" })}
        ${T(cx + 20, cy + R + 95, 24, "bobina di rilevazione", { fill: C.copper, font: "Mono", w: 500 })}
      </g>`;
    }
    // contatti che si aprono
    const ang = tripK * 32;
    s += `<g opacity="${S.show}">
      <line x1="170" y1="${yF}" x2="${170 + 70 * Math.cos(-ang * Math.PI / 180)}" y2="${yF + 70 * Math.sin(-ang * Math.PI / 180)}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
      <line x1="170" y1="${yN}" x2="${170 + 70 * Math.cos(-ang * Math.PI / 180)}" y2="${yN + 70 * Math.sin(-ang * Math.PI / 180)}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
      <circle cx="170" cy="${yF}" r="9" fill="#fff"/><circle cx="170" cy="${yN}" r="9" fill="#fff"/></g>`;
    if (tripK > 0) s += `<g opacity="${clamp(tripK * 3) * (1 - ss(0.8, 1, tripK) * 0)}">${T(140, 400, 72, "SCATTO!", { font: "Bebas", w: 400, fill: C.red, filter: "glow2", ls: 4 })}</g>`;
    if (p.scope) s += scope(1300, 160, 540, 470, (tt) => p.state(tt).net * Math.sin(tt * 2 * Math.PI * 1.1), st, { op: p.scope(st), eScale: 0.14, note: "al rallentatore" });
    return s;
  };
}

// ---- 4. corrente alternata vs continua ----
function dACDC(p) {
  return (lt, st) => {
    let s = DEFS;
    const k1 = fade(lt, 0.3), k2 = p.dc(st);
    const panel = (y, title, phi, col, k, note) => {
      let d1 = "", d2 = "";
      for (let i = 0; i <= 200; i++) {
        const tt = st - 4 + i * 0.02, x = 520 + i * 6;
        const v = phi(tt), e = -(phi(tt) - phi(tt - 0.02)) / 0.02 * 0.16;
        d1 += `${i ? "L" : "M"}${x},${y + 70 - v * 55}`; d2 += `${i ? "L" : "M"}${x},${y + 230 - clamp(e, -1.3, 1.3) * 55}`;
      }
      return `<g opacity="${k}">${T(140, y + 40, 46, title, { font: "Bebas", w: 400, ls: 3, fill: col })}
        ${T(140, y + 85, 24, "flusso nel toroide", { fill: C.cyan, font: "Mono", w: 400 })}${T(140, y + 245, 24, "f.e.m. indotta", { fill: C.copper, font: "Mono", w: 400 })}
        <line x1="520" x2="1720" y1="${y + 70}" y2="${y + 70}" stroke="rgba(148,163,184,.3)"/><line x1="520" x2="1720" y1="${y + 230}" y2="${y + 230}" stroke="rgba(148,163,184,.3)"/>
        <path d="${d1}" fill="none" stroke="${C.cyan}" stroke-width="4" filter="url(#glow)"/><path d="${d2}" fill="none" stroke="${C.copper}" stroke-width="4" filter="url(#glow)"/>
        ${T(1740, y + 240, 30, note, { fill: col, font: "Mono", w: 700 })}</g>`;
    };
    s += panel(130, "Dispersione in corrente alternata", (tt) => 0.9 * Math.sin(tt * 2 * Math.PI * 0.8), C.copper, k1, "≠ 0 ✓");
    s += panel(560, "Dispersione in corrente continua", (tt) => (tt > p.dcStart ? 0.9 : 0) * 1, C.cyan, k2, "→ 0 ✗");
    return s;
  };
}

// ---- 5. effetti della corrente sul corpo ----
function dBody() {
  return (lt) => {
    let s = DEFS;
    const x0 = 200, x1 = 1720, y = 620, max = 60, X = (v) => x0 + (x1 - x0) * v / max;
    const k = fade(lt, 0.2, 1.2);
    s += `<line x1="${x0}" x2="${x0 + (x1 - x0) * k}" y1="${y}" y2="${y}" stroke="#fff" stroke-width="4"/>`;
    for (let v = 0; v <= 60; v += 10) s += `<g opacity="${k}"><line x1="${X(v)}" x2="${X(v)}" y1="${y - 10}" y2="${y + 10}" stroke="#fff" stroke-width="3"/>${T(X(v), y + 50, 26, v + " mA", { a: "middle", fill: C.grey, font: "Mono", w: 400 })}</g>`;
    const marks = [[1, "si sente la scossa", C.grey, 1.2], [10, "non si riesce più a lasciare il filo", C.copper, 4.0], [30, "soglia del salvavita", C.cyan, 9.5], [50, "rischio di fibrillazione", C.red, 7.0]];
    marks.forEach(([v, t, col, at], i) => {
      const kk = fade(lt, at, 0.7), h = 150 + (i % 2) * 90;
      s += `<g opacity="${kk}"><line x1="${X(v)}" x2="${X(v)}" y1="${y}" y2="${y - h * kk}" stroke="${col}" stroke-width="4" ${v === 30 ? 'stroke-dasharray="10 8"' : ""}/><circle cx="${X(v)}" cy="${y}" r="12" fill="${col}" filter="url(#glow)"/>
        ${T(X(v) + (v > 40 ? -16 : 16), y - h - 14, 34, `${v} mA`, { fill: col, font: "Bebas", w: 400, a: v > 40 ? "end" : "start" })}${T(X(v) + (v > 40 ? -16 : 16), y - h + 22, 26, t, { fill: "#fff", w: 500, a: v > 40 ? "end" : "start" })}</g>`;
    });
    s += `<rect x="${X(50)}" y="${y - 6}" width="${(X(60) - X(50)) * fade(lt, 7.2, 1)}" height="12" fill="${C.red}" opacity=".8"/>`;
    s += T(200, 220, 30, "EFFETTI DELLA CORRENTE ALTERNATA SUL CORPO (VALORI INDICATIVI)", { fill: C.grey, font: "Mono", w: 500, ls: 2 });
    return s;
  };
}

// ---- 6. onda di pressione (particelle) ----
function dWaves() {
  return (lt, st) => {
    let s = DEFS;
    const cols = 70, rows = 14;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x0 = 120 + i * 24.5, y = 300 + j * 34 + (i % 2) * 8;
      const ph = x0 * 0.012 - st * 4.2, dx = 14 * Math.sin(ph), comp = -Math.cos(ph);
      s += `<circle cx="${(x0 + dx).toFixed(1)}" cy="${y}" r="${4 + comp * 1.6}" fill="${comp > 0 ? C.copper : C.cyan}" opacity="${0.35 + 0.55 * Math.abs(comp)}"/>`;
    }
    const k = fade(lt, 2.5);
    s += `<g opacity="${k}"><circle cx="1180" cy="190" r="9" fill="${C.copper}"/>${T(1200, 200, 28, "compressione", { fill: C.copper, font: "Mono", w: 600 })}<circle cx="1480" cy="190" r="9" fill="${C.cyan}"/>${T(1500, 200, 28, "rarefazione", { fill: C.cyan, font: "Mono", w: 600 })}</g>`;
    s += T(120, 200, 44, "IL SUONO È UN'ONDA DI PRESSIONE", { font: "Bebas", w: 400, ls: 4 });
    return s;
  };
}

// ---- 7. microfono dinamico / altoparlante in sezione ----
function dMic(p) {
  return (lt, st) => {
    const sp = p.speaker ? p.speaker(st) : 0;
    const sig = (tt) => 0.55 * Math.sin(tt * 5.2) + 0.3 * Math.sin(tt * 11.3 + 1) + 0.15 * Math.sin(tt * 19.7);
    const amp = p.amp ? p.amp(st) : 1;
    const x = sig(st) * 22 * amp;
    let s = DEFS;
    const k = (n) => (p.parts ? p.parts(st, n) : 1);
    const cx = 760, cy = 520;
    // onde sonore
    for (let i = 0; i < 6; i++) {
      const ph = ((st * 0.9 + i / 6) % 1);
      const r = sp > 0.5 ? 120 + (1 - ph) * 420 : 120 + ph * 420;
      const xx = cx - 260 - (sp > 0.5 ? (ph) * 300 : (1 - ph) * 300);
      s += `<path d="M ${xx} ${cy - 180} Q ${xx - 60} ${cy} ${xx} ${cy + 180}" fill="none" stroke="#cbd5e1" stroke-width="4" opacity="${(sp > 0.5 ? ph : 1 - ph) * 0.6 * k(0) * amp}"/>`;
    }
    // magnete (vasca con polo centrale)
    s += `<g opacity="${k(2)}">
      <path d="M ${cx + 60} ${cy - 230} L ${cx + 380} ${cy - 230} L ${cx + 380} ${cy + 230} L ${cx + 60} ${cy + 230} L ${cx + 60} ${cy + 160} L ${cx + 300} ${cy + 160} L ${cx + 300} ${cy - 160} L ${cx + 60} ${cy - 160} Z" fill="url(#metal)"/>
      <rect x="${cx + 90}" y="${cy - 95}" width="210" height="190" fill="${C.red}" opacity=".85"/>
      ${T(cx + 195, cy + 14, 52, "N", { a: "middle", font: "Bebas", w: 400 })}
      ${T(cx + 220, cy - 290, 26, "magnete permanente", { a: "middle", fill: C.grey, font: "Mono", w: 500 })}
    </g>`;
    // campo radiale nel traferro
    for (let i = 0; i < 5; i++) {
      const yy = cy - 150 + i * 12; const yy2 = cy + 102 + i * 12;
      s += `<line x1="${cx + 92}" x2="${cx + 92}" y1="${yy - 40}" y2="${yy}" stroke="${C.cyan}" stroke-width="2" opacity="${0.6 * k(2)}"/>`;
    }
    s += `<g opacity="${k(2)}"><line x1="${cx + 100}" y1="${cy - 128}" x2="${cx + 100}" y2="${cy - 152}" stroke="${C.cyan}" stroke-width="3" marker-end="url(#arr)"/><line x1="${cx + 100}" y1="${cy + 128}" x2="${cx + 100}" y2="${cy + 152}" stroke="${C.cyan}" stroke-width="3" marker-end="url(#arr)"/>
      ${T(cx + 220, cy - 250, 24, "campo B intenso nella fessura", { fill: C.cyan, font: "Mono", w: 500, a: "middle" })}</g>`;
    // diaframma + bobina mobile
    const dx = cx + x;
    s += `<g opacity="${k(1)}"><path d="M ${dx - 40} ${cy - 220} Q ${dx - 90} ${cy} ${dx - 40} ${cy + 220}" fill="none" stroke="#e2e8f0" stroke-width="7"/>
      ${T(cx - 120, cy - 250, 26, "diaframma", { fill: "#e2e8f0", font: "Mono", w: 500, a: "middle" })}</g>`;
    s += `<g opacity="${k(1)}">
      <line x1="${dx - 45}" y1="${cy - 140}" x2="${dx + 80}" y2="${cy - 140}" stroke="#e2e8f0" stroke-width="4"/><line x1="${dx - 45}" y1="${cy + 140}" x2="${dx + 80}" y2="${cy + 140}" stroke="#e2e8f0" stroke-width="4"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="${dx + 40 + i * 14}" y="${cy - 150}" width="10" height="22" rx="3" fill="url(#cu)"/><rect x="${dx + 40 + i * 14}" y="${cy + 128}" width="10" height="22" rx="3" fill="url(#cu)"/>`).join("")}
      ${T(cx + 60, cy + 300, 26, "bobina mobile", { fill: C.copper, font: "Mono", w: 600, a: "middle" })}</g>`;
    // frecce di movimento
    const v = Math.cos(st * 5.2);
    s += `<g opacity="${k(3)}"><line x1="${cx + 40}" y1="${cy + 335}" x2="${cx + 40 + v * 70}" y2="${cy + 335}" stroke="${C.copper}" stroke-width="6" marker-end="url(#arr)"/>${T(cx + 40, cy + 378, 24, sp > 0.5 ? "la forza muove la membrana" : "le spire tagliano le linee di campo", { a: "middle", fill: C.copper, font: "Mono", w: 500 })}</g>`;
    // cavi verso l'oscilloscopio
    s += `<path d="M ${cx + 110} ${cy + 150} L ${cx + 110} ${cy + 300} L 1290 ${cy + 300}" fill="none" stroke="${C.copper}" stroke-width="4" opacity="${k(3) * 0.7}" stroke-dasharray="8 10" stroke-dashoffset="${(sp > 0.5 ? 1 : -1) * st * 60}"/>`;
    if (p.scope) s += scope(1290, 170, 540, 470, (tt) => sig(tt) * 0.9 * (p.amp ? p.amp(tt) : 1), st, { op: p.scope(st), eScale: 0.17, note: sp > 0.5 ? "segnale in ingresso" : "segnale in uscita" });
    if (sp > 0) s += `<g opacity="${sp}">${T(960, 140, 52, "ALTOPARLANTE: CORRENTE → MOVIMENTO", { a: "middle", font: "Bebas", w: 400, ls: 4, fill: C.copper, filter: "glow" })}</g>`;
    else s += T(960, 140, 52, "MICROFONO DINAMICO: MOVIMENTO → CORRENTE", { a: "middle", font: "Bebas", w: 400, ls: 4, op: fade(lt, 0.4) });
    return s;
  };
}

// ---- 8. pickup della chitarra ----
function dPickup(p) {
  return (lt, st) => {
    let s = DEFS;
    const k = (n) => (p.parts ? p.parts(st, n) : 1);
    const pl = p.pluck ? p.pluck(st) : [];
    const disp = (tt) => { let v = 0; for (const t0 of (p.pluckTimes || [])) if (tt >= t0) v += Math.exp(-(tt - t0) * 0.9) * Math.sin((tt - t0) * 2 * Math.PI * 1.6); return v; };
    const D = disp(st);
    const sy = 330, x0 = 140, x1 = 1220;
    // corda (onda stazionaria)
    let d = "";
    for (let i = 0; i <= 80; i++) { const xx = x0 + (x1 - x0) * i / 80; d += `${i ? "L" : "M"}${xx},${sy + Math.sin(Math.PI * i / 80) * D * 70}`; }
    const mag = k(1);
    s += `<path d="${d}" fill="none" stroke="#cbd5e1" stroke-width="7"/>`;
    s += `<path d="${d}" fill="none" stroke="${C.copper}" stroke-width="7" opacity="${mag * 0.8}" filter="url(#glow)"/>`;
    s += T(x0, sy - 40, 26, mag > 0.5 ? "corda d'acciaio magnetizzata" : "corda d'acciaio", { fill: "#e2e8f0", font: "Mono", w: 500 });
    // magnete + bobina
    const px = 680, py = 560;
    s += `<g opacity="${k(0)}">
      <rect x="${px - 45}" y="${py - 120}" width="90" height="120" fill="${C.red}"/><rect x="${px - 45}" y="${py}" width="90" height="120" fill="${C.blue}"/>
      ${T(px, py - 45, 46, "N", { a: "middle", font: "Bebas", w: 400 })}${T(px, py + 75, 46, "S", { a: "middle", font: "Bebas", w: 400 })}
      ${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${px}" cy="${py - 100 + i * 24}" rx="150" ry="22" fill="none" stroke="url(#cu)" stroke-width="9"/>`).join("")}
      ${T(px + 190, py - 60, 26, "bobina: migliaia di spire", { fill: C.copper, font: "Mono", w: 600 })}${T(px + 190, py - 25, 26, "di filo di rame sottilissimo", { fill: C.copper, font: "Mono", w: 400 })}
      ${T(px + 190, py + 50, 26, "magnete permanente", { fill: C.grey, font: "Mono", w: 500 })}</g>`;
    // linee di campo dal polo alla corda
    const cy = sy + Math.sin(Math.PI * (px - x0) / (x1 - x0)) * D * 70;
    for (let i = -3; i <= 3; i++) {
      const xs = px + i * 12, xe = px + i * 50;
      s += `<path d="M ${xs} ${py - 120} Q ${(xs + xe) / 2} ${(py - 120 + cy) / 2} ${xe} ${cy + 8}" fill="none" stroke="${C.cyan}" stroke-width="2.5" stroke-dasharray="10 10" stroke-dashoffset="${-st * 40}" opacity="${0.7 * k(1) * (1 - Math.abs(i) * 0.12)}"/>`;
    }
    if (p.scope) s += scope(1290, 170, 540, 470, (tt) => disp(tt) * 0.85 * (p.gain ? p.gain(tt) : 1), st, { op: p.scope(st), eScale: 0.11, note: "al rallentatore" });
    if (p.counter) {
      const c = p.counter(st);
      if (c.op > 0) s += `<g opacity="${c.op}">${T(1560, 760, 30, c.top, { a: "middle", fill: C.grey, font: "Mono", w: 500 })}${T(1560, 860, 84, c.big, { a: "middle", fill: C.copper, font: c.font || "Bebas", w: c.font ? 800 : 400, filter: "glow" })}</g>`;
    }
    return s;
  };
}

// ---- 9. humbucker ----
function dHum(p) {
  return (lt, st) => {
    let s = DEFS;
    const sig = (tt) => Math.sin(tt * 2 * Math.PI * 0.8) * Math.exp(-((tt % 4) * 0.2));
    const hum = (tt) => 0.35 * Math.sin(tt * 2 * Math.PI * 7);
    const row = (y, title, f, col, k) => {
      let d = "";
      for (let i = 0; i <= 300; i++) { const tt = st - 3 + i * 0.01; d += `${i ? "L" : "M"}${600 + i * 4},${y - f(tt) * 60}`; }
      return `<g opacity="${k}">${T(120, y - 10, 34, title[0], { font: "Bebas", w: 400, ls: 2, fill: col })}${T(120, y + 26, 22, title[1], { fill: C.grey, font: "Mono", w: 400 })}
        <line x1="600" x2="1800" y1="${y}" y2="${y}" stroke="rgba(148,163,184,.3)"/><path d="${d}" fill="none" stroke="${col}" stroke-width="4" filter="url(#glow)"/></g>`;
    };
    const k1 = p.a(st), k2 = p.b(st), k3 = p.c(st);
    s += row(250, ["Bobina 1", "segnale della corda + ronzio"], (tt) => sig(tt) + hum(tt), C.cyan, k1);
    s += row(520, ["Bobina 2", "avvolta al contrario, magnete invertito"], (tt) => sig(tt) - hum(tt), C.blue, k2);
    s += `<g opacity="${k2}">${T(360, 400, 70, "+", { a: "middle", font: "Bebas", w: 400 })}</g>`;
    s += `<g opacity="${k3}">${T(360, 670, 70, "=", { a: "middle", font: "Bebas", w: 400 })}</g>`;
    s += row(840, ["Somma", "il ronzio si annulla, il segnale raddoppia"], (tt) => 2 * sig(tt) * 0.75, C.copper, k3);
    return s;
  };
}

// ---- 10. acciaio vs nylon ----
function dNylon() {
  return (lt, st) => {
    let s = DEFS;
    const D = (tt) => Math.sin(tt * 2 * Math.PI * 1.3) * (0.75 + 0.25 * Math.sin(tt * 0.9));
    const panel = (x, title, steel) => {
      const disp = D(st);
      let d = "";
      for (let i = 0; i <= 50; i++) d += `${i ? "L" : "M"}${x + 60 + i * 14},${330 + Math.sin(Math.PI * i / 50) * disp * 50}`;
      let lines = "";
      if (steel) for (let i = -2; i <= 2; i++) lines += `<path d="M ${x + 400 + i * 12} 520 Q ${x + 400 + i * 30} 430 ${x + 400 + i * 45} ${338 + disp * 50}" fill="none" stroke="${C.cyan}" stroke-width="2.5" stroke-dasharray="8 8" stroke-dashoffset="${-st * 40}" opacity=".8"/>`;
      let w = "";
      for (let i = 0; i <= 120; i++) { const tt = st - 2.4 + i * 0.02; const v = steel ? -(D(tt) - D(tt - 0.02)) / 0.02 * 0.1 : 0; w += `${i ? "L" : "M"}${(x + 100 + i * 5.2).toFixed(1)},${(790 - clamp(v, -1.5, 1.5) * 60).toFixed(1)}`; }
      return `${T(x + 400, 200, 48, title, { a: "middle", font: "Bebas", w: 400, ls: 3, fill: steel ? C.copper : C.grey })}
        <path d="${d}" fill="none" stroke="${steel ? C.copper : "#f1f5f9"}" stroke-width="7" ${steel ? 'filter="url(#glow)"' : ""}/>${lines}
        <rect x="${x + 355}" y="520" width="90" height="70" fill="${C.red}"/>${Array.from({ length: 4 }, (_, i) => `<ellipse cx="${x + 400}" cy="${530 + i * 16}" rx="110" ry="16" fill="none" stroke="url(#cu)" stroke-width="7"/>`).join("")}
        <rect x="${x + 80}" y="670" width="660" height="225" rx="16" fill="rgba(6,12,24,.85)" stroke="rgba(148,163,184,.35)"/>
        <line x1="${x + 100}" x2="${x + 720}" y1="790" y2="790" stroke="rgba(148,163,184,.3)"/><path d="${w}" fill="none" stroke="${C.copper}" stroke-width="4" filter="url(#glow)"/>
        ${T(x + 400, 712, 24, steel ? "f.e.m. indotta: c'è segnale" : "f.e.m. = 0: silenzio", { a: "middle", fill: steel ? C.copper : C.grey, font: "Mono", w: 500 })}`;
    };
    s += panel(120, "Corda d'acciaio", true) + panel(1000, "Corda di nylon", false);
    return s;
  };
}

// ---- 11. sfondo di linee di campo (apertura e finale) ----
function dField(o = {}) {
  return (lt, st) => {
    const k = o.k ? o.k(st) : 1;
    let s = DEFS + dipole(960, 540, o.scale || 330, st, k * 0.9);
    if (!o.noMagnet) {
      s += `<rect x="${960 - 150}" y="${540 - 34}" width="150" height="68" fill="${C.red}" opacity="${k}"/><rect x="960" y="${540 - 34}" width="150" height="68" fill="${C.blue}" opacity="${k}"/>`;
      s += `<g opacity="${k}">${T(960 - 75, 540 + 18, 50, "N", { a: "middle", font: "Bebas", w: 400 })}${T(960 + 75, 540 + 18, 50, "S", { a: "middle", font: "Bebas", w: 400 })}</g>`;
    }
    return s;
  };
}
