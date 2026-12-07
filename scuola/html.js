// Genera una versione HTML (offline, con animazioni) della presentazione,
// eseguendo build.js con un finto "pptxgenjs" che registra le forme.
// Uso: node html.js build.js out.html
const Module = require("module");
const fs = require("fs");
const path = require("path");

const BUILD = path.resolve(process.argv[2] || "build.js");
const OUT = path.resolve(process.argv[3] || "presentazione.html");
const TMP = OUT + ".tmp.pptx";

const slides = [];
class FakeSlide {
  constructor(opts) { this.opts = opts; this.items = []; this.notes = ""; this.background = null; this.slideNumber = null; slides.push(this); }
  addShape(type, o) { this.items.push({ kind: "shape", type, o }); }
  addText(text, o) { this.items.push({ kind: "text", text, o }); }
  addChart(type, data, o) { this.items.push({ kind: "chart", type, data, o }); }
  addTable(rows, o) { this.items.push({ kind: "table", rows, o }); }
  addNotes(n) { this.notes = n; }
}
class FakePres {
  constructor() {
    this.shapes = { ROUNDED_RECTANGLE: "roundRect", OVAL: "ellipse", RECTANGLE: "rect", LINE: "line", CUSTOM_GEOMETRY: "custGeom" };
    this.charts = { BAR: "bar", LINE: "line" };
  }
  defineSlideMaster() {}
  addSection() {}
  addSlide(opts) { return new FakeSlide(opts); }
  async writeFile() {}
}
const origLoad = Module._load;
Module._load = function (req, ...rest) {
  if (req === "pptxgenjs") return FakePres;
  if (req.endsWith("apply_theme.js")) return { applyTheme: async () => {} };
  return origLoad.call(this, req, ...rest);
};
process.argv[2] = TMP;
require(BUILD);

// ---------- rendering ----------
const U = 100;                    // px per pollice (slide 1000 x 562.5)
const PT = U / 72;                // px per punto
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const px = (v) => (v * U).toFixed(1) + "px";
const col = (c) => (c ? "#" + c : "transparent");
const box = (o) => `left:${px(o.x)};top:${px(o.y)};width:${px(o.w)};height:${px(o.h)};`;

function runsToHtml(text, o) {
  const runs = typeof text === "string" ? [{ text, options: {} }] : text.map((r) => (typeof r === "string" ? { text: r, options: {} } : r));
  const paras = [[]];
  runs.forEach((r) => { paras[paras.length - 1].push(r); if (r.options && r.options.breakLine) paras.push([]); });
  if (!paras[paras.length - 1].length) paras.pop();
  const gap = (o.paraSpaceAfter || 0) * PT;
  return paras.map((p, i) => {
    const bullet = p.some((r) => r.options && r.options.bullet);
    const inner = p.map((r) => {
      const ro = r.options || {};
      let st = "";
      if (ro.bold) st += "font-weight:700;";
      if (ro.italic) st += "font-style:italic;";
      if (ro.color) st += `color:#${ro.color};`;
      const t = esc(r.text).replace(/\n/g, "<br>");
      return ro.subscript ? `<sub>${t}</sub>` : st ? `<span style="${st}">${t}</span>` : t;
    }).join("");
    const mb = i < paras.length - 1 ? `margin-bottom:${gap.toFixed(1)}px;` : "";
    return `<p class="${bullet ? "b" : ""}" style="${mb}">${inner}</p>`;
  }).join("");
}

function textEl(it, name) {
  const o = it.o;
  const jc = { middle: "center", bottom: "flex-end" }[o.valign] || "flex-start";
  let st = box(o) + `font-size:${(o.fontSize || 18) * PT}px;color:${col(o.color || "000000")};justify-content:${jc};text-align:${o.align || "left"};`;
  st += `font-family:${o.fontFace === "Georgia" ? "Georgia,'Times New Roman',serif" : "Arial,Helvetica,sans-serif"};`;
  if (o.bold) st += "font-weight:700;";
  if (o.italic) st += "font-style:italic;";
  return `<div class="t" data-n="${esc(name)}" style="${st}">${runsToHtml(it.text, o)}</div>`;
}

