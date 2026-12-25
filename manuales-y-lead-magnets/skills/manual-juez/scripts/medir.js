// Guion del juez (⚙️ de la skill manual-juez): mide lo medible de un manual antes de llamar a la IA.
// Uso (fuera del sandbox): node medir.js <manual.html o .final.html> <manual.pdf> [salida.json]
// Imprime un resumen y deja el detalle en JSON. Sale con código 1 si falla algún 🔴.
const path = require('path');
const fs = require('fs');
const { execFileSync, spawnSync } = require('child_process');
const os = require('os');
const { chromium, guiones } = require('../../manual-crear/scripts/pw.js');

// Lo de la carpeta del manual se lee junto al HTML: el PDF puede estar fuera (vuelta.py --exportar).
// Lo que no puede salir: privado.txt en la carpeta del manual o en la de arriba, una expresión por línea («Aa:» delante = distingue mayúsculas).
function reglasPrivadas(html) {
  const c = path.dirname(path.resolve(html)), fich = [path.join(c, 'privado.txt'), path.join(path.dirname(c), 'privado.txt')].filter((f) => fs.existsSync(f));
  if (!fich.length) return null;
  return fich.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n')).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.startsWith('Aa:') ? new RegExp(l.slice(3)) : new RegExp(l, 'i'));
}

