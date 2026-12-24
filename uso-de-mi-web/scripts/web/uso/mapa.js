// EL MAPA DE CALOR: la web de verdad, dentro de un marco, con las cifras encima. Cada botón lleva cuántas veces se pulsa y cada parte,
// cuánto se paran en ella. Es un modo del panel (/uso): misma llave, mismas fechas y mismas cifras (las pide y las guarda panel.js).
// Vale para cualquier web: aquí no se nombra ninguna. Los nombres de cada cosa los da uso-medir.js, el mismo que cuenta, así que lo que
// se ve es lo que se guardó. Dentro del marco no se mide y no sale nada: ni formularios, ni pagos, ni avisos a otros contadores.
// La capa de los ratones es de ratones.js; aquí solo se le abre la web y se le dice cuándo pintar.
// Aquí no se cuenta nada: lo hace U.unaPagina (analisis.js). Lo único propio de una web es «sobre», en su mapa, y es opcional.
(function () {
  'use strict';
  const PULSA = 'a[href],button,input,select,textarea,summary,[role=button],[onclick]', NOMBRE = /^[A-Za-z][\w-]{0,40}$/, MOVIL = 390, ANCHO = 1280;
  const PASOS = [[255, 205, 40], [255, 120, 0], [205, 10, 20]];   // de poco a mucho: amarillo, naranja, rojo
  const color = (x, a) => { const p = Math.max(0, Math.min(1, x)) * 2, i = Math.min(1, Math.floor(p)), f = p - i; return 'rgba(' + PASOS[i].map((c, j) => Math.round(c + (PASOS[i + 1][j] - c) * f)).join(',') + ',' + a + ')'; };
  const ESTILO = ':host{all:initial;position:absolute;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none}' +
    '*{box-sizing:border-box}.doc{position:absolute;top:0;left:0}.fix{position:fixed;inset:0;overflow:hidden}.trae{opacity:.25}' +
    '.halo,.sel{position:absolute;top:0;left:0;pointer-events:none}.halo{transition:opacity .15s}.sel{border:3px solid #0a0b09;border-radius:8px;box-shadow:0 0 0 2px #fff}' +
    '.et{position:absolute;z-index:1;top:0;left:0;pointer-events:auto;display:flex;gap:.4em;align-items:baseline;margin:0;border:1px solid #fff;border-radius:99px;background:#0a0b09;color:#fff;font:600 calc(14px*var(--e,1))/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:.3em .6em .34em;white-space:nowrap;cursor:pointer;transition:opacity .15s;-webkit-tap-highlight-color:transparent}' +
    '.et span{font-weight:400;opacity:.86}.et.cero{background:#fff;color:#63636a;border-color:#b9b7bb;font-weight:500}.no{opacity:0!important;pointer-events:none!important}' +
    '.tinte{position:absolute;pointer-events:none;border-top:2px solid #0a0b09;transition:opacity .15s}.tinte .et{position:sticky;top:calc(84px*var(--e,1));left:auto;width:max-content;max-width:calc(100% - 20px);margin:10px;border-radius:10px;display:block;font-size:calc(15px*var(--e,1));line-height:1.2;padding:.45em .7em;white-space:normal;text-align:left}.tinte .et i{display:block;font-style:normal;font-weight:400}.tinte .et span{margin-left:.5em}';

  window.USO_SOBRE = function (api) {
    const { S, U, esc, num, pct, seg, ico } = api, M = Object.assign({ abre: '/', paran: 'a' }, S.sobre), raiz = document.documentElement;
    let caja = null, marco = null, V = null, vuelta = 0, reloj = 0, deja = null;
    const $ = (s) => caja.querySelector(s), ratones = window.USO_RATONES.capa(Object.assign({ cuenta: () => barra() }, api)), E = { capa: 'clic', aparato: '', juntas: null, ruta: '/' };
    const deEntrada = () => (matchMedia('(hover:hover) and (pointer:fine)').matches ? 'ordenador' : 'movil');
    // solo páginas de esta web, y no el propio panel
    function buena(r) { try { const u = new URL(r, location.origin); return u.origin === location.origin && !/^\/(uso|api)(\/|\.html?$|$)/.test(u.pathname) ? u.pathname + u.search : M.abre; } catch (_) { return M.abre; } }
    const delHash = () => { const m = /^#(mapa|ratones|dedos)=(.*)$/.exec(location.hash); if (!m) return null; let ruta = M.abre; try { ruta = buena(decodeURI(m[2])); } catch (_) {} return { ruta, capa: m[1] === 'mapa' ? '' : 'raton', ap: { ratones: 'ordenador', dedos: 'movil' }[m[1]] }; };
    const direccion = (r) => location.pathname + location.search + (r ? (E.capa !== 'raton' ? '#mapa=' : E.aparato === 'movil' ? '#dedos=' : '#ratones=') + r : '');

    // lo que la web tenga guardado en este navegador (un carrito, un aviso aceptado) se deja como estaba al cerrar; lo del panel («uso-») no se toca
    function guardado() { const g = {}; try { for (const k of Object.keys(localStorage)) if (k.indexOf('uso-') !== 0) g[k] = localStorage.getItem(k); } catch (_) {} return g; }

    // ——— abrir y cerrar ———
    function abre(ruta, sinHistoria, capa, ap) {
      if (caja) return;
      E.capa = capa || (E.capa === 'raton' ? 'clic' : E.capa);
      if (ap && api.estado().quien !== 'todo' && api.estado().quien !== ap) api.quien(ap);
      const q = ap || api.estado().quien;
      E.aparato = q === 'todo' ? deEntrada() : q; E.ruta = buena(ruta || M.abre); E.juntas = null; E.fallos = 0;
      deja = guardado(); try { localStorage.setItem('medir-no', '1'); } catch (_) {}   // si está medir-mi-web al lado, tampoco cuenta esto
      caja = document.createElement('div'); caja.className = 'sobre'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', 'La web con los datos encima');
      caja.innerHTML = '<header class="s-barra"></header><div class="s-escena"><div class="s-marco"><iframe title="La web"></iframe></div><div class="s-aviso" role="status" hidden></div><div class="s-ficha" hidden></div></div>';
      document.body.appendChild(caja); raiz.classList.add('con-sobre'); api.app.inert = true;
      marco = $('iframe'); marco.addEventListener('load', cargada);
      window.USO_MAPA = lista;
      if (!sinHistoria) history.pushState(null, '', direccion(E.ruta));
      barra(); mide(); marco.src = E.ruta; $('.s-cerrar').focus();
      vuelta = requestAnimationFrame(sigue);
    }
    function cierra(sinHistoria) {
      if (!caja) return;
      cancelAnimationFrame(vuelta); clearTimeout(reloj); delete window.USO_MAPA;
      ratones.sale(); caja.remove(); caja = marco = V = null; raiz.classList.remove('con-sobre'); api.app.inert = false;
      try { const ya = guardado(); for (const k in ya) if (!(k in deja)) localStorage.removeItem(k); for (const k in deja) if (deja[k] !== ya[k]) localStorage.setItem(k, deja[k]); } catch (_) {}
      if (!sinHistoria) history.replaceState(null, '', direccion(''));
      const b = api.app.querySelector('[data-sobre]'); if (b) b.focus();
    }
    addEventListener('popstate', () => { const r = delHash(); if (!r) cierra(true); else if (!caja && api.estado().datos) abre(r.ruta, true, r.capa, r.ap); });
    addEventListener('keydown', (ev) => { if (caja && ev.key === 'Escape') { if (!$('.s-ficha').hidden) suelta(); else if (!ratones.suelta()) cierra(); } });
    addEventListener('resize', () => { if (caja) mide(); });

    // el móvil, a su ancho; el ordenador, al de la ventana si cabe y, si no, a 1280 y encogido
    function mide() {
      const c = $('.s-escena'), W = c.clientWidth, H = c.clientHeight, mv = E.aparato === 'movil', m = $('.s-marco');
      const w = mv ? (W < 500 ? W : MOVIL) : W >= 1100 ? W : ANCHO, z = !mv && W < 1100 ? W / ANCHO : 1, h = mv && W >= 500 ? Math.min(H - 24, 844) : H;
      m.className = 's-marco' + (mv && W >= 500 ? ' movil' : ''); m.style.width = w * z + 'px'; m.style.height = h + 'px';
      marco.style.width = w + 'px'; marco.style.height = h / z + 'px'; marco.style.transform = z === 1 ? '' : 'scale(' + z + ')';
      E.escala = Math.min(2.4, 1 / z); if (V) { V.host.style.setProperty('--e', E.escala); V.sucio = true; V.fijos = new WeakMap(); }
    }

    // ——— la página del marco ———
    let toca = 0;
    function avisa(t, dura) { const a = $('.s-aviso'); a.hidden = !t; a.textContent = t || ''; clearTimeout(toca); if (dura) toca = setTimeout(() => { if (caja) a.hidden = true; }, dura); }
    function cargada() {
      let d = null; try { d = marco.contentWindow.location.origin === location.origin && marco.contentDocument; } catch (_) {}
      if (!d) {   // o es otra web, o la web no se deja poner en un marco: entonces volver a pedirla no arregla nada
        V = null; if (E.fallos++) { E.sinMedir = true; barra(); avisa('Tu web no se deja abrir dentro del panel. Pídele a tu Claude: «Deja que mi web se abra dentro de mi propio panel».'); return; }
        avisa('Eso no se abre aquí dentro.', 4000); marco.src = E.ruta; return;
      }
      clearTimeout(reloj); E.fallos = 0;
      reloj = setTimeout(() => { if (caja && marco.contentDocument === d && (!V || V.d !== d)) { V = null; E.sinMedir = true; E.ruta = marco.contentWindow.location.pathname; history.replaceState(null, '', direccion(E.ruta)); barra(); avisa('Esta página no se mide.'); } }, 1500);
    }
    // la llama uso-medir.js desde dentro, con los nombres que él usa para contar
    function lista(w, nombres) {
      if (!caja || w !== marco.contentWindow) return;
      const otraVez = V && V.w === w; if (otraVez) V.host.remove();   // una aplicación ha cambiado de pantalla sin cargar otra
      const d = w.document, host = d.createElement('div'); host.setAttribute('data-mapa', '');
      const s = host.attachShadow({ mode: 'open' });
      s.innerHTML = '<style>' + ESTILO + window.USO_RATONES.ESTILO + '</style><div class="doc"></div><div class="fix"></div>';
      host.style.setProperty('--e', E.escala);
      V = { w, d, nombres, host, doc: s.querySelector('.doc'), fix: s.querySelector('.fix'), items: new Map(), bloques: [], claves: new WeakMap(), fijos: new WeakMap(), sucio: true, ultimo: 0, sel: null };
      d.documentElement.appendChild(host);
      if (E.aparato === 'movil') d.documentElement.style.scrollbarWidth = 'none';
      for (const e of ['click', 'pointerdown', 'mousedown', 'touchstart']) host.addEventListener(e, (ev) => ev.stopPropagation(), { passive: true });
      const ensucia = () => { if (V && V.w === w) V.sucio = true; };
      if (!otraVez) {
      w.addEventListener('scroll', ensucia, { passive: true, capture: true }); w.addEventListener('resize', ensucia);
      for (const e of ['wheel', 'touchmove']) w.addEventListener(e, () => ratones.suelta(), { passive: true });   // quien mueve la página deja de seguir a nadie
      new w.MutationObserver(ensucia).observe(d.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'href', 'style', 'aria-hidden'] });
      vigila(w, d);
      }
      E.ruta = w.location.pathname + w.location.search; E.sinMedir = false; history.replaceState(null, '', direccion(E.ruta));
      avisa(''); suelta(); datos();
    }
    // lo que sacaría de la web o mandaría algo: lo de fuera se abre aparte y nada se envía (un formulario, un pago, otro contador)
    function vigila(w, d) {
      const no = () => avisa('En el mapa no se envía nada.', 4000);
      w.addEventListener('submit', (ev) => { if (ev.target.matches && ev.target.matches('[role=search]')) return; ev.preventDefault(); ev.stopImmediatePropagation(); no(); }, true);
      w.HTMLFormElement.prototype.submit = no;
      w.addEventListener('click', (ev) => {
        const a = !ev.defaultPrevented && !ev.button && !ev.metaKey && !ev.ctrlKey && ev.target.closest && ev.target.closest('a[href]'); if (!a) return;
        let u; try { u = new URL(a.href, d.baseURI); } catch (_) { return; }
        if (/^(tel|mailto|sms|whatsapp):$/.test(u.protocol)) { ev.preventDefault(); return avisa('Aquí se abriría ' + (u.protocol === 'tel:' ? 'el teléfono' : u.protocol === 'mailto:' ? 'el correo' : 'el mensaje') + '.', 3500); }
        if (!/^https?:$/.test(u.protocol)) return;
        if (u.origin !== location.origin) { ev.preventDefault(); window.open(u.href, '_blank', 'noopener'); avisa('Se ha abierto en otra pestaña.', 3500); } else if (a.target && a.target !== '_self') { ev.preventDefault(); w.location.href = u.href; }
      });
      const trae = w.fetch, abre = w.XMLHttpRequest.prototype.open, manda = w.XMLHttpRequest.prototype.send, LEE = /^(get|head)$/i;
      w.fetch = function (u, o) { if (LEE.test((o && o.method) || (u && u.method) || 'get')) return trae.apply(w, arguments); no(); return new w.Promise(() => {}); };
      w.XMLHttpRequest.prototype.open = function (q) { this.noVa = !LEE.test(q); return abre.apply(this, arguments); };
      w.XMLHttpRequest.prototype.send = function () { if (this.noVa) return no(); return manda.apply(this, arguments); };
      w.navigator.sendBeacon = () => true;
    }

    // ——— las cifras de la página y el aparato que se ven ———
    // las páginas de una misma carpeta («carpeta/*» en el mapa de la web) se pueden ver juntas o de una en una
    const grupo = () => { const g = V && S.paginas.find((x) => x[0].slice(-1) === '*' && (S.rutas || []).indexOf(x[0]) < 0 && U.casa(x[0], V.nombres.pagina)); return g ? g[0] : ''; };
    function datos() {
      const e = api.estado(); if (!caja || !e.datos) return;
      V && V.host.shadowRoot.querySelectorAll('.doc,.fix').forEach((x) => x.classList.remove('trae'));
      if (V) {
        const mv = E.aparato === 'movil', p = V.nombres.pagina, g = grupo(), de = (x) => U.unaPagina(e.datos, mv, x);
        V.juntas = false; V.R = de(p);
        if (g) {
          const T = de(g); if (e.demo) V.R = window.USO_DEMO.parte(T, p);
          V.juntas = E.juntas === null ? V.R.vista.v < U.POCAS : E.juntas; if (V.juntas) V.R = T;
        }
        V.demo = e.demo; V.vistas = new Set(); V.sucio = true;
        V.ratonesHay = p === S.partes.pagina && e.ratones; if (E.capa === 'raton' && !V.ratonesHay) ponCapa('clic');
        repasa();
      }
      barra(); if (V && E.capa === 'raton') { ratones.entra(caja); mide(); ratones.datos(V, Object.assign({ mv: E.aparato === 'movil' }, e)); }
      if (V && V.sel) ficha();
    }
    function ponCapa(c) { E.capa = c; if (c !== 'raton' && ratones.dentro()) { ratones.sale(); mide(); } history.replaceState(null, '', direccion(E.ruta)); }
    function espera() { if (V) for (const x of [V.doc, V.fix]) x.classList.add('trae'); }

    function falla() { if (caja) { datos(); avisa('No se han podido traer las cifras. Revisa la conexión.', 6000); } }

    // con qué se ha podido contar cada botón. Un enlace que la web para (abre un carrito en vez de irse) se guardó con su nombre, no con su destino
    function clavesDe(el) {
      const firma = (el.getAttribute('href') || '') + ' ' + el.id + ' ' + el.getAttribute('class'), ya = V.claves.get(el);
      if (ya && ya.firma === firma) return ya.k;
      const N = V.nombres, b = N.bloqueDe(el), a = b && N.aDonde(el), i = N.bloques.indexOf(b); let k = [];
      if (a) {
        const n = i < 0 ? N.nombre(b) : N.llamados[i]; k = [a];
        if (a[0] === '>' && el.tagName === 'A' && el.matches(M.paran)) k.push('#' + N.nombre(el));
        k = k.filter((x) => x !== '>fuera' && (x[0] === '>' || NOMBRE.test(x.slice(1)))).map((x) => n + '|' + x);
      }
      V.claves.set(el, { firma, k: k.length ? k : null }); return k.length ? k : null;
    }
    const cuanto = (k) => { const t = { n: 0, v: 0 }; for (const x of k) { const c = V.R.clics[x]; if (c) { t.n += c.n; t.v += c.v; } } t.v = Math.min(t.v, V.R.vista.v); return t; };
    // lo que va fijo o pegado a la pantalla no se mueve con la página
    // lo que lo deja pegado a la pantalla (una cabecera, un carrito), si lo hay
    function fijo(el) {
      if (V.fijos.has(el)) return V.fijos.get(el);
      let f = null; for (let x = el; x && x !== V.d.documentElement; x = x.parentElement) { if (V.fijos.get(x)) { f = V.fijos.get(x); break; } const p = V.w.getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') { f = x; break; } }
      V.fijos.set(el, f); return f;
    }
    const cruza = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const crea = (clase, donde, html) => { const x = V.d.createElement(clase === 'et' ? 'button' : 'div'); x.className = clase; if (clase === 'et') x.type = 'button'; if (html) x.innerHTML = html; donde.appendChild(x); return x; };
    const arriba = (x, y) => V.d.elementsFromPoint(x, y).find((e) => e !== V.host);
    // ¿se ve, o tiene algo delante?
    function tapado(it, vw, vh) {
      const r = it.r, x1 = Math.max(0, r.left), x2 = Math.min(vw, r.right), libre = it.barra === false, y1 = Math.max(libre ? V.techo : 0, r.top), y2 = Math.min(vh - (libre ? V.suelo : 0), r.bottom);
      if (x2 - x1 < 4 || y2 - y1 < (libre ? 10 : 4) || !it.caja.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return true;
      return ![.5, .2, .8].some((f) => { const h = arriba(x1 + (x2 - x1) * f, y1 + (y2 - y1) * .5); return h && (it.caja.contains(h) || it.el.contains(h)); });
    }

    // hasta dónde llegan las barras que la web deja pegadas arriba y abajo: lo que va con la página no se pinta encima de ellas
    function barras(L, vw, vh) {
      V.techo = V.suelo = 0; V.barras = new Set();
      for (const x of L) {
        const a = fijo(x.caja); if (!a || V.barras.has(a)) continue;
        const r = a.getBoundingClientRect(); if (r.width < vw * .9 || r.height > vh * .3 || tapado(x, vw, vh)) continue;
        V.barras.add(a);
        if (r.top < 3) V.techo = Math.max(V.techo, r.bottom); else if (r.bottom > vh - 3 && r.top < vh - 3) V.suelo = Math.max(V.suelo, vh - r.top);
      }
      V.ry = undefined;
    }

    // despacio, cuatro veces por segundo como mucho y solo si algo ha cambiado: qué hay en la página, qué se ve y dónde cabe cada etiqueta
    function repasa() {
      if (!V || !V.R) return;
      const { d, w } = V, vw = d.documentElement.clientWidth, vh = w.innerHeight;
      V.sucio = false; V.ultimo = performance.now();
      const L = [];
      for (const el of d.querySelectorAll(PULSA)) {
        const k = clavesDe(el); if (!k) continue;
        let c = el, r = el.getBoundingClientRect();
        if ((r.width < 4 || r.height < 4) && el.labels && el.labels[0]) { c = el.labels[0]; r = c.getBoundingClientRect(); }
        if (r.width < 4 || r.height < 4 || !c.checkVisibility({ visibilityProperty: true })) continue;
        L.push({ el, caja: c, r, k, id: k.join(' ') });
      }
      barras(L, vw, vh);
      if (V.demo) window.USO_DEMO.completa(V.R, L.flatMap((x) => x.k), V.nombres.llamados, S);
      // los iguales (mismo trozo y mismo destino) comparten cifra: no se sabe cuál de ellos fue. La foto y el nombre de lo mismo, que se tocan y llevan al mismo sitio, son uno
      const G = {}; let max = 0;
      for (const x of L) {
        const g = G[x.id] || (G[x.id] = { L: [], t: cuanto(x.k) }), b = { x: x.r.left - 14, y: x.r.top - 14, w: x.r.width + 28, h: x.r.height + 28 };
        const junto = x.el.href && g.L.find((o) => o.x.el.href === x.el.href && cruza(b, o.b) > 0);
        if (junto && junto.b.w * junto.b.h >= b.w * b.h) x.mudo = true; else { if (junto) { junto.x.mudo = true; g.L.splice(g.L.indexOf(junto), 1); } g.L.push({ x, b }); }
        x.g = g;
      }
      for (const id in G) max = Math.max(max, G[id].t.n / G[id].L.length);
      V.vistas = new Set(L.flatMap((x) => x.k)); V.max = max;
      if (E.capa === 'clic' && V.R.vista.n) botones(L, vw, vh, max); else limpia(V.items);
      if (E.capa === 'tiempo' && V.R.vista.n) partes(vw, vh); else { V.bloques.forEach((b) => b.tinte.remove()); V.bloques = []; }
      otros();
    }
    function limpia(I, menos) { for (const [el, it] of I) if (!menos || !menos.has(el)) { it.halo && it.halo.remove(); it.et && it.et.remove(); it.sel && it.sel.remove(); I.delete(el); } }

    function botones(L, vw, vh, max) {
      const w = V.w, I = V.items, cerca = new Set(), ven = [];
      for (const x of L) {
        if (x.r.bottom < -vh || x.r.top > vh * 2) continue;
        cerca.add(x.el);
        const it = I.get(x.el) || { x: null }; I.set(x.el, it);
        it.el = x.el; it.caja = x.caja; it.r = x.r; it.g = x.g; it.id = x.id; it.mudo = !!x.mudo; it.fijo = !!fijo(x.caja); it.barra = V.barras.has(fijo(x.caja));
        const t = x.g.t, de = x.g.L.length, donde = it.fijo ? V.fix : V.doc, calor = t.n / de;
        if (t.n && !it.halo) it.halo = crea('halo', donde); if (!t.n && it.halo) { it.halo.remove(); it.halo = null; }
        if (it.halo) { const c = Math.sqrt(calor / max), f = c.toFixed(2); if (it.calor !== f) { it.calor = f; const s = it.halo.style; s.background = color(c, .2); s.boxShadow = '0 0 0 2px ' + color(c, .9) + ',0 0 ' + Math.round(16 + 16 * c) + 'px ' + Math.round(5 + 9 * c) + 'px ' + color(c, .8); s.borderRadius = Math.max(8, parseFloat(w.getComputedStyle(x.caja).borderTopLeftRadius) || 0) + 'px'; } }
        const html = '<b>' + num(t.n) + '</b>' + (de > 1 && t.n ? '<span>entre ' + num(de) + '</span>' : V.R.vista.v >= U.POCAS && t.n ? '<span>· ' + porciento(t.v, V.R.vista.v).replace('menos del ', '&lt; ') + '</span>' : '');
        if (it.mudo) { if (it.et) { it.et.remove(); it.et = null; it.html = ''; } } else {
          if (!it.et) { it.et = crea('et no', donde); it.et.className = 'et no'; it.et.onclick = () => { V.sel = it.id; V.selEl = it.el; ficha(); }; it.et.addEventListener('wheel', (ev) => rueda(it.caja, ev), { passive: true }); it.w = 0; }
          if (it.html !== html) { it.html = html; it.et.innerHTML = html; it.et.classList.toggle('cero', !t.n); it.w = 0; }
        }
        if (it.et && it.r.bottom > 0 && it.r.top < vh && !tapado(it, vw, vh)) ven.push(it);
        else { it.et && it.et.classList.add('no'); it.halo && it.halo.classList.toggle('no', it.r.bottom > 0 && it.r.top < vh && tapado(it, vw, vh)); }
      }
      limpia(I, cerca);
      for (const it of ven) if (!it.w) { it.w = it.et.offsetWidth; it.h = it.et.offsetHeight; }
      // primero las que más se pulsan; cada una, en la primera esquina donde no pisa a otra etiqueta ni tapa otro botón
      const puestas = [], cajas = ven.map((o) => ({ it: o, x: o.r.left, y: o.r.top, w: o.r.width, h: o.r.height }));
      ven.sort((a, b) => b.g.t.n - a.g.t.n || a.r.top - b.r.top);
      for (const it of ven) {
        const { width: W, height: H } = it.r, a = it.w, h = it.h, m = h * .55;
        const der = [W + 4, (H - h) / 2], sob = [W - a, -h - 2], baj = [W - a, H + 2], esq = [W - a + 8, -m], izq = [-8, -m], baD = [W - a + 8, H - h + m], baI = [-8, H - h + m], den = [W - a - 8, 8], lad = [-a - 4, (H - h) / 2], sobC = [(W - a) / 2, -h - 2], bajC = [(W - a) / 2, H + 2];
        const foto = W < 90 && H >= 48 && !it.el.textContent.trim() && it.el.querySelector('img');   // una foto pequeña lleva su nombre al lado: la etiqueta va dentro de la foto
        const P = foto ? [[(W - a) / 2, H - h - 2], [(W - a) / 2, 2]] : H < 34 ? [der, sob, baj, lad, sobC, bajC, esq, izq, baD, baI] : W > 120 && H > 160 ? [den, esq, izq, baD, baI, sob, baj] : [esq, izq, baD, baI, sob, baj, bajC, der, lad];
        let mejor = null;
        const prueba = (k, orden) => {
          const q = P[k];
          const x = Math.max(4, Math.min(vw - a - 4, it.r.left + q[0])), y = it.fijo ? Math.max(4, Math.min(vh - h - 4, it.r.top + q[1])) : it.r.top + q[1], c = { x, y, w: a, h };
          let mal = orden * .5 + cruza(c, { x: it.r.left, y: it.r.top, w: W, h: H }) * (H < 34 ? .4 : .01); for (const o of puestas) mal += cruza(c, o) * 100; for (const o of cajas) if (o.it !== it && !o.it.el.contains(it.el) && !it.el.contains(o.it.el)) mal += cruza(c, o) * .2;
          if (!it.barra && (y < V.techo + 2 || y + h > vh - V.suelo - 2) && it.r.bottom > V.techo && it.r.top < vh - V.suelo) mal += 60;
          if (!mejor || mal < mejor.mal) mejor = { mal, k, c, dx: x - it.r.left, dy: y - it.r.top, pisa: puestas.some((o) => cruza(c, o) > 0) };
        };
        if (P[it.k]) prueba(it.k, -4);   // donde ya estaba, si sigue valiendo: que no salte de esquina
        if (!mejor || mejor.mal > 0) P.forEach((_, k) => prueba(k, k));
        it.k = mejor.k;
        const cabe = !(mejor.pisa && !it.g.t.n);
        if (it.dx !== mejor.dx || it.dy !== mejor.dy) { it.dx = mejor.dx; it.dy = mejor.dy; it.px = undefined; }
        it.et.classList.toggle('no', !cabe); it.halo && it.halo.classList.remove('no'); if (cabe) puestas.push(mejor.c);
      }
      for (const [, it] of I) { const s = V.sel && it.id === V.sel; if (s && !it.sel) it.sel = crea('sel', it.fijo ? V.fix : V.doc); if (!s && it.sel) { it.sel.remove(); it.sel = null; } it.px = undefined; }
      coloca();
    }
    const porciento = (a, b) => (a && a / b < .01 ? 'menos del 1 %' : pct(a, b) + ' %');
    function rueda(el, ev) { for (let x = el.parentElement; x && x !== V.d.body; x = x.parentElement) if (x.scrollHeight > x.clientHeight + 2 && /auto|scroll/.test(V.w.getComputedStyle(x).overflowY)) { x.scrollTop += ev.deltaY; return; } }

    // cada fotograma: seguir a su botón. Lo que va con la página no se toca, se mueve con ella
    function coloca() {
      if (!V) return;
      const sx = V.w.scrollX, sy = V.w.scrollY, T = [];
      if (V.ry !== sy) { V.ry = sy; const a = sy + (V.techo || 0) + 'px', b = sy + V.w.innerHeight - (V.suelo || 0) + 'px'; V.doc.style.clipPath = 'polygon(-99px ' + a + ',9999px ' + a + ',9999px ' + b + ',-99px ' + b + ')'; }
      for (const [, it] of V.items) { const r = it.caja.getBoundingClientRect(); T.push(it, it.fijo ? r.left : r.left + sx, it.fijo ? r.top : r.top + sy, r.width, r.height); }
      for (let i = 0; i < T.length; i += 5) {
        const it = T[i], x = T[i + 1], y = T[i + 2], w = T[i + 3], h = T[i + 4];
        if (Math.abs(it.px - x) < .5 && Math.abs(it.py - y) < .5 && it.pw === w && it.ph === h) continue;
        it.px = x; it.py = y; it.pw = w; it.ph = h;
        if (it.halo) { const p = h < 34 ? 5 : 0, s = it.halo.style; s.width = w + p * 2 + 'px'; s.height = h + p * 2 + 'px'; s.transform = 'translate(' + (x - p) + 'px,' + (y - p) + 'px)'; const c = it.fijo && !it.barra, t = c ? V.techo - y + p : 0, b = c ? y + h + p - V.w.innerHeight + V.suelo : 0; s.clipPath = c && (V.techo || V.suelo) ? 'inset(' + (V.techo ? Math.max(-40, t) : -40) + 'px -40px ' + (V.suelo ? Math.max(-40, b) : -40) + 'px -40px)' : ''; }
        if (it.sel) { const s = it.sel.style; s.width = w + 8 + 'px'; s.height = h + 8 + 'px'; s.transform = 'translate(' + (x - 4) + 'px,' + (y - 4) + 'px)'; }
        if (it.et && it.dx !== undefined) it.et.style.transform = 'translate(' + (x + it.dx) + 'px,' + (y + it.dy) + 'px)';
      }
    }
    function sigue() {
      vuelta = requestAnimationFrame(sigue);
      if (!V || !V.R || !V.d.defaultView) return;
      if (E.capa === 'raton') ratones.pinta(performance.now());
      const ya = performance.now() - V.ultimo;
      if ((V.sucio && ya > 230) || ya > 1500) repasa(); else coloca();
    }

    // ——— dónde se paran: cada trozo de la página, teñido por sus segundos de media ———
    const nombreDe = (b) => { const p = V.nombres.pagina === S.partes.pagina && S.partes.bloques.find((x) => x[0] === b); return p ? p[1] : S.comunes[b] || ''; };
    function partes(vw, vh) {
      const N = V.nombres, sx = V.w.scrollX, sy = V.w.scrollY;
      const D = N.llamados.map((k) => { const t = V.R.bloques[k] || { n: 0, v: 0, s: 0 }; return { k, t, media: t.n ? t.s / t.n : 0 }; }), max = Math.max(.1, ...D.map((x) => x.media));
      D.forEach((x, i) => {
        const el = N.bloques[i], r = el.getBoundingClientRect(), b = V.bloques[i] || (V.bloques[i] = { tinte: crea('tinte', V.doc, '<button type="button" class="et"></button>') }), s = b.tinte.style;
        const se = r.height > 8 && r.width > 8 && el.checkVisibility({ visibilityProperty: true });
        b.tinte.classList.toggle('no', !se || oculto(el, r, vw, vh)); if (!se) { s.height = 0; return; }
        s.left = r.left + sx + 'px'; s.top = r.top + sy + 'px'; s.width = Math.min(r.width, vw) + 'px'; s.height = r.height + 'px';
        s.background = x.t.n ? color(x.media / max, .14 + .26 * x.media / max) : 'rgba(120,120,125,.2)';
        const nom = nombreDe(x.k), html = (nom ? '<i>' + esc(nom) + '</i>' : '') + (x.t.n ? '<b>' + seg(x.media) + '</b><span>' + llegan(x.t.n) + '</span>' : '<b>Nadie llega</b>'), e = b.tinte.firstChild;
        if (b.html !== html) { b.html = html; e.innerHTML = html; e.classList.toggle('cero', !x.t.n); }
        e.onclick = () => { V.sel = 'parte ' + i; ficha(); };
      });
    }
    const llegan = (n) => (V.R.vista.n >= U.POCAS ? 'llegan ' + pct(n, V.R.vista.n) + ' %' : n === 1 ? 'vista 1 vez' : 'vista ' + num(n) + ' veces');
    function oculto(el, r, vw, vh) {
      const y1 = Math.max(1, r.top), y2 = Math.min(vh - 1, r.bottom); if (y2 - y1 < 6) return false;
      return ![[.5, .5], [.2, .3], [.8, .7], [.5, .9]].some(([a, b]) => { const h = arriba(vw * a, y1 + (y2 - y1) * b); return !h || el.contains(h) || h.contains(el); });
    }

    // ——— la barra, fuera de la web ———
    function denominador() {
      if (E.sinMedir) return 'Esta página no se mide'; if (!V || !V.R) return 'Cargando…';
      if (E.capa === 'raton') { const n = ratones.cuantos(); const mv = E.aparato === 'movil'; return !n ? (mv ? 'Todos los dedos a la vez' : 'Todos los ratones a la vez') : num(n) + (n === 1 ? ' visita dejó' : ' visitas dejaron') + (mv ? ' ver su dedo' : ' ver su ratón'); }
      const v = V.R.vista.v; if (!v) return 'Nadie la ha visto en estas fechas';
      const que = V.juntas ? 'estas páginas' : 'esta página';
      return v >= U.POCAS ? 'De las ' + num(v) + ' visitas que vieron ' + que : v === 1 ? '1 visita vio ' + que : num(v) + ' visitas vieron ' + que + ': pocas para dar porcentajes';
    }
    function nombrePagina() { if (!V) return E.sinMedir ? 'Otra página' : 'La web'; const g = S.paginas.find((x) => U.casa(x[0], V.nombres.pagina)); return g ? g[1] : (V.d.title.split(/\s[|·–-]\s/)[0] || V.nombres.pagina); }
    function barra() {
      if (!caja) return;
      const e = api.estado(), propio = Array.isArray(e.rango), [d, h] = e.fechas, g = V && grupo(), foco = document.activeElement && caja.contains(document.activeElement) && document.activeElement.dataset.foco;
      const b = (dato, v, t, puesto, i) => '<button type="button" class="pastilla" data-foco="' + dato + v + '" data-' + dato + '="' + v + '" aria-label="' + esc(t) + '" aria-pressed="' + puesto + '">' + (i ? ico(i) : '') + '<span>' + esc(t) + '</span></button>';
      $('.s-barra').innerHTML = (e.demo ? '<div class="franja demo"><b>Ejemplo.</b> Todas las cifras son inventadas.</div>' : '') +
        '<div class="s-fila"><button type="button" class="pastilla s-cerrar" data-foco="cerrar">' + ico('cerrar') + 'Cerrar</button><div class="s-que"><b>' + esc(nombrePagina()) + '</b><span>' + denominador() + '</span></div>' +
        '<div class="grupo s-ap" role="group" aria-label="Aparato">' + b('ap', 'movil', 'Ver móvil', E.aparato === 'movil', 'movil') + b('ap', 'ordenador', 'Ver ordenador', E.aparato === 'ordenador', 'ordenador') + '</div></div>' +
        '<div class="s-fila dos"><div class="grupo" role="group" aria-label="Qué se ve">' + b('capa', 'clic', 'Ver qué pulsan', E.capa === 'clic', 'clic') + b('capa', 'tiempo', 'Ver dónde se paran', E.capa === 'tiempo', 'tiempo') + (V && V.ratonesHay ? (E.aparato === 'movil' ? b('capa', 'raton', 'Ver los dedos', E.capa === 'raton', 'dedo') : b('capa', 'raton', 'Ver los ratones', E.capa === 'raton', 'raton')) : '') + '</div>' +
        '<div class="grupo s-fechas" role="group" aria-label="Fechas">' + [[1, 'Ver hoy'], [7, 'Ver 7 días'], [28, 'Ver 28 días']].map(([n, t]) => b('rango', n, t, e.rango === n)).join('') + b('rango', 'x', 'Elegir fechas', propio) +
        (propio ? '<span class="fechas"><input type="date" data-d aria-label="Desde" value="' + d + '" max="' + e.hoy + '"><input type="date" data-h aria-label="Hasta" value="' + h + '" max="' + e.hoy + '"></span>' : '') + '</div>' +
        (g && E.capa !== 'raton' ? '<div class="grupo" role="group" aria-label="De cuáles">' + b('juntas', '', 'Ver solo esta', !V.juntas) + b('juntas', '1', 'Ver todas: ' + nombrePagina(), V.juntas) + '</div>' : '') + '</div>' +
        '<div class="s-fila s-pie"' + (E.capa === 'raton' ? ' hidden' : '') + '><span class="s-escala">' + (E.capa === 'tiempo' ? 'Poco rato<i></i>Mucho' : 'Pocos clics<i></i>Muchos') + '</span><span class="s-otros"></span></div>';
      const al = (sel, f) => caja.querySelectorAll('.s-barra ' + sel).forEach((x) => { x.onclick = () => f(x); });
      $('.s-cerrar').onclick = () => cierra();
      al('[data-capa]', (x) => {
        const c = x.dataset.capa; if (c === E.capa) return; ponCapa(c); suelta();
        if (c === 'raton') return datos(); if (V) repasa(); barra();
      });
      al('[data-ap]', (x) => { if (E.aparato === x.dataset.ap) return; cambia(x.dataset.ap); });
      al('[data-rango]', (x) => api.rango(x.dataset.rango === 'x' ? e.fechas : Number(x.dataset.rango)));
      al('[data-juntas]', (x) => { E.juntas = !!x.dataset.juntas; suelta(); datos(); });
      const i = caja.querySelector('[data-d]'), j = caja.querySelector('[data-h]');
      if (i) i.onchange = j.onchange = () => { if (i.value && j.value) api.rango(i.value <= j.value ? [i.value, j.value] : [j.value, i.value]); };
      if (foco) { const x = caja.querySelector('[data-foco="' + foco + '"]'); if (x) x.focus(); }
      const alto = $('.s-escena').clientHeight; if (alto !== E.alto) { E.alto = alto; mide(); }
      otros();
    }
    function cambia(ap) { E.aparato = ap; history.replaceState(null, '', direccion(E.ruta)); suelta(); V = null; mide(); api.quien(ap); barra(); try { marco.contentWindow.location.reload(); } catch (_) { marco.src = E.ruta; } }
    // los clics que no se pueden enseñar encima de nada: nunca se callan ni salen como cero
    function otros() {
      const o = caja && caja.querySelector('.s-otros'); if (!o) return;
      let x = 0, m = 0; if (V && V.R && E.capa === 'clic') for (const k in V.R.clics) if (k.split('|')[1][0] === '!') m += V.R.clics[k].n; else if (!V.vistas.has(k) && !V.demo) x += V.R.clics[k].n;
      const c = (n) => num(n) + (n === 1 ? ' clic' : ' clics'), t = [x ? (x === 1 ? 'Otro clic' : 'Otros ' + c(x)) + ' en cosas que ahora no se ven' : '', m ? (x ? num(m) : c(m)) + ' fuera de los botones' : ''].filter(Boolean).join(' · ');
      if (o.textContent !== t) { o.textContent = t; const alto = $('.s-escena').clientHeight; if (alto !== E.alto) { E.alto = alto; mide(); } }
    }

    // ——— al tocar una etiqueta ———
    function suelta() { if (V) { V.sel = null; V.sucio = true; } if (caja) $('.s-ficha').hidden = true; }
    function ficha() {
      const f = $('.s-ficha'), dato = (b, t) => '<span><b>' + b + '</b> ' + t + '</span>', R = V.R, bien = R.vista.v >= U.POCAS; let t = '', h = '';
      if (V.sel.indexOf('parte ') === 0) {
        const i = +V.sel.slice(6), k = V.nombres.llamados[i], x = R.bloques[k] || { n: 0, v: 0, s: 0 }; t = nombreDe(k) || 'Esta parte';
        h = dato(seg(x.n ? x.s / x.n : 0), 'de media') + dato(num(x.n), (x.n === 1 ? 'llega' : 'llegan') + (R.vista.n >= U.POCAS ? ' (' + pct(x.n, R.vista.n) + ' %)' : '')) + dato(num(x.v), (x.v === 1 ? 'se para' : 'se paran') + ' ' + (S.para || 3) + ' s o más');
      } else {
        const el = V.selEl, it = V.items.get(el) || [...V.items.values()].find((y) => y.id === V.sel); if (!it) return suelta();
        const c = cuanto(V.sel.split(' ')), de = it.g.L.length, L = it.el.labels && it.el.labels[0];
        t = (it.el.getAttribute('aria-label') || it.el.textContent || (L && L.textContent) || it.el.placeholder || (it.el.querySelector('img') || {}).alt || 'Este botón').replace(/\s+/g, ' ').trim().slice(0, 70);
        h = dato(num(c.n), c.n === 1 ? 'clic' : 'clics') + dato(num(c.v), c.v === 1 ? 'visita' : 'visitas') + (bien ? dato(porciento(c.v, R.vista.v), 'de las que vieron ' + (V.juntas ? 'estas páginas' : 'esta página')) : '') + (R.total >= U.POCAS ? dato(porciento(c.n, R.total), 'de todos los clics de aquí') : '') +
          (de > 1 ? '<p>Entre ' + num(de) + ' iguales: la cifra es de todos juntos.</p>' : '');
      }
      f.innerHTML = '<header><b>' + esc(t) + '</b><button class="cerrar" aria-label="Cerrar">' + ico('cerrar') + '</button></header><div>' + h + '</div>'; f.hidden = false;
      f.querySelector('.cerrar').onclick = suelta; V.sucio = true;
    }

    // panel.js: ya hay datos (o han cambiado), se están pidiendo, o ya no hay sesión
    return { falla, abre: () => abre(), ratones: () => abre(null, false, 'raton'), datos() { if (caja) datos(); else { const r = delHash(); if (r) abre(r.ruta, true, r.capa, r.ap); } }, espera, cierra: () => cierra(), abierto: () => !!caja };
  };
})();
