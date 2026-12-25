// Capturas de encargos.csv (de la prueba real) abierto como texto en Chrome.
const { chromium } = require(process.env.HOME + '/Manuales/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 660, height: 300 }, deviceScaleFactor: 3 });
for (const i of [1, 2, 3]) { await p.goto(require('url').pathToFileURL(__dirname + `/encargos-${i}.txt`).href);
  const q = await p.evaluate(() => { const r = document.querySelector('pre').getBoundingClientRect(); return { x: 0, y: 0, width: 660, height: Math.ceil(r.bottom) + 8 }; });
  await p.screenshot({ path: __dirname + `/encargos-${i}.png`, clip: q }); }
await b.close(); })();
