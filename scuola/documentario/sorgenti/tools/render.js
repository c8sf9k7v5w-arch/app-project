// Uso:
//   node render.js test t1 t2 ...            -> test/t_<t>.jpg
//   node render.js range <da> <a> <out.mp4>  -> segmento video (25 fps, senza audio)
const { chromium } = require("playwright");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const R = path.dirname(__dirname);

(async () => {
  const [mode, ...args] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--disable-web-security"] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await page.goto("file://" + R + "/engine/index.html");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  if (errs.length) console.log("ERRORI:", errs);
  const stage = await page.$("#stage");
  if (mode === "test") {
    fs.mkdirSync(R + "/test", { recursive: true });
    for (const t of args) {
      await page.evaluate((t) => window.renderAt(t), +t);
      await stage.screenshot({ path: `${R}/test/t_${(+t).toFixed(1).padStart(6, "0")}.jpg`, type: "jpeg", quality: 80 });
    }
  } else {
    const [a, b, out] = args;
    const FPS = 25, f0 = Math.round(+a * FPS), f1 = Math.round(+b * FPS);
    const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", "25", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", out], { stdio: ["pipe", "inherit", "inherit"] });
    const t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      await page.evaluate((t) => window.renderAt(t), f / FPS);
      const buf = await page.screenshot({ type: "jpeg", quality: 92, clip: { x: 0, y: 0, width: 1920, height: 1080 } });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if ((f - f0) % 250 === 0) console.log(`${out}: ${f - f0}/${f1 - f0} fotogrammi, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
  }
  if (errs.length) console.log("ERRORI:", errs.slice(0, 10));
  await browser.close();
})();
