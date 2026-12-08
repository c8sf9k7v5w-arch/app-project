// ---------- utilità ----------
const FPS = 25;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k = clamp(k), k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eout = (k) => 1 - Math.pow(1 - clamp(k), 3);
const ss = (a, b, t) => ease((t - a) / (b - a));       // 0→1 tra a e b
const win = (t, a, b, f = 0.5) => ss(a, a + f, t) * (1 - ss(b - f, b, t)); // finestra con dissolvenze
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const $ = (sel) => document.querySelector(sel);
const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
const C = { navy: "#0B1D3A", copper: "#F2994A", copperD: "#C8702A", cyan: "#38BDF8", red: "#EF4444", blue: "#3B82F6", green: "#34D399", grey: "#94A3B8", white: "#F8FAFC" };

// ---------- grana pellicola (pre-generata) ----------
const GRAIN = [];
for (let k = 0; k < 6; k++) {
  const c = document.createElement("canvas"); c.width = c.height = 192;
  const g = c.getContext("2d"), d = g.createImageData(192, 192);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); GRAIN.push(c.toDataURL());
}

// ---------- tipi di inquadratura ----------
// Ogni shot: { t0, t1 (tempo di scena), tr: 'fade'|'cut'|'glitch'|'flash'|'zoom', build(root), update(lt, d, st, F) }
const IMG = (name) => `../raw/img/${name}.jpg`;
const GRADES = {
  cine: { f: "contrast(1.12) saturate(.9) brightness(.92)", o: "linear-gradient(135deg, rgba(0,90,120,.30), rgba(255,140,60,.22))", b: "soft-light" },
  warm: { f: "sepia(.25) saturate(1.15) contrast(1.08) brightness(.95)", o: "linear-gradient(180deg, rgba(255,150,60,.18), rgba(80,20,0,.25))", b: "soft-light" },
  cool: { f: "saturate(.75) contrast(1.15) brightness(.85) hue-rotate(-8deg)", o: "linear-gradient(160deg, rgba(20,80,160,.35), rgba(0,0,0,.25))", b: "soft-light" },
  bw: { f: "grayscale(1) contrast(1.25) brightness(.9)", o: "none", b: "normal" },
  dark: { f: "brightness(.42) saturate(.8) contrast(1.1)", o: "linear-gradient(90deg, rgba(5,7,12,.85), rgba(5,7,12,.2))", b: "normal" },
  night: { f: "brightness(.55) saturate(1.1) contrast(1.2)", o: "radial-gradient(ellipse at 30% 40%, rgba(242,153,74,.25), rgba(5,7,12,.6))", b: "normal" },
};

function photo(img, o = {}) {
  // o.from/o.to = [scala, x%, y%] ; o.grade ; o.label {at, top, bottom, left, right, small, big}
  return {
    ...o,
    build(root) {
      const g = GRADES[o.grade || "cine"];
      this.im = el("img", "ph", root); this.im.src = IMG(img); this.im.style.filter = g.f;
      if (o.pos) this.im.style.objectPosition = o.pos;
      const ov = el("div", "grade", root); ov.style.background = g.o; ov.style.mixBlendMode = g.b;
      const sh = el("div", "grade", root); sh.style.background = "linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 55%, rgba(0,0,0,.65) 100%)";
      if (o.label) this.lab = label(root, o.label);
      if (o.extra) o.extra.build(root);
    },
    update(lt, d, st, F) {
      const k = ease(lt / Math.max(d, 0.1)) * 0.85 + (lt / Math.max(d, 0.1)) * 0.15;
      const a = o.from || [1.08, 0, 0], b = o.to || [1.2, -2, -1];
      this.im.style.transform = `scale(${lerp(a[0], b[0], k)}) translate(${lerp(a[1], b[1], k)}%, ${lerp(a[2], b[2], k)}%)`;
      if (this.lab) this.lab.update(lt);
      if (o.extra) o.extra.update(lt, d, st, F);
    },
  };
}

function label(root, L) {
  const e = el("div", "lbl", root);
  Object.assign(e.style, { left: L.left ?? "auto", right: L.right ?? "auto", top: L.top ?? "auto", bottom: L.bottom ?? "auto", textAlign: L.right != null ? "right" : "left" });
  e.innerHTML = `${L.small}<span class="bar"></span><b>${L.big}</b>`;
  const bar = e.querySelector(".bar"), big = e.querySelector("b");
  const at = L.at ?? 0.6;
  return {
    update(lt) {
      const k = ss(at, at + 0.9, lt), out = 1 - ss((L.until ?? 99), (L.until ?? 99) + 0.5, lt);
      e.style.opacity = Math.min(k * 2, 1) * out;
      bar.style.transform = `scaleX(${ss(at, at + 0.7, lt)})`;
      big.style.transform = `translateY(${(1 - ss(at + 0.2, at + 1.0, lt)) * 30}px)`;
      big.style.opacity = ss(at + 0.2, at + 1.0, lt);
      big.style.filter = `blur(${(1 - ss(at + 0.2, at + 1.0, lt)) * 10}px)`;
    },
  };
}