function shapeEl(it, name) {
  const o = it.o, ln = o.line || {};
  const lw = (ln.width || 1) * PT;
  const dash = ln.dashType === "dash" ? `stroke-dasharray="${(lw * 4).toFixed(1)} ${(lw * 3).toFixed(1)}"` : "";
  if (it.type === "line" || it.type === "custGeom") {
    const w = o.w * U, h = o.h * U;
    let body;
    if (it.type === "line") {
      let [x1, y1, x2, y2] = [0, 0, w, h];
      if (o.flipH) [x1, x2] = [x2, x1];
      if (o.flipV) [y1, y2] = [y2, y1];
      const id = "m" + Math.random().toString(36).slice(2, 8);
      const mk = `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#${ln.color}"/></marker>`;
      body = `<defs>${mk}</defs><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#${ln.color}" stroke-width="${lw}" ${dash} ${ln.endArrowType ? `marker-end="url(#${id})"` : ""} ${ln.beginArrowType ? `marker-start="url(#${id})"` : ""}/>`;
    } else {
      const pts = o.points.map((p) => `${(p.x * U).toFixed(1)},${(p.y * U).toFixed(1)}`).join(" ");
      body = `<polyline points="${pts}" fill="none" stroke="#${ln.color}" stroke-width="${lw}" ${dash}/>`;
    }
    const P = 12; // margine: un SVG largo o alto 0 px non viene disegnato
    return `<svg class="s" data-n="${esc(name)}" style="left:${(o.x * U - P).toFixed(1)}px;top:${(o.y * U - P).toFixed(1)}px;width:${w + 2 * P}px;height:${h + 2 * P}px;overflow:visible" width="${w + 2 * P}" height="${h + 2 * P}"><g transform="translate(${P} ${P})">${body}</g></svg>`;
  }
  const fill = o.fill && o.fill.type === "none" ? "transparent" : col(o.fill && o.fill.color);
  let st = box(o) + `background:${fill};`;
  if (ln.color) st += `border:${lw}px solid #${ln.color};`;
  if (it.type === "ellipse") st += "border-radius:50%;";
  if (it.type === "roundRect") st += `border-radius:${px(o.rectRadius || 0.1)};`;
  if (o.shadow) st += "box-shadow:0 3px 8px rgba(0,0,0,.16);";
  return `<div class="s" data-n="${esc(name)}" style="${st}"></div>`;
}

function chartEl(it, name) {
  const o = it.o, d = it.data[0];
  const W = o.w * U, Hh = o.h * U;
  const f = "font-family:Arial,Helvetica,sans-serif";
  let svg = `<text x="${W / 2}" y="18" text-anchor="middle" font-size="${o.titleFontSize * PT}" fill="#${o.titleColor}">${esc(o.title)}</text>`;
  if (it.type === "bar") {
    const labW = W * 0.42, top = 40, bot = Hh - 10, n = d.labels.length, rowH = (bot - top) / n, max = o.valAxisMaxVal || Math.max(...d.values);
    const plotW = W - labW - 60;
    svg += `<line x1="${labW}" y1="${top}" x2="${labW}" y2="${bot}" stroke="#${o.catAxisLabelColor}" stroke-width="1"/>`;
    d.labels.forEach((l, i) => {
      const cy = top + rowH * (i + 0.5), bw = plotW * d.values[i] / max, bh = rowH * 0.42;
      svg += `<text x="${labW - 8}" y="${cy + 4}" text-anchor="end" font-size="${o.catAxisLabelFontSize * PT}" fill="#${o.catAxisLabelColor}">${esc(l)}</text>`;
      svg += `<rect x="${labW}" y="${cy - bh / 2}" width="${bw}" height="${bh}" fill="#${o.chartColors[i % o.chartColors.length]}"/>`;
      svg += `<text x="${labW + bw + 5}" y="${cy + 4}" font-size="${o.dataLabelFontSize * PT}" fill="#${o.dataLabelColor}">${d.values[i]} mA</text>`;
    });
  } else {
    const L = 62, R = W - 10, T = 36, B = Hh - 52, lo = -1, hi = 1.5;
    const y = (v) => B - (v - lo) / (hi - lo) * (B - T);
    for (let v = lo; v <= hi + 1e-9; v += 0.5) {
      svg += `<line x1="${L}" y1="${y(v)}" x2="${R}" y2="${y(v)}" stroke="#E2E8F0" stroke-width="1"/>`;
      svg += `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="${o.valAxisLabelFontSize * PT}" fill="#${o.valAxisLabelColor}">${v.toFixed(1)}</text>`;
    }
    svg += `<line x1="${L}" y1="${y(0)}" x2="${R}" y2="${y(0)}" stroke="#${o.catAxisLabelColor}" stroke-width="1"/>`;
    const n = d.values.length, x = (i) => L + (R - L) * i / (n - 1);
    d.labels.forEach((l, i) => { if (i % 10 === 0) svg += `<text x="${x(i)}" y="${B + 16}" text-anchor="middle" font-size="${o.catAxisLabelFontSize * PT}" fill="#${o.catAxisLabelColor}">${l}</text>`; });
    svg += `<polyline points="${d.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}" fill="none" stroke="#${o.chartColors[0]}" stroke-width="${o.lineSize * PT}" stroke-linejoin="round"/>`;
    svg += `<text x="${(L + R) / 2}" y="${B + 38}" text-anchor="middle" font-size="${o.catAxisTitleFontSize * PT}" fill="#${o.catAxisTitleColor}">${esc(o.catAxisTitle)}</text>`;
    svg += `<text transform="translate(16 ${(T + B) / 2}) rotate(-90)" text-anchor="middle" font-size="${o.valAxisTitleFontSize * PT}" fill="#${o.valAxisTitleColor}">${esc(o.valAxisTitle)}</text>`;
  }
  return `<svg class="s" data-n="${esc(name)}" style="${box(o)}${f}" width="${W}" height="${Hh}">${svg}</svg>`;
}

