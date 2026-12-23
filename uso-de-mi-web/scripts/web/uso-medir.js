// EL DATO CRUDO: qué pasa en la página, sin interpretarlo. Vale para cualquier web: aquí no se nombra ninguna parte ni botón suyos.
// Apunta la página, el trozo que está a mitad de pantalla y sus segundos, y a dónde lleva lo que se pulsa. Los nombres son los
// del código (id, data-uso, clase o etiqueta); qué significa cada uno lo dice el mapa (api/_uso-mapa.mjs).
// La web puede avisar de algo suyo: (window.uso = window.uso || []).push('algo').
// Solo suma: manda «+1 vista, +12 s en este trozo» y el servidor lo echa al total del día. No hay identificador de persona, ni
// nada de lo que se escribe, ni direcciones con parámetros, y de un teléfono o un correo pulsado no se guarda cuál es.
// En sessionStorage guarda qué ha contado ya esta pestaña, la última página y de dónde vino, para que tres clics sean una
// visita; se borra al cerrarla. No cuenta robots, ni a quien abre la web con ?no-contar, ni una página abierta sin tocar nada
// (eso va aparte, como «sin-gesto»).
// Una excepción, apagada de serie (USO_RATON y USO_RECORRIDO, en api/uso.mjs): en ordenador y en la portada del mapa, a quien dice que sí
// a un aviso que lo cuenta se le guarda 30 días el camino del ratón, con un número al azar que solo vive mientras la página está abierta.
// Espera a que la página esté pintada: lo primero que ve quien entra no se retrasa por medir.
requestAnimationFrame(function () { setTimeout(function () {
  'use strict';
  var d = document, w = window, API = '/api/uso', NO = 'uso-no', RATON = 'uso-raton', ANO = 365 * 86400000, VISITA = 'uso-visita';
  var lee = function (s, k) { try { return w[s].getItem(k); } catch (_) { return null; } };
  var pon = function (s, k, v) { try { if (v === null) w[s].removeItem(k); else w[s].setItem(k, v); } catch (_) {} };
  var q = new URLSearchParams(location.search);
  if (q.has('no-contar')) pon('localStorage', NO, '1');
  if (q.has('contar')) pon('localStorage', NO, null);

  // lo que dijo del ratón, que vale un año. Un <button data-uso-raton> en la página de privacidad deja cambiar de
  // idea: quita el sí o vuelve a preguntar. Nunca da el sí él: eso solo lo hace el aviso, que cuenta qué se guarda
  var permiso = function () { var m = /^(si|no):(\d+)$/.exec(lee('localStorage', RATON) || ''); return m && Date.now() - m[2] < ANO ? m[1] : ''; };
  [].forEach.call(d.querySelectorAll('[data-uso-raton]'), function (b) {
    var pinta = function () { b.textContent = permiso() === 'no' ? 'Volver a preguntarme por el ratón' : 'No mirar mi ratón'; };
    b.onclick = function () { pon('localStorage', RATON, permiso() === 'no' ? null : 'no:' + Date.now()); pinta(); }; pinta();
  });

  // ——— nombres: los que tenga el código ———
  var ruta = function (p) { return p.toLowerCase().replace(/^\/|\.html?$|\/$/g, '').replace(/(^|\/)index$/, '').replace(/\/$/, '') || 'inicio'; };
  var pagina = ruta(location.pathname), MAIN = d.querySelector('main') || d.body, movil = !w.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var nombre = function (el) { return el.id || el.getAttribute('data-uso') || (el.classList && el.classList[0]) || el.tagName.toLowerCase(); };
  function bloqueDe(el) {   // el trozo de página: hijo directo de <main>, o de <body> si está fuera (cabecera, pie, barras)
    while (el && el.parentElement && el.parentElement !== d.body && el.parentElement !== MAIN) el = el.parentElement;
    return el && el.parentElement ? el : null;
  }
  var bloques = [].filter.call(MAIN.children, function (b) { return !/^(SCRIPT|STYLE|TEMPLATE|LINK|NOSCRIPT)$/.test(b.tagName); }), llamados = [];
  bloques.forEach(function (b) { var n = nombre(b), k = n, i = 2; while (llamados.indexOf(k) >= 0) k = n + '-' + i++; llamados.push(k); });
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
    if (a.type === 'submit' && a.form && u.origin === location.origin && ruta(u.pathname) === pagina) return '#' + nombre(a);   // enviar no es ir a otra página
    h = u.hostname.replace(/^www\./, '');
    if (u.protocol === 'whatsapp:' || h === 'wa.me' || h === 'api.whatsapp.com') return '>wa.me';
    if (u.origin !== location.origin) return '>' + (h || 'fuera');
    return u.hash && ruta(u.pathname) === pagina ? '#' + u.hash.slice(1) : '>' + ruta(u.pathname);
  }

  // dentro de un marco no es una visita: no mide nunca. Si el marco es el mapa de calor del panel, solo le dice cómo se llama cada cosa
  if (w.parent !== w) {
    try { if (w.parent.USO_MAPA) w.parent.USO_MAPA(w, { pagina: pagina, bloques: bloques, llamados: llamados, bloqueDe: bloqueDe, aDonde: aDonde, nombre: nombre }); } catch (_) {}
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
  bloques.forEach(function (b) { ojo.observe(b); });

  // ——— clics y toques; y formularios enviados ———
  var porApuntar = [];
  d.addEventListener('click', function (ev) {
    if (!ev.isTrusted) return;
    var el = ev.target.closest ? ev.target : ev.target.parentElement, b = el && bloqueDe(el), a = b && aDonde(el);
    if (!a || el.closest('#uso-aviso')) return;   // contestar al aviso no es usar la web
    if (ev.detail) camino(ev.clientX, ev.clientY, 1);
    porApuntar.push([ev, nombreBloque(b), a, el.closest('a')]); setTimeout(apunta, 0);
  }, true);
  function apunta() {   // cuando la web ya ha hecho lo suyo: si ha parado el enlace, no lleva a ningún sitio, es un botón
    porApuntar.splice(0).forEach(function (c) {
      var a = c[2].charAt(0) === '>' && c[0].defaultPrevented ? '#' + nombre(c[3] || c[0].target) : c[2], k = c[1] + '|' + a;
      mete(pagina, 'clic', k, 1, unaVez('clic:' + pagina + '|' + k));
      if (a.charAt(0) !== '!') mete('*', 'destino', a, 1, unaVez('destino:' + a));
    });
  }
  d.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (ev.isTrusted && f.matches && !f.matches('[role=search],[data-no-contar]')) hecho('formulario');
  }, true);

  // ——— el camino del ratón, solo con permiso: en qué trozo está, en qué punto de él y a qué altura de la pantalla ———
  // El reloj solo corre con la pestaña a la vista y en uso, así que al verlo no hay ratos muertos. Diez minutos como mucho
  var C = null, mirando = false;
  function camino(x, y, clic) {
    if (!C || C.t > 6000) return;
    var i, r, p, u = C.u;
    for (i = 0; i < bloques.length; i++) { r = bloques[i].getBoundingClientRect(); if (y >= r.top && y < r.bottom && r.width) break; }
    if (i === bloques.length || !(x >= 0 && x <= w.innerWidth && y >= 0 && y <= w.innerHeight)) return;
    p = [Math.round(C.t), llamados[i], Math.round(Math.max(0, Math.min(1, (x - r.left) / r.width)) * 1000), Math.round((y - r.top) / r.height * 10000), Math.round(y / w.innerHeight * 1000)];
    if (!clic && u && u[1] === p[1] && u[2] === p[2] && u[3] === p[3]) return;   // quieto: no se apunta otra vez
    C.u = p.slice(); if (clic) p.push(1);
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
    C = a && { id: (a[0].toString(36) + a[1].toString(36) + a[2].toString(36) + '00000000').slice(0, 14), n: 0, t: 0, u: null, q: [], desde: performance.now() };
  }
  function miraRaton() {
    var dentroEsta = false, x = 0, y = 0, antes = performance.now();
    if (mirando) return; mirando = true; empieza();
    w.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'mouse') { dentroEsta = true; x = ev.clientX; y = ev.clientY; } }, { passive: true });
    d.documentElement.addEventListener('mouseleave', function () { dentroEsta = false; });
    setInterval(function () {   // cinco veces por segundo
      var ya = performance.now(), ve = d.visibilityState === 'visible';
      if (C && ve && ya - ultimo < E.quieto * 1000) C.t += Math.min(1000, ya - antes) / 100;
      antes = ya;
      if (dentroEsta && ve && ya - ultimo < 1000) camino(x, y);   // también si solo baja la página: el ratón está quieto y lo de debajo pasa
    }, 200);
  }
  function pregunta(mas) {
    var c = d.createElement('div'), b = 'flex:1;min-height:40px;border:1px solid #111;border-radius:8px;background:#fff;color:#111;font:inherit;font-weight:600;cursor:pointer', a = d.createElement('a');
    c.id = 'uso-aviso'; c.setAttribute('role', 'region'); c.setAttribute('aria-label', 'Permiso para mirar el ratón');
    c.setAttribute('style', 'position:fixed;left:20px;bottom:20px;z-index:2147483000;max-width:330px;background:#fff;color:#111;border:1px solid #111;border-radius:12px;padding:14px 16px;font-size:15px;line-height:1.35;text-align:left');
    c.innerHTML = '<p style="margin:0">¿Nos dejas guardar 30 días cómo mueves el ratón en esta página y a qué hora entraste? No guardamos quién eres. </p>' +
      '<div style="display:flex;gap:8px;margin-top:10px"><button type="button" data-r="no" style="' + b + '">No</button><button type="button" data-r="si" style="' + b + '">Sí</button></div>';
    a.href = mas; a.textContent = 'Más'; a.setAttribute('style', 'color:inherit;text-decoration:underline'); c.firstChild.appendChild(a);
    c.addEventListener('click', function (ev) {
      var r = ev.target.getAttribute('data-r'); if (!r) return;
      ev.stopPropagation(); pon('localStorage', RATON, r + ':' + Date.now()); c.remove(); if (r === 'si') miraRaton();
    });
    d.body.appendChild(c);
  }
  function raton() {   // sin un enlace a la página de privacidad no se pregunta, y sin preguntar no se mira
    var a = [].filter.call(d.querySelectorAll('a[href*="privac" i]'), function (x) { return x.origin === location.origin; })[0], r = permiso();
    if (!E.recorrido || movil || pagina !== E.portada || !a || r === 'no') return;
    if (r === 'si') miraRaton(); else setTimeout(function () { pregunta(a.href); }, 4000);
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
      E = e; entra();
      raton();
      setInterval(function () { if (dentro && ultimo > mandado && d.visibilityState === 'visible') envia(); }, 20000);
    }).catch(function () {});
  }
  // una pestaña abierta detrás (o cargada por adelantado) no es una visita hasta que se mira
  if (d.visibilityState === 'visible' && !d.prerendering) arranca();
  else d.addEventListener('visibilitychange', function mira() { if (d.visibilityState === 'visible') { d.removeEventListener('visibilitychange', mira); arranca(); } });
}, 0); });