// filmato d'archivio: sequenza di fotogrammi 4:3 con effetto pellicola
function clip(id, o = {}) {
  return {
    ...o,
    build(root) {
      this.bg = el("img", "ph", root); this.bg.style.filter = "blur(28px) brightness(.35) sepia(.6)"; this.bg.style.transform = "scale(1.2)";
      this.fr = el("div", "fill", root);
      Object.assign(this.fr.style, { left: "240px", width: "1440px", right: "auto", overflow: "hidden", boxShadow: "0 0 80px rgba(0,0,0,.9)" });
      this.im = el("img", "ph", this.fr);
      this.sc = el("div", "fill", this.fr);
      const v = el("div", "fill", this.fr); v.style.background = "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(20,10,0,.75) 100%)";
      const tag = el("div", "lbl", root, "Filmato d'epoca · pubblico dominio");
      Object.assign(tag.style, { right: "64px", top: "56px", fontSize: "20px", color: "rgba(255,230,190,.8)" });
      if (o.label) this.lab = label(root, o.label);
      if (o.over) o.over.build(root);
    },
    update(lt, d, st, F) {
      const n = CLIPS[id], rate = o.rate || 1;
      let fi = Math.floor(((o.from || 0) + lt * rate) * FPS);
      if (o.loop) fi = fi % n; fi = Math.max(0, Math.min(n - 1, fi));
      const src = `../clips/${id}/${String(fi + 1).padStart(4, "0")}.jpg`;
      if (this.im.getAttribute("src") !== src) { this.im.src = src; this.bg.src = src; }
      const fl = 0.92 + hash(F) * 0.12;
      this.im.style.filter = `sepia(.55) contrast(1.25) brightness(${fl}) saturate(1.2)`;
      const zx = lerp(o.z0 || 1.02, o.z1 || 1.1, lt / Math.max(d, 0.1));
      this.im.style.transform = `scale(${zx}) translate(${(hash(F + 7) - 0.5) * 3}px, ${(hash(F + 3) - 0.5) * 4}px)`;
      // graffi e polvere
      let h = "";
      for (let k = 0; k < 3; k++) if (hash(F * 3 + k) > 0.72) h += `<div style="position:absolute;top:0;bottom:0;left:${hash(F + k * 13) * 100}%;width:${1 + hash(F + k) * 2}px;background:rgba(255,245,220,${0.15 + hash(F + k * 5) * 0.25})"></div>`;
      for (let k = 0; k < 5; k++) if (hash(F * 7 + k) > 0.8) h += `<div style="position:absolute;left:${hash(F + k * 29) * 100}%;top:${hash(F + k * 31) * 100}%;width:${3 + hash(F + k) * 6}px;height:${3 + hash(F * 2 + k) * 5}px;border-radius:50%;background:rgba(0,0,0,.6)"></div>`;
      this.sc.innerHTML = h;
      if (this.lab) this.lab.update(lt);
      if (o.over) o.over.update(lt, d, st, F);
    },
  };
}

// testo cinetico parola per parola
function kinetic(text, o = {}) {
  return {
    ...o,
    build(root) {
      if (o.bg) o.bg.build(el("div", "fill", root));
      this.e = el("div", "kin", root);
      Object.assign(this.e.style, { left: (o.x ?? 160) + "px", top: (o.y ?? 380) + "px", width: (o.w ?? 1600) + "px", fontSize: (o.size ?? 76) + "px", textAlign: o.align || "left",
        fontFamily: o.font || "Playfair", fontStyle: o.italic === false ? "normal" : "italic", fontWeight: o.weight || 500, color: o.color || "#fff", letterSpacing: o.ls || "0" });
      this.words = text.split(/(\s+)/).map((w) => { const s = el("span", "", this.e); s.textContent = w; return s; });
    },
    update(lt, d, st, F) {
      if (o.bg) o.bg.update(lt, d, st, F);
      const step = o.step ?? 0.09, at = o.at ?? 0.3;
      let i = 0;
      for (const s of this.words) {
        if (!s.textContent.trim()) continue;
        const k = ss(at + i * step, at + i * step + 0.6, lt); i++;
        s.style.opacity = k; s.style.transform = `translateY(${(1 - k) * 26}px)`; s.style.filter = `blur(${(1 - k) * 12}px)`;
        if (o.hl && o.hl.includes(s.textContent.replace(/[.,:;]/g, ""))) { s.style.color = C.copper; s.style.textShadow = `0 0 ${20 * k}px rgba(242,153,74,.6)`; }
      }
      if (o.drift) this.e.style.transform = `translateY(${-lt * o.drift}px)`;
    },
  };
}