function tableEl(it, name) {
  const o = it.o;
  const cg = o.colW.map((w) => `<col style="width:${px(w)}">`).join("");
  const rows = it.rows.map((r, ri) => `<tr style="height:${px(o.rowH[ri])}">` + r.map((c) => {
    const co = typeof c === "string" ? {} : c.options || {};
    const t = typeof c === "string" ? c : c.text;
    const st = `background:#${(co.fill && co.fill.color) || o.fill.color};color:#${co.color || o.color};${co.bold ? "font-weight:700;" : ""}`;
    return `<td style="${st}">${esc(t)}</td>`;
  }).join("") + "</tr>").join("");
  return `<table class="s tb" data-n="${esc(name)}" style="left:${px(o.x)};top:${px(o.y)};width:${px(o.w)};font-size:${o.fontSize * PT}px;font-family:Arial,Helvetica,sans-serif">${cg}${rows}</table>`;
}

// animazioni (stessi tempi di animate.py)
const DUR = { float: 600, zoom: 500, fade: 500, wipe: 1100 };
const TRANS = { fade: 700, push: 650, vortex: 1300, ripple: 1100 };

setTimeout(() => {
  const spec = JSON.parse(fs.readFileSync(TMP + ".anim.json", "utf8"));
  fs.unlinkSync(TMP + ".anim.json");
  const html = slides.map((sl, si) => {
    const sp = spec[si];
    const anim = {};
    let t = 0;
    sp.groups.forEach((g) => { g.names.forEach((n) => (anim[n] = { eff: g.eff, d: t, dur: DUR[g.eff] })); t += g.gap || DUR[g.eff]; });
    const loops = {};
    sp.loops.forEach((lp) => lp.names.forEach((n) => (loops[n] = { type: lp.type, d: t, repeat: lp.repeat })));
    let k = 0;
    const els = sl.items.map((it) => {
      const name = it.o.objectName || "auto" + k++;
      let h = it.kind === "text" ? textEl(it, name) : it.kind === "shape" ? shapeEl(it, name) : it.kind === "chart" ? chartEl(it, name) : tableEl(it, name);
      const a = anim[name], l = loops[name];
      const cls = [], vars = [], list = [];
      if (a) { cls.push("an"); list.push(`${a.eff} ${a.dur}ms cubic-bezier(.2,.7,.3,1) calc(${a.d}ms + var(--t)) both`); }
      if (l) {
        const spec = { motion: ["motion", 900, "ease-in-out"], pulse: ["pulse", 450, "ease-in-out"], vibrate: ["vibrate", 90, "linear"] }[l.type];
        list.push(`${spec[0]} ${spec[1]}ms ${spec[2]} calc(${l.d}ms + var(--t)) ${l.repeat ? l.repeat * 2 : "infinite"} alternate`);
      }
      if (list.length) vars.push(`--anim:${list.join(", ")}`);
      if (!cls.length && !list.length) return h;
      return h.replace(/^<(\w+) class="([^"]*)"/, `<$1 class="$2 ${cls.join(" ")}${list.length ? " av" : ""}"`).replace(/style="/, `style="${vars.join(";")};`);
    }).join("\n");
    const num = sl.slideNumber ? `<div class="num" style="${box(sl.slideNumber)}">${si + 1}</div>` : "";
    return `<section class="slide" data-tr="${sp.transition}" style="background:#${sl.background.color};--t:${TRANS[sp.transition]}ms">${els}${num}<template class="notes">${esc(sl.notes)}</template></section>`;
  }).join("\n");

  const page = fs.readFileSync(path.join(__dirname, "html_shell.html"), "utf8").replace("<!--SLIDES-->", html);
  fs.writeFileSync(OUT, page);
  console.log("scritto", OUT, slides.length, "slide");
}, 200);
