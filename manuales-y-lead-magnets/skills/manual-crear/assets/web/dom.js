// Lo llama web.py. Imprime el HTML del manual (para casarlo con el PDF) y convierte sus páginas A4 en secciones fluidas
// midiendo la maqueta real en Chrome. Uso: node dom.js <manual.html> <salida.json> <reimpreso.pdf> (vacío: no imprime)
const { chromium } = require('../../scripts/pw.js');
const fs = require('fs'), path = require('path'), url = require('url');
const [ENTRADA, SALIDA, PDF, TEXTOS] = process.argv.slice(2);
// de dónde salió el texto de las cabeceras que la hoja pinta como imagen (lo junta web.py)
const textos = TEXTOS ? JSON.parse(fs.readFileSync(TEXTOS, 'utf8')) : { fuentes: [], mapas: {} };
const VISTA = { width: 794, height: 1123 };

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const origen = url.pathToFileURL(path.resolve(ENTRADA)).href;
  const abre = async (nav, opciones) => {
    const q = await nav.newPage(opciones);
    await q.goto(origen, { waitUntil: 'networkidle' });
    await q.evaluate(() => document.fonts.ready);
    await q.waitForTimeout(600);
    return q;
  };
  // Se imprime igual que imprimir.js. Chrome a veces contesta «Printing failed» o tumba la pestaña con un manual largo:
  // entonces se imprime por tramos, escondiendo las demás hojas (la web no usa los números de hoja para casar).
  const hoja = { format: 'A4', printBackground: true, preferCSSPageSize: true };
  const reimpresos = PDF ? [PDF] : [];
  if (PDF) {
  let nav = await chromium.launch({ channel: 'chrome' });
  let q0 = await abre(nav);
  try { await q0.pdf({ path: PDF, ...hoja }); } catch (x) {
    reimpresos.length = 0;
    await nav.close().catch(() => {});
    nav = await chromium.launch({ channel: 'chrome' });
    q0 = await abre(nav);
    const n = await q0.evaluate(() => document.querySelectorAll('.pag').length);
    for (let i = 0; i < n; i += 6) {
      const f = PDF.replace(/\.pdf$/, `-${i}.pdf`);
      await q0.evaluate((i) => document.querySelectorAll('.pag').forEach((e, k) => { if (k >= i && k < i + 6) e.style.removeProperty('display'); else e.style.setProperty('display', 'none', 'important'); }), i);
      await q0.pdf({ path: f, ...hoja });
      reimpresos.push(f);
    }
  }
  await nav.close();
  }
  const p = await abre(b, { viewport: VISTA });
  await p.emulateMedia({ media: 'print' });

  // Capturas tapadas o recortadas con CSS: la imagen original enseñaría más que el PDF. Se guarda lo que se ve.
  // wTapa: qué parte de la caja cae sobre la imagen, si la tapa (0 si no). Una caja opaca y sin texto tapa,
  // aunque asome por el borde; solo un redondel pequeño (imán, chincheta, punto) es adorno.
  const TAPA = `window.wTapa = (o, r) => {
    if (o.tagName === 'IMG' || o.closest('svg') || o.textContent.trim()) return 0;
    const s = getComputedStyle(o), q = o.getBoundingClientRect();
    if (s.position !== 'absolute' || q.width <= 14 || q.height <= 8) return 0;
    if (s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.backgroundImage === 'none' && s.backdropFilter === 'none') return 0;
    const radio = parseFloat(s.borderTopLeftRadius) || 0;
    const redondo = Math.abs(q.width - q.height) <= 2 && (s.borderTopLeftRadius.endsWith('%') ? radio >= 45 : radio >= q.width * 0.45);
    if (redondo && q.width * q.height < r.width * r.height * 0.03) return 0;
    const dentro = Math.max(0, Math.min(q.right, r.right) - Math.max(q.left, r.left)) * Math.max(0, Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top));
    return dentro > r.width * r.height * 0.002 ? dentro / (q.width * q.height) : 0;
  };`;
  await p.evaluate(TAPA);
  const tapadas = await p.evaluate(() => {
    const out = [];
    [...document.querySelectorAll('.pag img')].forEach((img, i) => {
      const r = img.getBoundingClientRect(), cs = getComputedStyle(img);
      if (r.width < 60) return;
      let mal = cs.clipPath !== 'none' || cs.filter.includes('blur') || (cs.objectFit === 'cover' && img.naturalWidth &&
        Math.abs(img.naturalWidth / img.naturalHeight - r.width / r.height) > 0.02);
      for (let a = img.parentElement; a && !a.classList.contains('pag'); a = a.parentElement) {
        const s = getComputedStyle(a), q = a.getBoundingClientRect();
        if (s.overflow !== 'visible' && (r.width > q.width + 3 || r.height > q.height + 3)) mal = true;
      }
      // una caja opaca y sin texto encima de la imagen es un tapado
      const horneados = [];
      // se mide sin giros: en una foto inclinada lo que asoma por fuera parecería estar dentro
      const girados = [];
      for (let a = img; a && !a.classList.contains('pag'); a = a.parentElement) { girados.push([a, a.getAttribute('style')]); a.style.setProperty('transform', 'none', 'important'); }
      const derecha = img.getBoundingClientRect();
      img.parentElement.querySelectorAll('*').forEach((o) => {
        const k = window.wTapa(o, derecha);
        if (!k) return;
        mal = true;
        // lo que queda entero dentro ya va en la foto; lo que se sale se deja además como elemento, en su mismo sitio
        if (k > 0.99) horneados.push(o);
      });
      girados.forEach(([e, v]) => { if (v === null) e.removeAttribute('style'); else e.setAttribute('style', v); });
      if (mal) { out.push(i); horneados.forEach((o) => o.setAttribute('data-w-horneado', i)); }
    });
    return out;
  });
  const fotos = [];
  if (tapadas.length) {
    const q = await b.newPage({ viewport: VISTA, deviceScaleFactor: 3 });
    await q.goto(origen, { waitUntil: 'networkidle' });
    await q.emulateMedia({ media: 'print' });
    await q.evaluate(TAPA);
    for (const i of tapadas) {
      // en la foto solo entran la imagen y lo que la tapa: las marcas, chinchetas y flechas siguen siendo elementos de la web
      // y la imagen se fotografía derecha, que el giro ya lo vuelve a poner su bloque
      await q.evaluate((n) => {
        const img = document.querySelectorAll('.pag img')[n];
        for (let a = img; a && !a.classList.contains('pag'); a = a.parentElement) a.style.setProperty('transform', 'none', 'important');
        const r = img.getBoundingClientRect(), todo = [...img.closest('.pag').querySelectorAll('*')];
        const tapas = [...img.parentElement.querySelectorAll('*')].filter((o) => window.wTapa(o, r));
        const fuera = todo.filter((o) => o !== img && !o.contains(img) && !tapas.includes(o));
        // una caja metida en un envoltorio heredaría su «hidden»: se fuerza a la vista
        tapas.forEach((o) => { o.dataset.wAntes = o.style.visibility; o.style.setProperty('visibility', 'visible', 'important'); });
        fuera.forEach((o) => { o.dataset.wAntes = o.style.visibility; o.style.setProperty('visibility', 'hidden', 'important'); });
      }, i);
      fotos.push([i, 'data:image/png;base64,' + (await q.locator('.pag img').nth(i).screenshot()).toString('base64')]);
      await q.evaluate(() => document.querySelectorAll('[data-w-antes]').forEach((o) => { o.style.visibility = o.dataset.wAntes; delete o.dataset.wAntes; }));
    }
    await q.close();
    await p.evaluate((f) => {
      const imgs = document.querySelectorAll('.pag img');
      // lo que ya va dentro de la foto no se pinta otra vez
      document.querySelectorAll('[data-w-horneado]').forEach((o) => { o.style.setProperty('visibility', 'hidden', 'important'); o.removeAttribute('data-w-horneado'); });
      f.forEach(([i, d]) => { const img = imgs[i]; img.src = d; ['object-fit:fill', 'clip-path:none', 'filter:none'].forEach((x) => img.style.setProperty(...x.split(':'), 'important')); });
    }, fotos);
  }

  const res = await p.evaluate(transformar, textos);
  res.tapadas = tapadas.length;
  res.reimpresos = reimpresos;
  fs.writeFileSync(SALIDA, JSON.stringify(res));
  await b.close();
})().catch((e) => { console.error(e.stack || String(e)); process.exit(1); });