// inquadratura generica con SVG disegnato a ogni fotogramma
function svgShot(drawFn, o = {}) {
  return {
    ...o,
    build(root) {
      root.style.background = o.bgColor || "radial-gradient(ellipse at 50% 45%, #0f2340 0%, #060a14 70%)";
      if (o.bgImg) { const b = photo(o.bgImg, { grade: "dark", from: [1.1, 0, 0], to: [1.15, 0, 0] }); this.bgp = b; b.build(root); }
      this.s = el("div", "fill", root);
    },
    update(lt, d, st, F) {
      if (this.bgp) this.bgp.update(lt, d, st, F);
      this.s.innerHTML = `<svg width="1920" height="1080" viewBox="0 0 1920 1080">${drawFn(lt, st, d, F)}</svg>`;
    },
  };
}

// combinazione di più livelli nello stesso shot
function layers(...ls) {
  return {
    build(root) { this.ls = ls.map((l) => { const r = el("div", "fill", root); l.build(r); return { l, r }; }); },
    update(lt, d, st, F) { for (const { l, r } of this.ls) { l.update(lt, d, st, F); if (l.opacity) r.style.opacity = l.opacity(lt, d); } },
  };
}

// ---------- costruzione scene ----------
const SCENES = [];
const SCENE_DEF = {};
function scene(id, fn) { SCENE_DEF[id] = fn; }

function initScenes() {
  const root = $("#scenes");
  for (const tl of TIMELINE) {
    const def = SCENE_DEF[tl.id];
    if (!def) throw new Error("scena mancante " + tl.id);
    const L = (i, off = 0) => (tl.lines[i] ? tl.lines[i].start : 0) + off;   // inizio della frase i
    const E = (i, off = 0) => (tl.lines[i] ? tl.lines[i].start + tl.lines[i].dur : 0) + off; // fine della frase i
    const shots = def(L, E, tl);
    const sroot = el("div", "fill", root); sroot.style.display = "none";
    shots.forEach((s, i) => {
      s.t1 = i < shots.length - 1 ? shots[i + 1].t0 : tl.dur;
      s.root = el("div", "shot", sroot); s.root.style.zIndex = i + 1; s.build(s.root); s.root.style.display = "none";
      s.next = shots[i + 1];
    });
    SCENES.push({ tl, shots, root: sroot });
  }
}

// ---------- sottotitoli ----------
function subtitleAt(tl, st) {
  for (const ln of tl.lines) {
    if (st < ln.start - 0.05 || st > ln.start + ln.dur + 0.25) continue;
    // spezza la frase in blocchi di ~2 righe
    const chunks = [];
    for (const sent of ln.text.match(/[^.!?]+[.!?]*/g).map((x) => x.trim()).filter(Boolean)) {
      if (sent.length <= 90) { if (chunks.length && (chunks[chunks.length - 1] + " " + sent).length <= 60) chunks[chunks.length - 1] += " " + sent; else chunks.push(sent); continue; }
      const parts = sent.split(/(?<=[,:;])\s+/); let cur = "";
      for (const p of parts) {
        if ((cur + " " + p).length > 90 && cur) { chunks.push(cur); cur = p; } else cur = cur ? cur + " " + p : p;
        while (cur.length > 90) { const cut = cur.lastIndexOf(" ", 84); chunks.push(cur.slice(0, cut)); cur = cur.slice(cut + 1); }
      }
      if (cur) chunks.push(cur);
    }
    const tot = chunks.reduce((a, c) => a + c.length, 0);
    let acc = 0;
    for (const c of chunks) {
      const a = ln.start + ln.dur * acc / tot, b = ln.start + ln.dur * (acc + c.length) / tot;
      if (st <= b + 0.25 || c === chunks[chunks.length - 1]) return c;
      acc += c.length;
    }
  }
  return "";
}