// «-enc UTF-8»: el pdftotext que trae Git para Windows escribe en Latin-1 si no se le dice.
function sh(cmd, args) { return execFileSync(cmd, cmd === 'pdftotext' ? ['-enc', 'UTF-8', ...args] : args, { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); }
// Una sola forma de comparar palabras (sin tildes, mayúsculas ni signos) y otra de limpiar lo que sale del PDF.
const norm = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const limpio = (t) => String(t).normalize('NFKC').replace(/\s+/g, ' ');

// Texto (sin etiquetas) y dibujos grandes de una página de un HTML de manual: para ver si dos manuales llevan la misma página (F8, R14).
function contenidoPagina(ch) {
  const txt = ch.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
  return { txt, svgs: (ch.match(/<svg[\s\S]*?<\/svg>/g) || []).filter(s => s.length > 1500).map(s => s.replace(/\s+/g, ' ')), prompt: /data-pieza="prompt"/.test(ch) };
}

(async () => {
  const [html, pdf, salida] = process.argv.slice(2);
  if (!html || !pdf) { console.error('Uso: node medir.js <html> <pdf> [salida.json]'); process.exit(2); }
  const r = { html, pdf, rojos: [], amarillos: [], datos: {} };
  // Antes del primer juez, lo que más se repite es rojo; al reparar solo avisa, para no cambiar la vara a mitad.
  const primera = !fs.readdirSync(path.dirname(path.resolve(html))).some(f => /^fallos-final\d+\.json$/.test(f));
  const falla = (rojo, casilla, txt) => (rojo ? r.rojos : r.amarillos).push(`${casilla}: ${txt}`);

  // ---------- HTML ----------
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage({ viewport: { width: 1000, height: 1400 } });
  await p.goto(require('url').pathToFileURL(path.resolve(html)).href, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const m = await p.evaluate(() => {
    const visible = i => { let w = i.getBoundingClientRect(); w = { left: w.left, right: w.right, top: w.top, bottom: w.bottom }; for (let e = i.parentElement; e; e = e.parentElement) { const cs = getComputedStyle(e); if ((cs.overflow + cs.overflowX + cs.overflowY).includes('hidden') || (cs.overflow + cs.overflowX + cs.overflowY).includes('clip')) { const c = e.getBoundingClientRect(); w = { left: Math.max(w.left, c.left), right: Math.min(w.right, c.right), top: Math.max(w.top, c.top), bottom: Math.min(w.bottom, c.bottom) }; } } return w; };
    const encimaDeImagen = (el, pag) => { const q = el.getBoundingClientRect(); return [...pag.querySelectorAll('img,canvas')].some(i => { const w = visible(i); return w.right > w.left && w.bottom > w.top && q.left < w.right - 2 && q.right > w.left + 2 && q.top < w.bottom - 2 && q.bottom > w.top + 2; }); };
    const pags = [...document.querySelectorAll('.pag')];
    return pags.map((pg, i) => {
      const R = pg.getBoundingClientRect();
      const out = { n: i + 1, sinChequeo: pg.classList.contains('sin-chequeo'), fuera: 0, cortados: [], solapes: [], contraste: [], tablas: pg.querySelectorAll('table').length,
        mermaid: /^\s*(?:graph\s+(?:TD|LR|TB|RL)|flowchart\s+(?:TD|LR|TB|RL)|sequenceDiagram|stateDiagram(?:-v2)?)\b/m.test([...pg.querySelectorAll('.mermaid,pre,p')].filter(e => !e.querySelector('svg')).map(e => e.textContent).join('\n')), pre: pg.querySelectorAll('pre,code,.prompt').length,
        imgs: [...pg.querySelectorAll('img')].filter(im => { const q = im.getBoundingClientRect(); return q.width * q.height > 1500; }).length,
        piezas: [...pg.querySelectorAll('[data-pieza]')].map(e => e.dataset.pieza),
        svgs: pg.querySelectorAll('svg').length, texto: pg.innerText.trim().length };
      // palabras y frases, sin contar el código
      const prosa = []; const codigo = 'pre,code,.prompt,svg,[data-pieza*="prompt"],[data-pieza*="codigo"]';
      pg.querySelectorAll('p,li,h1,h2,h3,h4,blockquote,figcaption').forEach(e => { if (!e.closest(codigo) && !e.querySelector('p,li')) prosa.push(e.innerText.replace(/\s+/g, ' ').trim()); });
      out.codigoPag = !!pg.querySelector('pre,.prompt,[data-pieza*="prompt"],[data-pieza*="codigo"]');
      out.promptPag = !!pg.querySelector('.prompt,[data-pieza*="prompt"]');
      out.promptTxt = [...pg.querySelectorAll('.prompt')].map(e => e.textContent).join('\n');
      // página de prompt de verdad: el prompt es al menos el 40 % de sus palabras; un recuadro pequeño dentro de una página de pasos no la hace «página del prompt» para E1
      out.promptPrincipal = out.promptPag && (out.promptTxt.match(/[\p{L}\d]+/gu) || []).length >= .4 * (pg.textContent.match(/[\p{L}\d]+/gu) || []).length;
      out.partidas = [...pg.querySelectorAll('pre,code')].filter(e => !e.closest('svg') && !(e.tagName === 'CODE' && e.parentElement.closest('pre')) && !e.closest('.prompt,[data-pieza*="prompt"]')).map(e => { const ts = []; const w2 = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w2.nextNode()) { const r = document.createRange(); r.selectNodeContents(w2.currentNode); [...r.getClientRects()].forEach(q => { if (q.width > 1) ts.push(q.top); }); } ts.sort((x, y) => x - y); let filas = ts.length ? 1 : 0; for (let k = 1; k < ts.length; k++) if (ts[k] - ts[k - 1] > 4) filas++; const lin = e.textContent.split('\n').filter(l => l.trim()); const src = lin.length; const ordenes = lin.filter(l => /^\s*(\$|sudo|cd|git|npm|npx|node|brew|curl|wget|winget|vercel|gh|supabase|stripe|python3?|pip3?|pipx|Invoke-|Get-|Set-|Select-|New-|Remove-|mkdir|ls|cat|echo|printf|export|open|chmod|xcode-select|\/|\.\/|&)/.test(l)).length; return ordenes * 2 >= src && filas > src ? e.textContent.trim().split('\n')[0].slice(0, 40) : null; }).filter(Boolean);
      out.dolar = [...pg.querySelectorAll('pre,code,.orden')].filter(e => !e.closest('svg') && !e.closest('.prompt,[data-pieza*="prompt"]')).map(e => e.textContent).filter(t => /^\s*\$\s/m.test(t)).map(t => t.trim().slice(0, 40));
      out.palabras = (() => { const k = pg.cloneNode(true); k.querySelectorAll(codigo + ',.pie,style,script').forEach(e => e.remove()); return (k.textContent.match(/[\p{L}\d]+/gu) || []).length; })();
      out.largas = prosa.flatMap(t => t.split(/(?<=[.!?…])\s+/)).filter(f => (f.match(/[\p{L}\d]+/gu) || []).length > 25).map(f => f.slice(0, 50));
      out.cajas3 = (() => { const caja = h => { const cs = getComputedStyle(h); if (cs.display === 'none' || cs.position === 'fixed') return null; const q = h.getBoundingClientRect(); if (q.width < 70 || q.height < 30 || q.width > R.width * .8 || (h.innerText || '').trim().length < 6) return null; const conFondo = !/rgba?\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor), lados = ['Top', 'Bottom', 'Left', 'Right'].filter(k => parseFloat(cs['border' + k + 'Width']) > 0 && cs['border' + k + 'Style'] !== 'none').length; return conFondo || lados >= 3 ? q : null; };
        const vistas = new Set(), cajas = []; pg.querySelectorAll('*').forEach(e => { if (e.closest('svg,.prompt,pre,.pie')) return; const q = caja(e); if (!q) return; const clave = [q.left, q.top, q.width, q.height].map(v => Math.round(v / 3)).join('|'); if (!vistas.has(clave)) { vistas.add(clave); cajas.push(q); } });
        const flechas = [...pg.querySelectorAll('svg')].filter(v => !v.parentElement.closest('svg') && !v.closest('.pie')).map(v => v.getBoundingClientRect()); let peor = 0;
        for (const a of cajas) for (const eje of ['top', 'left']) { const g = cajas.filter(c => Math.abs(c.width - a.width) < 3 && Math.abs(c.height - a.height) < 3 && Math.abs(c[eje] - a[eje]) < 3); if (g.length < 3 || g.length <= peor) continue;
          g.sort((x, y) => eje === 'top' ? x.left - y.left : x.top - y.top); let unidas = 0; for (let i = 1; i < g.length; i++) { const d0 = eje === 'top' ? g[i - 1].right : g[i - 1].bottom, d1 = eje === 'top' ? g[i].left : g[i].top; if (flechas.some(f => eje === 'top' ? f.left >= d0 - 6 && f.right <= d1 + 6 && f.top < g[i].bottom && f.bottom > g[i].top : f.top >= d0 - 6 && f.bottom <= d1 + 6 && f.left < g[i].right && f.right > g[i].left)) unidas++; }
          if (unidas < g.length - 1) peor = g.length; }
        return peor >= 3 ? `${peor} cajas iguales` : 0; })();
      out.columna = (() => { const N = [];
        pg.querySelectorAll('*').forEach(e => { if (e.closest('.pie,.prompt,pre,code') || (e.children.length && e.tagName.toLowerCase() !== 'text') || !/^\d{1,2}[.)]?$/.test(e.textContent.trim())) return; const q = e.getBoundingClientRect(); if (q.width) N.push({ n: parseInt(e.textContent, 10), x: q.left + q.width / 2, y: q.top + q.height / 2 }); });
        pg.querySelectorAll('ol').forEach(o => { if (getComputedStyle(o.firstElementChild || o).listStyleType !== 'decimal') return; [...o.children].forEach((l, k) => { const q = l.getBoundingClientRect(); N.push({ n: k + 1, x: q.left, y: q.top }); }); });
        let mejor = 0; for (const a of N) { if (a.n !== 1) continue; let u = a, k = 1; for (;;) { const b = N.filter(c => c.n === u.n + 1 && Math.abs(c.x - a.x) < 8 && c.y > u.y + 12).sort((c, d) => c.y - d.y)[0]; if (!b) break; u = b; k++; } mejor = Math.max(mejor, k); }
        return mejor; })();

      pg.querySelectorAll('*').forEach(e => { if (e.closest('.pie')) return; const q = e.getBoundingClientRect(); if (q.height && q.bottom > R.bottom - 11 * 3.78) out.fuera = Math.max(out.fuera, Math.round(q.bottom - (R.bottom - 11 * 3.78))); if (q.width && q.right > R.right + 1) out.fuera = Math.max(out.fuera, Math.round(q.right - R.right)); });
      const hojas = [];
      const tw = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT);
      while (tw.nextNode()) { const t = tw.currentNode; if (!t.textContent.trim()) continue; const el = t.parentElement; if (el.closest('svg')) continue; const rg = document.createRange(); rg.selectNodeContents(t); [...rg.getClientRects()].forEach(q => { if (q.width > 2 && q.height > 2) hojas.push({ el, q, t: t.textContent.trim().slice(0, 40) }); }); }
      pg.querySelectorAll('*').forEach(e => { const cs = getComputedStyle(e); if ((cs.overflow + cs.overflowX + cs.overflowY).includes('hidden') && e !== pg && !e.querySelector('img,svg,canvas') && e.innerText && e.innerText.trim() && (e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 3)) out.cortados.push((e.className || e.tagName) + ': «' + e.innerText.trim().slice(0, 40) + '»'); });
      // y dentro de un dibujo: un <text> que se sale del recuadro de su SVG sale cortado
      pg.querySelectorAll('svg text').forEach(t => { const v = t.closest('svg'); if (getComputedStyle(v).overflow === 'visible' || !t.textContent.trim()) return; const q = t.getBoundingClientRect(), w = v.getBoundingClientRect(); if (q.width && (q.right > w.right + 2 || q.left < w.left - 2 || q.bottom > w.bottom + q.height * .35 || q.top < w.top - q.height * .35)) out.cortados.push('dibujo: «' + t.textContent.trim().slice(0, 40) + '»'); });
      for (let a = 0; a < hojas.length; a++) for (let c = a + 1; c < hojas.length; c++) {
        const A = hojas[a], C = hojas[c]; if (A.el === C.el || A.el.contains(C.el) || C.el.contains(A.el)) continue;
        const ix = Math.min(A.q.right, C.q.right) - Math.max(A.q.left, C.q.left), iy = Math.min(A.q.bottom, C.q.bottom) - Math.max(A.q.top, C.q.top);
        if (ix > 4 && iy > Math.min(A.q.height, C.q.height) * .35) out.solapes.push(`«${A.t}» / «${C.t}»`);
      }
      out.letraMarca = [...new Set(hojas.filter(({ el }) => parseFloat(getComputedStyle(el).fontSize) < 13.2 && encimaDeImagen(el, pg)).map(x => `«${x.t.slice(0, 20)}»`))].slice(0, 5);
      // letra de las marcas dentro de un svg con captura, ya escalada (R16)
      out.marcasCirculo = 0; out.marcasOtras = 0; out.marcasNumero = 0;
      pg.querySelectorAll('svg').forEach(v => { if (!v.querySelector('image') && !(v.parentElement && v.parentElement.querySelector('img'))) return; /* la captura va dentro del svg o a su lado */ const vb = v.viewBox && v.viewBox.baseVal; const k = vb && vb.width ? v.getBoundingClientRect().width / vb.width : 1;
        v.querySelectorAll('text').forEach(t => { if (!t.textContent.trim()) return; if (/^\d{1,2}$/.test(t.textContent.trim())) out.marcasNumero++; const px = parseFloat(getComputedStyle(t).fontSize) * k; if (px < 13.3) out.letraMarca.push(`«${t.textContent.trim().slice(0, 20)}» a ${(px * .75).toFixed(1)} pt`); });
        const iw = [...v.querySelectorAll('image')].map(im => im.getBBox()); const rects = [...v.querySelectorAll('rect,polygon')].filter(e => { const q = e.getBBox(); return !iw.some(w => Math.abs(q.width - w.width) < 4 && Math.abs(q.height - w.height) < 4); }).length;
        if (v.querySelectorAll('circle,ellipse').length && !rects) out.marcasCirculo++; else if (rects || v.querySelector('line,path')) out.marcasOtras++; });
      out.letraMarca = [...new Set(out.letraMarca)].slice(0, 6);
      out.chips = [];
      if (out.imgs || pg.querySelector('.cap')) pg.querySelectorAll('*').forEach(e => { if (e.closest('.pie,.prompt')) return; const own = [...e.childNodes].filter(x => x.nodeType === 3).map(x => x.textContent).join('').trim(); if (own.length !== 1 || !/[A-Za-z0-9]/.test(own)) return;
        if (e.closest('svg')) { const v = e.closest('svg'); if (e.tagName.toLowerCase() !== 'text' || !v.querySelector('circle,ellipse')) return; const vb = v.viewBox && v.viewBox.baseVal, k = vb && vb.width ? v.getBoundingClientRect().width / vb.width : 1, pt = parseFloat(getComputedStyle(e).fontSize) * k * .75; if (pt < 9.95) out.chips.push(`«${own}» a ${pt.toFixed(1)} pt`); return; }
        const cs = getComputedStyle(e), q = e.getBoundingClientRect(), br = parseFloat(cs.borderTopLeftRadius) || 0, redondo = /%/.test(cs.borderTopLeftRadius) ? br >= 40 : br >= Math.min(q.width, q.height) * .4, pt = parseFloat(cs.fontSize) * .75;
        if (redondo && q.width > 0 && pt < 9.95) out.chips.push(`«${own}» a ${pt.toFixed(1)} pt`); });
      out.chips = [...new Set(out.chips)].slice(0, 6);
      out.desborda = [];
      pg.querySelectorAll('svg').forEach(v => { if (v.closest('.pie') || (v.parentElement && v.parentElement.closest('svg')) || v.getBoundingClientRect().width < 150) return;
        const f = [...v.querySelectorAll('rect,circle,ellipse,polygon,path')].filter(e => (e.tagName !== 'path' || /z\s*$/i.test(e.getAttribute('d') || '')) && !e.closest('defs,clipPath,mask,symbol')).map(e => ({ e, q: e.getBoundingClientRect(), v: getComputedStyle(e).stroke !== 'none' || getComputedStyle(e).fill !== 'none' })).filter(c => c.v && c.q.width > 40 && c.q.height > 20);
        const dentro = (c, x, y) => { try { const M = c.e.getScreenCTM(); return c.e.isPointInFill(new DOMPoint(x, y).matrixTransform(M.inverse())); } catch { return true; } };
        v.querySelectorAll('text').forEach(t => { if (t.querySelector('tspan[y],tspan[dy]') || !t.textContent.trim()) return; const n = t.getComputedTextLength(), b = t.getBBox(), M = t.getScreenCTM(); if (!n || !M) return;
          const en = k => new DOMPoint(b.x + b.width * k, b.y + b.height * .55).matrixTransform(M), [a, c, d] = [en(0.01), en(.5), en(.99)], w = Math.hypot(d.x - a.x, d.y - a.y), alto = b.height * Math.hypot(M.c, M.d); if (w < 14) return;
          const g = f.filter(k => k.q.height > alto && dentro(k, c.x, c.y)).sort((x, y) => x.q.width * x.q.height - y.q.width * y.q.height)[0]; if (!g || w > g.q.width * 1.8) return;
          if (Math.abs(c.x - (g.q.left + g.q.width / 2)) < g.q.width * .15 && !dentro(g, a.x, a.y) && !dentro(g, d.x, d.y)) out.desborda.push(`«${t.textContent.trim().slice(0, 28)}» (${Math.round(w)} px en una figura de ${Math.round(g.q.width)})`); }); });
      // blanco al pie (D2): de lo último dibujado a la línea del pie
      out.blanco = (() => { const pieImg = [...pg.querySelectorAll('img')].find(im => { const q = im.getBoundingClientRect(); return q.height > 0 && q.height < 18 * 3.78 && q.width > R.width * .5 && R.bottom - q.bottom < 15 * 3.78; }); /* en las páginas del encargo el pie va como imagen */ const pie = pg.querySelector('.pie') || pieImg, tope = pie ? pie.getBoundingClientRect().top : R.bottom - 11 * 3.78; let ult = R.top;
        const vio = q => { if (q.width > 1 && q.height > 1 && q.bottom > ult) ult = q.bottom; };
        const t2 = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT);
        while (t2.nextNode()) { const t = t2.currentNode; if (!t.textContent.trim() || t.parentElement.closest('.pie,svg')) continue; const g = document.createRange(); g.selectNodeContents(t); [...g.getClientRects()].forEach(vio); }
        pg.querySelectorAll('img,canvas,video').forEach(e => { if (e !== pieImg && !e.closest('.pie')) vio(e.getBoundingClientRect()); });
        pg.querySelectorAll('svg').forEach(v => { if (v.closest('.pie') || (v.parentElement && v.parentElement.closest('svg'))) return; const V = v.getBoundingClientRect(); v.querySelectorAll('text,path,rect,circle,ellipse,line,polygon,polyline,image').forEach(e => { const q = e.getBoundingClientRect(); if (!q.width && !q.height) return; const cs = getComputedStyle(e); if (e.tagName === 'rect' && q.width * q.height > .8 * V.width * V.height && (cs.fill === 'none' || /255, 255, 255/.test(cs.fill)) && (cs.stroke === 'none' || !+cs.strokeWidth)) return; vio(q); }); });
        pg.querySelectorAll('*').forEach(e => { if (e === pg || e.closest('.pie,svg')) return; const cs = getComputedStyle(e); const conFondo = !/rgba?\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor), conBorde = ['Top', 'Bottom', 'Left', 'Right'].some(k => parseFloat(cs['border' + k + 'Width']) > 0 && cs['border' + k + 'Style'] !== 'none'); if (conFondo || conBorde) { const q = e.getBoundingClientRect(); if (q.width < R.width * .95) vio(q); } });
        return { px: Math.round(tope - ult), pct: +((tope - ult) / R.height * 100).toFixed(1) }; })();
      // marcas sobre capturas: tipos (G3) y si se tocan entre sí o con el borde (J1)
      out.marcasTipos = []; out.marcasCerca = []; out.marcasBorde = [];
      if (!out.promptPag) pg.querySelectorAll('img').forEach(im => { const qi = im.getBoundingClientRect(); if (qi.width * qi.height < 40000 || im.closest('.pie') || !im.parentElement) return; const tipos = new Set(), cajas = [];
        [...im.parentElement.children].forEach(e => { if (e === im) return; const cs = getComputedStyle(e), v = e.tagName.toLowerCase() === 'svg' ? e : e.querySelector('svg');
          if (v) { if (v.querySelector('line,polyline,polygon,path')) tipos.add('flecha'); if (v.querySelector('rect')) tipos.add('rectángulo'); if (v.querySelector('circle,ellipse')) tipos.add('pin'); return; }
          if (cs.position !== 'absolute') return; const q = e.getBoundingClientRect(); if (!q.width) return; const txt = e.textContent.trim(), br = cs.borderTopLeftRadius, rad = /%/.test(br) ? parseFloat(br) * Math.min(q.width, q.height) / 100 : parseFloat(br) || 0;
          if (/^\d{1,2}$/.test(txt)) out.marcasNumero++; if (rad >= Math.min(q.width, q.height) * .4 && txt.length <= 3) tipos.add('pin'); else if (!txt && ['Top', 'Left'].some(k => parseFloat(cs['border' + k + 'Width']) > 0)) tipos.add('rectángulo'); else if (!txt || /^[→←↑↓↗↘]/.test(txt)) tipos.add('flecha');
          cajas.push({ q, t: txt.slice(0, 24) });
          if (txt && q.left < qi.right && q.right > qi.left && q.top < qi.bottom && q.bottom > qi.top) { const ds = [['arriba', q.top - qi.top], ['abajo', qi.bottom - q.bottom], ['izquierda', q.left - qi.left], ['derecha', qi.right - q.right]].filter(([, d]) => d < 4.6 && d > -q.height); if (ds.length) out.marcasBorde.push(`«${txt.slice(0, 24)}» a ${Math.round(ds[0][1] * 250 / 96)} px del borde ${ds[0][0]} de su captura`); } });
        out.marcasTipos.push(...tipos);
        for (let a = 0; a < cajas.length; a++) for (let c = a + 1; c < cajas.length; c++) { const A = cajas[a].q, C = cajas[c].q, gx = Math.max(A.left - C.right, C.left - A.right), gy = Math.max(A.top - C.bottom, C.top - A.bottom), d = gx > 0 && gy > 0 ? Math.hypot(gx, gy) : Math.max(gx, gy); if (d < 11.9) out.marcasCerca.push(`«${cajas[a].t}» y «${cajas[c].t}» a ${Math.max(0, Math.round(d * 250 / 96))} px`); } });
      out.marcasTipos = [...new Set(out.marcasTipos)];
      // dibujos: texto de los svg, cajas con su aire (J1: 31 px a 250 ppp = 11,9 px) y tres o más iguales (F)
      out.svgTxt = [...pg.querySelectorAll('svg text')].map(t => t.textContent).join(' ').replace(/\s+/g, ' ').slice(0, 1500);
      out.cajaApretada = []; out.cajasSvg = 0;
      pg.querySelectorAll('svg').forEach(v => { if (v.closest('.pie') || (v.parentElement && v.parentElement.closest('svg'))) return; const V = v.getBoundingClientRect(); if (V.width < 150) return;
        const tx = [...v.querySelectorAll('text')].filter(t => t.textContent.trim()).map(t => ({ q: t.getBoundingClientRect(), s: t.textContent.trim().slice(0, 28) })).filter(t => t.q.width > 2);
        const cajas = [...v.querySelectorAll('rect,path,polygon')].filter(e => (e.tagName !== 'path' || /z\s*$/i.test(e.getAttribute('d') || '')) && !e.closest('defs,clipPath,mask')).map(e => ({ q: e.getBoundingClientRect() })).filter(c => c.q.width > 70 && c.q.height > 34 && c.q.width < V.width * .95 && c.q.height < V.height * .95);
        const propias = new Map(cajas.map(c => [c, []])); tx.forEach(t => { const d = cajas.filter(c => t.q.left >= c.q.left - 2 && t.q.right <= c.q.right + 2 && t.q.top >= c.q.top - 2 && t.q.bottom <= c.q.bottom + 2).sort((a, b) => a.q.width * a.q.height - b.q.width * b.q.height)[0]; if (d) propias.get(d).push(t); });
        const llenas = [];
        propias.forEach((ts, c) => { if (!ts.length) return; const g = Math.min(...ts.map(t => t.q.left - c.q.left), ...ts.map(t => c.q.right - t.q.right)); if (g < 11.9) out.cajaApretada.push(`«${[...ts].sort((a, b) => b.q.width - a.q.width)[0].s}» a ${Math.max(0, Math.round(g * 250 / 96))} px`); if (ts.length >= 2 || ts.some(t => t.s.length > 24)) llenas.push(c.q); });
        llenas.forEach(a => { const n = llenas.filter(b => Math.abs(b.width - a.width) <= a.width * .08 && Math.abs(b.height - a.height) <= a.height * .08).length; out.cajasSvg = Math.max(out.cajasSvg, n); }); });
      out.cajaApretada = out.cajaApretada.slice(0, 5);
      // círculos aplastados (R17)
      out.aplastados = [];
      pg.querySelectorAll('svg circle').forEach(e => { if (e.closest('defs,clipPath,mask,symbol')) return; const q = e.getBoundingClientRect(), m = Math.max(q.width, q.height); if (m >= 8 && Math.abs(q.width - q.height) / m > .06) out.aplastados.push(`círculo de ${Math.round(q.width)}×${Math.round(q.height)}`); });
      pg.querySelectorAll('span,b,i,em,div').forEach(e => { if (e.closest('svg') || e.children.length || !/^(\d{1,2}|[a-z])$/i.test(e.textContent.trim())) return; const cs = getComputedStyle(e), q = e.getBoundingClientRect(), r = cs.borderTopLeftRadius, m = Math.max(q.width, q.height); if (m < 12 || cs.transform !== 'none' || !(/%/.test(r) ? parseFloat(r) >= 50 : parseFloat(r) >= m / 2)) return; if (Math.abs(q.width - q.height) / m > .12) out.aplastados.push(`marca «${e.textContent.trim()}» de ${Math.round(q.width)}×${Math.round(q.height)}`); });
      out.aplastados = [...new Set(out.aplastados)].slice(0, 4);
      // emojis distintos dibujados en la página, texto resaltado y rótulo de paso (F1, C4, C1)
      { const RE = /(?![0-9#*©®™✓✔✗✘→←↑↓↔★☆●○■□▶◀⚠])\p{Extended_Pictographic}/gu; const t = [...pg.querySelectorAll('*')].filter(e => !e.closest('.pie,pre,code,.prompt')).flatMap(e => [...e.childNodes].filter(x => x.nodeType === 3).map(x => x.textContent)).join(' '); out.emojis = new Set(t.match(RE) || []).size; }
      out.resalta = [...pg.querySelectorAll('b,strong,u,mark,em,span,tspan')].filter(e => !e.closest('.pie,pre,code,.prompt,h1,h2,h3,.ceja') && e.textContent.trim().length > 3).filter(e => { const cs = getComputedStyle(e), pa = getComputedStyle(e.parentElement); return (+cs.fontWeight >= 600 && +pa.fontWeight < 600) || (/underline/.test(cs.textDecorationLine) && !/underline/.test(pa.textDecorationLine)) || (cs.borderBottomStyle !== 'none' && parseFloat(cs.borderBottomWidth) > 0 && cs.display === 'inline') || (cs.backgroundImage !== 'none' && cs.display === 'inline') || (e.tagName === 'MARK'); }).length;
      // marcas con número junto a una captura (R17: letras; los números son de los pasos), estén donde estén en el HTML
      { const cajas = [...pg.querySelectorAll('img')].map(im => im.closest('.fig,figure') || im).filter(f => { const q = f.getBoundingClientRect(); return q.width * q.height >= 40000 && !f.closest('.pie'); }).map(f => f.getBoundingClientRect());
        if (cajas.length) pg.querySelectorAll('span,div,b,i,em').forEach(e => { if (e.children.length || e.closest('svg,.pie')) return; if (!/^\d{1,2}$/.test(e.textContent.trim())) return; const q = e.getBoundingClientRect(); if (!q.width) return; if (cajas.some(c => q.right > c.left - 23 && q.left < c.right + 23 && q.bottom > c.top - 23 && q.top < c.bottom + 23)) out.marcasNumero++; }); }
      // flujo de círculos numerados dibujado aparte en una página con captura (G3, R17)
      if ([...pg.querySelectorAll('img')].some(im => { const q = im.getBoundingClientRect(); return q.width * q.height >= 40000 && !im.closest('.pie'); })) pg.querySelectorAll('svg').forEach(v => { if (v.querySelector('image') || v.closest('.pie') || (v.parentElement && v.parentElement.querySelector('img')) || v.getBoundingClientRect().width < 300) return; const d = [...v.querySelectorAll('text')].map(t => t.textContent.trim()).filter(t => /^[1-9]$/.test(t)); if (['1', '2', '3'].every(x => d.includes(x))) out.marcasNumero += d.length; });
      // ventana dibujada (tres puntos en fila arriba): si se repite de página en página, es la misma pieza (F6, R15)
      out.ventana = [...pg.querySelectorAll('svg:not(.hilo)')].some(v => { if (v.closest('.pie')) return false; const p = [...v.querySelectorAll('circle,path')].map(e => e.getBoundingClientRect()).filter(q => q.width >= 4 && q.width <= 18 && Math.abs(q.width - q.height) < 1.5); return p.some(a => { const f = p.filter(b => Math.abs(b.top - a.top) < 1.5 && Math.abs(b.width - a.width) < 1.5 && b.left > a.left && b.left - a.left < a.width * 4.5); return f.length === 2; }); });
      out.pantalla = [...pg.querySelectorAll('img,svg image')].some(e => { if (e.closest('.pie')) return false; const q = e.getBoundingClientRect(); return q.width * q.height >= 15000; });
      // título (F8) y direcciones web, que no deben partirse (E2a)
      out.titulo =((pg.querySelector('h1,h2') || {}).innerText || '').replace(/\s+/g, ' ').trim();
      out.urls = [...new Set(((pg.innerText || '') + '\n' + [...pg.querySelectorAll('svg text')].map(t => t.textContent).join('\n')).match(/(?:https?:\/\/)?(?:[a-z0-9][a-z0-9-]*\.)+(?:com|es|io|dev|app|org|net|ai|co|eu|me)\b(?:\/[A-Za-z0-9._~\-\/%?=&#@+]*)?/gi) || [])].map(u => u.replace(/[.,;:)]+$/, '')).filter(u => u.length > 5);
      // la portada (A2): cifra de 60 pt o más, o una sola imagen que manda (trazo grueso y a ≥ 40 % del alto de la hoja)
      if (i === 0) { let cifra = 0, trazo = 0, alto = 0; pg.querySelectorAll('*').forEach(e => { if (e.closest('.pie')) return; const own = [...e.childNodes].filter(x => x.nodeType === 3).map(x => x.textContent).join('').trim(); if (own && /\d/.test(own)) { let fs = parseFloat(getComputedStyle(e).fontSize); const v = e.closest('svg'); if (v) { const vb = v.viewBox.baseVal; fs *= vb && vb.width ? v.getBoundingClientRect().width / vb.width : 1; } cifra = Math.max(cifra, fs * .75); } });
        pg.querySelectorAll('svg,img').forEach(v => { const q = v.getBoundingClientRect(); alto = Math.max(alto, q.height); if (v.tagName.toLowerCase() === 'svg') { const vb = v.viewBox.baseVal, k = vb && vb.width ? q.width / vb.width : 1; v.querySelectorAll('path,line,polyline,rect,circle,ellipse,polygon').forEach(e => { const cs = getComputedStyle(e); if (cs.stroke !== 'none') trazo = Math.max(trazo, parseFloat(cs.strokeWidth) * k); }); } });
        out.portada = { cifraPt: Math.round(cifra), trazoPx150: Math.round(trazo * 1.5625), figuraPct: Math.round(alto / R.height * 100) }; }
      // lo que se acerca a menos de 10 mm del borde del papel
      out.bordePapel = [...pg.querySelectorAll('img,svg,figure,aside')].filter(e => { if (e.closest('.pie') || (e.parentElement && e.parentElement.closest('svg'))) return false; const q = e.getBoundingClientRect(); if (!q.width || q.width > R.width * .9) return false; return q.left - R.left < 37.8 - 1 || R.right - q.right < 37.8 - 1; }).map(e => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''} a ${(Math.min(e.getBoundingClientRect().left - R.left, R.right - e.getBoundingClientRect().right) / 3.78).toFixed(1)} mm`).slice(0, 4);
      // título de paso con «y»: ¿son dos? (D2)
      out.tituloY = /hecho cuando/i.test(pg.innerText) ? [...pg.querySelectorAll('h1,h2,h3')].map(h => h.innerText.replace(/\s+/g, ' ').trim()).filter(t => /\sy\s/.test(t)).slice(0, 2) : [];
      out.solapes = [...new Set(out.solapes)].slice(0, 8); out.cortados = out.cortados.slice(0, 8);
      return out;
    });
  });
  // Lo que rellena rellenar.py antes de imprimir: ni un data-pag, data-cuenta o data-lista vacío o viejo.
  const sinRellenar = await p.evaluate(() => {
    const P = [...document.querySelectorAll('.pag')];
    const num = (id) => { const a = document.querySelector(`[data-ancla="${CSS.escape(id)}"]`); return a ? P.findIndex((x) => x.contains(a)) + 1 : 0; };
    return [
      ...[...document.querySelectorAll('a[data-pag]')].filter((a) => a.textContent.trim() !== String(num(a.dataset.pag) || '')).map((a) => `data-pag="${a.dataset.pag}"`),
      ...[...document.querySelectorAll('[data-cuenta]')].filter((e) => !/^\d+$/.test(e.textContent.trim())).map((e) => `data-cuenta="${e.dataset.cuenta}"`),
      ...[...document.querySelectorAll('[data-lista]')].filter((e) => !e.querySelector('li')).map((e) => `data-lista="${e.dataset.lista}"`),
    ];
  });
  if (sinRellenar.length) falla(true, 'J2', `sin rellenar o con un ancla que no existe: ${[...new Set(sinRellenar)].slice(0, 6).join(', ')} (pasa rellenar.py y vuelve a imprimir)`);
  await b.close();
  r.datos.paginas = m;

  // ---------- PDF ----------
  const npag = +sh('pdfinfo', [pdf]).match(/Pages:\s+(\d+)/)[1];
  r.datos.npag = npag;
  if (npag !== m.length) falla(true, 'J', `el PDF tiene ${npag} páginas y el HTML ${m.length}: no son la misma versión`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'juez-'));
  const textos = [];
  for (let i = 1; i <= npag; i++) textos.push(sh('pdftotext', ['-f', String(i), '-l', String(i), '-layout', pdf, '-']));
  // OCR de cada página (lo que va dentro de las capturas)
  let ocr = [];
  const enWin = `${process.env.ProgramFiles}\\Tesseract-OCR\\tesseract.exe`, TESS = fs.existsSync(enWin) ? enWin : 'tesseract'; // en Windows no queda en el PATH
  // Si el instalador bajó el español a Manuales/tessdata, se usa esa carpeta, con ruta suelta por las tildes del usuario.
  const casa = process.env.MANUALES_CASA || path.join(os.homedir(), 'Manuales'), propio = fs.existsSync(path.join(casa, 'tessdata', 'spa.traineddata'));
  const datos = propio ? ['--tessdata-dir', 'tessdata'] : [], desde = propio ? casa : undefined;
  const lg = spawnSync(TESS, [...datos, '--list-langs'], { encoding: 'utf8', cwd: desde }), lista = `${lg.stdout}\n${lg.stderr}`, hayT = /^spa\r?$/m.test(lista) && /^eng\r?$/m.test(lista);
  try { sh('pdftoppm', ['-r', '150', '-png', pdf, path.join(tmp, 'p')]); // también en las vueltas web: una captura privada no llega a versiones/
    if (hayT) ocr = fs.readdirSync(tmp).filter(f => f.endsWith('.png')).sort().map(f => execFileSync(TESS, [path.join(tmp, f), '-', ...datos, '-l', 'spa+eng'], { cwd: desde, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }));
    else if (/<img\b|<image\b|background(-image)?\s*:[^;"}]*url\(/i.test(fs.readFileSync(html, 'utf8'))) throw new Error('sin Tesseract');
  } catch { falla(true, 'I', 'capturas sin comprobar: falta Tesseract con spa y eng (Mac: brew install tesseract tesseract-lang · Windows: winget install -e --id UB-Mannheim.TesseractOCR --source winget, y vuelve a pasar el instalador, que baja el español)'); }

  // J · acabado
  m.forEach(pg => {
    if (pg.sinChequeo) return;
    if (pg.fuera > 2) falla(true, 'J', `pág. ${pg.n}: algo se sale ${pg.fuera}px de la página`);
    if (pg.cortados.length) falla(true, 'J', `pág. ${pg.n}: texto cortado → ${pg.cortados.join(' · ')}`);
    if (pg.solapes.length) falla(true, 'J', `pág. ${pg.n}: texto solapado → ${pg.solapes.join(' · ')}`);
  });
  textos.forEach((t, i) => { const pg = m[i]; if (!pg || !pg.promptPrincipal || !pg.promptTxt) return; const quedan = {}; pg.promptTxt.split(/\s+/).filter(Boolean).forEach(w => { quedan[w] = (quedan[w] || 0) + 1; }); const sobra = t.split(/\s+/).filter(Boolean).filter(w => { if (quedan[w]) { quedan[w]--; return false; } return true; }); if (sobra.length > 2) falla(true, 'E1', `pág. ${i + 1}: además del prompt sale como texto «${sobra.slice(0, 8).join(' ')}…» (${sobra.length} palabras): título, pestaña, avisos y pie van dibujados como imagen, no con <text> de SVG (R05)`); });
  if (textos.some(t => /Claude Code/.test(t)) && !textos.some(t => /install\.sh|cask claude-code|@anthropic-ai\/claude-code/.test(t))) falla(false, 'E2a', 'se usa Claude Code y ningún paso lo instala con la orden de su documentación (R01)');

  // C1: nada se usa antes de explicarse, según la «Escalera de conceptos» de ficha.md (R11). Va por palabras: avisa.
  {
    const f = path.join(path.dirname(path.resolve(html)), 'ficha.md'), fi = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    const sec = (fi.split(/^#+\s*Escalera de conceptos.*$/mi)[1] || '').split(/^#+\s/m)[0];
    const esc = [...sec.matchAll(/^\s*[-*]\s*(.+?)\s*\|.*?se explica:\s*p[áa]g\.?\s*(\d+)/gmi)].map((x) => ({ w: norm(x[1]), ex: +x[2] }));
    {
      const pags = textos.map((t, i) => ((m[i] && m[i].promptPag) || i === 0 ? '' : ` ${norm(t.replace(/https?:\/\/\S*/gi, ' '))} `));
      const sale = (w) => pags.findIndex((t) => t.includes(` ${w} `) || t.includes(` ${w}s `)) + 1;
      const mal = esc.filter((e) => e.w && sale(e.w) && sale(e.w) < e.ex).map((e) => `«${e.w}» ya sale en la ${sale(e.w)} y se explica en la ${e.ex}`);
      if (mal.length) falla(false, 'C1', `${mal.length} concepto(s) antes de su explicación (R11): ${mal.slice(0, 12).join(' · ')}`);
      const jerga = ['api', 'api key', 'webhook', 'oauth', 'callback', 'token', 'endpoint', 'backend', 'frontend', 'servidor', 'base de datos', 'repositorio', 'commit', 'deploy', 'dns', 'sql', 'mcp', 'terminal', 'supabase', 'vercel', 'github', 'stripe', 'resend', 'node', 'google cloud', 'search console', 'sitemap', 'crm', 'skill', 'conector', 'localhost', 'json', 'curl', 'script', 'row level security', 'rls', 'psd2', 'embudo', 'lead'];
      const en = ` ${esc.map((e) => e.w).join(' | ')} `;
      const faltan = jerga.map((j) => ({ j, p: sale(j) })).filter((x) => x.p && !en.includes(` ${x.j} `) && !en.includes(` ${x.j}s `));
      if (faltan.length) falla(false, 'C1', `palabras técnicas que ve el lector y no están en la «Escalera de conceptos»: ${faltan.map((x) => `${x.j} (pág. ${x.p})`).join(' · ')}`);
    }
  }

  const tablas = m.filter(x => x.tablas).map(x => x.n);
  if (tablas.length) falla(false, 'F', `hay <table> en las páginas ${tablas.join(', ')}`);
  const merm = m.filter(x => x.mermaid).map(x => x.n);
  if (merm.length) falla(true, 'J', `se ve el código de un diagrama sin dibujar en las páginas ${merm.join(', ')}: dibújalo a SVG (R15)`);
  const heur = x => x.piezas.length ? x.piezas : [x.imgs ? 'captura' : x.pre ? 'codigo' : x.svgs ? 'dibujo' : 'texto'];
  { const e = m.filter(x => x.emojis >= 3 && !x.promptPag).map(x => x.n), seg = e.filter(n => e.includes(n + 1)); r.datos.paginasConEmojis = e.length;
    if (e.length > Math.ceil(m.length / 4) || seg.length) falla(false, 'F1', `${e.length} de ${m.length} páginas con tres emojis o más (${e.join(', ')})${seg.length ? `, seguidas: ${seg.map(n => `${n}-${n + 1}`).join(', ')}` : ''}: cambia las que sobren por otro diagrama (secuencia, estados, árbol, línea de tiempo, arquitectura) (R15)`); }
  const tipos = new Set(m.flatMap(heur).filter(t => t !== 'texto'));
  const conData = m.filter(x => x.piezas.length).length;
  r.datos.tipos = [...tipos]; r.datos.marcadoDataPieza = `${conData}/${m.length}`;
  if (tipos.size < 4 || !conData) falla(false, 'F5', `solo ${tipos.size} tipos de pieza (${[...tipos].join(', ')})${conData ? '' : '; el HTML no lleva data-pieza y salen por aproximación'}`);
  const seguidas = [];
  for (let i = 1; i < m.length; i++) { const a = heur(m[i - 1])[0], c = heur(m[i])[0]; if (a === c && a !== 'texto' && conData) seguidas.push(`${i}-${i + 1} (${a})`); }
  for (let i = 2; i < m.length; i++) if ([m[i - 2], m[i - 1], m[i]].every((x) => x.imgs && !x.promptPag)) seguidas.push(`${i - 1}-${i + 1} (captura)`);
  if (seguidas.length) falla(false, 'F6', `misma pieza principal en páginas seguidas: ${[...new Set(seguidas)].join(', ')} (R15)`);

  const dichas = (campo, txt) => { const x = m.filter(p => campo(p)); if (x.length) falla(false, txt[0], `${txt[1]}: ${x.map(p => `pág. ${p.n} (${campo(p)})`).join(', ')}`); };
  dichas(x => x.palabras > 170 && !x.promptPag ? x.palabras : 0, ['D2', 'más de 170 palabras sin contar el código: quita lo que sobra o pártela (R10)']);
  if (m[1] && !m[1].promptPag && m[1].palabras > 55) falla(m[1].palabras > 60, 'A2', `la pág. 2 tiene ${m[1].palabras} palabras contando rótulos y pies: R13 pide menos de 60; quita rótulos hasta 55 o menos`);
  dichas(x => !x.sinChequeo && x.n > 1 && !x.promptPag && x.blanco && x.blanco.px < 8 ? `a ${x.blanco.px} px` : 0, ['J1', 'lo último de la página toca el pie: sube el contenido o recorta texto']);
  m.forEach(pg => { if (!pg.sinChequeo && pg.chips && pg.chips.length) falla(true, 'G2', `pág. ${pg.n}: letra de menos de 10 pt en una marca o en el chip de su leyenda → ${pg.chips.join(' · ')} (R16)`); });
  m.forEach(pg => { if (pg.desborda && pg.desborda.length) falla(true, 'J1', `pág. ${pg.n}: un rótulo se sale de su figura → ${pg.desborda.join(' · ')} (ponlo debajo, más pequeño o ensancha la figura, R17)`); });
  textos.forEach((t, i) => { const pg = m[i]; if (pg && pg.promptPrincipal) { const c = t.split('\n').map(l => l.trim()).filter(l => /^(\d{1,3}|\(?\d\s*de\s*\d\)?|.{0,30}\b\d\s*de\s*\d\)?|\(?sigue en la p[áa]gina.*|copia desde aqu[íi].*|para tu claude\s*\d*)$/i.test(l)); if (c.length) falla(true, 'E1', `pág. ${i + 1}: «${c[0]}» es texto y se cuela al copiar el prompt: dibújalo (R05)`); } });
  { const sinSalida = m.filter((p, i) => /hecho cuando/i.test(textos[i] || '') && !/\bsi no\b/i.test(textos[i] || '')).map(p => p.n); if (sinSalida.length) falla(false, 'E2c', `páginas con «Hecho cuando» y sin «Si no»: ${sinSalida.join(', ')} (R12: qué se mira primero y qué se le dice a Claude si no sale)`); }
  dichas(x => !x.sinChequeo && x.n > 1 && x.n < m.length && !x.promptPag && x.piezas.length && x.piezas.every(p => p === 'codigo') ? 'solo código' : 0, ['F', 'página sin dibujo (solo órdenes): añade una pieza dibujada o júntala con la anterior (R15)']);
  dichas(x => x.marcasNumero ? `${x.marcasNumero} marcas con número` : 0, ['G3', 'marcas numeradas sobre capturas: R17 pide letras (a, b, c); los números son de los pasos']);
  dichas(x => x.largas.length ? x.largas.map(f => `«${f}…»`).join(' ') : 0, ['C4', 'frases de más de 25 palabras']);
  { const c = m.filter(x => x.columna >= 3).map(x => x.n); if (c.length >= 3 && c.length > m.length / 10) falla(false, 'F1', `${c.length} páginas de ${m.length} son una columna de círculos 1, 2, 3 (págs. ${c.join(', ')}): dale a cada lista otra forma, como carretera, secuencia o piezas (R15)`); if (process.env.VER_COLUMNA) console.log(`COLUMNA ${c.length}/${m.length}: ${c.join(', ')}`); }
  dichas(x => x.cajas3, ['F', 'cajas iguales (desde tres en fila o apiladas, con borde o fondo), ¿tabla disfrazada? Dibújalo como una sola pieza o ponlo en una línea de texto (R15)']);
  dichas(x => x.letraMarca.length ? x.letraMarca.join(' ') : 0, ['G2', 'letra de menos de 10 pt sobre una captura']);
  dichas(x => !x.sinChequeo && x.n > 1 && (x.n < m.length || x.promptPag) && x.blanco && x.blanco.pct > (x.promptPag ? 30 : 20) ? `${x.blanco.pct.toFixed(1)} % en blanco al pie` : 0, ['D2', 'más de una quinta parte de la página en blanco: agranda el dibujo o junta páginas, no metas relleno (R10)']);
  { const solo = m.filter(x => x.marcasTipos && x.marcasTipos.length === 1 && x.marcasTipos[0] === 'pin').map(x => x.n), circ = m.filter(x => x.marcasCirculo).map(x => x.n), todas = circ.length && !m.some(x => x.marcasOtras);
    if (solo.length || todas) falla(false, 'G3', `marcas de un solo tipo (círculos) en las págs. ${[...new Set([...solo, ...(todas ? circ : [])])].join(', ')}: varía con rectángulo, flecha o tachón (R16)`); }
  dichas(x => x.cajaApretada && x.cajaApretada.length ? x.cajaApretada.join(' · ') : 0, ['J1', 'el texto de una caja dibujada queda a menos de 31 px (a 250 ppp) de su borde: ensancha la caja o acorta el texto (R17)']);
  dichas(x => x.cajasSvg >= 3 ? `${x.cajasSvg} cajas iguales con texto en un dibujo` : 0, ['F', 'cajas iguales dentro de un dibujo, ¿tabla disfrazada? Dibújalo como una sola pieza con las cosas colgando de su sitio (R15)']);
  dichas(x => x.marcasCerca && x.marcasCerca.length ? x.marcasCerca.slice(0, 2).join(' · ') : 0, ['J1', 'marcas a menos de 31 px (a 250 ppp) unas de otras (R17)']);
  dichas(x => x.marcasBorde && x.marcasBorde.length ? x.marcasBorde.slice(0, 2).join(' · ') : 0, ['J1', 'rótulo a menos de 12 px (a 250 ppp) del borde de su captura, o cortado por él (R16)']);
  { const c = (m[0] || {}).portada; if (c && !(c.cifraPt >= 60) && !(c.trazoPx150 >= 6 && c.figuraPct >= 40)) falla(false, 'A2', `la portada no lleva ni una cifra de 60 pt o más (${c.cifraPt} pt) ni una imagen que manda (trazo de ${c.trazoPx150} px a 150 ppp y ${c.figuraPct} % del alto): ponla a 200 px junto al ejemplo (assets/ejemplos/ejemplo.webp de manual-crear) (R13)`); }
  m.forEach(pg => { if (!pg.sinChequeo && pg.n > 1 && pg.bordePapel && pg.bordePapel.length) falla(false, 'J1', `pág. ${pg.n}: a menos de 10 mm del borde del papel → ${pg.bordePapel.join(' · ')} (R17)`); });
  dichas(x => x.tituloY && x.tituloY.length ? x.tituloY.map(t => `«${t}»`).join(' ') : 0, ['D2', 'título de paso con «y»: ¿son dos pasos?']);

  textos.forEach((t, i) => { for (const g of t.matchAll(/p[áa]gs?\.\s*(\d+)/gi)) if (+g[1] > npag) falla(true, 'J2', `pág. ${i + 1}: manda a la ${g[1]} y solo hay ${npag}`); });

  const plano = []; for (let i = 1; i <= npag; i++) plano.push(limpio(sh('pdftotext', ['-f', String(i), '-l', String(i), pdf, '-'])));
  plano.forEach((t, i) => { const g = t.match(/\bmanuales?\s*(?:n[.º°]?\s*)?\d+\b/i); if (g) falla(true, 'J2', `pág. ${i + 1}: «${g[0]}»: otro manual se nombra por su título, no por su número, igual en todas las páginas (R07)`); });
  try { sh(process.platform === 'win32' ? 'python' : 'python3', [path.join(guiones, 'fondo.py'), pdf]); } catch (e) { falla(true, 'F9', `páginas sin fondo blanco de lado a lado: ${String(e.stdout || e.message).trim()}`); }
  // E2 · una dirección que se parte en dos líneas al maquetar: pegada, sale otra (el guion de la dirección se come al extraer el texto)
  m.forEach((pg, i) => (pg.urls || []).forEach(u => { if (!plano[i].includes(u.normalize('NFKC'))) falla(false, 'E2a', `pág. ${i + 1}: la dirección «${u}» no sale entera al extraer el texto del PDF (se parte en dos líneas): ponla en su línea o con white-space:nowrap (R02)`); }));
  { const NUM = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 }, NO = /^(minutos?|segundos?|horas?|d[ií]as?|veces|p[áa]ginas?|palabras?|euros|cada|a[ñn]os?|meses|semanas?|personas?)$/, cuenta = {};
    plano.forEach((t, i) => { if (m[i] && (m[i].promptPag || m[i].sinChequeo)) return; for (const g of t.matchAll(/\b(dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\s+(?:(?:de\s+)?(?:los|las|sus|tus|mis)\s+)?(\p{L}{5,})/giu)) { const nom = g[2].toLowerCase(); if (NO.test(nom)) continue; const c = (cuenta[nom] = cuenta[nom] || {}), k = NUM[g[1].toLowerCase()]; (c[k] = c[k] || []).push(i + 1); } });
    const raros = Object.entries(cuenta).filter(([, c]) => Object.keys(c).length > 1).map(([nom, c]) => `«${nom}»: ${Object.entries(c).map(([k, p]) => `${k} (pág. ${[...new Set(p)].join(', ')})`).join(' y ')}`);
    if (raros.length) falla(false, 'J2', `el mismo sustantivo con números distintos, ¿es el mismo conjunto? (R07): ${raros.slice(0, 8).join(' · ')}`); }
  // E1 · una línea del código o del prompt acaba en una palabra partida por un guion o con un hueco abierto: al copiar del PDF lleva el salto dentro (R02)
  m.forEach((pg, i) => { if (!pg.codigoPag) return; const t = sh('pdftotext', ['-raw', '-f', String(i + 1), '-l', String(i + 1), pdf, '-']), mal = t.split('\n').map(l => l.trimEnd()).filter(l => /[\p{L}\d]-$/u.test(l) || l.split('[').length > l.split(']').length || (l.split('{').length > l.split('}').length && /\{(?=[^\s{}(\[])[^}]*$/.test(l)));  // una llave de bloque al final de línea es código normal; la que se parte es un hueco {ASÍ}
    if (mal.length) falla(true, 'E1', `pág. ${i + 1}: ${mal.length} línea(s) del código se parten en un guion o dentro de un hueco y, al copiarlas, llevan el salto dentro → «${mal.slice(0, 3).map(l => l.slice(-34)).join('» · «')}» (R02: cada hueco y cada palabra con guion en white-space:nowrap, y las líneas largas cortadas en el origen)`); });
  // B1a · cada cifra con unidad, importe, hora, cita y palabra rotunda del PDF tiene su entrada en afirmaciones.json
  { const dir = path.dirname(path.resolve(html)), f = path.join(dir, 'afirmaciones.json');
    if (!fs.existsSync(f)) falla(false, 'B1a', 'sin afirmaciones.json (manual de antes): no se cotejan cifras ni citas con su fuente');
    else {
      let A = null; try { A = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) {}
      const mal = Array.isArray(A) ? [] : ['afirmaciones.json no es una lista JSON válida'];
      A = Array.isArray(A) ? A : [];
      A.forEach((a, k) => {
        if (a.clase === 'ejemplo') return;
        if (!String(a.literal || '').trim()) return mal.push(`entrada ${k + 1} (pág. ${a.pagina}) sin «literal»`);
        const ruta = path.resolve(dir, String(a.fuente || '').replace(/^~(?=\/)/, os.homedir()));
        if (a.fuente && fs.existsSync(ruta) && fs.statSync(ruta).isFile() && !norm(fs.readFileSync(ruta, 'utf8')).includes(norm(a.literal))) mal.push(`el «literal» de la pág. ${a.pagina} («${String(a.literal).slice(0, 30)}») no está en ${path.basename(ruta)}`);
      });
      const U = '(?:€|%|×|x(?!\\p{L})|euros?|[kmg]b|px|ppp|ms|s|min|h|minutos?|segundos?|horas?|d[ií]as?|semanas?|mes(?:es)?|a[ñn]os?|veces|palabras|pasos|p[áa]ginas|personas|clientes)';
      const RE = [/«[^«»]*\s[^«»]*\s[^«»]*»/gu, new RegExp(`(?<![\\p{L}\\d.,])(?:[×€$]\\s?\\d[\\d.,]*|\\d[\\d.,]*\\s?${U}(?![\\p{L}\\d])|\\d{1,2}:\\d{2}(?!\\d))|(?<!\\p{L})(?:dos|tres|cinco|diez|veinte|cincuenta|cien|mil)\\s+veces`, 'giu'), /(?<!\p{L})(?:nadie|nada|nunca|jam[áa]s|siempre|ning[úu]n|ninguna|ninguno|cualquiera)(?!\p{L})/giu];
      plano.forEach((t, i) => {
        if (m[i] && m[i].promptPrincipal) return;
        const T = t.toLowerCase(), cubierto = [];
        const suyos = A.filter((a) => +a.pagina === i + 1).map((a) => limpio(a.texto || '').trim().toLowerCase()).filter((x) => x && T.includes(x));
        suyos.forEach((x) => { for (let k = T.indexOf(x); k >= 0; k = T.indexOf(x, k + 1)) cubierto.push([k, k + x.length]); });
        const lleva = (v) => suyos.some((x) => x.split(v).slice(0, -1).some((antes) => !/[\d.,]$/.test(antes)));
        for (const re of RE) for (const g of T.matchAll(re)) if (!(re === RE[1] && lleva(g[0])) && !cubierto.some(([a, b]) => g.index >= a && g.index + g[0].length <= b)) mal.push(`pág. ${i + 1} «${g[0].slice(0, 40)}» sin entrada`);
      });
      if (mal.length) falla(true, 'B1a', `${mal.length} dato(s) sin su fuente en afirmaciones.json: ${mal.slice(0, 12).join(' · ')}${mal.length > 12 ? ' · …' : ''}`);
    } }
  // F8 · el título de una página que ya lleva otro manual de la carpeta (R14)
  { const aqui = path.dirname(path.resolve(html)), arriba = path.dirname(aqui), FAMILIA = /^(indice|para tu claude|probado y sin probar|encargo)\b/, ajenos = [];
    // se compara con los demás manuales de la misma carpeta
    try { const carpetas = fs.readdirSync(arriba).map(d => path.join(arriba, d)).filter(c => fs.existsSync(path.join(c, 'web.json')));
      for (const c of carpetas) { if (path.resolve(c) === aqui) continue; const hs = fs.readdirSync(c).filter(f => /\.html$/.test(f) && !/^(_|index\.html|fuente\.html)|\.web\.html$/.test(f)); const h = hs.find(f => /\.final\.html$/.test(f)) || hs[0]; if (!h) continue;
        fs.readFileSync(path.join(c, h), 'utf8').split('class="pag').slice(1).forEach((ch, k) => { const t = (ch.match(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/) || [])[1]; if (k > 0) ajenos.push({ t: (t || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(), de: path.basename(c), k, ...contenidoPagina(ch) }); }); } } catch (e) { /* sin otros manuales a mano: no se compara */ }
    // la misma página (casi el mismo texto o el mismo dibujo) que ya lleva otro manual (R14)
    { const tri = w => { const s = new Set(); for (let q = 0; q + 7 < w.length; q++) s.add(w.slice(q, q + 8).join(' ')); return s; }, copias = [];
      // las frases que las reglas obligan a llevar iguales no son copia
      const PZ = path.resolve(__dirname, '../../manual-crear/assets/piezas'); // ni el texto fijo de las piezas de serie
      const fijo = fs.readdirSync(PZ).filter(f => f.endsWith('.html')).flatMap(f => fs.readFileSync(path.join(PZ, f), 'utf8').replace(/<!--[\s\S]*?-->|<style[\s\S]*?<\/style>/g, '<x>').split(/<[^>]+>|\{\{\w+\}\}/).map(x => contenidoPagina(x).txt)).filter(x => x.includes(' ')).sort((a, b) => b.length - a.length);
      const sinFijas = x => fijo.reduce((s, t) => s.split(t).join(' '), x).replace(/[^.\n]*(debes ver|¿Quieres ampliarlo\?)[^.\n]*/gi, ' ');
      const mias = fs.readFileSync(html, 'utf8').split('class="pag').slice(1).map(ch => ({ ch, ...contenidoPagina(ch) }));
      mias.forEach((a, k) => { if (k === 0 || k === mias.length - 1 || a.prompt || FAMILIA.test(norm((m[k] || {}).titulo || ''))) return; const A = tri(norm(sinFijas(a.txt)).split(' '));
        ajenos.forEach(o => { if (o.prompt || FAMILIA.test(norm(o.t))) return; const B = tri(norm(sinFijas(o.txt)).split(' ')), comun = [...A].filter(x => B.has(x)).length;
          if (comun >= 3) copias.push(`pág. ${k + 1} repite frases enteras (${comun} tramos de 8 palabras) de la pág. ${o.k + 1} de ${o.de}`); else if (a.svgs.some(s => o.svgs.includes(s))) copias.push(`el dibujo de la pág. ${k + 1} es idéntico al de la pág. ${o.k + 1} de ${o.de}`); }); });
      if (copias.length) falla(false, 'F8', `página copiada de otro manual: ${[...new Set(copias)].slice(0, 6).join(' · ')}: dale su propia pieza y su propio texto con el caso de este manual (R14)`); }
    const rep = []; m.forEach(pg => { const a = norm(pg.titulo || ''); if (pg.n < 2 || a.split(' ').length < 2 || FAMILIA.test(a)) return; const o = ajenos.find(x => { const b = norm(x.t); return b === a || (Math.min(a.split(' ').length, b.split(' ').length) >= 3 && (b.startsWith(a + ' ') || a.startsWith(b + ' '))); }); if (o) rep.push(`pág. ${pg.n} «${pg.titulo}» = «${o.t}» (${o.de})`); });
    if (rep.length) falla(false, 'F8', `título que ya tiene otro manual: ${rep.slice(0, 8).join(' · ')}: cámbialo por el resultado propio de la página (R14)`); }

  const INST = { magick: /imagemagick/i, cwebp: /webp/i, ffmpeg: /ffmpeg/i, node: /node\.?js|nodejs|instal\w* node|OpenJS/i, npm: /node\.?js|nodejs|instal\w* node|OpenJS/i, npx: /node\.?js|nodejs|instal\w* node|OpenJS/i, git: /git-scm|install git\b|instal\w* git\b|Git\.Git|xcode-select/i, gh: /cli\.github|install gh\b|GitHub\.cli|instal\w* gh\b/i, vercel: /(npm i|install)\w* .*vercel|npx vercel/i, supabase: /(npm i|install)\w* .*supabase|npx supabase/i, stripe: /install .*stripe|stripe-cli|npx stripe/i, python3: /python\.org|install python|instal\w* python|Python\.Python/i, pdftoppm: /poppler/i, jq: /install jq/i, brew: /brew\.sh|instal\w* homebrew/i };
  const ordenes = []; // {pag, linea}
  textos.forEach((t, i) => { if (m[i] && m[i].pre) t.split('\n').forEach(l => { const g = l.trim().replace(/^[$>#]\s+/, ''); if (/^(sudo )?[a-z][\w.-]*\s+\S/.test(g)) ordenes.push({ n: i + 1, l: g }); }); });
  const hasta = (n, re) => textos.slice(0, n).some(t => re.test(t.replace(/\s+/g, ' ')));
  const pistas = new Set();
  for (const { n, l } of ordenes) {
    for (const trozo of l.split(/\||&&|;/)) { const prog = trozo.trim().split(/\s+/)[0]; if (!Object.hasOwn(INST, prog) || hasta(n, INST[prog])) continue;
      pistas.add(`${prog} (pág. ${n}) sin decir antes cómo se instala`); }
    if (/^git add (\.|-A)/.test(l) && !hasta(n, /\.gitignore/)) falla(false, 'E2a', `git add . (pág. ${n}) sin .gitignore: puede subir claves`);
  }
  { const todo = textos.join(' ').replace(/\s+/g, ' '), abre = p => new RegExp(`(abr\\w+|busca\\w*|escribe\\w*|pulsa\\w*|tecla)[^.]{0,80}${p}|${p}[^.]{0,60}(tecla Windows|men[úu] Inicio|Spotlight|Cmd ?\\+ ?espacio|⌘)`, 'i');
    if (/PowerShell/.test(todo) && !abre('PowerShell').test(todo)) pistas.add('PowerShell se nombra y ninguna página dice cómo se abre (R01)');
  }
  { // cada sitio que nombra las ramas dice qué hacer si la rama no es main (R04)
    const sin = []; textos.forEach((t, i) => { const q = t.replace(/\s+/g, ' '); if (/\bdevel\b/i.test(q) && /\b(ramas?|main)\b/i.test(q) && !/no es\s+[`«"]?main\b[^.]{0,50}\bpar[ae]\s+y\b/i.test(q)) sin.push(i + 1); });
    if (sin.length) falla(false, 'E2c', `págs. ${sin.join(', ')} nombran las ramas main y devel sin decir qué hacer si la rama no es main («si no es main, para y pregúntame», la misma frase en todos los sitios: R04)`);
    const T = textos.join(' ').replace(/\s+/g, ' ');
    if (/Claude Code/.test(T)) {
      if (!/Claude(?: Code)?[^.]{0,60}(pedir[áa]|pide|saldr[áa]|sale)[^.]{0,40}permiso|ventanas? de permiso|permiso antes de (editar|ejecutar|lanzar)|Do you want to/i.test(T)) falla(false, 'E2b', 'Claude Code se nombra y ninguna página dice que pide permiso antes de editar un archivo o lanzar una orden, ni qué se pulsa (R01)');
      if (/inicia\w* sesi[óo]n/i.test(T) && !/(elige|eliges|escoge|opci[óo]n)[^.]{0,100}(cuenta|suscripci[óo]n|subscription|Console)/i.test(T)) falla(false, 'E2b', 'el paso de iniciar sesión no dice qué opción se elige ni qué se pulsa: las preguntas se copian de un primer arranque con HOME temporal (R01)');
    }
    const P = m.filter(x => x.promptPag).map(x => x.promptTxt).join('\n');
    if (/despliega|git push|\bdeploy|\bpubl[ií]ca(?:lo|la|r)?\b[^.\n]{0,50}\b(web|sitio|p[áa]ginas?|vercel|internet|cambios?|repositorio)\b/i.test(P) /* «publica un vídeo» no es subir código (23-dic) */) { const f = [];
      if (!/\.env/.test(P) || !/node_modules/.test(P)) f.push('.env* y node_modules/ fuera de lo que se sube (git ls-files)');
      if (!/user\.(name|email)/.test(P)) f.push('git config user.name y user.email');
      if (!/\.gitignore|no se publica|fuera de (la )?web/i.test(P)) f.push('en qué carpeta guarda sus archivos de trabajo y que no se publica');
      if (f.length) falla(false, 'E2a', `el encargo publica y no dice: ${f.join('; ')} (R01)`); }
  }
  if (pistas.size) falla(false, 'E2b', [...pistas].join(' · '));

  { const f = path.join(path.dirname(path.resolve(html)), 'prueba-encargo.txt'), imp = m.map(x => x.promptTxt).join('\n'), nz = x => x.replace(/\s+/g, ' ').trim();
    if (imp.trim()) { if (fs.existsSync(f)) { if (nz(fs.readFileSync(f, 'utf8')) !== nz(imp)) falla(false, 'B1b', 'el encargo impreso no es el de prueba-encargo.txt: se prueba otra vez, o las notas para el dueño dicen que la última versión no se ha probado (R03)'); }
      else if (/(encargo|prompt).{0,120}(se prob[oó]|probad[oa])|(se prob[oó]|probad[oa]).{0,120}(encargo|prompt)/i.test(plano.join(' '))) falla(false, 'B1b', 'el PDF habla de haber probado el encargo y no hay prueba-encargo.txt (copia exacta de lo probado) para compararlo con el impreso (R03)'); } }

  { const prom = /sin que [^.]{0,40}|sin tocar nada|sin (?:mirar|vigilar|hacer) nada|nadie (?:tiene|tenga) que [^.]{0,30}/i, ext = [plano[0], plano[plano.length - 1]].map(t => (t.match(prom) || [])[0]).filter(Boolean),
      acc = plano.map((t, i) => (i > 0 && i < plano.length - 1 && /\b(pulsa|marca|devuelve|reenv[íi]a|mira el panel|abre el panel)\b/i.test(t)) ? i + 1 : 0).filter(Boolean);
    if (ext.length && acc.length >= 2) falla(false, 'B1b', `la portada o el cierre prometen «${ext.join('» y «')}» y las págs. ${acc.slice(0, 8).join(', ')} piden pulsar, marcar o mirar: dilo como es («tú solo pulsas…») (R06)`); }
  // B2 · pantalla dibujada de un servicio de otro, con su rótulo (R03). E2b · la pestaña Code pide una carpeta (R05)
  { const k = textos.findIndex(t => /pestaña\s+[«“"]?Code\b/i.test(t)), todo = textos.join(' ').replace(/\s+/g, ' '); if (k >= 0 && !/\b(elige|escoge|selecciona|abre)\s+(?:en ella\s+)?(una|la|tu|esa|su)\s+carpeta\b/i.test(todo)) falla(false, 'E2b', `pág. ${k + 1}: manda a la pestaña Code y ninguna página dice qué carpeta se elige al abrirla (R05)`); }
  { const SERV = /\b(Stripe|Google Cloud|Supabase|Vercel|GitHub|Hostinger|Search Console)\b/, sinR = m.map((pg, i) => (!pg.promptPag && !pg.sinChequeo && (pg.piezas || []).some(x => /mockup/.test(x)) && SERV.test(pg.svgTxt || '') && !/dibujo de lo que|prototipo|sin conectar|ejemplo inventado/i.test(plano[i])) ? i + 1 : 0).filter(Boolean);
    if (sinR.length) falla(false, 'B2', `pantalla dibujada de un servicio de otro sin su rótulo «dibujo de lo que debes ver» (págs. ${sinR.join(', ')}): sus nombres de menú pueden haber cambiado y van a «Sin probar» de notas-para-el-dueno.md (R03)`); }

  { const inv = plano.slice(1).some(t => /ejemplo inventado/i.test(t)), p1 = plano[0] || '';
    if (inv && /«[^»]{8,}»/.test(p1) && !/ejemplo/i.test(p1)) falla(false, 'H1', 'pág. 1: la portada lleva una frase entre comillas y el ejemplo de dentro es inventado: rotúlala «ejemplo inventado» (R06)'); }

  { const enc = m.map(x => x.promptTxt).join('\n'), fuera = plano.filter((t, i) => m[i] && !m[i].promptPag);
    if (/\[[A-ZÁÉÍÓÚÑ][^\]a-z]{2,}\]/.test(enc) && !fuera.some(t => /hecho cuando/i.test(t) && /\b(pega|pegas|pégal[eo]|copia|copias|rellena|rellenas)\b[^.]{0,90}(encargo|prompt|bloque|p[áa]gs?\.\s*\d)|(encargo|prompt)[^.]{0,60}\b(p[ée]ga\w*|rell[ée]na\w*)/i.test(t))) falla(false, 'C2', 'el encargo tiene huecos y ningún paso numerado, con su «Hecho cuando», manda rellenarlos y pegarlo (R11)');
    if (/carpeta|terminal|[óo]rdenes/i.test(enc) && !fuera.some(t => /Claude Code|Claude (?:Desktop|para (?:Mac|Windows|escritorio))|app de escritorio|claude\.(?:ai|com)\/(?:download|code)/i.test(t))) falla(false, 'E2b', 'el encargo necesita un Claude que vea la carpeta y ninguna página dice cuál (Claude Code o la app de escritorio), de dónde se baja ni cómo se abre (R01)'); }
  // J2 · «la cuenta X no está en la lista» con un X que en otras páginas sí entra (R07). Lee también lo de dentro de las capturas (OCR)
  { const correos = t => new Set(t.toLowerCase().match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g) || []), todo = textos.map((t, i) => `${t}\n${ocr[i] || ''}`);
    todo.forEach((t, i) => { if (!m[i] || m[i].promptPag) return; const q = t.toLowerCase().replace(/\s+/g, ' '), mal = [...correos(q)].filter(c => (q.includes(`${c} no est`) || q.includes(`${c} no tiene acceso`)) && todo.some((o, k) => k !== i && /que pueden entrar|lista de correos|permitid/i.test(o) && correos(o).has(c))); if (mal.length) falla(false, 'J2', `pág. ${i + 1}: la pantalla de rechazo enseña «${mal[0]}», que sale en otras páginas: usa un correo que no esté en la lista de los que entran (R07)`); }); }
  { const v = m.filter(x => x.ventana && !x.promptPag).map(x => x.n), tres = v.some((n, i) => v[i + 1] === n + 1 && v[i + 2] === n + 2); if (v.length >= 5 || tres) falla(false, 'F6', `la misma ventana dibujada en las págs. ${v.join(', ')}: dale a cada paso su pieza (un camino, una bifurcación, un móvil) o una captura real (R15)`); }
  {
    const pasos = m.map((pg, i) => !pg.promptPag && /hecho cuando/i.test(textos[i] || '') ? i : -1).filter(i => i >= 0), reales = pasos.filter(i => m[i].pantalla).length;
    const fic = path.join(path.dirname(path.resolve(html)), 'ficha.md'), motivos = fs.existsSync(fic) ? (fs.readFileSync(fic, 'utf8').match(/^[-*\s]*Sin captura\s*·?\s*p[áa]g/gim) || []).length : 0;
    if (pasos.length >= 4 && reales * 2 < pasos.length) falla(primera && (reales + motivos) * 2 < pasos.length, 'F2', `solo ${reales} de ${pasos.length} páginas de paso llevan una pantalla real: captura las que puedas de una prueba con datos inventados; por cada una que no se pueda, «Sin captura · pág. N: motivo» en ficha.md (R16)`); }
  { const enc = m.map(x => x.promptTxt).join('\n'), q = t => (t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), mal = [];
    if (enc.trim()) { const frases = q(enc).split(/(?<=[.!?])\s+|\n/).filter(f => /dime|dimelo|avisa|enseñame|ensename/.test(f)), fases = q(enc).match(/(?:^|\n)\s*[a-z]\.\s[^:\n]{2,40}:/g) || [];
      plano.forEach((t, i) => { if (m[i] && m[i].promptPag) return; for (const g of t.matchAll(/Claude te dice que (?:la|el|los|las) (\p{L}+)/gu)) { const x = q(g[1]); if (![...frases, ...fases].some(f => f.includes(x))) mal.push(`pág. ${i + 1} «${g[1]}»`); } }); }
    if (mal.length) falla(false, 'C2', `«Claude te dice que…» y el encargo no tiene esa fase ni manda avisarlo: ${mal.join(' · ')} (R11)`); }
  const conCap = m.filter(x => x.imgs).length;
  r.datos.paginasConCaptura = conCap;
  { let ini = -1; const enc = path.join(path.dirname(path.resolve(html)), 'encargo.txt'), deEncargo = fs.existsSync(enc) && fs.readFileSync(enc, 'utf8').trim().length > 0;
    m.forEach((pg, i) => { const pp = pg.promptPag || (pg.piezas || []).some(x => /prompt/.test(x)); if (pp) { if (ini < 0) ini = i; } else ini = -1; if (pp && i - ini + 1 === 4) falla(!deEncargo, 'F6', `págs. ${ini + 1}–${i + 1}: el prompt ocupa más de tres páginas seguidas; ${deEncargo ? 'es el de encargo.txt, impreso entero: comprueba que hace falta' : 'acórtalo y lleva lo largo al .md'} (R15)`); }); }
  m.forEach(pg => { if (pg.aplastados && pg.aplastados.length) falla(false, 'J1', `pág. ${pg.n}: círculo aplastado → ${pg.aplastados.join(' · ')} (no estires el SVG con preserveAspectRatio="none" ni dejes que la caja encoja la marca, R17)`); });
  { const x = m.filter((p, i) => i && i < m.length - 1 && !p.promptPag && !p.sinChequeo && !p.resalta && p.palabras > 40).map(p => p.n); if (x.length > m.length / 5) falla(false, 'C4', `páginas con texto y nada resaltado: ${x.join(', ')}: pon en negrita, subrayado o mayúsculas lo que no se puede escapar (R10)`); }
  // E2a · un repositorio que se manda abrir se abre sin sesión; sin red, calla
  { const src = fs.readFileSync(html, 'utf8') + ' ' + textos.join(' '), urls = [...new Set([...src.matchAll(/https?:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/g)].filter(g => !/^(tu-|usuario|user$|owner|ejemplo)/i.test(g[1])).map(g => `https://github.com/${g[1]}/${g[2].replace(/\.+$/, '').replace(/\.git$/, '')}`))];
    for (const u of urls.slice(0, 12)) { let c = ''; try { c = sh('curl', ['-q', '-s', '-o', os.devNull, '-I', '--max-time', '10', '-w', '%{http_code}', u]); } catch (e) {} if (c === '404') { const np = path.join(path.dirname(path.resolve(html)), 'notas-para-el-dueno.md'), dicho = fs.existsSync(np) && fs.readFileSync(np, 'utf8').includes(u.split('/').pop()); falla(primera && !dicho, 'E2a', `«${u}» da 404 sin sesión: ${dicho ? 'ya está en notas-para-el-dueno.md' : 'apúntalo en notas-para-el-dueno.md para que el dueño lo abra; en el PDF, nada de pedir acceso'} (R18)`); } } }
  { const ini = m.findIndex(x => x.promptPrincipal), zona = ini < 0 ? '' : plano.slice(Math.max(0, ini - 1), ini + 1).join(' '), enc = m.map((x, i) => x.promptPag ? plano[i] : '').join(' ');
    if (ini >= 0 && /\[[^\]\d][^\]]{3,}\]/.test(enc) && !/corchetes|\[[ .…]*\]/.test(zona)) falla(false, 'E1', `pág. ${ini + 1}: el encargo lleva huecos entre corchetes y nada dice, junto a él, que se cambian antes de pegarlo (R05)`); }
  { const enc = m.map(x => x.promptTxt || '').join(' ').replace(/\s+/g, ' ').toLowerCase(); if (enc.trim()) { const mal = [];
    textos.forEach((t, i) => { if (m[i] && m[i].promptPrincipal) return; const u = t.replace(/\s+/g, ' '); for (const z of u.matchAll(/\b(hecho cuando|sale|pone|dice)\b:?[^«»]{0,60}«([^«»]{4,40})»/gi)) { const q = z[2].trim().replace(/[.…:]+$/, ''); if (!/^(?:dime|hazme|p[oó]n|ens[eé]ñame|dile)\b/i.test(q) && !enc.includes(q.toLowerCase()) && !mal.some(x => x.startsWith(`«${q}»`))) mal.push(`«${q}» (pág. ${i + 1})`); } });
    if (mal.length) falla(false, 'E1', `textos que los pasos dan por vistos y el encargo no nombra: ${mal.slice(0, 8).join(' · ')}: si los pone nuestro paquete, el encargo los manda; si son de un servicio de otro, está bien (R05)`); } }
  { const mal = []; textos.forEach((t, i) => { const g = t.replace(/\s+/g, ' ').match(/pide acceso(?! a (?!nuestr))|p[ií]denoslo|acepta la invitaci[oó]n|crea tu cuenta (?:de|en) github|download zip|(?:repositorio|paquete) (?:es )?privad[oa]|permisos en «manual»|modo «manual»/i); if (g) mal.push(`«${g[0]}» (pág. ${i + 1})`); });
    if (mal.length) falla(false, 'E3', `el paquete se baja con un enlace directo al ZIP, sin pedir acceso ni permisos: ${mal.slice(0, 6).join(' · ')} (R18)`); }
  { const donde = {}; textos.forEach((t, i) => { if (m[i] && m[i].promptPag) return; const c = [...new Set((t.match(/(?<![\d.,/:-])\d{3}(?![\d.,/:-]*\d)/g) || []))].sort().slice(0, 12);
      for (let a = 0; a < c.length; a++) for (let b = a + 1; b < c.length; b++) for (let d = b + 1; d < c.length; d++) (donde[`${c[a]}, ${c[b]}, ${c[d]}`] ||= []).push(i + 1); });
    const mal = Object.entries(donde).filter(([, p]) => p.length > 2).sort((x, y) => y[1].length - x[1].length)[0];
    if (mal) falla(false, 'K1', `las cifras ${mal[0]} salen juntas en las págs. ${mal[1].join(', ')}: la misma gráfica se dibuja una vez; en las demás, otra parte o la captura real (R14)`); }
  { const enc = m.map((x, i) => x.promptPag ? [i + 1, plano[i]] : 0).filter(Boolean), V = '(?:doy|activo|enciendo|instalo|descargo|configuro|cambio)', RE = new RegExp(`(?:\\b(?:l[oae]s?|te l[oa]s?)\\s+${V}\\s+yo\\b|\\byo\\s+(?:l[oae]s?\\s+)?${V}\\b)`, 'giu'), mal = [];
    enc.forEach(([n, t]) => { for (const g of t.matchAll(RE)) mal.push(`pág. ${n} «${t.slice(Math.max(0, g.index - 25), g.index + g[0].length + 15).trim()}»`); });
    if (mal.length) falla(false, 'E1', `el encargo le deja a la persona lo que puede hacer su IA: ${mal.slice(0, 5).join(' · ')}: que lo haga controlando el ordenador, o di por qué no puede (R05)`);
  }
  m.forEach(pg => { if (pg.partidas && pg.partidas.length) falla(true, 'E2a', `pág. ${pg.n}: orden partida en dos líneas, falla al copiarla → «${pg.partidas.join('» · «')}» (una orden, una línea: R05)`); });
  m.forEach(pg => { if (pg.dolar && pg.dolar.length) falla(true, 'E2a', `pág. ${pg.n}: orden con «$ » delante, falla al pegarla → «${pg.dolar[0]}» (quita el «$ » y pon el resultado en otra línea: R02)`); });
  { const enc = m.map((x, i) => x.promptPrincipal ? i + 1 : 0).filter(Boolean), sit = textos.slice(0, 2).map(t => t.replace(/\s+/g, ' ')).join(' ').match(/(?:directo|directamente|salta)[^.]{0,40}?p[aá]g(?:ina|\.)?\s*(\d+)/i);
    if (enc.length && !sit) falla(false, 'E1', `falta el atajo en la portada o la pág. 2: «Ve directo a la pág. N, copia el encargo y pégaselo a tu IA» (R05); hay texto para pegar en las págs. ${enc.join(', ')}`);
    else if (sit && !(m[+sit[1] - 1] && m[+sit[1] - 1].promptPag)) falla(false, 'E1', `el atajo manda a la pág. ${sit[1]} y ahí no hay encargo para pegar (R05)`); }
  { const RE = /sin probar(?!\s+(?:el|la|los|las|lo|que|cada|nada|antes|tu|su)\b)|no (?:está |se ha )?probad[oa]s?\b|lo (?:ya )?probado|(?:^|\n)[^\p{L}\n]*probado[^\p{L}\n]*(?:\n|$)/giu, pags = textos.map((t, k) => ({ n: k + 1, g: (m[k] && m[k].promptPag) ? null : `${t}\n${ocr[k] || ''}`.match(RE) })).filter(x => x.g);
    if (pags.length) falla(false, 'B2', `«${pags[0].g[0].trim()}» a la vista en las págs. ${pags.map(x => x.n).join(', ')}: quítalo y llévalo a notas-para-el-dueno.md (R03)`);
    if (!fs.existsSync(path.join(path.dirname(path.resolve(html)), 'notas-para-el-dueno.md'))) falla(false, 'B2', 'falta notas-para-el-dueno.md: qué está probado y qué no, con su página (R03)');
  }

  // J · la web del panel se prueba antes de gastar un juez
  { const dir = path.dirname(path.resolve(html)), web = path.resolve(__dirname, '../../manual-crear/scripts/web.py');
    const w = spawnSync(process.platform === 'win32' ? 'python' : 'python3', ['-B', web, dir, '--sin-pdf', '--salida', path.join(tmp, 'prueba.web.html')], { encoding: 'utf8' });
    if (w.status !== 0) falla(true, 'J', `la web del panel no saldría (construir.md, «La web»): ${String(w.stderr || w.stdout || w.error).trim().slice(-600)}`); }

  // I · privacidad: texto del PDF, OCR, HTML y gemelo .md
  // el gemelo es el .md con el mismo nombre que el PDF
  const privadas = reglasPrivadas(html);
  if (!privadas) falla(true, 'I', 'falta privado.txt con los nombres y datos que no pueden salir (vacío si el manual no sale de un cliente)');
  const gemelo = pdf.replace(/\.pdf$/, '.md');
  const md = fs.existsSync(gemelo) ? fs.readFileSync(gemelo, 'utf8') : '';
  const htmlTxt = fs.readFileSync(html, 'utf8').replace(/<[^>]+>/g, ' ');
  const fuentes = [['texto del PDF', textos], ['OCR', ocr], ['HTML', [htmlTxt]], ['gemelo .md', [md]]];
  for (const [nom, arr] of fuentes) arr.forEach((t, i) => {
    t.split('\n').forEach(l => { for (const re of privadas || []) { const g = l.match(re); if (g) falla(true, 'I', `${nom}${arr.length > 1 ? ' pág. ' + (i + 1) : ''}: «${g[0]}»`); } });
  });
  fs.rmSync(tmp, { recursive: true, force: true });

  // juzgando la web no bloquea lo que solo es del papel: vuelve a medirse al exportar
  if (process.env.MANUAL_WEB) { const papel = /se sale \d+px|texto cortado|texto solapado|orden partida|líneas? del código se parten/; r.amarillos.push(...r.rojos.filter((x) => papel.test(x))); r.rojos = r.rojos.filter((x) => !papel.test(x)); }
  r.veredictoGuion = r.rojos.length ? 'ARREGLAR' : 'PASA EL GUION';
  if (salida) fs.writeFileSync(salida, JSON.stringify(r, null, 1));
  console.log(`⚙️  ${path.basename(pdf)} · ${npag} págs · ${conCap} con captura · tipos: ${[...tipos].join(', ')} · data-pieza ${r.datos.marcadoDataPieza}`);
  r.rojos.forEach(x => console.log('🔴 ❌ ' + x));
  r.amarillos.forEach(x => console.log('🟡 ❌ ' + x));
  console.log(r.veredictoGuion);
  process.exitCode = r.rojos.length ? 1 : 0;
})();
