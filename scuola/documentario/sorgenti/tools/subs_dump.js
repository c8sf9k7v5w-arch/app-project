const { chromium } = require("playwright"); const path = require("path");
(async () => { const b = await chromium.launch({ args: ["--allow-file-access-from-files"] }); const p = await b.newPage();
  await p.goto("file://" + path.dirname(__dirname) + "/engine/index.html");
  const out = await p.evaluate(([a, z]) => { const r = []; let last = null;
    for (let T = a; T < z; T += 0.04) { const sc = SCENES.find((s) => T >= s.tl.start && T < s.tl.start + s.tl.dur); const t = subtitleAt(sc.tl, T - sc.tl.start);
      if (t !== last) { r.push([T.toFixed(2), t]); last = t; } } return r; }, [+process.argv[2], +process.argv[3]]);
  out.forEach((x) => console.log(x[0], "|", x[1])); await b.close(); })();