function transformar(textos) {
  const pags = [...document.querySelectorAll('.pag')];
  const informe = { escala: [], quitado: [], remisiones: 0, sinRemision: [], enDibujo: 0, casillas: 0, pasos: 0, errores: [], cabeceras: 0, sinTexto: [], restos: [] };
  const limpio = (t) => (t || '').replace(/\s+/g, ' ').trim();
  const cs = (e) => getComputedStyle(e);
  const esSvg = (e) => e.namespaceURI === 'http://www.w3.org/2000/svg';
  const hijos = (e) => [...e.children].filter((h) => !['STYLE', 'SCRIPT', 'BR'].includes(h.tagName));
  const visible = (e) => cs(e).display !== 'none' && cs(e).visibility !== 'hidden';
  const enEncargo = (e) => !!e.closest('[data-pieza="prompt"],.prompt,.prompt-caja,[data-prompt]');
  const antes = { svg: document.querySelectorAll('.pag svg').length, img: document.querySelectorAll('.pag img').length };

  // ---- lo que solo vale en papel («la página siguiente»): se cambia con web-textos.json; si no aparece, se para ----
  const web = textos.web || {}, alias = {};
  pags.forEach((pg, i) => { if (pg.dataset.alias) alias[pg.dataset.alias] = i; });
  (web.textos || []).forEach((c) => {
    const donde = c.pag ? [pags[alias[c.pag]]].filter(Boolean) : pags;
    if (!donde.length) { informe.errores.push(`web-textos.json nombra una página que no está: ${c.pag}`); return; }
    const cabe = donde.flatMap((pg) => [...pg.querySelectorAll('*')].filter((e) => !['STYLE', 'SCRIPT'].includes(e.tagName) && limpio(e.textContent).includes(c.de) && ![...e.children].some((h) => limpio(h.textContent).includes(c.de))));
    if (cabe.length !== 1) { informe.errores.push(`web-textos.json: «${c.de}» sale ${cabe.length} veces`); return; }
    const e = cabe[0];
    if (enEncargo(e)) { informe.errores.push(`web-textos.json quiere cambiar el encargo: «${c.de}»`); return; }
    if (c.a === null) { e.remove(); return; }
    if (limpio(e.textContent) === c.de) { if (esSvg(e)) e.textContent = c.a; else e.innerHTML = c.a; return; }
    const n = [...e.childNodes].find((x) => x.nodeType === 3 && limpio(x.data).includes(c.de));
    if (n && /</.test(c.a)) { // con enlace dentro: se parte el texto y se mete el HTML en su sitio
      const t = n.data.replace(/\s+/g, ' '), k = t.indexOf(c.de), trozo = document.createElement('template');
      trozo.innerHTML = c.a;
      n.replaceWith(document.createTextNode(t.slice(0, k)), trozo.content, document.createTextNode(t.slice(k + c.de.length)));
      return;
    }
    if (!n) { informe.errores.push(`web-textos.json: «${c.de}» está partido por una etiqueta: pon el texto entero de su bloque`); return; }
    n.data = n.data.replace(/\s+/g, ' ').replace(c.de, c.a);
  });

  // ---- el encargo, en un solo bloque: en la hoja va partido porque no cabe ----
  if (web.encargo) {
    const hojas = pags.filter((pg) => pg.querySelector('.prompt')), trozos = hojas.flatMap((pg) => [...pg.querySelectorAll('.prompt')]);
    if (!trozos.length) informe.errores.push('web-textos.json habla del encargo y no hay ninguno');
    else {
      const uno = trozos[0], cuerpoUno = uno.closest('.cuerpo') || uno.parentElement;
      trozos.slice(1).forEach((t) => { const cj = t.parentElement; uno.append('\n\n', ...t.childNodes); t.remove(); if (!cj.children.length && !cj.classList.contains('cuerpo')) cj.remove(); });
      informe.encargo = uno.textContent;
      // cabeceras, tijeras y rótulos pintados como imagen: en la web, texto de verdad
      hojas.forEach((pg) => pg.querySelectorAll('img[src*="img-texto/"]').forEach((i) => { if (!i.closest('.pie')) i.setAttribute('data-w-fuera', ''); }));
      const cab = document.createElement('div'); cab.className = 'w-enc-cab'; cab.innerHTML = `<h2>${web.encargo.titulo}</h2><p>${web.encargo.antes}</p>`;
      const fin = document.createElement('p'); fin.className = 'w-enc-fin'; fin.innerHTML = web.encargo.despues;
      cuerpoUno.prepend(cab); uno.after(fin); uno.classList.add('w-entero');
    }
  }

  // ---- cada prompt de la base (prompt-N.txt), entero en un bloque: la hoja lo parte porque no cabe ----
  const pegado = (t) => t.normalize('NFKC').replace(/[\s\u00ad\u200b\ufeff]+/g, '');
  (web.encargo ? [] : textos.prompts || []).forEach(({ texto, rotulo }) => {
    const trozos = [...document.querySelectorAll('.pag .prompt')], t = pegado(texto);
    for (let i = 0; i < trozos.length; i++) {
      let junto = '', j = i;
      while (j < trozos.length && t.startsWith(junto + pegado(trozos[j].textContent))) junto += pegado(trozos[j++].textContent);
      if (junto !== t) continue;
      trozos[i].textContent = texto.trim();
      if (j - i > 1) {
        // el rótulo de la primera hoja habla de papel («1 de 7», «acaba en la pág. 22»)
        const pg = trozos[i].closest('.pag'), cab = document.createElement('div');
        pg.querySelectorAll('img').forEach((x) => { if (!x.closest('.pie')) x.setAttribute('data-w-fuera', ''); });
        cab.className = 'w-enc-cab'; cab.innerHTML = `<h2 style="font-size:36px;line-height:1.1">${rotulo}</h2><p>Cópialo entero y pégalo en tu IA: lo hace ella y te avisa cuando te necesite.</p>`;
        trozos[i].before(cab);
      }
      trozos.slice(i + 1, j).forEach((b) => {
        const pg = b.closest('.pag'); b.remove();
        // la hoja que solo seguía el encargo se queda sin su rótulo («2 de 4»)
        const resto = pg.cloneNode(true); resto.querySelectorAll('.pie').forEach((x) => x.remove());
        if (!limpio(resto.textContent) && !resto.querySelector('svg')) pg.querySelectorAll('img').forEach((x) => { if (!x.closest('.pie')) x.setAttribute('data-w-fuera', ''); });
      });
      return;
    }
  });

  // el encargo entero se marca: solo él lleva «Copiar todo» (arriba y abajo); el resto, «Copiar»
  (textos.prompts || []).forEach(({ texto }) => document.querySelectorAll('.pag [data-prompt], .pag .prompt, .pag pre').forEach((e) => { if (pegado(e.textContent) === pegado(texto)) e.classList.add('w-entero'); }));
  // un manual sin prompt en la base: su encargo es el recuadro largo, no hay prompt-N.txt con el que casarlo
  if (!web.encargo && !(textos.prompts || []).length) document.querySelectorAll('.pag .prompt').forEach((e) => { if (pegado(e.textContent).length > 400) e.classList.add('w-entero'); });

  // ---- bloques para copiar (antes de tocar nada) ----
  const pres = [...document.querySelectorAll('.pag *')].filter((e) => !esSvg(e) && (e.tagName === 'PRE' || cs(e).whiteSpace.startsWith('pre'))
    && !(e.parentElement && cs(e.parentElement).whiteSpace.startsWith('pre')) && limpio(e.textContent).length > 3
    // un renglón suelto de un pseudocódigo dibujado no es un bloque para pegar
    && (e.tagName === 'PRE' || e.textContent.includes('\n') || enEncargo(e)));
  const textoAntes = new Map(pres.map((e) => [e, e.textContent]));
  pres.forEach((e) => { e.classList.add('w-bloque'); if (enEncargo(e)) e.classList.add('w-enc'); });

  // ---- mobiliario de la hoja: pies, números sueltos y adornos fijos que se repiten en muchas páginas ----
  const firma = (e) => e.tagName + '.' + [...e.classList].join('.');
  const repes = {};
  pags.forEach((pg) => hijos(pg).forEach((h) => { if (cs(h).position === 'absolute') { const k = firma(h); (repes[k] = repes[k] || []).push(limpio(h.textContent)); } }));
  let quitados = 0;
  const fuera = { svg: 0, img: 0 }; // lo que se va con los pies y adornos, para cuadrar la cuenta
  const quita = (e) => {
    fuera.svg += e.querySelectorAll('svg').length + (e.tagName === 'svg' ? 1 : 0);
    fuera.img += e.querySelectorAll('img').length + (e.tagName === 'IMG' ? 1 : 0);
    e.remove();
  };
  document.querySelectorAll('[data-w-fuera]').forEach(quita);
  // una hoja que dibuja su cabecera como imagen y guarda su texto en «.solo-md»: en la web va el texto de verdad
  pags.forEach((pg) => {
    const gemelos = [...pg.querySelectorAll(':scope > .solo-md')], dibujados = [...pg.querySelectorAll(':scope > img[class^="dib-"]')];
    if (!gemelos.length || !dibujados.length) return;
    dibujados.forEach(quita);
    gemelos.forEach((g) => { g.classList.remove('solo-md'); g.querySelectorAll('h1,h2,h3').forEach((h) => { h.textContent = h.textContent.replace(/\s*·\s*\d+ de \d+\s*$/, ''); }); });
  });
  // las páginas del encargo pintan cabecera y pie como imagen (para que no se cuelen al copiar del PDF). En la web
  // va el texto de verdad, sacado literal de su fuente: el HTML que se fotografió (mismo id que la imagen) o el mapa
  // imagen → texto de su generador. Sin fuente literal, se queda la imagen (y se avisa).
  const nombreDe = (u) => (u || '').split(/[?#]/)[0].split('/').pop().replace(/\.(png|jpe?g|webp)$/i, '');
  const delHtml = (n) => {
    for (const s of textos.fuentes) {
      const m = new RegExp(`<[a-z]+[^<>]*\\sid=["']${n.replace(/[^\w-]/g, '')}["'][^<>]*>`, 'i').exec(s);
      if (!m) continue;
      const el = new DOMParser().parseFromString(s.slice(m.index), 'text/html').body.firstElementChild;
      if (el && !el.outerHTML.includes('${') && limpio(el.textContent)) return el;
    }
    return null;
  };
  const delMapa = (n) => {
    if (!textos.mapas[n]) return null;
    const caja = document.createElement('div');
    textos.mapas[n].filter(([que]) => que !== 'dib').forEach(([que, texto]) => { // «dib» es el dibujo de qué hoja trae qué: en la web no hay hojas
      const e = document.createElement(que === 'h' ? 'h2' : 'p'); const hijo = que === 'gancho' ? e.appendChild(document.createElement('b')) : e;
      hijo.textContent = texto; caja.appendChild(e);
    });
    return caja;
  };
  pags.forEach((pg) => {
    if (!pg.querySelector('.w-enc')) return;
    const pintadas = [...pg.querySelectorAll('img')].map((e) => [e, nombreDe(e.getAttribute('src'))])
      .concat([...pg.querySelectorAll('[style*="url("]')].filter((e) => !limpio(e.textContent)).map((e) => [e, nombreDe((e.getAttribute('style').match(/url\(["']?([^"')]+)/) || [])[1])]));
    pintadas.forEach(([e, n]) => {
      if (!/^(cab|pie|sigue$)/i.test(n || '') || e.closest('.w-enc') || !e.isConnected) return; // el talón lateral se queda como está
      if (/^(pie[-_]?\d|sigue$)/i.test(n)) { quita(e); return; } // el pie de la hoja, con su número
      const fuente = delHtml(n);
      if (fuente && fuente.matches('.pie, :has(> .pie:only-child)')) { quita(e); return; }
      const nuevo = fuente || delMapa(n);
      if (!nuevo) { informe.sinTexto.push(n); return; }
      const caja = document.createElement('div'); caja.className = 'w-cab';
      if (!fuente || fuente.matches('.snap')) [...nuevo.childNodes].forEach((x) => caja.appendChild(document.importNode(x, true)));
      else { const x = document.importNode(nuevo, true); x.removeAttribute('id'); x.style.removeProperty('width'); caja.appendChild(x); }
      caja.querySelectorAll('.pie, script, style').forEach((x) => x.remove());
      fuera.svg -= caja.querySelectorAll('svg').length; fuera.img -= caja.querySelectorAll('img').length;
      e.before(caja, document.createTextNode('\n')); quita(e);
      informe.cabeceras++;
    });
  });
  pags.forEach((pg, i) => {
    pg.querySelectorAll('.pie').forEach((e) => { const sin = e.cloneNode(true); sin.querySelectorAll('.hilo').forEach((x) => x.remove()); const n = ((sin.querySelector('.n') || sin).textContent.trim().match(/(\d+)$/) || [])[1]; if (n && +n !== i + 1) informe.errores.push(`la página ${i + 1} dice ${n} en su pie`); quita(e); });
    pg.querySelectorAll('nav.fases, svg.insignia').forEach(quita); // adornos de la hoja: en la web sobran
    hijos(pg).forEach((h) => {
      if (cs(h).position !== 'absolute') return;
      const t = repes[firma(h)] || [], iguales = t.filter((x) => x === limpio(h.textContent)).length;
      const r = h.getBoundingClientRect(), R = pg.getBoundingClientRect();
      const orilla = r.top - R.top < 110 || R.right - r.left < 70 || R.bottom - r.bottom < 70;
      if ((t.length >= pags.length * 0.25 && iguales >= t.length * 0.6 && orilla && !h.querySelector('h1,h2,h3,p,img'))
        || limpio(h.textContent) === String(i + 1)) { quitados++; quita(h); }
    });
    pg.querySelectorAll('*').forEach((e) => { if (!esSvg(e) && !['BR', 'STYLE'].includes(e.tagName) && cs(e).display === 'none') quita(e); });
  });
  if (quitados) informe.quitado.push(`${quitados} adornos repetidos de la hoja (pestañas, hilo de pasos, número)`);

  // un rótulo que la hoja pinta con CSS (::before o ::after) es texto del manual: pasa a texto de verdad
  const rotulos = pags.map((pg) => ['::before', '::after'].map((k) => { const c = getComputedStyle(pg, k).content; return /^".*"$/.test(c) && /[a-záéíóúñ]{4}/i.test(c) ? c.slice(1, -1).replace(/\\(["\\])/g, '$1') : ''; }));
  pags.forEach((pg, i) => rotulos[i].forEach((t, k) => {
    if (!t || rotulos.filter((r) => r[k] === t).length > pags.length / 2) return;
    const e = document.createElement('p'); e.className = 'w-rotulo'; e.textContent = t;
    if (k) pg.appendChild(e); else pg.prepend(e);
  }));

  // ---- títulos y remisiones ----
  const titulos = pags.map((pg) => {
    const h = [...pg.querySelectorAll('h1'), ...pg.querySelectorAll('h2')].find((x) => !x.closest('.w-cab,[data-sin-indice]'));
    if (h) { const c = h.cloneNode(true); c.querySelectorAll('br').forEach((x) => x.replaceWith(' ')); return limpio(c.textContent); }
    if (pg.querySelector('.w-enc')) return 'Que lo haga tu IA';
    let mejor = null, tam = 20;
    pg.querySelectorAll('*').forEach((e) => {
      const t = limpio(e.textContent); if (t.length < 6 || t.length > 70 || (e.children.length && e.tagName !== 'text')) return;
      const f = parseFloat(cs(e).fontSize) * (esSvg(e) && e.getScreenCTM && e.getScreenCTM() ? e.getScreenCTM().a : 1);
      if (f > tam) { tam = f; mejor = t; }
    });
    return mejor;
  });
  const seccion = []; let actual = 0;
  titulos.forEach((t, i) => { if (i === 0 || (t && t !== titulos[actual])) actual = i; seccion[i] = actual; });
  titulos.forEach((t, i) => { if (!t) titulos[i] = `Página ${i + 1}`; });
  const idDe = (i) => { const a = pags[i].dataset.alias; return a && /^[a-z][\w-]*$/i.test(a) && !(document.getElementById(a) && document.getElementById(a) !== pags[i]) ? a : `p-${i + 1}`; };
  const ids = pags.map((pg, i) => idDe(i)); // antes de que ninguno cambie
  // ---- listas de pasos (la vista global): cada renglón con su «pág. N» suelto pasa a ser entero el enlace ----
  pags.forEach((pg, i) => {
    const solas = [];
    const w = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const nodo = w.currentNode, padre = nodo.parentElement;
      if (!padre || esSvg(padre) || padre.closest('.w-bloque')) continue;
      const m = limpio(padre.textContent).match(/^[([·→\s]*(?:págs?\.|páginas?)\s*(\d{1,3})(?:\s*(?:a|y|-|–)\s*\d{1,3})?[)\]\s]*$/i);
      if (!m || +m[1] < 1 || +m[1] > pags.length) continue;
      let fila = padre.closest('li') || padre.parentElement;
      while (fila && fila !== pg && limpio(fila.textContent).length - limpio(padre.textContent).length < 4) fila = fila.parentElement;
      if (fila && fila !== pg && limpio(fila.textContent).length < 220) solas.push({ padre, fila, n: +m[1] });
    }
    const filas = solas.filter((x) => solas.filter((y) => y.fila === x.fila).length === 1);
    if (filas.length < 3) return;
    filas.forEach(({ fila, n, padre }) => {
      padre.textContent = 'ver'; padre.classList.add('w-ver');
      fila.classList.add('w-paso'); fila.setAttribute('data-ir', ids[seccion[n - 1]]); fila.setAttribute('role', 'link'); fila.setAttribute('tabindex', '0');
      informe.pasos++;
    });
  });

  // rellenar.py deja el número de «pág. N» en su propio <a data-pag>: se junta con su «pág.» para verlo como remisión
  pags.forEach((pg) => { pg.querySelectorAll('a[data-pag]').forEach((x) => x.replaceWith(x.textContent)); pg.normalize(); });
  const N = pags.length;
  // rellenar.py deja el número de «pág. N» en su propio <a data-pag>: se junta con su «pág.» para verlo como remisión
  pags.forEach((pg) => { pg.querySelectorAll('a[data-pag]').forEach((x) => x.replaceWith(x.textContent)); pg.normalize(); });
  const RE = /(\b(?:en|de|a)\s+)?((?:las?\s+)?)\b(págs?\.|páginas?)[\s\u00a0]*(\d{1,3}(?:(?:\s*,\s*|\s+(?:y|a|al)\s+)(?:(?:la\s+)?pág\.\s*)?\d{1,3})*)(?!\d|\s*(?:de Google|del PDF|de resultados))/gi;
  const nombre = (s) => `«${titulos[s].replace(/[«»]/g, '"').replace(/[.…]+$/, '')}»`;
  pags.forEach((pg, i) => {
    const w = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT), nodos = [];
    while (w.nextNode()) nodos.push(w.currentNode);
    nodos.forEach((nodo) => {
      const padre = nodo.parentElement;
      if (!padre || padre.closest('.w-bloque,style,script')) return;
      RE.lastIndex = 0;
      if (!RE.test(nodo.data)) return;
      RE.lastIndex = 0;
      if (esSvg(padre)) { // dentro de un dibujo no se cambia el texto (se saldría): se hace enlace
        const m = RE.exec(nodo.data), n = +m[4].match(/\d+/)[0];
        const t = padre.closest('text');
        // «pág. 6» suelto pasa a «ver»; entre paréntesis o al final de una frase, sobra: el texto entero ya es el enlace
        const sola = limpio(t ? t.textContent : nodo.data) === limpio(m[0]);
        nodo.data = sola ? 'ver cómo' : nodo.data.replace(/\s*[(·,:]?\s*(?:(?:en|de)\s+)?(?:las?\s+)?págs?\.\s*\d{1,3}(?:\s*(?:y|a|,)\s*\d{1,3})*\)?/gi, '');
        if (t && n >= 1 && n <= N) {
          const a = document.createElementNS('http://www.w3.org/2000/svg', 'a'); a.setAttribute('href', `#${ids[seccion[n - 1]]}`); a.setAttribute('class', 'w-rem'); a.setAttribute('aria-label', `Ir a ${nombre(seccion[n - 1])}`);
          t.replaceWith(a); a.appendChild(t); informe.enDibujo++;
        }
        return;
      }
      const frag = document.createDocumentFragment(); let ult = 0, m, cambio = false;
      while ((m = RE.exec(nodo.data))) {
        const nums = m[4].match(/\d+/g).map(Number);
        if (nums.some((n) => n < 1 || n > N)) { informe.sinRemision.push(`pág. ${i + 1}: «${m[0]}»`); continue; }
        const rango = /\d\s+(?:a|al)\s+/.test(m[4]);
        let unicos = [...new Set(nums.map((n) => seccion[n - 1]))];
        let prep = m[1] || '';
        const previo = nodo.data.slice(0, m.index);
        let articulo = false;
        if (!prep && !previo.trim() && !ult) {
          const bloque = padre.closest('p,li,div,td,h1,h2,h3') || pg, tw = document.createTreeWalker(bloque, NodeFilter.SHOW_TEXT);
          let antesDe = null, pegado = false; while (tw.nextNode() && tw.currentNode !== nodo) if (tw.currentNode.data.trim()) antesDe = tw.currentNode;
          if (antesDe && /\blas?\s+$/i.test(antesDe.data)) { antesDe.data = antesDe.data.replace(/\blas?\s+$/i, ''); pegado = true; }
          else if (antesDe && /\b(a|en|de)\s+$/i.test(antesDe.data)) pegado = true;
          if (pegado) articulo = true;
        }
        if (!articulo && !m[2] && !prep && !/(\b(y|o|en|de|a|ver|mira|lee)|,\s*en)\s+$/i.test(previo)) prep = /(^|[.!?·:]\s*)$/.test(previo) && /^[PL]/.test(m[0]) ? 'Ver ' : 'ver ';
        const varias = rango && unicos.length === 1 && m[2];
        frag.append(nodo.data.slice(ult, m.index) + prep + (varias ? `${m[2]}${m[3]} de ` : ''));
        unicos.forEach((s, k) => {
          if (k) frag.append(k === unicos.length - 1 ? (rango ? ' a ' : ' y ') : ', ');
          const a = document.createElement('a'); a.href = `#${ids[s]}`; a.className = 'w-rem'; a.textContent = nombre(s).slice(1, -1); frag.append(a);
        });
        ult = m.index + m[0].length; cambio = true; informe.remisiones++;
      }
      if (cambio) {
        let resto = nodo.data.slice(ult);
        // «(ver «X»).» en la web es solo el botón: el paréntesis y el «ver» sobran
        const uno = [...frag.childNodes].filter((x) => x.nodeType === 1);
        const antes = uno.length === 1 && uno[0].previousSibling;
        if (antes && antes.nodeType === 3 && /\s*\(\s*ver\s*$/i.test(antes.data) && /^\s*\)/.test(resto)) {
          antes.data = antes.data.replace(/\s*\(\s*ver\s*$/i, ' '); resto = resto.replace(/^\s*\)/, '').replace(/^\.\s*$/, '');
        }
        frag.append(resto); nodo.replaceWith(frag);
      }
    });
  });

  // ---- leyendas: cada letra (a, b, c) con su texto, en su renglón ----
  pags.forEach((pg) => pg.querySelectorAll('p').forEach((p) => {
    const nodos = [...p.childNodes].filter((x) => x.nodeType === 1 || x.data?.trim());
    const chip = (x) => x.nodeType === 1 && x.classList.contains('chip');
    if (!nodos.length || !chip(nodos[0]) || esSvg(p)) return;
    let fila = null, antes = '';
    [...p.childNodes].forEach((x) => {
      if (chip(x) && (!fila || /[.?!»]\s*$/.test(antes))) { fila = document.createElement('span'); fila.className = 'w-ley'; p.insertBefore(fila, x); }
      if (!fila) return;
      antes = (chip(x) ? '' : antes) + x.textContent; fila.append(x);
    });
  }));

  // ---- casillas de las listas de comprobar ----
  pags.forEach((pg, i) => {
    if (!(pg.querySelector('[data-pieza="checklist"],[data-pieza="cabina"]') || /\bmarca[rs]?\b|casilla|comprobaci[oó]n|sembrada cuando/i.test(pg.textContent))) return;
    let k = 0;
    const marca = (e) => { e.setAttribute('data-k', `${i + 1}-${++k}`); e.setAttribute('role', 'checkbox'); e.setAttribute('tabindex', '0'); e.setAttribute('aria-checked', 'false'); e.setAttribute('aria-label', `Casilla ${k}`); informe.casillas++; };
    [...pg.querySelectorAll('*')].forEach((e) => {
      if (esSvg(e)) {
        if (!['rect', 'path'].includes(e.tagName) || cs(e).stroke === 'none') return;
        const q = e.getBoundingClientRect();
        if (q.width < 11 || q.width > 36 || Math.abs(q.width - q.height) > 3.5) return;
        const d = e.getAttribute('d') || '';
        if (e.tagName === 'path' && ((d.match(/[LQCHV]/gi) || []).length < 4 || !/^(white|#fff|#ffffff|none)$/i.test(e.getAttribute('fill') || ''))) return;
        const svg = e.ownerSVGElement;
        if (!svg || e.closest('defs,marker,pattern')) return;
        const dentro = [...svg.querySelectorAll('text')].some((t) => { const r = t.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x > q.left && x < q.right && y > q.top && y < q.bottom; });
        if (dentro) return;
        const bb = e.getBBox(), ns = svg.namespaceURI, g = document.createElementNS(ns, 'g');
        g.setAttribute('class', 'w-casilla');
        const zona = document.createElementNS(ns, 'rect');
        [['x', bb.x], ['y', bb.y], ['width', bb.width], ['height', bb.height], ['fill', 'transparent'], ['stroke', 'none'], ['class', 'w-zona']].forEach(([a, v]) => zona.setAttribute(a, v));
        const ok = document.createElementNS(ns, 'path');
        ok.setAttribute('class', 'w-ok'); ok.setAttribute('d', `M${bb.x + bb.width * 0.18} ${bb.y + bb.height * 0.55}L${bb.x + bb.width * 0.42} ${bb.y + bb.height * 0.8}L${bb.x + bb.width * 0.95} ${bb.y + bb.height * 0.08}`);
        ok.setAttribute('stroke-width', bb.width * 0.14);
        e.after(g); g.append(zona, ok); marca(g);
      } else {
        if (e.childElementCount || e.textContent.trim() || ['IMG', 'BR'].includes(e.tagName)) return;
        const s = cs(e), w = e.offsetWidth, h = e.offsetHeight;
        if (w < 10 || w > 36 || Math.abs(w - h) > 2 || parseFloat(s.borderTopWidth) === 0 || parseFloat(s.borderLeftWidth) === 0 || s.borderTopStyle === 'dashed' || (parseFloat(s.borderTopLeftRadius) > w * 0.35 && !e.closest('[data-pieza="checklist"],[data-pieza="cabina"]'))) return;
        e.classList.add('w-casilla'); marca(e);
      }
    });
  });

  // ---- fluir o dejar a escala ----
  const especificado = (e, k) => { try { return String(e.computedStyleMap().get(k)); } catch (x) { return 'auto'; } };
  const largo = (e) => limpio(e.textContent).length;
  const PIEZA_DIBUJADA = /flujo|grafica|mapa|camino|diagrama/;
  const filaDiagrama = (e) => {
    const s = cs(e), h = hijos(e);
    if (h.length < 3 || largo(e) > 420 || !((s.display.includes('flex') && s.flexDirection === 'row') || s.display.includes('grid'))) return false;
    return h.some((x) => /^[→←↓↑➜⟶▶›]+$/.test(limpio(x.textContent)) || (x.tagName === 'svg' && x.getBoundingClientRect().width < 70) || /^fl(echa)?$/.test(x.getAttribute('class') || ''));
  };
  const prosa = (e) => (e.matches('p,li') && largo(e) >= 60) || [...e.querySelectorAll('p,li')].some((x) => largo(x) >= 60);
  // una fila sin salto de línea con piezas cortas (barras, pasos, etiquetas) solo se entiende en fila
  const filaCorta = (e) => {
    const s = cs(e), h = hijos(e).filter(visible);
    if (!s.display.includes('flex') || s.flexDirection !== 'row' || s.flexWrap !== 'nowrap' || e.offsetWidth < 420 || largo(e) > 260 || e.querySelector('h1,h2,h3')) return false;
    const enParte = h.filter((x) => parseFloat(especificado(x, 'width')) > 0 && /%$/.test(especificado(x, 'width')) || parseFloat(especificado(x, 'flex-basis')) > 0 && /%$/.test(especificado(x, 'flex-basis'))).length;
    return h.every((x) => largo(x) < 60) && (h.length >= 3 || enParte >= 2);
  };
  function tipo(e) {
    if (e.classList.contains('w-bloque')) return 'flujo';
    // una lista para marcar es texto: sus filas parten el renglón, nunca van a escala
    const lista = e.closest('[data-pieza="checklist"],[data-pieza="lista"]');
    if (lista && !hijos(e).some((x) => cs(x).position === 'absolute')) return 'flujo';
    const h = hijos(e).filter(visible);
    const abs = h.filter((x) => cs(x).position === 'absolute');
    const R = e.getBoundingClientRect(), area = (x) => { const r = x.getBoundingClientRect(); return r.width * r.height; };
    if (!abs.length) {
      // una columna de rótulos colocados a la altura de las marcas de su vecino no se puede separar de él
      const rotulos = (x) => !limpio([...x.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('')) && hijos(x).length && hijos(x).every((y) => cs(y).position === 'absolute' && largo(y));
      if (cs(e).display.includes('flex') && cs(e).flexDirection === 'row' && h.length === 2 && h.some(rotulos) && h.some((x) => !rotulos(x) && x.querySelector('img'))) return 'figura';
      const colocadas = (k) => h.filter((x) => /^\d/.test(especificado(x, k))).length;
      if (cs(e).display.includes('grid') && cs(e).gridTemplateColumns.split(' ').length >= 3 && colocadas('grid-column-start') >= 4 && colocadas('grid-row-start') >= 4) return 'figura';
      const dibujada = PIEZA_DIBUJADA.test(e.dataset.pieza || '') && e.querySelector('.fl,svg') && cs(e).display !== 'block' && largo(e) < 500 && R.width > 420;
      return filaDiagrama(e) || filaCorta(e) || dibujada ? 'figura' : 'flujo';
    }
    const sumaAbs = abs.reduce((a, x) => a + area(x), 0);
    // marcas puestas encima de una foto o un dibujo: van juntas, o al encoger se descolocan
    const pisan = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 4 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 4;
    const fondos = h.filter((x) => !abs.includes(x) && (x.tagName === 'IMG' || x.tagName === 'svg' || x.querySelector('img')) && x.getBoundingClientRect().width >= 130);
    // un bloque ancho de texto que flota (un índice al pie) no es una marca: va detrás, en una columna
    const bloque = (x) => x.getBoundingClientRect().width >= R.width * 0.8 && largo(x) >= 60 && !x.querySelector('img,svg');
    if (abs.every(bloque)) return 'apilar';
    if (fondos.some((f) => abs.some((x) => pisan(x.getBoundingClientRect(), f.getBoundingClientRect())))) return 'figura';
    if (sumaAbs < area(e) * 0.08 && !abs.some((x) => x.tagName === 'IMG') && (largo(e) >= 30 || h.length > abs.length)) return 'adorno';
    const fondo = h.some((x) => x.tagName === 'svg' && area(x) > area(e) * 0.45);
    if (!fondo && abs.length <= 6 && abs.some(prosa)) return 'apilar';
    return 'figura';
  }
  const flujo = [], figuras = [], apilados = new Set();

  function visita(e, n) {
    if (esSvg(e)) { if (e.getBoundingClientRect().width >= 90) figuras.push({ e, n }); return; }
    if (e.tagName === 'IMG') { if (e.getBoundingClientRect().width >= 130) figuras.push({ e, n }); else flujo.push({ e, n }); return; }
    const t = tipo(e);
    if (t === 'figura') { figuras.push({ e, n }); return; }
    flujo.push({ e, n, t });
    hijos(e).forEach((h) => { apila(t, h); visita(h, n); });
  }
  // lo que flota se pone en la fila; en un «adorno» solo si es un rótulo (las letras y números de una marca se quedan)
  function apila(t, h) {
    if (cs(h).position === 'absolute' && (t === 'apilar' || t === 'figura' || (t === 'adorno' && largo(h) > 3))) apilados.add(h);
  }
  pags.forEach((pg, n) => {
    const t = tipo(pg);
    const abs = hijos(pg).filter((x) => cs(x).position === 'absolute');
    // una página se queda entera a escala solo si es un dibujo colocado por coordenadas
    // si los bloques que flotan no se montan unos sobre otros (una portada), se apilan como cualquier texto
    const R2 = abs.map((x) => x.getBoundingClientRect());
    const montados = R2.some((a, i) => R2.some((c, j) => j > i && Math.min(a.right, c.right) - Math.max(a.left, c.left) > 12 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 12));
    if (t === 'figura' && abs.length >= 4 && !abs.some(prosa) && montados) { figuras.push({ e: pg, n, entera: true }); return; }
    flujo.push({ e: pg, n, pag: true });
    hijos(pg).forEach((h) => { apila(t, h); visita(h, n); });
  });

  // 1.º se mide todo (un cambio arrastra a los demás); 2.º se aplica
  const pon = [];
  const est = (e, k, v) => pon.push(() => e.style.setProperty(k, v, 'important'));
  const vari = (e, k, v) => pon.push(() => e.style.setProperty(k, v));
  const cls = (e, c) => pon.push(() => e.classList.add(c));
  const blanco = (c) => { const v = c.match(/[\d.]+/g); if (!v) return true; if (v.length > 3 && +v[3] === 0) return true; return +v[0] > 248 && +v[1] > 248 && +v[2] > 240; };
  const conTexto = (e) => [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim());

  flujo.forEach(({ e, pag }) => {
    const s = cs(e), h = hijos(e).filter(visible), W = e.offsetWidth;
    if (pag) {
      if (!blanco(s.backgroundColor) || s.backgroundImage !== 'none') cls(e, 'w-tinta');
    } else {
      if (apilados.has(e)) { est(e, 'position', 'relative'); ['left', 'right', 'top', 'bottom'].forEach((k) => est(e, k, 'auto')); est(e, 'width', 'auto'); est(e, 'height', 'auto'); est(e, 'transform', 'none'); }
      const w = especificado(e, 'width'), alto = especificado(e, 'height');
      if (/px$/.test(w) && parseFloat(w) > 110) { est(e, 'width', 'auto'); est(e, 'max-width', '100%'); }
      else if (/%$/.test(w) && parseFloat(w) < 100 && parseFloat(w) > 55) cls(e, 'w-lleno');
      const mw = especificado(e, 'max-width');
      if (/px$/.test(mw)) est(e, 'max-width', parseFloat(mw) > 420 ? '100%' : `min(100%, ${Math.round(parseFloat(mw) * 1.25)}px)`);
      if (/px$/.test(alto) && largo(e) > 0) { est(e, 'height', 'auto'); if (parseFloat(alto) < 60) est(e, 'min-height', alto); }
      if (parseFloat(s.minHeight) > 80) est(e, 'min-height', '0');
      ['margin-left', 'margin-right', 'margin-top', 'margin-bottom'].forEach((c) => { const v = parseFloat(s.getPropertyValue(c)); if (v < -6) est(e, c, '0'); else if (v > 36 && /px$/.test(especificado(e, c))) est(e, c, '32px'); });
      if (s.transform !== 'none' && largo(e) > 14) est(e, 'transform', 'none');
      if (s.whiteSpace === 'nowrap' && largo(e) > 22) est(e, 'white-space', 'normal');
      if (s.writingMode !== 'horizontal-tb') est(e, 'writing-mode', 'horizontal-tb');
    }
    if (s.zoom !== '1') est(e, 'zoom', '1');
    if (parseFloat(s.paddingLeft) > 30) cls(e, 'w-pi'); if (parseFloat(s.paddingRight) > 30) cls(e, 'w-pd');
    if (parseFloat(s.paddingTop) > 36) cls(e, 'w-pa'); if (parseFloat(s.paddingBottom) > 36) cls(e, 'w-pb');
    if (s.columnCount !== 'auto' && +s.columnCount > 1) est(e, 'column-count', '1');
    if (s.display.includes('grid') && !e.classList.contains('w-bloque')) {
      const c = s.gridTemplateColumns.split(' ').map(parseFloat).filter((x) => !isNaN(x));
      if (c.length > 1) {
        // si el manual las pidió en partes (fr), valen las suyas: lo medido ya lleva el texto reescrito de las remisiones
        const esp = especificado(e, 'grid-template-columns');
        const ancho = /^\s*(?:(?:repeat\(\d+,\s*[\d.]+fr\)|[\d.]+fr|[\d.]+px)\s*)+$/.test(esp) && esp.includes('fr')
          ? esp.replace(/repeat\((\d+),\s*([\d.]+fr)\)/g, (m, n, v) => Array(+n).fill(v).join(' ')).replace(/([\d.]+)fr/g, 'minmax(0,$1fr)')
          : c.map((x) => (x < 110 ? `minmax(${Math.round(x)}px,auto)` : `minmax(0,${Math.round(x)}fr)`)).join(' ');
        const cortos = h.every((x) => largo(x) < 14);
        let movil = 'minmax(0,1fr)';
        if (cortos && c.length <= 3) movil = ancho;
        else if (c.length === 3 && c[0] < 60 && c[1] > 2 * c[2] && h.length === 3) { movil = `minmax(${Math.round(c[0])}px,auto) minmax(0,1fr)`; cls(e, 'w-g3'); }
        else if (c.length === 2 && Math.min(...c) < 90) movil = c[0] < c[1] ? `minmax(${Math.round(c[0])}px,auto) minmax(0,1fr)` : `minmax(0,1fr) minmax(${Math.round(c[1])}px,auto)`;
        cls(e, 'w-g'); vari(e, '--w-cols', ancho); vari(e, '--w-cols-m', movil);
        if (movil === 'minmax(0,1fr)') cls(e, 'w-g1');
      }
    } else if (s.display.includes('flex') && s.flexDirection === 'row') {
      const grandes = h.filter((x) => largo(x) >= 24).length;
      cls(e, grandes >= 2 ? 'w-fx' : (h.length > 3 || (e.scrollWidth > 340 && !grandes) ? 'w-fw' : 'w-fr'));
    }
    if (e.tagName === 'TABLE' && W > 350) cls(e, 'w-tabla');
    if (conTexto(e)) {
      const f = parseFloat(s.fontSize);
      const nf = f <= 13.4 ? 16 : f < 18.5 ? 18 : Math.round(f);
      const bw = e.offsetWidth, bh = e.offsetHeight, radio = s.borderTopLeftRadius;
      // un número dentro de un círculo: crece el círculo entero, nunca solo de alto
      if (bw && Math.abs(bw - bh) <= 2 && bw < 90 && largo(e) <= 3 && (radio.endsWith('%') ? parseFloat(radio) >= 45 : parseFloat(radio) >= bw * 0.45)) {
        const d = Math.max(bw, Math.round(nf * 1.6));
        [['font-size', `${nf}px`], ['width', `${d}px`], ['min-width', `${d}px`], ['height', `${d}px`], ['min-height', `${d}px`], ['line-height', s.display.includes('flex') || s.display.includes('grid') ? '1' : `${d - 2 * parseFloat(s.borderTopWidth || 0)}px`]].forEach(([k, v]) => est(e, k, v));
        return;
      }
      est(e, 'font-size', nf > 27 ? `max(27px, min(${nf}px, ${Math.max(7.4, nf / 6).toFixed(1)}vw))` : `${nf}px`);
      if (nf > 60) est(e, 'padding-bottom', '.16em'); // el rabo de una letra enorme no pisa lo de debajo
      if (s.lineHeight !== 'normal') { const r = parseFloat(s.lineHeight) / f; est(e, 'line-height', String(+(f < 19 ? Math.max(r, 1.42) : Math.max(r, 1.05)).toFixed(2))); }
    }
  });

  // letra más pequeña de cada dibujo, en px de la hoja: manda cuánto puede encoger
  const minLetra = (raiz) => {
    let min = 0;
    [raiz, ...raiz.querySelectorAll('*')].forEach((x) => {
      if (!conTexto(x) || !x.getBoundingClientRect().width || x.closest('defs,title,desc,style')) return;
      let f = parseFloat(cs(x).fontSize);
      if (esSvg(x) && x.getScreenCTM) { const m = x.getScreenCTM(); if (m) f *= Math.hypot(m.a, m.b); }
      if (f && (!min || f < min)) min = f;
    });
    return Math.round(min * 10) / 10;
  };
  // un bloque pegado al fondo de una composición que ahora crece más que en la hoja pasa a ir detrás
  figuras.forEach((f) => {
    if (f.entera || esSvg(f.e) || f.e.tagName === 'IMG') return;
    [...f.e.children].forEach((h) => {
      // se compara con el bloque de antes que va en el flujo: dos sellos en la misma fila (ⓐⓑⓒⓓ bajo una captura) no se pisan
      let antes = h.previousElementSibling;
      while (antes && cs(antes).position === 'absolute') antes = antes.previousElementSibling;
      if (!antes || cs(h).position !== 'absolute' || especificado(h, 'bottom') === 'auto' || especificado(h, 'top') !== 'auto' || h.getBoundingClientRect().top >= antes.getBoundingClientRect().bottom - 2) return;
      if (!limpio(h.textContent) || !limpio(h.textContent).length) return;
      h.style.setProperty('position', 'static', 'important'); f.e.style.setProperty('height', 'auto', 'important');
    });
  });
  const medidas = figuras.map((f) => {
    const s = cs(f.e), r = f.e.getBoundingClientRect();
    const W = f.e.offsetWidth || r.width, H = f.e.offsetHeight || r.height;
    // lo colocado por coordenadas puede salirse por abajo de su bloque: ese hueco se reserva
    let sale = 0;
    if (!esSvg(f.e) && f.e.tagName !== 'IMG' && s.overflowY === 'visible') f.e.querySelectorAll('*').forEach((x) => {
      if (esSvg(x) && x.tagName !== 'svg') return;
      const q = x.getBoundingClientRect(); if (q.width && q.height) sale = Math.max(sale, q.bottom - r.bottom);
    });
    return { ...f, sale: sale > 4 ? Math.ceil(sale) : 0, W: Math.round(W * 10) / 10, H: Math.round(H * 10) / 10, m: f.e.tagName === 'IMG' ? 0 : minLetra(f.e), col: s.gridColumn, parrafos: !esSvg(f.e) && f.e.tagName !== 'IMG' && prosa(f.e) };
  });
  pon.forEach((f) => f());

  const CLAVES = ['display', 'grid-template-columns', 'grid-template-rows', 'flex-direction', 'align-items', 'justify-content', 'row-gap', 'column-gap', 'background-color', 'background-image', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'color', 'font-size', 'font-family', 'line-height', 'text-align', 'box-shadow'];
  medidas.forEach(({ e, n, W, H, m, col, parrafos, entera, sale }) => {
    if (entera) informe.escala.push({ pag: n + 1, que: 'la página entera (todo colocado por coordenadas)' });
    else if (parrafos) informe.escala.push({ pag: n + 1, que: `composición con párrafos colocados por coordenadas (${e.getAttribute('class') || e.dataset.pieza || e.tagName.toLowerCase()})` });
    else if (!esSvg(e) && e.tagName !== 'IMG' && !e.querySelector(':scope > svg, :scope > img') && limpio(e.textContent).length > 20) informe.escala.push({ pag: n + 1, que: `bloque de texto en fila o maqueta (${e.getAttribute('class') || e.dataset.pieza || e.tagName.toLowerCase()})` });
    const caja = document.createElement('div'); caja.className = 'w-fig'; caja.dataset.w = W; caja.dataset.m = entera ? 0 : m || 0; // una hoja entera cabe a lo ancho: para leerla está «ampliar»
    if (entera) {
      const dentro = document.createElement('div'); dentro.className = 'w-lienzo';
      dentro.style.cssText = `position:relative;width:${W}px;height:${H}px`;
      while (e.firstChild) dentro.appendChild(e.firstChild);
      caja.appendChild(dentro); e.appendChild(caja); e.classList.add('w-entera'); return;
    }
    const foto = [e, ...(esSvg(e) ? [] : hijos(e))].map((x) => [x, CLAVES.map((k) => cs(x).getPropertyValue(k))]);
    if (col && col !== 'auto') caja.style.gridColumn = col;
    e.before(caja); caja.appendChild(e);
    const fijar = (k, v) => e.style.setProperty(k, v, 'important');
    fijar('width', W + 'px'); fijar('max-width', 'none'); fijar('margin', sale ? `0 0 ${sale}px 0` : '0'); fijar('flex', 'none');
    // a un dibujo o una foto solo se le fija el ancho: el alto sale de su proporción
    if ((e.tagName === 'svg' && e.getAttribute('viewBox')) || e.tagName === 'IMG') fijar('height', 'auto');
    else fijar('height', H + 'px');
    const pos = cs(e).position;
    if (pos === 'absolute' || pos === 'static') { fijar('position', 'relative'); ['left', 'top', 'right', 'bottom'].forEach((k) => fijar(k, 'auto')); }
    // al meterlo en la caja se pierden las reglas «padre > hijo» del manual: lo que cambie se vuelve a poner
    foto.forEach(([x, v]) => CLAVES.forEach((k, i) => { if (!esSvg(x) && cs(x).getPropertyValue(k) !== v[i]) x.style.setProperty(k, v[i], 'important'); }));
    // el nombre de la sección es más largo que «pág. N»: el recuadro de alto fijo que lo lleva crece con él
    e.querySelectorAll('*').forEach((x) => {
      if (esSvg(x) || !x.querySelector('a.w-rem') || cs(x).overflowY !== 'visible' || x.scrollHeight <= x.clientHeight + 2) return;
      x.style.setProperty('min-height', `${x.offsetHeight}px`, 'important'); x.style.setProperty('height', 'auto', 'important');
      const bajo = Math.ceil(x.getBoundingClientRect().bottom - e.getBoundingClientRect().bottom);
      if (bajo > -3) fijar('height', `${e.offsetHeight + bajo + 4}px`); // el borde de abajo no se corta al encoger
    });
  });

  // marcas colgadas a la izquierda de su bloque: el bloque les hace sitio o se salen de la pantalla
  document.querySelectorAll('.pag *').forEach((e) => {
    if (esSvg(e) || e.closest('.w-fig') || cs(e).position !== 'absolute' || cs(e.parentElement).position !== 'relative') return;
    const x = parseFloat(cs(e).left); if (x < -8 && x > -90 && limpio(e.textContent)) e.parentElement.style.setProperty('margin-left', `${Math.ceil(-x)}px`, 'important');
  });
  document.querySelectorAll('.pag a[href^="http"]').forEach((a) => { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); });
  pags.forEach((pg, i) => { pg.id = ids[i]; pg.classList.add('w-sec'); if (seccion[i] !== i) pg.classList.add('w-sigue'); });
  pres.forEach((e) => { if (e.textContent !== textoAntes.get(e)) informe.errores.push('un bloque para copiar ha cambiado al convertir'); });

  // lo que se lee al final no puede hablar de hojas
  const vale = web.vale || [];
  pags.forEach((pg, i) => {
    const c = pg.cloneNode(true); c.querySelectorAll('style,script').forEach((x) => x.remove());
    c.querySelectorAll('.w-enc').forEach((x) => x.remove()); // el encargo se pega tal cual: no se puede cambiar aquí
    c.querySelectorAll('p,div,li,text,h1,h2,h3,td,span').forEach((x) => x.append(' '));
    const t = limpio(c.textContent);
    for (const m of t.matchAll(/(^|[^\p{L}])(págs?\.|páginas?|hojas? (?:siguientes?|anterior(?:es)?|de al lado|\d+)|(?:siguientes?|anterior(?:es)?|próximas?) hojas?|tijeras|segunda mitad)(?!\p{L})/giu)) {
      const trozo = t.slice(Math.max(0, m.index - 40), m.index + 50);
      // «vale» disculpa solo la palabra que cae dentro de su trozo, no las que tenga al lado
      const ini = m.index + m[1].length;
      if (!vale.some((v) => { for (let k = t.indexOf(v); v && k >= 0; k = t.indexOf(v, k + 1)) if (k <= ini && k + v.length > ini) return true; return false; })) informe.restos.push(`${pg.dataset.alias || i + 1}: …${trozo}…`);
    }
  });

  const sueltos = [...document.querySelectorAll('svg')].filter((s) => !s.closest('.pag') && !s.parentElement.closest('svg') && s.querySelector('[id]'))
    .map((s) => { const c = s.cloneNode(true); c.setAttribute('width', '0'); c.setAttribute('height', '0'); c.setAttribute('aria-hidden', 'true'); c.setAttribute('style', 'position:absolute;overflow:hidden'); return c.outerHTML; }).join('');
  const indice = []; seccion.forEach((s, i) => { if (s === i) indice.push({ id: ids[i], t: titulos[i], n: i }); });
  return {
    paginas: pags.length, claseBody: document.body.className, alias, ids, seccion, cuerpo: sueltos + pags.map((x) => x.outerHTML).join('\n'), indice, informe, antes,
    despues: { svg: document.querySelectorAll('.pag svg').length, img: document.querySelectorAll('.pag img').length },
    encargo: document.querySelectorAll('.w-enc').length, encargos: [...document.querySelectorAll('.w-enc')].map((e) => e.textContent), fuera,
  };
}
