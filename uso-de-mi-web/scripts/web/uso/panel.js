// El panel (/uso). Este archivo SOLO PINTA: las cuentas las hace analisis.js con el dato crudo de /api/uso y el mapa de la web
// (/api/uso?mapa). No nombra nada de ninguna web. Con ?ejemplo enseña cifras inventadas y lo avisa.
(function () {
  'use strict';
  const app = document.getElementById('app'), U = window.USO, LLAVE = 'uso-llave';
  const E = { rango: 7, quien: 'todo', camino: null, datos: null, antes: null, guarda: {}, llave: '', S: null, demo: new URLSearchParams(location.search).has('ejemplo') };
  // en una web de páginas el panel está en /uso; en una aplicación sale de la misma dirección que mide (/api/uso?panel)
  const DENTRO = new URLSearchParams(location.search).has('panel'), API = DENTRO ? location.pathname : '/api/uso', EJEMPLO = DENTRO ? '?panel&ejemplo' : '?ejemplo';
  let sobre = null;
  const lee = () => { try { return localStorage.getItem(LLAVE) || ''; } catch (_) { return ''; } };
  const pon = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) {} };

  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => new Intl.NumberFormat('es-ES', { useGrouping: 'always' }).format(Math.round(n));
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  const seg = (s) => (s >= 60 ? Math.floor(s / 60) + ' min' + (Math.round(s % 60) ? ' ' + Math.round(s % 60) + ' s' : '') : (s && s < 10 ? s.toFixed(1).replace('.', ',').replace(',0', '') : Math.round(s)) + ' s');
  const dec = (x) => (Math.round(x * 1000) / 10).toFixed(1).replace('.', ',').replace(',0', '');
  const haceDias = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: E.S.zona || 'Europe/Madrid' }).format(new Date(Date.now() - n * 86400000));
  const horaAqui = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: E.S.zona || 'Europe/Madrid', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
  const P = () => Object.assign({ uno: 'Contacto', varios: 'Contactos', verbo: 'escriben o reservan' }, E.S.palabras);
  const I = {
    salir: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>', movil: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
    ordenador: '<rect x="2.5" y="4" width="19" height="12.5" rx="1.5"/><path d="M8.5 20.5h7M12 16.5v4"/>', fuera: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
    cuenta: '<path d="M5 20V11M12 20V4M19 20v-6"/>', clic: '<path d="m10 10 9.5 4-4 1.6-1.6 4z"/><path d="M8 3v2.5M3 8h2.5M4.4 4.4l1.8 1.8M11.6 4.4 9.8 6.2M4.4 11.6l1.8-1.8"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>', tiempo: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>',
    raton: '<path d="m5 3.5 13.5 8-6 1.4-3 5.6z"/>', va: '<path d="M7 4.500v15l12.500-7.500z"/>', pausa: '<path d="M8 5v14M16 5v14"/>', otra: '<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300L19.500 9"/><path d="M19.500 4v5h-5"/>', mano: '<path d="M12 3v18M3 12h18M12 3 9.500 5.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500"/>',
    llave: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3"/>',
    dedo: '<path d="M8 13.500V4.700a1.700 1.700 0 0 1 3.400 0V10a1.700 1.700 0 0 1 3.400 0v.800a1.700 1.700 0 0 1 3.400.300V15a6 6 0 0 1-6 6h-.700c-2.300 0-3.700-.800-4.900-2.200l-3-3.600a1.600 1.600 0 0 1 2.400-2.100z"/>',
  };
  const ico = (n) => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>';
  const boton = (dato, valor, texto, puesto, icono) => '<button type="button" class="pastilla" data-' + dato + '="' + esc(valor) + '" aria-pressed="' + puesto + '">' + (icono ? ico(icono) : '') + esc(texto) + '</button>';

  // ——— entrada con la llave ———
  function entrada(aviso) {
    app.innerHTML = '<form class="entrada" autocomplete="off">' + ico('llave') + '<h1>Uso de la web</h1><p>Pega aquí la llave. Se guarda en este navegador y no hay que volver a ponerla.</p>' +
      '<label for="ll">Llave</label><input id="ll" type="password" required spellcheck="false" autocapitalize="off">' + (aviso ? '<p class="mal" role="alert">' + esc(aviso) + '</p>' : '') +
      '<button class="principal">Entrar al panel</button><a href="' + EJEMPLO + '">Ver un ejemplo con cifras inventadas</a></form>';
    app.querySelector('form').onsubmit = (ev) => { ev.preventDefault(); E.llave = document.getElementById('ll').value.trim(); trae(); };
  }
  function salir() { if (sobre) sobre.cierra(); pon(LLAVE, null); E.llave = ''; E.datos = null; E.guarda = {}; entrada(); }
  function error(texto) {
    app.innerHTML = '<div class="entrada"><h1>No se pudo cargar</h1><p>' + esc(texto) + '</p><button type="button" class="principal">Volver a intentarlo</button></div>';
    app.querySelector('button').onclick = arranca;
  }
  async function arranca() {
    app.innerHTML = '<p class="cargando">Cargando…</p>';
    try {
      const r = await fetch(API + '?mapa', { cache: 'no-store' });
      if (!r.ok) throw new Error();
      E.S = await r.json(); U.rutas(E.S.rutas); window.USO_RUTAS = E.S.rutas || [];
    } catch (_) { return error('No llego a la web. Revisa la conexión.'); }
    if (E.S.color) document.documentElement.style.setProperty('--acento', E.S.color);
    document.title = 'Uso de la web · ' + E.S.web;
    E.camino = E.S.partes.pagina;
    E.llave = lee();
    // el mapa de calor (mapa.js): las mismas fechas, el mismo aparato y los mismos datos
    if (!sobre) sobre = window.USO_SOBRE({
      S: E.S, U, esc, num, pct, seg, ico, boton, app,
      estado: () => ({ datos: E.datos, quien: E.quien, rango: E.rango, fechas: fechas(), hoy: haceDias(0), ahora: new Intl.DateTimeFormat('en-GB', { timeZone: E.S.zona || 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()), demo: E.demo, ratones: E.demo || !!E.recorrido }),
      ratones: async ([d, h], mv) => { const r = await fetch(API + '?ratones' + (mv ? '&movil' : '') + '&desde=' + d + '&hasta=' + h, { headers: { 'x-llave': E.llave }, cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); return (await r.json()).visitas; },
      rango: (r) => { E.rango = r; pinta(); trae(); }, quien: (q) => { E.quien = q; pinta(); },
    });
    if (!E.demo && !E.llave) return entrada();
    trae();
  }

  // ——— datos ———
  // «7 días» y «28 días» son días enteros, hasta ayer: así se comparan con los de antes, que también lo son. Hoy va aparte
  const fechas = () => (Array.isArray(E.rango) ? E.rango : E.rango === 1 ? [haceDias(0), haceDias(0)] : [haceDias(E.rango), haceDias(1)]);
  async function pide(d, h) {
    const k = d + h;
    if (E.guarda[k]) return E.guarda[k];
    if (E.demo) return (E.guarda[k] = window.USO_DEMO(d, h, E.S));
    const r = await fetch(API + '?desde=' + d + '&hasta=' + h, { headers: { 'x-llave': E.llave }, cache: 'no-store' });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.error || String(r.status)), { estado: r.status }); }
    const j = await r.json(); E.recorrido = j.recorrido;
    if (h < haceDias(0)) E.guarda[k] = j.datos;   // lo de hoy cambia: se pide cada vez
    return j.datos;
  }
  async function trae() {
    const [d, h] = fechas(), a = U.antesDe(d, h);
    app.classList.add('trae'); sobre.espera();
    try {
      const [datos, antes] = await Promise.all([pide(d, h), pide(a[0], a[1])]);
      if (fechas().join() !== d + ',' + h) return;
      if (!E.demo) { pon(LLAVE, E.llave); pon('uso-no', '1'); }   // este navegador es de casa: sus visitas no cuentan
      if (E.rango === 7 && !E.vuelto && !datos.filas.length && datos.primero === haceDias(0)) { E.vuelto = true; E.rango = 1; return trae(); }   // el primer día aún no hay ninguno entero
      E.datos = datos; E.antes = antes; E.bueno = E.rango; pinta(); sobre.datos();
    } catch (e) {
      app.classList.remove('trae');
      if (e.estado === 401) { sobre.cierra(); pon(LLAVE, null); return entrada('Esa llave no es. Cópiala entera y vuelve a probar.'); }
      if (sobre.abierto()) { E.rango = E.bueno; pinta(); return sobre.falla(); }   // con el mapa abierto se queda en las fechas que sí tiene
      error(e.message === 'sin-llave' ? 'Falta subir la llave (LLAVE_INFORME) a Vercel y volver a publicar.' : e.message === 'sin-almacen' ? 'Falta el almacén de las cifras en Vercel.' : 'El almacén no contesta. Prueba dentro de un rato.');
    }
  }

  // ——— piezas ———
  const titulo = (t, lado) => '<div class="fila-h"><h2>' + t + '</h2>' + (lado || '') + '</div>';
  const via = (parte) => '<div class="via"><i style="width:' + Math.max(parte > 0 ? 1 : 0, Math.min(100, parte * 100)) + '%"></i></div>';
  const barrita = (t, dato, parte, mas) => '<div class="barrita"><div class="q"><span>' + esc(t) + (mas ? '<small>' + esc(mas) + '</small>' : '') + '</span><b>' + dato + '</b></div>' + via(parte) + '</div>';
  function cambio(c) {
    if (!c) return '';
    const s = c.mas > 0 ? '▲ ' + num(c.mas) : c.mas < 0 ? '▼ ' + num(-c.mas) : 'Igual';
    return '<span class="cambio' + (c.claro ? ' claro' : '') + '">' + s + (c.claro || !c.mas ? '' : ' <small>puede ser casualidad</small>') + '</span>';
  }
  function comoVa(A) {
    const frente = !A.cambio ? '' : E.rango === 1 ? 'Frente a ayer a las ' + horaAqui() : Array.isArray(E.rango) ? 'Frente a los días de antes' : 'Frente a los ' + E.rango + ' días de antes';
    return '<section>' + titulo('Cómo va', frente ? '<span class="nota">' + frente + '</span>' : '') + '<div class="va">' +
      '<div><span>' + (A.visitas === 1 ? 'Visita' : 'Visitas') + '</span><b>' + num(A.visitas) + '</b>' + cambio(A.cambio && A.cambio.visitas) + '</div>' +
      '<div><span>' + esc(A.final === 1 ? P().uno : P().varios) + '</span><b>' + num(A.final) + '</b>' + cambio(A.cambio && A.cambio.final) + '</div>' +
      '<div><span>De cada 100 ' + esc(P().verbo) + '</span>' + (A.pocas ? '<b>–</b><span class="cambio"><small>' + num(A.final) + ' de ' + num(A.visitas) + ': aún son pocas</small></span>' : '<b>' + dec(A.final / A.visitas) + '</b><span class="cambio"><small>con estas visitas, entre ' + dec(A.margen[0]) + ' y ' + dec(A.margen[1]) + '</small></span>') + '</div></div></section>';
  }
  function camino(A) {
    const L = A.camino.pasos, v = L[0].n, u = L.length - 1, ancho = window.innerWidth > 760, g = (n) => (v ? Math.max(n ? 1.2 : 0, Math.min(100, n / v * 100)) : 0);
    const h = L.map((p, i) => {
      const a = g(p.n) / 2, b = i < u ? g(L[i + 1].n) / 2 : a, m = 58;
      const poli = [[0, 50 - a], [m, 50 - a], [100, 50 - b], [100, 50 + b], [m, 50 + a], [0, 50 + a]].map(([x, y]) => (ancho ? x + '% ' + y + '%' : y + '% ' + x + '%')).join(',');
      return '<div class="tramo"><div class="dib" style="clip-path:polygon(' + poli + ')"></div><div class="txt"><b>' + num(p.n) + '</b><span>' + esc(p.nombre) + '</span>' +
        (p.van ? '<br><span class="van' + (i === A.camino.peor ? ' mas' : '') + '">Se van ' + num(p.van) + (p.n >= U.POCAS ? ' · ' + pct(p.van, p.n) + ' %' : '') + '</span>' : '') + '</div></div>';
    }).join('');
    return '<section>' + titulo('Dónde se van', A.camino.peor != null ? '<span class="nota">En negro, donde más gente se pierde</span>' : '') + '<div class="camino" style="--pasos:' + u + '">' + h + '</div></section>';
  }
  // la página principal, parte a parte, en su orden
  function partes(A) {
    const { base, partes: L } = A.partes, cien = base >= U.POCAS, max = Math.max(1, ...L.map((x) => x.media));
    if (!L.length) return '';
    const h = L.map((x, i) => '<li><span class="orden">' + (i + 1) + '</span><span class="nom">' + esc(x.nombre) + '</span>' +
      '<span class="llegan"><b>' + (cien ? pct(x.llegan, base) + ' %' : num(x.llegan)) + '</b> ' + (cien ? 'llega' : 'llegan') + via(base ? x.llegan / base : 0) + '</span>' +
      '<span class="rato"><b>' + seg(x.media) + '</b> de media<span class="via fina"><i style="width:' + x.media / max * 100 + '%"></i></span></span>' +
      '<span class="mas">Se paran ' + (cien ? pct(x.paran, base) + ' %' : num(x.paran)) + ' · ' + num(x.clics) + (x.clics === 1 ? ' clic' : ' clics') + '</span></li>').join('');
    return '<section>' + titulo(esc(E.S.partes.titulo || 'La portada, parte a parte'), '<span class="nota">' + num(base) + (base === 1 ? ' vez vista' : ' veces vista') + '</span>') + '<ol class="partes">' + h + '</ol></section>';
  }
  function botones(A) {
    if (!A.botones.length) return '';
    const max = Math.max(1, ...A.botones.map((b) => b.visitas));
    return '<section>' + titulo('Qué pulsan') + '<div class="botones">' + A.botones.map((b) => {
      const M = Math.max(1, ...b.desde.map((x) => x.n)), resto = b.desde.slice(4).reduce((a, x) => a + x.n, 0), L = b.desde.slice(0, 4).concat(resto ? [{ nombre: 'Los demás sitios', n: resto }] : []);
      return '<div class="boton"><div class="q"><span>' + esc(b.nombre) + '</span><b>' + num(b.visitas) + '</b><small>' + (b.visitas === 1 ? 'visita' : 'visitas') + ' · ' + num(b.clics) + (b.clics === 1 ? ' vez' : ' veces') + '</small></div>' + via(b.visitas / max) +
        (L.length ? '<ul>' + L.map((x) => '<li><span>' + esc(x.nombre) + '</span><i><u style="width:' + Math.min(100, x.n / M * 100) + '%"></u></i><b>' + num(x.n) + '</b></li>').join('') + '</ul>' : '') + '</div>';
    }).join('') + '</div></section>';
  }
  // alrededor de una página: de dónde llegan y a dónde van. El grosor es cuánta gente
  function cintas(L, total, izq) {
    const alto = 200, filas = L.map((x) => ({ x, g: Math.max(2, x.n / total * alto) })), H = Math.max(alto, filas.reduce((a, f) => a + Math.max(44, f.g + 8), 0));
    let y = (H - filas.reduce((a, f) => a + Math.max(44, f.g + 8), 0)) / 2, c = (H - filas.reduce((a, f) => a + f.g, 0)) / 2, svg = '', txt = '';
    for (const { x, g } of filas) {
      const h = Math.max(44, g + 8), a = y + (h - g) / 2, X = izq ? [0, 100] : [100, 0], m = 50;
      svg += '<path class="' + (x.borde ? 'borde' : '') + '" d="M' + X[0] + ' ' + a + 'C' + m + ' ' + a + ' ' + m + ' ' + c + ' ' + X[1] + ' ' + c + 'V' + (c + g) + 'C' + m + ' ' + (c + g) + ' ' + m + ' ' + (a + g) + ' ' + X[0] + ' ' + (a + g) + 'Z"/>';
      txt += '<div style="top:' + y + 'px;height:' + h + 'px"><b>' + num(x.n) + (total >= U.POCAS ? ' <small>' + pct(x.n, total) + ' %</small>' : '') + '</b><span>' + esc(x.nombre) + '</span></div>';
      y += h; c += g;
    }
    const s = '<svg viewBox="0 0 100 ' + H + '" preserveAspectRatio="none" style="height:' + H + 'px" aria-hidden="true">' + svg + '</svg>', t = '<div class="nombres" style="height:' + H + 'px">' + txt + '</div>';
    return '<div class="lado ' + (izq ? 'izq' : 'der') + '">' + (izq ? t + s : s + t) + '</div>';
  }
  function caminos(A) {
    if (!A.caminos.length) return '';
    const p = A.caminos.find((x) => x.id === E.camino) || A.caminos[0];
    const corta = (L, fijo) => { const r = L.slice(4).reduce((a, x) => a + x.n, 0); return (fijo.n ? [fijo] : []).concat(L.slice(0, 4), r ? [{ nombre: 'Las demás', n: r }] : []); };
    const izq = corta(p.desde, { nombre: 'Entran por aquí', n: p.entran, borde: 1 }), der = corta(p.van, { nombre: 'Se van', n: p.seVan, borde: 1 });
    return '<section>' + titulo('Qué camino hacen') + '<div class="grupo" role="group" aria-label="Página">' + A.caminos.map((x) => boton('camino', x.id, 'Ver ' + x.nombre, x === p)).join('') + '</div>' +
      '<div class="alrededor"><div class="rot">De dónde llegan</div><div class="rot">A dónde van después</div>' + cintas(izq, Math.max(1, izq.reduce((a, x) => a + x.n, 0)), true) + '<div class="nudo"><b>' + num(p.vistas) + '</b><span>' + (p.vistas === 1 ? 'vez' : 'veces') + ' en <br>' + esc(p.nombre) + '</span></div>' + cintas(der, Math.max(1, der.reduce((a, x) => a + x.n, 0)), false) + '</div></section>';
  }
  function horas(A) {
    const H = A.horas, max = Math.max(1, ...H.horas), fuerte = (h) => H.pico && (h - H.pico.de + 24) % 24 < 3;
    const barra = (n, m, t, k, clase) => '<div class="col' + (clase ? ' ' + clase : '') + '" title="' + t + '" role="img" aria-label="' + t + '"><i style="height:' + (n ? Math.max(1.5, n / m * 100) : 0) + '%"></i><span>' + k + '</span></div>';
    const dia = '<div class="columnas">' + H.horas.map((n, h) => barra(n, max, 'De ' + h + ' a ' + (h + 1) + ' h: ' + num(n) + (n === 1 ? ' visita' : ' visitas'), h % 6 ? '' : h + ' h', fuerte(h) ? 'fuerte' : '')).join('') + '</div>';
    let sem = '';
    if (H.semana) {
      const m = Math.max(...H.semana.flat()) || 1;
      sem = '<div class="rejilla"><span></span>' + H.dias.map((d) => '<span class="cd">' + d.slice(0, 3) + '</span>').join('') + Array.from({ length: 8 }, (_, f) => '<span>' + f * 3 + ' a ' + (f * 3 + 3) + ' h</span>' + H.semana.map((x, i) => { const t = H.dias[i] + ', de ' + f * 3 + ' a ' + (f * 3 + 3) + ' h: ' + dec(x[f] / 100) + ' visitas de media'; return '<i style="--v:' + (x[f] / m).toFixed(3) + '" title="' + t + '" role="img" aria-label="' + t + '"></i>'; }).join('')).join('') + '</div>';
    } else if (H.porDia) {
      const m = Math.max(1, ...H.porDia);
      sem = '<div class="columnas dias">' + H.porDia.map((n, i) => barra(n, m, H.dias[i] + ': ' + dec(n / 100) + ' visitas de media', H.dias[i].slice(0, 3))).join('') + '</div>';
    }
    return '<section>' + titulo('A qué hora entran', H.pico ? '<span class="nota">Más gente de ' + H.pico.de + ' a ' + (H.pico.a || 24) + ' h: ' + num(H.pico.n) + ' de ' + num(H.total) + '</span>' : '') + dia + sem + '</section>';
  }
  function origenes(A) {
    const L = A.origenes.filter((o) => o.n || o.final).slice(0, 8), max = Math.max(1, ...L.map((o) => o.n));
    return !L.length ? '' : '<section>' + titulo('De dónde llegan') + '<div class="dos">' + L.map((o) => barrita(o.nombre, num(o.n), o.n / max, o.final ? num(o.final) + ' ' + (o.final === 1 ? P().uno : P().varios).toLowerCase() : '')).join('') + '</div></section>';
  }
  function aparatos(A) {
    const { movil: m, ordenador: o } = A.aparatos, t = Math.max(1, m.visitas + o.visitas);
    if (E.quien !== 'todo') return '';
    const uno = (n, i, x) => '<div class="ap" style="flex-grow:' + Math.max(.001, x.visitas / t) + '"><i></i><div>' + ico(i) + '<b>' + num(x.visitas) + '</b> <span>' + n + '</span><small>' + num(x.final) + ' ' + esc((x.final === 1 ? P().uno : P().varios).toLowerCase()) + '</small></div></div>';
    return '<section>' + titulo('Móvil y ordenador') + '<div class="aparatos">' + uno('móvil', 'movil', m) + uno('ordenador', 'ordenador', o) + '</div></section>';
  }
  function otras(A) {
    const max = Math.max(1, ...A.tiempos.map((t) => t.media));
    return !A.tiempos.length ? '' : '<section>' + titulo('Cuánto se quedan en las demás') + '<div class="dos">' + A.tiempos.map((t) => barrita(t.nombre, seg(t.media), t.media / max)).join('') + '</div></section>';
  }
  function muertos(A) {
    const L = A.muertos.slice(0, 6), max = Math.max(1, ...L.map((x) => x.n));
    return !L.length ? '' : '<section>' + titulo('Toques que no hacen nada') + '<div class="dos">' + L.map((x) => barrita(x.donde, num(x.n), x.n / max, x.que)).join('') + '</div></section>';
  }
  function deFiar(A) {
    const uno = (i, t) => '<li>' + ico(i) + '<span>' + t + '</span></li>';
    return '<section>' + titulo('De fiar o no') + '<ul class="fiar">' + uno('fuera', 'No cuentan los robots ni quien ha entrado en este panel desde ese navegador.' + (A.sinGesto ? ' Tampoco ' + num(A.sinGesto) + (A.sinGesto === 1 ? ' página abierta' : ' páginas abiertas') + ' sin tocar nada.' : '')) +
      uno('cuenta', 'Se cuentan visitas, no personas. Con menos de ' + U.POCAS + ' no hay porcentajes.') + uno('clic', 'Pulsar el botón de escribir no es haber escrito: los mensajes de verdad están en tu teléfono o tu correo.') + '</ul></section>';
  }

  // ——— la página ———
  function pinta() {
    app.classList.remove('trae');
    const hoy = E.rango === 1, propio = Array.isArray(E.rango), [d, h] = fechas();
    const A = U.analiza({ datos: E.datos, antes: E.antes, sitio: E.S, movil: E.quien === 'todo' ? null : E.quien === 'movil', desde: d, hasta: h, hora: hoy ? horaAqui() : null, abierto: !hoy && h >= haceDias(0) });
    const aviso = E.demo ? '<p class="franja"><b>Ejemplo.</b> Todas las cifras son inventadas.</p>' : '';
    app.innerHTML = '<header class="cab"><div><h1>Uso de la web</h1><span>' + esc(E.S.web) + '</span></div>' + (E.demo ? '' : '<button type="button" class="salir" data-salir>' + ico('salir') + 'Salir del panel</button>') + '</header>' + aviso +
      '<div class="filtros"><div class="grupo" role="group" aria-label="Fechas">' + [[1, 'Ver hoy'], [7, 'Ver 7 días'], [28, 'Ver 28 días']].map(([n, t]) => boton('rango', n, t, E.rango === n)).join('') + boton('rango', 'x', 'Elegir fechas', propio) +
      (propio ? '<span class="fechas"><input type="date" id="d" aria-label="Desde" value="' + d + '" max="' + haceDias(0) + '"><input type="date" id="h" aria-label="Hasta" value="' + h + '" max="' + haceDias(0) + '"></span>' : '') + '</div>' +
      '<div class="grupo" role="group" aria-label="Aparato">' + boton('quien', 'todo', 'Ver todo', E.quien === 'todo') + boton('quien', 'movil', 'Ver móvil', E.quien === 'movil', 'movil') + boton('quien', 'ordenador', 'Ver ordenador', E.quien === 'ordenador', 'ordenador') + '</div><div class="dos-ver"><button type="button" class="pastilla ver-web" data-sobre>' + ico('clic') + 'Ver sobre la web</button>' + (E.demo || E.recorrido ? '<button type="button" class="pastilla ver-web" data-ratones>' + (E.quien === 'movil' ? ico('dedo') + 'Ver los dedos' : ico('raton') + 'Ver los ratones') + '</button>' : '') + '</div></div>' +
      (A.visitas || A.caminos.length ? comoVa(A) + camino(A) + partes(A) + botones(A) + caminos(A) + horas(A) + origenes(A) + aparatos(A) + otras(A) + muertos(A) + deFiar(A) : '<section><p class="vacio">Ninguna visita en estas fechas.</p></section>');
    const al = (sel, f) => app.querySelectorAll(sel).forEach((b) => { b.onclick = () => f(b); });
    al('[data-rango]', (b) => { E.rango = b.dataset.rango === 'x' ? fechas() : Number(b.dataset.rango); pinta(); trae(); });
    al('[data-quien]', (b) => { E.quien = b.dataset.quien; pinta(); });
    al('[data-camino]', (b) => { E.camino = b.dataset.camino; pinta(); });
    al('[data-salir]', salir);
    al('[data-sobre]', () => sobre.abre()); al('[data-ratones]', () => sobre.ratones());
    for (const id of ['d', 'h']) { const i = document.getElementById(id); if (i) i.onchange = () => { const a = document.getElementById('d').value, b = document.getElementById('h').value; if (a && b) { E.rango = a <= b ? [a, b] : [b, a]; trae(); } }; }
  }
  let anchoAntes = innerWidth > 760;
  addEventListener('resize', () => { const a = innerWidth > 760; if (a !== anchoAntes) { anchoAntes = a; if (E.datos) pinta(); } });
  arranca();
})();
