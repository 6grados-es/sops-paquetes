// Lo llama vuelta.py (expediente.py) para que el juez mire la web de verdad: una captura por lámina en ordenador
// (p-NN.png; las muy altas, en trozos p-NN-2.png…) y en móvil (m-NN.png). Escribe por la salida [texto, código] de cada lámina. Uso: node capturar.js <x.web.html> <carpeta>
const { chromium } = require('../../scripts/pw.js');
const fs = require('fs'), path = require('path'), url = require('url');
const [WEB, DIR] = process.argv.slice(2);

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  let textos = [];
  for (const [pre, width, height] of [['p', 1100, 900], ['m', 390, 844]]) {
    const dir = path.join(DIR, pre === 'p' ? 'paginas' : 'movil');
    fs.mkdirSync(dir, { recursive: true });
    const q = await b.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    await q.goto(url.pathToFileURL(path.resolve(WEB)).href, { waitUntil: 'networkidle' });
    await q.evaluate(() => document.fonts.ready);
    // lo que flota (cabecera, índice, avisos) taparía el principio de una lámina
    await q.addStyleTag({ content: '.w-arriba,.w-aviso,.w-permiso{display:none!important}html{scroll-padding:0!important}*{scroll-behavior:auto!important;scroll-margin:0!important}' });
    await q.waitForTimeout(800);
    const laminas = q.locator('main .pag.w-sec');
    const n = await laminas.count();
    // la que sigue a un encargo partido va en la web unida a la primera y queda oculta o en blanco: conserva su número, sin captura
    const ver = await laminas.evaluateAll((s) => s.map((x) => x.getBoundingClientRect().height > 0 && !!(x.innerText.trim() || x.querySelector('img,svg'))));
    for (let i = 0; i < n; i++) {
      if (!ver[i]) continue;
      const f = (k) => path.join(dir, `${pre}-${String(i + 1).padStart(2, '0')}${k ? '-' + (k + 1) : ''}.png`);
      const r = await laminas.nth(i).evaluate((e) => { const b = e.getBoundingClientRect(); return { x: b.x + scrollX, y: b.y + scrollY, width: b.width, height: b.height }; });
      // una lámina muy alta (el encargo entero) se ve ilegible en una sola imagen: va en trozos
      if (r.height <= 2400) await laminas.nth(i).screenshot({ path: f(0), animations: 'disabled' });
      else for (let k = 0, y = 0; y < r.height; k++, y += 1800) await q.screenshot({ path: f(k), fullPage: true, animations: 'disabled', clip: { ...r, y: r.y + y, height: Math.min(1800, r.height - y) } });
    }
    if (pre === 'p') textos = await laminas.evaluateAll((s, v) => s.map((x, i) => [v[i] ? x.innerText : '(Sin lámina en la web: va unida a otra.)', x.outerHTML]), ver);
    await q.close();
  }
  await b.close();
  console.log(JSON.stringify(textos));
})().catch((e) => { console.error(e.message); process.exit(1); });
