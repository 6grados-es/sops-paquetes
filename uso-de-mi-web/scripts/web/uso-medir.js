// EL DATO CRUDO: qué pasa en la página, sin interpretarlo. Vale para cualquier web: aquí no se nombra ninguna parte ni botón suyos.
// Apunta la página, el trozo que está a mitad de pantalla y sus segundos, y a dónde lleva lo que se pulsa. Los nombres son los
// del código (id, data-uso, clase o etiqueta); qué significa cada uno lo dice el mapa (api/_uso-mapa.mjs).
// La web puede avisar de algo suyo: (window.uso = window.uso || []).push('algo').
// Solo suma: manda «+1 vista, +12 s en este trozo» y el servidor lo echa al total del día. No hay identificador de persona, ni
// nada de lo que se escribe, ni direcciones con parámetros, y de un teléfono o un correo pulsado no se guarda cuál es.
// En sessionStorage guarda qué ha contado ya esta pestaña, la última página y de dónde vino, para que tres clics sean una
// visita; se borra al cerrarla. No cuenta robots, ni a quien abre la web con ?no-contar, ni una página abierta sin tocar nada
// (eso va aparte, como «sin-gesto»).
// Una excepción, apagada de serie (USO_RATON y USO_RECORRIDO, en api/uso.mjs): en la portada del mapa, a quien dice que sí a un aviso
// que lo cuenta se le guarda 30 días el camino del ratón o, en el móvil, del dedo. Lleva un número al azar que solo une los trozos de esa
// página abierta: se guarda con el camino, se borra con él y no se enseña.
// En una aplicación (Next, React…) se pone con «data-app»: así nota el cambio de pantalla aunque la página no se vuelva a cargar.
// Espera a que la página esté pintada: lo primero que ve quien entra no se retrasa por medir.
(function (yo) { requestAnimationFrame(function () { setTimeout(function () {
  'use strict';
  var APP = !!(yo && yo.hasAttribute('data-app')), RUTAS = [];
  var d = document, w = window, API = APP && /[?&]medir\b/.test(yo.src) ? new URL(yo.src).pathname : '/api/uso', NO = 'uso-no', RATON = 'uso-raton', ANO = 365 * 86400000, VISITA = 'uso-visita', movil = !w.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var BASE = API.slice(0, -8).toLowerCase();   // la aplicación puede vivir en una carpeta: /tienda/api/uso
  var lee = function (s, k) { try { return w[s].getItem(k); } catch (_) { return null; } };
  var pon = function (s, k, v) { try { if (v === null) w[s].removeItem(k); else w[s].setItem(k, v); } catch (_) {} };
  var q = new URLSearchParams(location.search);
  if (q.has('no-contar')) pon('localStorage', NO, '1');
  if (q.has('contar')) pon('localStorage', NO, null);

  // lo que dijo del ratón, que vale un año. Un <button data-uso-raton> en la página de privacidad deja cambiar de
  // idea: quita el sí o vuelve a preguntar. Nunca da el sí él: eso solo lo hace el aviso, que cuenta qué se guarda
  var permiso = function () { var m = /^(si|no):(\d+)$/.exec(lee('localStorage', RATON) || ''); return m && Date.now() - m[2] < ANO ? m[1] : ''; };
  function botonRaton() { [].forEach.call(d.querySelectorAll('[data-uso-raton]'), function (b) {
    if (b.onclick) return;
    var pinta = function () { b.textContent = permiso() === 'no' ? 'Volver a preguntarme por ' + (movil ? 'dónde toco' : 'el ratón') : 'No mirar ' + (movil ? 'por dónde toco' : 'mi ratón'); };
    b.onclick = function () { pon('localStorage', RATON, permiso() === 'no' ? null : 'no:' + Date.now()); pinta(); }; pinta();
  }); }
  botonRaton();

  // ——— nombres: los que tenga el código ———
  var ruta = function (p) { p = p.toLowerCase(); if (BASE && (p + '/').indexOf(BASE + '/') === 0) p = p.slice(BASE.length); return p.replace(/^\/|\.html?$|\/$/g, '').replace(/(^|\/)index$/, '').replace(/\/$/, '') || 'inicio'; };
  // «producto/*»: las direcciones con un número o un nombre dentro se cuentan todas juntas, y el número no sale del navegador
  function casaRuta(r, p) {   // «cualquiera» va la última: es la dirección con algo variable en la misma raíz
    if (r === 'cualquiera') return true;
    var a = r.split('/'), b = p.split('/');
    return (a[a.length - 1] === '*' ? b.length >= a.length : b.length === a.length) && a.every(function (x, i) { return x === '*' || x === b[i]; });
  }
  function patron(p) { for (var i = 0; i < RUTAS.length; i++) if (casaRuta(RUTAS[i], p)) return RUTAS[i]; return p; }
  var direccion = function () { return ruta(APP && /^#\//.test(location.hash) ? location.hash.slice(1).split('?')[0] : location.pathname); };
  // las clases de estilo (flex, mt-4, css-1x2y) y las que cambian en cada publicación no son un nombre
  function claseBuena(c) {
    var m = /-module__[\w-]{4,}?__([A-Za-z][\w-]*)$/.exec(c) || /^[A-Za-z][\w-]*?_([A-Za-z][\w-]*?)__[\w-]{4,}$/.exec(c) || /^_([A-Za-z][\w-]*?)_[A-Za-z0-9]{4,}_\d+$/.exec(c);
    if (m) return m[1];
    if (/[^\w-]|\d|^(css|sc|svelte|astro|jsx|emotion|chakra|mantine|Mui\w*)-/.test(c)) return '';
    return /^-?([mp][trblxyse]?|[wh]|min|max|size|text|bg|from|via|to|border|rounded|shadow|ring|outline|fill|stroke|flex|grid|col|row|cols|rows|gap|space|divide|items|justify|self|place|content|order|grow|shrink|basis|font|leading|tracking|whitespace|break|truncate|uppercase|lowercase|capitalize|italic|underline|list|align|z|top|left|right|bottom|inset|float|clear|opacity|mix|filter|blur|backdrop|transition|duration|delay|ease|animate|transform|scale|rotate|translate|skew|origin|cursor|select|pointer|touch|scroll|snap|will|resize|appearance|overflow|overscroll|object|aspect|columns|box|block|inline|contents|hidden|visible|invisible|collapse|table|absolute|relative|fixed|sticky|static|isolate|container|wrapper|antialiased|group|peer|sr|not|prose|dark|light|d|btn|active|open)(-|$)/.test(c) ? '' : c;
  }
  function nombre(el) {
    var t = el.tagName.toLowerCase(), i, k;
    if (!APP) return el.id || el.getAttribute('data-uso') || (el.classList && el.classList[0]) || t;
    if (el.getAttribute('data-uso')) return el.getAttribute('data-uso');
    if (el.id && !/^[^A-Za-z]|^(radix|headlessui|react-aria|mui|reka|astro)-|\d{3}/.test(el.id)) return el.id;
    for (i = 0; i < el.classList.length; i++) if ((k = claseBuena(el.classList[i]))) return k;
    return t;
  }
  var hijos = function (b) { return [].filter.call(b.children, function (x) { return !/^(SCRIPT|STYLE|TEMPLATE|LINK|NOSCRIPT|NEXT-ROUTE-ANNOUNCER)$/i.test(x.tagName) && !(APP && x.getAttribute('aria-live')); }); };
  function principal() {   // dónde están las partes: <main> y, en una aplicación, dentro de las cajas que solo tienen otra caja
    if (!APP) return d.querySelector('main') || d.body;
    var m = d.querySelector('[data-uso-partes]'), h;
    if (m) return m;
    m = d.querySelector('main') || d.querySelector('#__next,#__nuxt,#root,#app,#svelte') || d.body;
    while ((h = hijos(m)).length === 1 && h[0].children.length && !h[0].getAttribute('data-uso') && !/^(SECTION|ARTICLE|HEADER|FOOTER|NAV|FORM)$/.test(h[0].tagName)) m = h[0];
    return m;
  }
  function bloqueDe(el) {   // el trozo de página: hijo directo de <main>, o de <body> si está fuera (cabecera, pie, barras)
    if (APP) while (el && el.parentElement && !el.parentElement.contains(MAIN)) el = el.parentElement;
    else while (el && el.parentElement && el.parentElement !== d.body && el.parentElement !== MAIN) el = el.parentElement;
    return el && el.parentElement ? el : null;
  }
  var pagina = direccion(), MAIN, bloques, llamados;
  function lee_partes() {
    MAIN = principal(); bloques = hijos(MAIN); llamados = [];
    bloques.forEach(function (b) { var n = nombre(b), k = n, i = 2; while (llamados.indexOf(k) >= 0) k = n + '-' + i++; llamados.push(k); });
  }
  // en una aplicación las partes llegan tarde y cambian solas: se mira tres veces por segundo si siguen siendo las mismas
  function cambiadas() { var h = hijos(principal()); return h.length !== bloques.length || h.some(function (b, i) { return b !== bloques[i]; }); }
  lee_partes();
  var nombreBloque = function (b) { var i = bloques.indexOf(b); return i < 0 ? nombre(b) : llamados[i]; };
  function aDonde(el) {   // >pagina, >web de fuera, >tel:, >mail:, #boton o, si no hace nada, !etiqueta. null: ya lo cuenta otro clic
    var a = el.closest('a[href],button,input,select,textarea,label,summary,[role=button],[onclick]'), u, h;
    if (!a) {
      if (w.getComputedStyle(el).cursor !== 'pointer') return '!' + (el.id || el.tagName.toLowerCase());
      for (a = el; a.parentElement && w.getComputedStyle(a.parentElement).cursor === 'pointer';) a = a.parentElement;
      return '#' + nombre(a);
    }
    if (a.tagName === 'LABEL' && a.control) return null;
    u = a.tagName === 'A' ? a.href : a.type === 'submit' && a.form ? a.form.action : '';
    if (!u) return '#' + nombre(a);
    try { u = new URL(u, d.baseURI); } catch (_) { return '>fuera'; }
    if (u.protocol === 'tel:') return '>tel:';
    if (u.protocol === 'mailto:') return '>mail:';
    if (a.type === 'submit' && a.form && u.origin === location.origin && patron(ruta(u.pathname)) === pagina) return '#' + nombre(a);   // enviar no es ir a otra página
    h = u.hostname.replace(/^www\./, '');
    if (u.protocol === 'whatsapp:' || h === 'wa.me' || h === 'api.whatsapp.com') return '>wa.me';
    if (u.origin !== location.origin) return '>' + (h || 'fuera');
    if (APP && /^#\//.test(u.hash)) return '>' + patron(ruta(u.hash.slice(1).split('?')[0]));
    return u.hash && patron(ruta(u.pathname)) === pagina ? '#' + u.hash.slice(1) : '>' + patron(ruta(u.pathname));
  }

  // dentro de un marco no es una visita: no mide nunca. Si el marco es el mapa de calor del panel, solo le dice cómo se llama cada cosa
  if (w.parent !== w) {
    var dice = function () { try { if (w.parent.USO_MAPA) { RUTAS = w.parent.USO_RUTAS || []; pagina = patron(direccion()); w.parent.USO_MAPA(w, { pagina: pagina, bloques: bloques, llamados: llamados, bloqueDe: bloqueDe, aDonde: aDonde, nombre: nombre }); } } catch (_) {} };
    dice();
    if (APP) setInterval(function () { if (cambiadas() || patron(direccion()) !== pagina) { lee_partes(); dice(); } }, 300);
    return;
  }
  var robot = navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent);
  if (robot && lee('localStorage', 'uso-prueba') !== '1') return;   // las pruebas propias, y solo si el servidor es de prueba
  if (lee('localStorage', NO) === '1' || !w.IntersectionObserver || !w.fetch) return;

  // ——— lo que falta por mandar: filas [página, qué, clave, veces, visitas, décimas] ———
  var E = null, F = {}, activa = false, dentro = false, partes = {}, aqui = null, desde = null, ultimo = performance.now(), mandado = 0;
  function mete(p, q, k, n, v, t) { var id = p + ' ' + q + ' ' + k, f = F[id] || (F[id] = [p, q, k, 0, 0, 0]); f[3] += n; f[4] += v || 0; f[5] += t || 0; }

  // la visita: esta pestaña, hasta 30 minutos sin tocarla
  function visita() {
    var v = null;
    try { v = JSON.parse(lee('sessionStorage', VISITA)); } catch (_) {}
    return v && Array.isArray(v.k) && Date.now() - v.t < 1800000 ? v : { k: [], u: '', t: 0 };
  }
  function guarda(v) { v.t = Date.now(); pon('sessionStorage', VISITA, JSON.stringify(v)); }
  function unaVez(k) { var v = visita(), nueva = v.k.indexOf(k) < 0; if (nueva) v.k.push(k); guarda(v); return nueva ? 1 : 0; }
  function hecho(k) { activa = true; mete('*', 'hecho', String(k), 1, unaVez('hecho:' + k)); entra(); }

  function deDonde() {   // solo el nombre de la web de la que viene; el servidor lo pasa a una lista cerrada (buscador, red social…)
    var u = new URLSearchParams(location.search).get('utm_source'), h = '';
    if (!u) try { h = new URL(d.referrer).hostname; } catch (_) {}
    return (u || (h === location.hostname ? '' : h)).slice(0, 60).toLowerCase();
  }
  // solo cuando el servidor ha dicho que mide y ya ha habido un gesto de verdad
  function entra() {
    if (dentro || !activa || !E) return;
    dentro = true;
    var v = visita(), antes = v.u, o;
    if (E.sinVisita.indexOf(pagina) < 0 && unaVez('visita')) { mete(pagina, 'visita', '', 1); mete('*', 'hora', '', 1); mete('*', 'origen', o = deDonde(), 1); v = visita(); v.o = o; guarda(v); }
    if (antes) mete(antes, 'camino', pagina, 1);
    mete(pagina, 'vista', '', 1, unaVez('vista:' + pagina));
    v = visita(); v.u = pagina; guarda(v);
  }

  // ——— tiempo: con la pestaña a la vista y hasta E.quieto segundos después del último gesto ———
  function parte(k) { return partes[k] || (partes[k] = { ms: 0, dicho: 0, visto: false }); }
  function cuenta() {
    if (desde === null) return;
    var ya = performance.now(), ms = Math.max(0, Math.min(ya, ultimo + (E ? E.quieto : 30) * 1000) - desde);
    parte('').ms += ms;
    if (aqui !== null) parte(aqui).ms += ms;
    desde = ya;
  }
  function gesto(ev) {
    if (!ev.isTrusted) return;
    var ya = performance.now();
    if (ya - ultimo > 1000) cuenta();   // lo que haya estado parada no cuenta
    ultimo = ya;
    // el scroll no vale como primer gesto: al volver atrás lo hace solo el navegador
    if (!activa && ev.type !== 'scroll') { activa = true; entra(); }
  }
  ['scroll', 'wheel', 'pointerdown', 'pointermove', 'touchmove', 'keydown'].forEach(function (e) { w.addEventListener(e, gesto, { passive: true }); });
  // en qué trozo está: el que cruza la mitad de la pantalla. Lo avisa el navegador, sin medir nada al hacer scroll
  var ojo = new IntersectionObserver(function (l) {
    l.forEach(function (e) {
      if (!e.isIntersecting) return;
      cuenta(); var i = bloques.indexOf(e.target); aqui = llamados[i];
      for (; i >= 0; i--) parte(llamados[i]);   // para llegar aquí ha pasado por los de arriba
    });
  }, { rootMargin: '-50% 0px -49.9% 0px' });
  function observa() { ojo.disconnect(); bloques.forEach(function (b) { ojo.observe(b); }); }
  observa();

  // ——— clics y toques; y formularios enviados ———
  var porApuntar = [];
  d.addEventListener('click', function (ev) {
    if (!ev.isTrusted) return;
    var el = ev.target.closest ? ev.target : ev.target.parentElement, b = el && bloqueDe(el), a = b && aDonde(el);
    if (!a || el.closest('#uso-aviso')) return;   // contestar al aviso no es usar la web
    if (ev.detail) camino(ev.clientX, ev.clientY, 1);
    porApuntar.push([ev, nombreBloque(b), a, el.closest('a'), pagina]); setTimeout(apunta, 0);
  }, true);
  function apunta() {   // cuando la web ya ha hecho lo suyo: si ha parado el enlace, no lleva a ningún sitio, es un botón
    if (!E) return;   // hasta que el servidor dice qué páginas hay
    porApuntar.splice(0).forEach(function (c) {
      // en una aplicación el enlace siempre se para: quien cambia la pantalla es ella
      var de = c[2].charAt(0) === '>', a = !de ? c[2] : c[0].defaultPrevented && !(APP && c[2].indexOf('.') < 0) ? '#' + nombre(c[3] || c[0].target) : /[.:]/.test(c[2]) ? c[2] : '>' + patron(c[2].slice(1)), k = c[1] + '|' + a, pagina = patron(c[4]);
      mete(pagina, 'clic', k, 1, unaVez('clic:' + pagina + '|' + k));
      if (a.charAt(0) !== '!') mete('*', 'destino', a, 1, unaVez('destino:' + a));
    });
  }
  d.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (ev.isTrusted && f.matches && !f.matches('[role=search],[data-no-contar]')) hecho('formulario');
  }, true);

  // ——— el camino del ratón o del dedo, solo con permiso: en qué trozo está, en qué punto de él y a qué altura de la pantalla ———
  // El reloj solo corre con la pestaña a la vista y en uso, así que al verlo no hay ratos muertos. Diez minutos como mucho.
  // «que»: 1, pincha o toca; 2, el dedo está apoyado; 0, lo demás (en el móvil, la página sigue moviéndose con el dedo levantado)
  var C = null, mirando = false;
  function corre() { var ya = performance.now(); if (C && d.visibilityState === 'visible' && ya - ultimo < E.quieto * 1000) C.t += Math.min(1000, ya - C.antes) / 100; if (C) C.antes = ya; }
  function camino(x, y, que) {
    if (!C) return;
    corre(); if (C.t > 6000) return;
    var i, r, p, u = C.u;
    for (i = 0; i < bloques.length; i++) { r = bloques[i].getBoundingClientRect(); if (y >= r.top && y < r.bottom && r.width) break; }
    if (i === bloques.length || !(x >= 0 && x <= w.innerWidth && y >= 0 && y <= w.innerHeight)) return;
    p = [Math.round(C.t), llamados[i], Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * 1000), Math.round((y - r.top) / r.height * 10000), Math.round(y / w.innerHeight * 1000)];
    if (que !== 1 && C.que === que && u && u[1] === p[1] && u[2] === p[2] && u[3] === p[3]) return;   // quieto: no se apunta otra vez
    C.u = p.slice(); if (que) p.push(que); if (que !== 1) C.que = que;
    if (C.q.length < 400) C.q.push(p);
  }
  function trozo() {   // lo que falta por mandar del camino
    if (!C || !C.q.length || C.n > 60) return null;
    var b = [], q = C.q.map(function (p) { var i = b.indexOf(p[1]); if (i < 0) i = b.push(p[1]) - 1; p = p.slice(); p[1] = i; return p; });
    C.q = [];
    return { i: C.id, n: C.n++, h: Math.round(performance.now() - C.desde), d: Math.min(6000, Math.round(C.t)), b: b, q: q };
  }
  function empieza() {
    var a = w.crypto && w.crypto.getRandomValues ? w.crypto.getRandomValues(new Uint32Array(3)) : null;
    C = a && { id: (a[0].toString(36) + a[1].toString(36) + a[2].toString(36) + '00000000').slice(0, 14), n: 0, t: 0, u: null, que: 0, q: [], desde: performance.now(), antes: performance.now() };
  }
  function miraRaton() {
    var dentroEsta = false, x = 0, y = 0, dedo = 0;
    empieza(); if (mirando) return; mirando = true;
    if (movil) {   // un dedo: cuándo se apoya, por dónde arrastra y cuándo se levanta. Con dos (ampliar la página) no se sigue
      x = w.innerWidth / 2; y = w.innerHeight / 2;
      var va = function (t) { if (t) { x = t.clientX; y = t.clientY; } }, quita = function (ev) { if (!dedo) return; va(ev.changedTouches[0]); dedo = 0; camino(x, y, 0); }, o = { passive: true };
      w.addEventListener('touchstart', function (ev) { if (!ev.isTrusted) return; if (ev.touches.length > 1) return quita({ changedTouches: [] }); va(ev.touches[0]); dedo = 2; camino(x, y, 2); }, o);
      w.addEventListener('touchmove', function (ev) { if (dedo) va(ev.touches[0]); }, o);
      w.addEventListener('touchend', quita, o); w.addEventListener('touchcancel', quita, o);
      camino(x, y, 0);
      setInterval(function () { corre(); if (d.visibilityState === 'visible' && performance.now() - ultimo < 1000) camino(x, y, dedo); }, 200);
      return;
    }
    w.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'mouse') { dentroEsta = true; x = ev.clientX; y = ev.clientY; } }, { passive: true });
    d.documentElement.addEventListener('mouseleave', function () { dentroEsta = false; });
    setInterval(function () {   // cinco veces por segundo
      var ya = performance.now(), ve = d.visibilityState === 'visible';
      corre();
      if (dentroEsta && ve && ya - ultimo < 1000) camino(x, y, 0);   // también si solo baja la página: el ratón está quieto y lo de debajo pasa
    }, 200);
  }
  function pregunta(mas) {
    var c = d.createElement('div'), sube = 0, b = 'flex:1;min-height:40px;border:1px solid #111;border-radius:8px;background:#fff;color:#111;font:inherit;font-weight:600;cursor:pointer', a = d.createElement('a');
    c.id = 'uso-aviso'; c.setAttribute('role', 'region'); c.setAttribute('aria-label', movil ? 'Permiso para mirar por dónde se toca' : 'Permiso para mirar el ratón');
    c.setAttribute('style', 'position:fixed;left:20px;bottom:20px;z-index:2147483000;max-width:330px;background:#fff;color:#111;border:1px solid #111;border-radius:12px;padding:14px 16px;font-size:15px;line-height:1.35;text-align:left');
    c.innerHTML = '<p style="margin:0">¿Nos dejas guardar 30 días ' + (movil ? 'por dónde tocas y arrastras el dedo' : 'cómo mueves el ratón') + ' en esta página y a qué hora entraste? No guardamos quién eres. </p>' +
      '<div style="display:flex;gap:8px;margin-top:10px"><button type="button" data-r="no" style="' + b + '">No</button><button type="button" data-r="si" style="' + b + '">Sí</button></div>';
    a.href = mas; a.textContent = 'Más'; a.setAttribute('style', 'color:inherit;text-decoration:underline'); c.firstChild.appendChild(a);
    c.addEventListener('click', function (ev) {
      var r = ev.target.getAttribute('data-r'); if (!r) return;
      ev.stopPropagation(); pon('localStorage', RATON, r + ':' + Date.now()); c.remove(); if (r === 'si') miraRaton();
    });
    d.body.appendChild(c);
    if (movil) {   // arriba, bajo la cabecera que tenga la web pegada: abajo están el dedo y los botones de comprar
      c.style.left = c.style.right = '12px'; c.style.maxWidth = 'none'; c.style.bottom = 'auto';
      var pega = function () {
        if (!c.isConnected) return clearInterval(sube);
        var h = 0;
        [].forEach.call(d.querySelectorAll('body>*,header,nav'), function (b) { var q = b.getBoundingClientRect(), g; if (b === c || q.top > 4 || q.bottom < h || q.bottom > w.innerHeight / 3 || q.width < w.innerWidth / 2) return; g = w.getComputedStyle(b); if (/fixed|sticky/.test(g.position) && g.visibility !== 'hidden') h = q.bottom; });
        c.style.top = h + 12 + 'px';
      };
      pega(); sube = setInterval(pega, 500);
    }
  }
  function raton() {   // sin un enlace a la página de privacidad no se pregunta, y sin preguntar no se mira
    var a = [].filter.call(d.querySelectorAll('a[href*="privac" i]'), function (x) { return x.origin === location.origin; })[0], r = permiso();
    if (!E.recorrido || pagina !== E.portada || !a || r === 'no') return;
    if (r === 'si') miraRaton(); else setTimeout(function () { if (pagina === E.portada && !permiso() && !d.getElementById('uso-aviso')) pregunta(a.href); }, 4000);
  }

  // ——— mandar: al salir o esconder la pestaña, y cada 20 s si se está usando, por si el móvil la cierra sin avisar ———
  function envia() {
    if (!E) return;
    apunta();
    var k, p, dec, f, v;
    if (dentro) {
      cuenta();
      for (k in partes) {
        p = partes[k]; dec = Math.floor(p.ms / 100) - p.dicho;
        if (!k) { if (dec > 0) mete(pagina, 'vista', '', 0, 0, dec); } else if (!p.visto || dec > 0) mete(pagina, 'bloque', k, p.visto ? 0 : 1, 0, dec);
        if (k && !p.para && p.ms >= E.para * 1000) { p.para = true; mete(pagina, 'bloque', k, 0, 1); }
        p.dicho += dec; p.visto = true;
      }
      v = visita();
      for (k in E.grupos) if (v.k.some(function (h) { return E.grupos[k].some(function (g) { return g.slice(-1) === '*' ? h.indexOf(g.slice(0, -1)) === 0 : h === g; }); }) && unaVez('grupo:' + k)) mete('*', 'grupo', k, 1);
      if (typeof v.o === 'string' && visita().k.indexOf('grupo:' + E.final) >= 0 && unaVez('final')) mete('*', 'origen', v.o, 0, 1);   // de dónde venía quien ha llegado al final
      f = Object.keys(F).map(function (q) { return F[q]; }); F = {};
    } else {
      if (!parte('').ms || parte('').solo) return;
      parte('').solo = true; f = [['*', 'sin-gesto', '', 1, 0, 0]];
    }
    mandado = performance.now();
    var r = trozo(), t = { p: pagina, m: movil ? 1 : 0, f: f }, va = false;
    if (!f.length && !r) return;
    if (r) t.r = r; t = JSON.stringify(t);
    try { va = navigator.sendBeacon(API, t); } catch (_) {}
    if (!va) fetch(API, { method: 'POST', body: t, keepalive: true }).catch(function () {});
  }
  function reloj() { desde = ultimo = performance.now(); }

  // ——— una aplicación cambia de pantalla sin cargar otra página: se cierra la cuenta de una y se abre la de la otra ———
  var esperan = false;
  function gira() {
    var nueva = patron(direccion()), aviso, k;
    if (nueva !== pagina) {
      cuenta(); envia(); C = null;
      pagina = nueva; partes = {}; aqui = null; dentro = false; bloques = []; llamados = []; ojo.disconnect(); esperan = true;
      aviso = d.getElementById('uso-aviso'); if (aviso && pagina !== E.portada) aviso.remove();
      entra(); botonRaton(); return;   // las partes, en la vuelta siguiente: la pantalla nueva aún se está pintando
    }
    if (!esperan && !cambiadas()) return;
    cuenta(); aqui = null; lee_partes();
    for (k in partes) if (k && !partes[k].visto && llamados.indexOf(k) < 0) delete partes[k];   // lo que solo era «cargando»
    observa(); botonRaton();
    if (esperan) { esperan = false; raton(); }
  }
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') { cuenta(); envia(); desde = null; } else reloj(); });
  w.addEventListener('pagehide', function () { cuenta(); envia(); });
  w.addEventListener('pageshow', function (ev) {   // «atrás»: otra página vista
    if (!ev.persisted) return;
    partes = {}; dentro = false; if (aqui !== null) for (var i = llamados.indexOf(aqui); i >= 0; i--) parte(llamados[i]);
    reloj(); entra(); if (C) empieza();
  });

  function arranca() {
    reloj();
    activa = visita().k.indexOf('visita') >= 0;   // la visita ya venía de otra página
    var cola = Array.isArray(w.uso) ? w.uso : []; w.uso = { push: hecho }; cola.forEach(hecho);
    fetch(API + '?estado').then(function (r) { return r.ok ? r.json() : {}; }).then(function (e) {
      if (!e.mide || (robot && !e.prueba)) return;
      E = e; RUTAS = e.rutas || []; pagina = patron(direccion()); entra(); apunta();
      raton(); if (APP) setInterval(gira, 300);
      setInterval(function () { if (dentro && ultimo > mandado && d.visibilityState === 'visible') envia(); }, 20000);
    }).catch(function () {});
  }
  // una pestaña abierta detrás (o cargada por adelantado) no es una visita hasta que se mira
  if (d.visibilityState === 'visible' && !d.prerendering) arranca();
  else d.addEventListener('visibilitychange', function mira() { if (d.visibilityState === 'visible') { d.removeEventListener('visibilitychange', mira); arranca(); } });
}, 0); }); })(document.currentScript);