// ---------- rendering di un istante ----------
let LAST_SCENE = null;
window.renderAt = async function (T) {
  const F = Math.round(T * FPS);
  let sc = SCENES.find((s) => T >= s.tl.start && T < s.tl.start + s.tl.dur) || SCENES[SCENES.length - 1];
  if (LAST_SCENE !== sc) { if (LAST_SCENE) LAST_SCENE.root.style.display = "none"; sc.root.style.display = "block"; LAST_SCENE = sc; }
  const st = T - sc.tl.start;
  for (const s of sc.shots) {
    const fadeOut = s.next ? (s.next.tr === "cut" || s.next.tr === "glitch" || s.next.tr === "flash" ? 0.04 : s.next.fade || 0.7) : 0.3;
    const vis = st >= s.t0 && st < s.t1 + fadeOut;
    s.root.style.display = vis ? "block" : "none";
    if (!vis) continue;
    const lt = st - s.t0, d = s.t1 - s.t0;
    let op = 1, tf = "", filt = "";
    const fi = s.fade || 0.7;
    if (s.tr === "fade" || !s.tr) op = ss(0, fi, lt);
    if (s.tr === "zoom") { const k = ss(0, 0.9, lt); op = k; tf = `scale(${lerp(1.25, 1, k)})`; filt = `blur(${(1 - k) * 18}px)`; }
    if (s.tr === "glitch" && lt < 0.32) { const k = lt / 0.32; tf = `translateX(${(hash(F) - 0.5) * 60 * (1 - k)}px)`; filt = `hue-rotate(${(hash(F + 1) - 0.5) * 120 * (1 - k)}deg) saturate(${1 + 2 * (1 - k)})`; }
    if (st >= s.t1 && s.next && (s.next.tr === "fade" || !s.next.tr || s.next.tr === "zoom")) op *= 1; // la successiva copre
    s.root.style.opacity = op; s.root.style.transform = tf; s.root.style.filter = filt;
    s.update(lt, d, st, F);
  }
  // dissolvenza dal nero all'inizio e alla fine della scena (solo per alcune)
  const first = sc.shots[0];
  let black = 0;
  if (sc.tl.id === "apertura") black = 1 - ss(0.2, 1.6, st);
  if (sc.tl.id === "coda") black = ss(sc.tl.dur - 2.5, sc.tl.dur - 0.2, st);
  $("#black").style.opacity = black;
  // flash ai tagli "flash" e all'inizio dei capitoli
  let fl = 0;
  for (const s of sc.shots) if (s.tr === "flash") fl = Math.max(fl, 1 - ss(s.t0, s.t0 + 0.45, st)) * (st >= s.t0 ? 1 : 0);
  $("#flash").style.opacity = fl * 0.85;
  // light leak lungo il bordo nei capitoli e nel titolo
  const leakOn = ["titolo", "cap1", "cap2", "cap3", "coda"].includes(sc.tl.id) ? 1 : 0.25;
  const lx = 20 + Math.sin(T * 0.35) * 30, ly = 30 + Math.cos(T * 0.27) * 20;
  $("#leak").style.background = `radial-gradient(ellipse at ${lx}% ${ly}%, rgba(255,140,60,${0.22 * leakOn}) 0%, rgba(255,80,20,0) 45%), radial-gradient(ellipse at ${100 - lx}% ${100 - ly}%, rgba(56,189,248,${0.12 * leakOn}) 0%, rgba(0,0,0,0) 40%)`;
  // grana
  const g = $("#grain"); g.style.backgroundImage = `url(${GRAIN[F % GRAIN.length]})`; g.style.transform = `translate(${hash(F) * 100}px, ${hash(F + 9) * 100}px)`;
  // bande cinema nelle scene con foto
  const bars = sc.tl.id === "titolo" || sc.tl.id.startsWith("cap") ? 0 : 1;
  $("#barT").style.height = $("#barB").style.height = bars * 0 + "px";
  // HUD capitolo
  const hud = $("#hud");
  if (sc.tl.chapter) { hud.innerHTML = `<i></i>${sc.tl.chapter}`; hud.style.opacity = ss(0.5, 1.5, st) * (1 - ss(sc.tl.dur - 0.8, sc.tl.dur, st)); }
  else hud.style.opacity = 0;
  // sottotitoli
  const sub = subtitleAt(sc.tl, st);
  $("#sub").innerHTML = sub ? `<span>${sub}</span>` : "";
  // attende il caricamento delle immagini visibili
  const imgs = [...sc.root.querySelectorAll("img")].filter((i) => i.offsetParent !== null || i.closest(".shot")?.style.display === "block");
  await Promise.all(imgs.map((i) => (i.complete && i.naturalWidth ? null : i.decode().catch(() => {}))));
  return true;
};
window.EXPORT = () => SCENES.flatMap((s) => s.shots.map((sh) => ({ T: +(s.tl.start + sh.t0).toFixed(3), tr: sh.tr || "fade", scene: s.tl.id })));
window.TOTAL = () => TIMELINE.reduce((a, s) => a + s.dur, 0);
