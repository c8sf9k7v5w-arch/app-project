const { chromium } = require("playwright"); const path = require("path"); const fs = require("fs");
(async () => { const b = await chromium.launch({ args: ["--allow-file-access-from-files"] }); const p = await b.newPage();
  await p.goto("file://" + path.dirname(__dirname) + "/engine/index.html"); const ev = await p.evaluate(() => window.EXPORT());
  fs.writeFileSync(path.dirname(__dirname) + "/shots.json", JSON.stringify(ev)); console.log(ev.length, "inquadrature"); await b.close(); })();
