// Saca las fotos de una web en 1440, 1024, 768 y 390 px y avisa de lo que se rompe.
//
//   Toda la página:   node capturas.mjs <carpeta|dirección> [--salida material/capturas] [--paginas /,/precios.html]
//   Una escena:       node capturas.mjs <carpeta|dirección> --selector "#escena" [--salida carpeta]
//   Medir un relleno: añade --medir ".relleno/.frasco"  (cuánto ocupa de alto el primero dentro del segundo)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { abreNavegador, direccionDe, opciones } from './navegador.mjs';

const { sueltos, o } = opciones(process.argv.slice(2));
if (!sueltos[0]) { console.error('Uso: node capturas.mjs <carpeta|dirección> [--salida carpeta] [--selector "#escena"] [--paginas /,/otra.html]'); process.exit(2); }
const salida = String(o.salida || 'material/capturas');
mkdirSync(salida, { recursive: true });
const TAMANOS = [[1440, 900], [1024, 768], [768, 1024], [390, 844]];
const sitio = await direccionDe(sueltos[0]);
const nav = await abreNavegador();
const problemas = new Set();

async function abre(url, w, h, quieto) {
  const movil = w <= 480;
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, isMobile: movil, hasTouch: movil, reducedMotion: quieto ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', e => problemas.add(`error en la consola: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !/favicon\.ico/.test(m.location().url || '')) problemas.add(`error en la consola: ${m.text()} ${m.location().url || ''}`); });
  const r = await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
  if (r && r.status() >= 400) problemas.add(`${url} responde ${r.status()}`);
  // Recorre la página una vez para que carguen las fotos perezosas.
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 60)); } scrollTo({ top: 0, behavior: 'instant' }); });
  await page.waitForTimeout(400);
  const d = await page.evaluate(() => ({
    meta: !!document.querySelector('meta[name="viewport"]'),
    sobra: document.documentElement.scrollWidth - innerWidth,
    rotas: [...document.images].filter(i => i.complete && !i.naturalWidth && i.getAttribute('src')).map(i => i.getAttribute('src')),
  }));
  if (!d.meta) problemas.add('falta <meta name="viewport">: en el móvil la web se ve diminuta');
  if (d.sobra > 1) problemas.add(`a ${w} px se puede arrastrar de lado (sobran ${d.sobra} px)`);
  d.rotas.forEach(s => problemas.add(`foto rota: ${s}`));
  return { page, ctx };
}

// Junta varias fotos en una sola imagen, una fila por cada lista.
async function hoja(filas, archivo, alto) {
  const ctx = await nav.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await ctx.newPage();
  const foto = (ruta) => {
    const nombre = basename(ruta), datos = readFileSync(ruta).toString('base64');
    return `<figure><img alt="${nombre}" src="data:image/png;base64,${datos}"><figcaption>${nombre}</figcaption></figure>`;
  };
  const tiras = filas.map((fila) => `<section>${fila.map(foto).join('')}</section>`).join('');
  const estilo = `body{margin:0;width:max-content;background:#333;color:#ddd;font:12px sans-serif}section{display:flex;align-items:flex-start;gap:8px;padding:8px}figure{margin:0}img{display:block;height:${alto}px}`;
  await page.setContent(`<style>${estilo}</style>${tiras}`);
  await page.screenshot({ path: archivo, fullPage: true });
  await ctx.close();
}

const hechas = [];
if (o.selector) {
  const filas = [[], [], []];
  for (const [i, [w, h]] of TAMANOS.entries()) {
    const { page, ctx } = await abre(sitio.url, w, h, false);
    const caja = await page.$eval(o.selector, e => ({ top: e.getBoundingClientRect().top + scrollY, alto: e.offsetHeight })).catch(() => null);
    if (!caja) { console.error(`No encuentro ${o.selector} en la página.`); await nav.close(); sitio.cerrar(); process.exit(2); }
    // Al medir se mira además el final (100 %), que es donde se lee la cifra; no entra en la hoja.
    for (const [j, p] of [0.10, 0.45, 0.80, ...(o.medir ? [1] : [])].entries()) {
      await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), caja.top + Math.max(0, caja.alto - h) * p);
      await page.waitForTimeout(500);
      const a = join(salida, `cap-${String(Math.round(p * 100)).padStart(2, '0')}-${i + 1}-${w}.png`);
      if (filas[j]) { await page.screenshot({ path: a }); filas[j].push(a); hechas.push(a); }
      if (o.medir) {
        const [dentro, fuera] = String(o.medir).split('/');
        const pct = await page.evaluate(([a, b]) => { const x = document.querySelector(a), y = document.querySelector(b); if (!x || !y) return null; const i = x.getBoundingClientRect(), r = y.getBoundingClientRect(); return 100 * Math.max(0, Math.min(i.bottom, r.bottom) - Math.max(i.top, r.top)) / r.height; }, [dentro, fuera]);
        console.log(pct === null ? `medir: no encuentro ${o.medir}` : `medida a ${w} px y ${Math.round(p * 100)} %: ${dentro} ocupa el ${pct.toFixed(1)} % de ${fuera}`);
      }
    }
    await ctx.close();
  }
  await hoja(filas, join(salida, 'hoja.png'), 380);
  console.log(`${hechas.length} capturas y la hoja: ${resolve(salida, 'hoja.png')}`);
} else {
  const paginas = String(o.paginas || '').split(',').filter(Boolean);
  const urls = paginas.length ? paginas.map(p => new URL(p.replace(/^\//, ''), sitio.url).href) : [sitio.url];
  for (const [n, url] of urls.entries()) {
    const pre = urls.length > 1 ? `p${n + 1}-` : '';
    const enteras = [];
    for (const [w, h] of TAMANOS) {
      // Página completa pidiendo menos movimiento: así se ve cómo acaba cada cosa.
      const q = await abre(url, w, h, true);
      const a = join(salida, `${pre}entera-${w}.png`);
      await q.page.screenshot({ path: a, fullPage: true }); enteras.push(a); hechas.push(a);
      await q.ctx.close();
      // Con movimiento, a varias alturas del scroll.
      const { page, ctx } = await abre(url, w, h, false);
      const trozos = [];
      for (const p of [0, 0.25, 0.5, 0.75, 1]) {
        await page.evaluate(p => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * p, behavior: 'instant' }), p);
        await page.waitForTimeout(400);
        const b = join(salida, `${pre}scroll-${w}-${String(Math.round(p * 100)).padStart(3, '0')}.png`);
        await page.screenshot({ path: b }); trozos.push(b); hechas.push(b);
      }
      await ctx.close();
      await hoja([trozos], join(salida, `${pre}hoja-scroll-${w}.png`), 420);
    }
    await hoja([enteras], join(salida, `${pre}hoja.png`), 1400);
    console.log(`Página ${url}: mira ${resolve(salida, pre + 'hoja.png')} y las ${pre}hoja-scroll-*.png`);
  }
}
await nav.close(); sitio.cerrar();
writeFileSync(join(salida, 'avisos.txt'), [...problemas].join('\n') + '\n');
console.log(problemas.size ? `AVISOS (${problemas.size}):\n- ${[...problemas].join('\n- ')}` : 'Sin avisos. Aun así, mira las fotos una a una.');
