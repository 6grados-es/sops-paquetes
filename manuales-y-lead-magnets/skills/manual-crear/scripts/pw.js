// Encuentra Playwright (lo pone el instalador en ~/Manuales) y abre el Chrome o el Edge del ordenador: no baja otro navegador.
const path = require('path'), os = require('os'), fs = require('fs');
const casa = process.env.MANUALES_CASA || path.join(os.homedir(), 'Manuales');
const hay = [process.env.MANUALES_PW, path.join(casa, 'node_modules/playwright-core')].filter(Boolean).find((s) => fs.existsSync(s));
if (!hay) { console.error(`Falta Playwright. Instálalo una vez:\n  npm install --prefix "${casa}" playwright-core`); process.exit(2); }
const { chromium } = require(hay);
module.exports = { guiones: __dirname, chromium: { launch: async (o = {}) => {
  // sin ventana, si está instalado, el navegador que no es una app: así no sale y se va un icono de Chrome
  if (o.headless !== false) { try { return await chromium.launch(o); } catch (e) { /* no está: el del ordenador */ } }
  try { return await chromium.launch({ ...o, channel: 'chrome' }); } catch (e) { return chromium.launch({ ...o, channel: 'msedge' }); }
} } };
