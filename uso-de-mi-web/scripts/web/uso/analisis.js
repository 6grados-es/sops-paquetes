// EL ANÁLISIS: del dato crudo (api/uso.mjs) y el mapa de la web (api/_uso-mapa.mjs) a respuestas. Vale para cualquier web.
// Solo cuentas: ni pinta, ni pide datos, ni nombra nada de ninguna web. Funciona igual en el navegador y en node.
//   USO.analiza({ datos, antes, sitio, movil, desde, hasta, hora, abierto })   movil: true, false o null (todo); hora: si es hoy, la de
//   ahora (solo se comparan las horas ya acabadas); abierto: el periodo llega a hoy y no está entero, así que no se compara
(function (r) {
  'use strict';
  const POCAS = 30;   // con menos visitas que estas no se da porcentaje ni se dice «la hora fuerte»
  const N = (x) => Number(x) || 0;
  const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const COSA = { img: 'una foto', picture: 'una foto', figure: 'una foto', video: 'un vídeo', canvas: 'un dibujo', svg: 'un dibujo', path: 'un dibujo', p: 'un texto', span: 'un texto', b: 'un texto', strong: 'un texto', em: 'un texto', small: 'un texto', li: 'un texto', h1: 'un título', h2: 'un título', h3: 'un título', h4: 'un título' };

  // filas del crudo que casan: que, clave y página (texto exacto o función)
  function suma(datos, movil, q, k, p) {
    const va = (f, v) => f == null || (typeof f === 'function' ? f(v) : f === v), t = { n: 0, v: 0, s: 0 };
    for (const f of datos.filas) if (f.q === q && (movil == null || f.m === movil) && va(k, f.k) && va(p, f.p)) { t.n += N(f.n); t.v += N(f.v); t.s += N(f.t) / 10; }
    return t;
  }
  // «carpeta/*» son todas las de esa carpeta; si la web ya las cuenta juntas con ese nombre (rutas), es solo ella
  let RUTAS = [];
  const rutas = (l) => { RUTAS = l || []; };
  const casa = (patron, p) => p === patron || (patron.slice(-1) === '*' && RUTAS.indexOf(patron) < 0 && p.indexOf(patron.slice(0, -1)) === 0);
  const grupoDe = (sitio, p) => { const g = sitio.paginas.find((x) => casa(x[0], p)); return g ? g[0] : 'otras'; };
  const nombreDe = (sitio, g) => (g === 'otras' ? 'Otras páginas' : (sitio.paginas.find((x) => x[0] === g) || [0, g])[1]);
  const masDias = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const cuantosDias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;
  // el mismo número de días, justo antes
  const antesDe = (desde, hasta) => { const n = cuantosDias(desde, hasta); return [masDias(desde, -n), masDias(desde, -1)]; };

  // una página (o «carpeta/*», todas las suyas) en un aparato, para verla encima de la web: qué se pulsa y cuánto se paran
  function unaPagina(datos, movil, patron) {
    const p = (x) => casa(patron, x), R = { vista: suma(datos, movil, 'vista', null, p), clics: {}, bloques: {}, total: 0 };
    for (const f of datos.filas) if ((f.q === 'clic' || f.q === 'bloque') && f.m === movil && p(f.p)) {
      const L = f.q === 'clic' ? R.clics : R.bloques, t = L[f.k] || (L[f.k] = { n: 0, v: 0, s: 0 });
      t.n += N(f.n); t.v += N(f.v); t.s += N(f.t) / 10; if (f.q === 'clic') R.total += N(f.n);
    }
    return R;
  }

  // entre qué dos valores está la proporción de verdad, con 95 % de confianza (Wilson)
  function margen(a, n) {
    if (!n) return [0, 1];
    const z = 1.96, p = a / n, d = 1 + z * z / n, c = p + z * z / (2 * n), e = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
    return [Math.max(0, (c - e) / d), Math.min(1, (c + e) / d)];
  }
  // ¿ha cambiado de verdad o es lo que baila solo de una semana a otra? (dos cuentas de Poisson, 95 %)
  const cambia = (a, b) => ({ mas: a - b, claro: Math.abs(a - b) > 1.96 * Math.sqrt(a + b) && a + b >= 10 });

  function paso(datos, movil, [nombre, q, k]) { const t = suma(datos, movil, q, k); return { nombre, n: q === 'hecho' ? t.v : t.n }; }

  function camino(datos, movil, sitio) {
    const P = sitio.pasos.map((x) => paso(datos, movil, x));
    P.forEach((p, i) => { p.van = i < P.length - 1 ? Math.max(0, p.n - P[i + 1].n) : 0; });
    let peor = null;
    if (P[0].n >= POCAS) P.forEach((p, i) => { if (p.van > 0 && (peor === null || p.van > P[peor].van)) peor = i; });
    return { pasos: P, peor };
  }
  function partes(datos, movil, sitio) {
    const pg = sitio.partes.pagina, base = suma(datos, movil, 'vista', null, pg).n;
    const L = sitio.partes.bloques.map(([id, nombre]) => {
      const t = suma(datos, movil, 'bloque', id, pg), c = suma(datos, movil, 'clic', (k) => k.indexOf(id + '|') === 0 && k[id.length + 1] !== '!', pg);
      return { id, nombre, llegan: t.n, paran: t.v, media: t.n ? t.s / t.n : 0, clics: c.n };
    });
    return { base, partes: L };
  }
  function tiempos(datos, movil, sitio) {
    return sitio.tiempos.map((g) => { const t = suma(datos, movil, 'vista', null, (p) => casa(g, p)); return { nombre: nombreDe(sitio, g), n: t.n, media: t.n ? t.s / t.n : 0 }; });
  }
  // de un bloque del crudo a su nombre: las partes de la página que se mira, lo común a todas, o la página donde está
  function lugar(sitio, pagina, bloque) {
    if (sitio.comunes[bloque]) return sitio.comunes[bloque];
    const b = pagina === sitio.partes.pagina && sitio.partes.bloques.find((x) => x[0] === bloque);
    return b ? b[1] : nombreDe(sitio, grupoDe(sitio, pagina));
  }
  const junta = (L) => { const M = new Map(); for (const x of L) { const y = M.get(x.nombre); if (y) { y.n += x.n; y.v += x.v; } else M.set(x.nombre, x); } return [...M.values()].sort((a, b) => b.n - a.n); };
  function botones(datos, movil, sitio) {
    return sitio.botones.map(([nombre, a]) => {
      const t = suma(datos, movil, 'destino', a);
      const desde = junta(datos.filas.filter((f) => f.q === 'clic' && (movil == null || f.m === movil) && f.k.split('|')[1] === a).map((f) => ({ nombre: lugar(sitio, f.p, f.k.split('|')[0]), n: N(f.n), v: N(f.v) })));
      return { nombre, visitas: t.v, clics: t.n, desde };
    });
  }
  function muertos(datos, movil, sitio) {
    return junta(datos.filas.filter((f) => f.q === 'clic' && (movil == null || f.m === movil) && f.k.split('|')[1][0] === '!').map((f) => {
      const [b, a] = f.k.split('|'), c = a.slice(1);
      return { nombre: lugar(sitio, f.p, b) + '|' + (COSA[c] || 'el fondo'), n: N(f.n), v: N(f.v) };
    })).map((x) => { const [donde, que] = x.nombre.split('|'); return { donde, que, n: x.n }; });
  }
  // a qué hora entran: 24 horas, 7 días y, con cuatro semanas, 7 días × 8 franjas de 3 horas. 7 × 24 serían 168 casillas: con pocos
  // cientos de visitas saldría un dibujo al azar. Los días van en media, para que cinco lunes no ganen a cuatro martes
  function horas(datos, movil, desde, hasta) {
    const H = Array(24).fill(0), S = DIAS.map(() => Array(8).fill(0)), veces = Array(7).fill(0), ini = datos.primero && datos.primero > desde ? datos.primero : desde;
    const dia = (d) => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7;
    for (let d = ini; d <= hasta; d = masDias(d, 1)) veces[dia(d)]++;
    let total = 0;
    for (const f of datos.filas) if (f.q === 'hora' && (movil == null || f.m === movil)) { const h = N(f.k), n = N(f.n); H[h] += n; total += n; if (f.d) S[dia(f.d)][Math.floor(h / 3)] += n; }
    const porDia = veces.every(Boolean) ? S.map((x, i) => x.reduce((a, b) => a + b, 0) / veces[i]) : null;
    const semana = Math.min(...veces) >= 4 && total >= 280 ? S.map((x, i) => x.map((n) => n / veces[i])) : null;   // 280: cinco por casilla
    // la franja fuerte: las tres horas seguidas con más visitas
    let pico = null;
    if (total >= POCAS) { let mejor = -1; for (let h = 0; h < 24; h++) { const n = H[h] + H[(h + 1) % 24] + H[(h + 2) % 24]; if (n > mejor) { mejor = n; pico = { de: h, a: (h + 3) % 24, n }; } } }
    return { total, horas: H, porDia, semana, dias: DIAS, pico };
  }
  // alrededor de una página: de dónde llegan y a dónde van después. Son parejas de páginas sumadas: no hay recorrido de nadie
  function caminos(datos, movil, sitio) {
    const G = {}, de = (g) => G[g] || (G[g] = { id: g, nombre: nombreDe(sitio, g), vistas: 0, entran: 0, desde: {}, van: {} });
    for (const f of datos.filas) {
      if (movil != null && f.m !== movil) continue;
      if (f.q === 'vista') de(grupoDe(sitio, f.p)).vistas += N(f.n);
      else if (f.q === 'visita') de(grupoDe(sitio, f.p)).entran += N(f.n);
      else if (f.q === 'camino') { const a = grupoDe(sitio, f.p), b = grupoDe(sitio, f.k); de(a).van[b] = (de(a).van[b] || 0) + N(f.n); de(b).desde[a] = (de(b).desde[a] || 0) + N(f.n); }
    }
    const orden = sitio.paginas.map((x) => x[0]).concat('otras');
    return orden.filter((g) => G[g] && G[g].vistas).map((g) => {
      const x = G[g], mismo = (sitio.paginas.find((p) => p[0] === g) || [])[2] || (g === 'otras' ? 'Otra de esas' : 'La misma, otra vez');
      const lista = (o) => Object.keys(o).map((k) => ({ id: k, nombre: k === g ? mismo : nombreDe(sitio, k), n: o[k] })).sort((a, b) => b.n - a.n);
      const van = lista(x.van), salen = van.reduce((a, b) => a + b.n, 0);
      return { id: g, nombre: x.nombre, vistas: x.vistas, entran: x.entran, desde: lista(x.desde), van, seVan: Math.max(0, x.vistas - salen) };
    });
  }
  function origenes(datos, movil, sitio) {
    const O = {};
    for (const f of datos.filas) if (f.q === 'origen' && (movil == null || f.m === movil)) { const o = O[f.k] || (O[f.k] = { nombre: sitio.origenes[f.k] || f.k, n: 0, final: 0 }); o.n += N(f.n); o.final += N(f.v); }
    return Object.values(O).sort((a, b) => b.n - a.n);
  }
  function puntos(datos, pagina, bloque, tipo, movil) {
    const M = new Array(1600).fill(0); let total = 0;
    for (const f of datos.puntos) if (f.p === pagina && f.b === bloque && f.t === tipo && f.m === movil) { M[f.y * 40 + f.x] += N(f.n); total += N(f.n); }
    return { M, total };
  }

  function analiza({ datos, antes, sitio, movil, desde, hasta, hora, abierto }) {
    movil = movil == null ? null : movil;
    const P = camino(datos, movil, sitio), fin = P.pasos[P.pasos.length - 1], ini = P.pasos[0].n;
    // sin días enteros de antes medidos no se compara: saldría una subida que no es
    const [a0] = antesDe(desde, hasta), sirve = !!(!abierto && antes && antes.primero && antes.primero <= a0);
    const Q = sirve ? camino(antes, movil, sitio).pasos : null;
    const lado = (m) => { const x = camino(datos, m, sitio).pasos; return { visitas: x[0].n, final: x[x.length - 1].n }; };
    return {
      visitas: ini, final: fin.n, margen: margen(fin.n, ini), pocas: ini < POCAS,
      cambio: !Q ? null : hora != null ? { visitas: cambia(suma(datos, movil, 'hora', (k) => +k < hora).n, suma(antes, movil, 'hora', (k) => +k < hora).n), final: null } : { visitas: cambia(ini, Q[0].n), final: cambia(fin.n, Q[Q.length - 1].n) },
      camino: P, partes: partes(datos, movil, sitio), tiempos: tiempos(datos, movil, sitio), botones: botones(datos, movil, sitio), muertos: muertos(datos, movil, sitio),
      horas: horas(datos, movil, desde, hasta), caminos: caminos(datos, movil, sitio), origenes: origenes(datos, movil, sitio), aparatos: { movil: lado(true), ordenador: lado(false) },
      raton: suma(datos, movil, 'raton').n, sinGesto: suma(datos, movil, 'sin-gesto').n,
    };
  }
  const U = { POCAS, analiza, suma, puntos, antesDe, margen, cambia, cuantosDias, unaPagina, casa, rutas };
  if (typeof module === 'object' && module.exports) module.exports = U; else r.USO = U;
})(this);
