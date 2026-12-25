(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const crear = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; if (tag === 'button') e.type = 'button'; return e; };

  // ---- dibujos a escala: se encogen hasta caber, sin deslizar; para leerlos, se amplían ----
  const figs = $$('.w-fig');
  // una columna que el texto deja en una letra por renglón se apila
  const desaplastar = () => {
    $$('.w-apila').forEach((e) => e.classList.remove('w-apila'));
    for (let vuelta = 0; vuelta < 3; vuelta++) {
      let hubo = false;
      $$('.w-columna .pag *').forEach((e) => {
        if (e.closest('.w-fig,svg,.w-bloque') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || e.textContent.trim().length < 3) return;
        const r = e.getBoundingClientRect();
        // también la columna que se queda en 0 de ancho, y el número grande partido en renglones
        const solaPartida = () => { if (/\s/.test(e.textContent.trim()) || e.children.length) return false; const g = document.createRange(); g.selectNodeContents(e); return new Set([...g.getClientRects()].map((c) => Math.round(c.top))).size > 1; };
        if (!r.height || (!solaPartida() && (r.width >= 110 || r.height < r.width * 1.5 || r.height < parseFloat(getComputedStyle(e).fontSize) * 2.4))) return;
        for (let x = e; x.parentElement && !x.classList.contains('pag'); x = x.parentElement) {
          const p = x.parentElement, s = getComputedStyle(p);
          const fila = (s.display.includes('flex') && s.flexDirection === 'row') || (s.display.includes('grid') && s.gridTemplateColumns.split(' ').length > 1);
          if (fila && p.children.length > 1 && !p.classList.contains('w-apila')) { p.classList.add('w-apila'); hubo = true; break; }
        }
      });
      if (!hubo) break;
    }
    // una fila que no cabe: lo diminuto (un icono) no se aplasta; si es texto, se apila
    $$('.w-columna .pag *').forEach((p) => {
      const s = getComputedStyle(p);
      if (p.closest('.w-fig,svg,.w-bloque') || !s.display.includes('flex') || s.flexDirection !== 'row' || p.children.length < 2) return;
      [...p.children].forEach((x) => {
        if (x.ownerSVGElement || !x.clientWidth || x.scrollWidth <= x.clientWidth + 2 || getComputedStyle(x).overflowX !== 'visible' || !x.textContent.trim()) return;
        if (x.textContent.trim().length <= 3) x.style.setProperty('flex-shrink', '0', 'important');
        // un icono o una casilla con su texto al lado no se separan: el texto parte
        else if (x.previousElementSibling && x.previousElementSibling.getBoundingClientRect().width <= 56) x.style.setProperty('overflow-wrap', 'anywhere', 'important');
        else p.classList.add('w-apila');
      });
    });
    // un renglón que no puede partir y se sale de la columna, parte
    const col = $('.w-columna'), tope = col.getBoundingClientRect().right - parseFloat(getComputedStyle(col).paddingRight);
    $$('.w-columna .pag *').forEach((x) => {
      if (x.closest('.w-fig,svg,.w-bloque') || x.getBoundingClientRect().right <= tope + 1 || ![...x.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) return;
      x.style.setProperty('white-space', 'normal', 'important'); x.style.setProperty('overflow-wrap', 'anywhere', 'important');
    });
    // un título que se parte por la mitad de una palabra, al lado de un dibujo: el dibujo baja
    $$('.w-columna .pag h1,.w-columna .pag h2,.w-columna .pag h3').forEach((h) => {
      if (h.closest('.w-fig,.w-lienzo')) return;
      const tw = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); let rota = false;
      while (tw.nextNode() && !rota) for (const m of tw.currentNode.data.matchAll(/[^\s-]+/g)) {
        const g = document.createRange(); g.setStart(tw.currentNode, m.index); g.setEnd(tw.currentNode, m.index + m[0].length);
        if (new Set([...g.getClientRects()].map((q) => Math.round(q.top))).size > 1) rota = true;
      }
      for (let x = h; rota && x.parentElement && !x.classList.contains('pag'); x = x.parentElement) {
        const s = getComputedStyle(x.parentElement);
        if (s.display.includes('flex') && s.flexDirection === 'row') { x.parentElement.classList.add('w-apila'); break; }
      }
    });
    // con las piezas ya en una columna, una flecha «al lado» no señala a nada y se sale de la pantalla
    if (innerWidth <= 640) $$('.w-columna .w-g1 *, .w-columna .w-fx *').forEach((x) => {
      ['before', 'after'].forEach((k) => { const c = getComputedStyle(x, `::${k}`); if (/^"\s*[→➜⟶▶›]\s*"$/.test(c.content) && c.position === 'absolute') x.classList.add(`w-sf-${k}`); });
    });
    // aire: un título no va pegado a su texto, ni un recuadro o un aviso al párrafo de arriba
    $$('.w-columna .pag h1,.w-columna .pag h2,.w-columna .pag h3,.w-columna .pag h4,.w-columna .pag h1 ~ *,.w-columna .pag p ~ *,.w-columna .pag ul ~ *,.w-columna .pag div ~ *').forEach((x) => {
      const a = x.previousElementSibling; if (!a || x.closest('.w-fig,svg,.w-bloque,.w-lienzo')) return;
      const s = getComputedStyle(x), sa = getComputedStyle(a), r = x.getBoundingClientRect(), ra = a.getBoundingClientRect();
      if (!r.height || !ra.height || s.position === 'absolute' || sa.position === 'absolute' || s.display.startsWith('inline') && s.display !== 'inline-block' || r.top < ra.bottom - 2) return;
      const caja = parseFloat(s.borderTopWidth) > 0 || s.backgroundColor !== 'rgba(0, 0, 0, 0)' || (s.display === 'flex' && s.flexDirection === 'row' && x.textContent.trim().length > 30);
      const titulo = /^H[1-4]$/.test(a.tagName) || (a.lastElementChild && /^H[1-4]$/.test(a.lastElementChild.tagName));
      const quiero = titulo ? 12 : (caja ? 14 : 0);
      if (quiero && r.top - ra.bottom < quiero) x.style.setProperty('margin-top', `${Math.ceil((parseFloat(s.marginTop) || 0) + quiero - (r.top - ra.bottom))}px`, 'important');
    });
  };
  // lo que un dibujo saca por los lados (una chincheta, un imán) también tiene que caber
  const asoma = (el) => {
    const r = el.getBoundingClientRect(); let izq = 0, der = 0, arr = 0;
    el.querySelectorAll('*').forEach((x) => {
      if (x.ownerSVGElement) return;
      const q = x.getBoundingClientRect(); if (!q.width || !q.height) return;
      izq = Math.max(izq, r.left - q.left); der = Math.max(der, q.right - r.right); arr = Math.max(arr, r.top - q.top);
    });
    const giro = Math.max(0, (r.width - el.offsetWidth) / 2); // una foto girada ocupa algo más que su caja
    izq += giro; der += giro;
    return [izq > 1 ? Math.ceil(Math.min(izq, el.offsetWidth)) : 0, der > 1 ? Math.ceil(Math.min(der, el.offsetWidth)) : 0, arr > 1 ? Math.ceil(Math.min(arr, 60)) : 0];
  };
  const asomaSvg = (el) => {
    const r = el.getBoundingClientRect(); let izq = 0, der = 0;
    el.querySelectorAll('text').forEach((x) => { const q = x.getBoundingClientRect(); if (!q.width) return; izq = Math.max(izq, r.left - q.left); der = Math.max(der, q.right - r.right); });
    return [izq > 1 ? Math.ceil(izq) + 2 : 0, der > 1 ? Math.ceil(der) + 2 : 0, 0];
  };
  // en la portada, que va entera a escala, la letra pequeña no baja de 12 px
  const letraMinima = (el, k) => {
    $$('*', el).forEach((x) => {
      if (x.closest('svg') || ![...x.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) return;
      if (x.dataset.f === undefined) x.dataset.f = x.style.fontSize;
      x.style.fontSize = x.dataset.f;
      if (parseFloat(getComputedStyle(x).fontSize) * k < 12) x.style.setProperty('font-size', `${Math.ceil(12 / k)}px`, 'important');
    });
  };
  // en una pantalla ancha, la portada va a dos columnas: el texto a la izquierda y su dibujo a la derecha
  const portada = $('.w-columna .pag');
  if (portada && getComputedStyle(portada).display !== 'grid') {
    const hijos = [...portada.children], con = hijos.filter((x) => x.classList.contains('w-fig') || $('.w-fig', x));
    if (con.length === 1 && hijos.indexOf(con[0]) > 0 && con[0].offsetHeight > 200 && getComputedStyle(con[0]).position !== 'absolute') { portada.classList.add('w-port'); con[0].classList.add('w-port-d'); }
  }
  const ajustar = () => {
    desaplastar();
    // primero todas a cero para que una figura ancha no ensanche su columna al medir
    figs.forEach((f) => { f.firstElementChild.style.zoom = '0.05'; f.style.width = f.style.maxWidth = f.style.marginLeft = ''; });
    // una figura en una columna que se ajusta a su contenido se quedaría del ancho del dibujo encogido (zoom 0.05): que ocupe su hueco
    figs.forEach((f) => { if (f.clientWidth && f.clientWidth < Math.min(120, +f.dataset.w * 0.3)) { f.style.width = `${f.dataset.w}px`; f.style.maxWidth = '100%'; } });
    const anchos = figs.map((f) => f.clientWidth);
    // más compacta: en pantalla ancha un dibujo no pasa de unos dos tercios del alto, salvo que su letra bajara de 13 px
    const tope = innerWidth >= 1000 ? Math.min(620, Math.max(420, innerHeight * 0.62)) : Infinity;
    // una tira fina que se repite en muchas páginas (el «estás aquí» de una línea de metro) orienta, no se amplía
    const huella = (el) => { const q = el.getBoundingClientRect(); return q.height && q.width / q.height > 6 ? `${el.tagName} ${Math.round(q.width)}x${Math.round(q.height)}` : ''; };
    const tiras = figs.map((f) => { f.firstElementChild.style.zoom = '1'; const h = huella(f.firstElementChild); f.firstElementChild.style.zoom = '0.05'; return h; });
    const esTira = tiras.map((h) => !!h && tiras.filter((x) => x === h).length >= 4);
    figs.forEach((f, i) => {
      const el = f.firstElementChild;
      // la carretera no cabe a lo ancho en un móvil (sus curvas y flechas se salían): ahí va en vertical, una parada bajo otra
      if (el.matches('.carretera')) {
        if (el.dataset.estilo === undefined) el.dataset.estilo = el.getAttribute('style') || '';
        const estrecho = innerWidth < 700;
        el.classList.toggle('w-vertical', estrecho); el.setAttribute('style', estrecho ? '' : el.dataset.estilo);
        if (estrecho) { f.classList.remove('w-desliza', 'w-chico', 'w-zoom', 'w-mini', 'w-tira'); ['tabindex', 'role', 'aria-label'].forEach((x) => f.removeAttribute(x)); return; }
      }
      el.style.zoom = '1';
      el.style.removeProperty('margin-left'); el.style.removeProperty('margin-right');
      f.style.paddingTop = '';
      const [izq, der, arr] = el.tagName === 'IMG' ? [0, 0, 0] : el.ownerSVGElement !== undefined ? asomaSvg(el) : asoma(el);
      const w = +f.dataset.w + izq + der;
      const max = el.tagName === 'IMG' ? 1 : innerWidth >= 1000 ? 1.5 : 1.2;
      // siempre entero dentro de su hueco; lo que quede pequeño se amplía al tocarlo
      let k = Math.floor(Math.min(max, (anchos[i] || w) / w) * 1000) / 1000;
      // nunca cortado: si su letra baja de 9 px (el móvil), aprovecha todo el ancho de la pantalla y dice que se amplía al tocarlo
      const altura = el.getBoundingClientRect().height;
      if (altura * k > tope) k = Math.min(k, Math.max(tope / altura, +f.dataset.m ? 13 / +f.dataset.m : 0, 0.35));
      if (esTira[i]) k = Math.min(k, 1);
      const m = +f.dataset.m || 0, justo = el.classList.contains('w-lienzo') || el.tagName === 'IMG' || !!el.querySelector('img,image');
      const chico = !justo && m > 0 && m * k < 9;
      if (chico) {
        const lado = Math.max(0, Math.floor(f.getBoundingClientRect().left) - 8), dcha = Math.max(0, Math.floor(document.documentElement.clientWidth - f.getBoundingClientRect().right) - 8);
        if (lado < 60 && dcha < 60) {
          f.style.width = f.style.maxWidth = `${anchos[i] + lado + dcha}px`; f.style.marginLeft = `${-lado}px`;
          anchos[i] += lado + dcha; k = Math.floor(Math.min(max, anchos[i] / w) * 1000) / 1000;
        }
      }
      // en el móvil, una composición de texto que iba a escala no baja de 8 px: se desplaza dentro de su hueco
      const desliza = innerWidth < 700 && m > 0 && m * k < 8 && el.tagName !== 'IMG' && el.ownerSVGElement === undefined && !el.classList.contains('w-lienzo') && !(portada && portada.contains(f)) && !el.matches('.hilo,.barra,.cinta,.prog,.cab,nav');
      if (desliza) k = Math.min(1, Math.ceil(8000 / m) / 1000);
      f.classList.toggle('w-desliza', desliza);
      f.classList.toggle('w-chico', chico);
      el.style.zoom = String(k);
      // la letra crece en la web: si ya no cabe en el alto medido sobre la hoja, el alto lo pone el texto (si no, se corta)
      if (el.style.height && el.ownerSVGElement === undefined && el.tagName !== 'svg' && el.tagName !== 'IMG' && el.scrollHeight > el.clientHeight + 2
        && ![...el.querySelectorAll('*')].some((x) => getComputedStyle(x).position === 'absolute')) el.style.setProperty('height', 'auto', 'important');
      // carteles y lienzos hechos solo de piezas colocadas: sin alto propio, desaparecerían
      if (el.dataset.alto) { el.style.removeProperty('height'); delete el.dataset.alto; }
      if (el.ownerSVGElement === undefined && el.tagName !== 'IMG' && el.tagName !== 'svg' && el.offsetParent !== null && el.offsetHeight < 3 && el.children.length) {
        const alto = Math.max(0, ...[...el.children].map((x) => (x.offsetTop || 0) + (x.offsetHeight || 0)));
        if (alto > 3) { el.style.setProperty('height', `${alto}px`, 'important'); el.dataset.alto = '1'; }
      }
      if (arr) f.style.paddingTop = `${Math.ceil(arr * k) + 2}px`;
      if (izq || der) {
        const sobra = Math.max(0, ((anchos[i] || w * k) / k - w) / 2);
        el.style.setProperty('margin-left', `${izq + sobra}px`, 'important'); el.style.setProperty('margin-right', `${der}px`, 'important');
      }
      if (el.classList.contains('w-lienzo')) letraMinima(el, k);
      // todo dibujo, captura o foto se puede ver en grande, también el que ya sale a su tamaño; una barra de pasos,
      // una cabecera o un rótulo de sección no son contenido: ni «Ampliar» ni «Ver el dibujo en grande»
      // solo si además es baja: una captura o un dibujo grande que se llame .cab o .cinta es contenido
      const navega = esTira[i] || el.tagName !== 'IMG' && el.getBoundingClientRect().height < 200 && (el.matches('.hilo,.barra,.cinta,.prog,.cab,nav') || (!!el.querySelector(':scope > .hilo') && ![...el.querySelectorAll('svg,img')].some((x) => !x.closest('.hilo'))) || !!f.closest('.tag,.hilo,.prog'));
      f.classList.toggle('w-tira', esTira[i]);
      if (navega) { f.classList.remove('w-chico'); return; }
      f.classList.add('w-zoom'); f.classList.toggle('w-mini', el.getBoundingClientRect().width < 110);
      f.tabIndex = 0; f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Ampliar');
    });
    $$('.w-pista').forEach((x) => x.remove());
    figs.filter((f) => f.classList.contains('w-chico')).forEach((f) => { const p = crear('button', 'w-pista', 'Ver el dibujo en grande'); p.type = 'button'; p.onclick = () => f.click(); f.after(p); });
    // si en su columna el dibujo de la portada queda a menos de la mitad, la portada vuelve a una sola columna
    const dp = $('.w-port .w-port-d.w-fig,.w-port .w-port-d .w-fig');
    if (dp && innerWidth >= 1200 && dp.clientWidth < dp.dataset.w * 0.45) { portada.classList.remove('w-port'); $('.w-port-d').classList.remove('w-port-d'); ajustar(); }
  };
  let ancho = 0;
  const siCambia = () => { if (innerWidth !== ancho) { ancho = innerWidth; ajustar(); } };
  siCambia(); addEventListener('resize', siCambia);
  if (document.fonts) document.fonts.ready.then(ajustar);

  // la coma o el punto que sigue a un enlace no baja solo a la línea siguiente
  $$('a.w-rem, .w-columna p a[href], .w-columna li a[href]').forEach((a) => {
    const n = a.nextSibling, p = n && n.nodeType === 3 && n.data.match(/^[.,;:)»]+/);
    if (!p || a.closest('svg, .w-junto')) return;
    const j = crear('span', 'w-junto'); a.before(j); j.append(a, p[0]); n.data = n.data.slice(p[0].length);
  });

  const lupa = $('.w-lupa'), hoja = $('.w-lupa-hoja');
  const ampliar = (f) => {
    const c = f.cloneNode(true); c.classList.remove('w-zoom', 'w-chico', 'w-mini'); c.removeAttribute('tabindex'); c.removeAttribute('role'); c.removeAttribute('aria-label');
    c.style.cssText = 'flex:none;overflow:visible;width:max-content;max-width:none;margin:0;padding:' + (innerWidth <= 640 ? 16 : 20) + 'px;background:#fff;border-radius:12px;cursor:default';
    const el = c.firstElementChild, m = +f.dataset.m, orig = f.firstElementChild;
    const enPagina = parseFloat(orig.style.zoom) || 1, ancho = orig.offsetWidth || +f.dataset.w, alto = orig.offsetHeight || orig.getBoundingClientRect().height / enPagina;
    // llena la ventana flotante sin salir nunca más pequeño que en la página
    const movil = innerWidth <= 640, minimo = enPagina * (movil ? 1.6 : 1);
    const cabeX = Math.min(1500, innerWidth * 0.9) - 42, cabeY = innerHeight * 0.88 - 110;
    let k = Math.max(minimo, Math.min(cabeX / ancho, cabeY / alto, Math.max(3.2, enPagina * 1.6)));
    if (movil) k = Math.max(minimo, m ? 15 / m : 0, Math.min((innerWidth - 56) / ancho, (innerHeight - 156) / alto));
    el.style.zoom = String(k);
    // la copia va dentro de la misma sección para que le valgan las reglas de su manual
    const sec = f.closest('.pag'), env = crear('div', sec ? sec.className.replace(/\bw-\S+/g, '') : '');
    env.style.cssText = 'all:revert;display:block;flex:none;width:max-content;margin:auto';
    env.append(c); hoja.replaceChildren(env);
    // arriba, el título de la página de la que sale el dibujo
    let t = sec; while (t && !$('h1,h2', t)) t = t.previousElementSibling;
    $('.w-lupa-tit').textContent = ((t && $('h1,h2', t)) || $('.w-nombre')).textContent.replace(/\s+/g, ' ').trim();
    lupa.showModal();
    const base = parseFloat(c.style.padding);
    // lo que asoma del dibujo (una chincheta, una letra de la leyenda) queda también dentro del papel
    const meter = () => {
      c.style.padding = `${base}px`;
      const r = c.getBoundingClientRect(); let sale = 0;
      c.querySelectorAll('*').forEach((x) => { const q = x.getBoundingClientRect(); if ((!q.width && !q.height) || x.closest('defs,clipPath,mask,pattern,marker')) return; sale = Math.max(sale, r.left - q.left, q.right - r.right, r.top - q.top, q.bottom - r.bottom); });
      if (sale > 0) c.style.padding = `${Math.ceil(base + Math.min(sale, 120))}px`;
    };
    meter();
    for (let vuelta = 0; vuelta < 4 && !movil && k > minimo; vuelta++) {
      const sobra = Math.min(hoja.clientWidth / hoja.scrollWidth, hoja.clientHeight / hoja.scrollHeight);
      if (sobra >= 0.999) break;
      k = Math.max(minimo, k * sobra * 0.98); el.style.zoom = String(k); meter();
    }
    hoja.scrollTo(0, 0);
    // si el dibujo no cabe entero, se dice: cortado y sin aviso parece un fallo
    const nota = $('.w-lupa-nota'), baja = hoja.scrollHeight > hoja.clientHeight + 4;
    if (innerWidth > 640) nota.textContent = 'Desplázate para verlo entero';
    nota.hidden = hoja.scrollWidth <= hoja.clientWidth + 4 && !baja;
  };
  $('.w-cerrar').onclick = () => lupa.close();
  // pulsar fuera de la ventana también cierra
  lupa.addEventListener('click', (ev) => { if (ev.target === lupa) lupa.close(); });
  lupa.addEventListener('close', () => hoja.replaceChildren());

  // ---- copiar ----
  const aviso = $('.w-aviso'); let t;
  const decir = (m) => { aviso.textContent = m; aviso.hidden = false; clearTimeout(t); t = setTimeout(() => { aviso.hidden = true; }, 2600); };
  const aMano = (texto) => {
    const a = crear('textarea'); a.value = texto; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } a.remove(); return ok;
  };
  const copiar = (texto, bloque) => {
    const bien = () => decir('Copiado. Pégalo en tu Claude');
    const mal = () => (aMano(texto) ? bien() : (marca(bloque), decir('Ya está marcado: cópialo con el teclado o con el menú')));
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(bien, mal); else mal();
  };
  const marca = (e) => { const g = document.createRange(); g.selectNodeContents(e); const s = getSelection(); s.removeAllRanges(); s.addRange(g); };
  const textoDe = (e) => e.textContent.replace(/^\n+|\s+$/g, '');
  $$('.w-bloque').forEach((bloque) => {
    const encargo = bloque.classList.contains('w-enc') && !!bloque.closest('.w-entero');
    const nueva = () => {
      const fila = crear('div', 'w-copiar-fila'), b = crear('button', 'w-btn w-copiar' + (encargo ? ' w-fuerte' : ''), encargo ? 'Copiar todo' : 'Copiar');
      b.onclick = (ev) => { ev.stopPropagation(); copiar(textoDe(bloque), bloque); };
      fila.append(b); return fila;
    };
    // bloque y botón van juntos para no descolocar la fila o rejilla donde estaba
    const caja = crear('div', 'w-para'), col = getComputedStyle(bloque).gridColumn;
    if (col && col !== 'auto') caja.style.gridColumn = col;
    bloque.before(caja); if (encargo) { caja.classList.add('w-de-encargo'); caja.append(nueva()); } caja.append(bloque, nueva());
  });

  // ---- sobre fondo oscuro o rojo, la letra de un enlace o un botón es siempre blanca, se llame como se llame su clase ----
  $$('a, button').forEach((b) => {
    const c = (getComputedStyle(b).backgroundColor.match(/[\d.]+/g) || []).map(Number);
    if (c.length < 3 || (c.length === 4 && c[3] < 0.6) || (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 > 0.4) return;
    [b, ...$$('*', b)].forEach((x) => { if (!x.closest('svg')) x.style.setProperty('color', '#fff', 'important'); });
  });

  // y al revés: un encargo de letra blanca (la hoja lo pinta oscuro) que en la web queda sobre claro pasa a tinta
  const claro = (c) => { const v = (c.match(/[\d.]+/g) || []).map(Number); return { opaco: v.length === 3 || v[3] >= 0.6, luz: (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255 }; };
  $$('.w-enc, .w-enc *').forEach((x) => {
    if (claro(getComputedStyle(x).color).luz < 0.75) return;
    let y = x, fondo = null;
    while (y && !fondo) { const c = claro(getComputedStyle(y).backgroundColor); if (c.opaco) fondo = c; y = y.parentElement; }
    if (!fondo || fondo.luz > 0.6) x.style.setProperty('color', '#1c2430', 'important');
  });

  // ---- casillas, recordadas en este navegador ----
  const clave = 'manual:' + document.body.dataset.manual + ':casillas';
  let marcadas = {};
  try { marcadas = JSON.parse(localStorage.getItem(clave)) || {}; } catch (e) { marcadas = {}; }
  const pinta = (k, v) => $$(`[data-k="${k}"]`).forEach((e) => e.setAttribute('aria-checked', v ? 'true' : 'false'));
  Object.keys(marcadas).forEach((k) => pinta(k, marcadas[k]));
  const marcar = (e) => {
    const k = e.getAttribute('data-k'), v = e.getAttribute('aria-checked') !== 'true';
    pinta(k, v); marcadas[k] = v;
    try { localStorage.setItem(clave, JSON.stringify(marcadas)); } catch (x) { /* sin almacén: vale para esta visita */ }
  };

  // ---- índice ----
  const indice = $('.w-indice'), lista = $('ol', indice), bInd = $('.w-btn-indice');
  const abre = (v) => { indice.classList.toggle('w-abierto', v); bInd.setAttribute('aria-expanded', v ? 'true' : 'false'); };
  bInd.onclick = () => abre(!indice.classList.contains('w-abierto'));
  const secciones = $$('.w-columna .pag').filter((p) => !p.classList.contains('w-sigue'));
  const partes = $$('.w-parte', indice);
  const enlaces = new Map($$('a', indice).map((a) => [a.getAttribute('href').slice(1), a]));
  let actual = null, pendiente = false;
  const donde = () => {
    pendiente = false;
    let s = secciones[0];
    for (const x of secciones) { if (x.getBoundingClientRect().top <= 140) s = x; else break; }
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) s = secciones[secciones.length - 1];
    if (!s || s.id === actual) return;
    actual = s.id;
    partes.forEach((p) => p.classList.toggle('w-activa', p.dataset.ids.split(' ').includes(actual)));
    enlaces.forEach((a, id) => { if (id === actual) { a.setAttribute('aria-current', 'true'); if (innerWidth >= 1000) { const r = a.getBoundingClientRect(), n = lista.getBoundingClientRect(); if (r.top < n.top || r.bottom > n.bottom) lista.scrollTop += r.top - n.top - n.height / 2; } } else a.removeAttribute('aria-current'); });
  };
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(donde); } }, { passive: true });
  donde();

  const ir = (id) => {
    const destino = document.getElementById(id);
    if (!destino) return false;
    abre(false); destino.scrollIntoView(); destino.tabIndex = -1; destino.focus({ preventScroll: true });
    try { history.replaceState(null, '', '#' + id); } catch (e) { /* en un marco sin historial */ }
    return true;
  };
  document.addEventListener('click', (ev) => {
    const c = ev.target.closest('.w-casilla'); if (c) { ev.preventDefault(); ev.stopPropagation(); marcar(c); return; }
    const a = ev.target.closest('a[href^="#"]');
    if (a) { if (lupa.open) lupa.close(); if (ir(a.getAttribute('href').slice(1))) ev.preventDefault(); return; }
    const paso = ev.target.closest('.w-paso'); if (paso && !ev.target.closest('a,button')) { ir(paso.getAttribute('data-ir')); return; }
    const f = ev.target.closest('.w-columna .w-fig.w-zoom'); if (f && !ev.target.closest('button, a')) ampliar(f);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') abre(false);
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const c = ev.target.closest && ev.target.closest('.w-casilla');
    if (c) { ev.preventDefault(); marcar(c); return; }
    if (ev.target.classList && ev.target.classList.contains('w-paso')) { ev.preventDefault(); ir(ev.target.getAttribute('data-ir')); return; }
    if (ev.target.classList && ev.target.classList.contains('w-zoom')) { ev.preventDefault(); ampliar(ev.target); }
  });
})();
