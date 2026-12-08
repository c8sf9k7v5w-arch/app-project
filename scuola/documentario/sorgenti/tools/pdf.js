const { chromium } = require("playwright"); const path = require("path");
(async () => { const b = await chromium.launch({ args: ["--allow-file-access-from-files"] }); const p = await b.newPage();
  const R = path.dirname(__dirname); await p.goto("file://" + R + "/out/scheda.html"); await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: R + "/out/Induzione_scheda_e_fonti.pdf", format: "A4", printBackground: true,
    displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#888"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
  await b.close(); })();
