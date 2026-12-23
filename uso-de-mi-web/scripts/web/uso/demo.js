// Cifras inventadas para ver el panel sin datos (/uso?ejemplo). Simula visitas enteras con las páginas, partes y botones del
// mapa y las suma como las sumaría api/uso.mjs, así todo cuadra entre sí. El panel lo avisa arriba y nunca las mezcla con las reales.
(function (r) {
  'use strict';
  const HORA = [2, 1, 0, 0, 0, 0, 1, 2, 4, 6, 7, 7, 6, 6, 5, 4, 5, 7, 9, 10, 11, 10, 8, 4], SEMANA = [1.3, 1.05, .95, 1.05, 1.2, .7, .45];
  r.USO_DEMO = function (desde, hasta, M) {
    const F = {}, C = []; let s = 1;
    const azar = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }, si = (p) => azar() < p;
    const elige = (L) => { let t = azar() * L.reduce((a, x) => a + x[1], 0); for (const x of L) if ((t -= x[1]) < 0) return x[0]; return L[0][0]; };
    const mete = (d, m, p, q, k, n, v, t) => { const id = [d, m, p, q, k].join('~'), f = F[id] || (F[id] = { d: d || null, m, p, q, k, n: 0, v: 0, t: 0 }); f.n += n; f.v += v || 0; f.t += Math.round((t || 0) * 10); };
    const casa = M.partes.pagina, bloques = M.partes.bloques.map((b) => b[0]);
    const paginas = M.paginas.map((x) => x[0].replace('*', 'x'));
    const otras = paginas.filter((p) => p !== casa && !(M.sinVisita || []).includes(p) && !/privac|legal|cookies|condiciones/.test(p));
    const grupos = M.grupos || {}, final = (grupos[M.final] || []).filter((g) => g.indexOf('destino:') === 0).map((g) => g.slice(8));
    const botones = M.botones.map((b) => b[1]), internos = botones.filter((a) => a[0] === '>' && paginas.includes(a.slice(1)));
    const contacto = botones.filter((a) => final.includes(a));
    if (!contacto.length && final.length) contacto.push(final[0]);
    const casaE = (g, h) => (g.slice(-1) === '*' ? h.indexOf(g.slice(0, -1)) === 0 : h === g);

    function visita(d, m, i) {
      const raton = !m && suerte(d + ' ' + i) < .5; let hora = 0;   // quién deja ver su ratón sale de su nombre: así no mueve ninguna cifra
      const K = new Set(), una = (k) => (K.has(k) ? 0 : (K.add(k), 1));
      const clic = (p, b, a) => { mete(0, m, p, 'clic', b + '|' + a, 1, una('clic:' + p + '|' + b + '|' + a)); if (a[0] !== '!') mete(0, m, '*', 'destino', a, 1, una('destino:' + a)); };
      const origen = elige([['google', 39], ['directo', 24], ['instagram', 18], ['whatsapp', 11], ['facebook', 4], ['ia', 3], ['otra-web', 2]]);
      let p = otras.length && si(.24) ? otras[Math.floor(azar() * otras.length)] : casa, antes = '', pasos = 0, hizo = false;
      mete(d, m, p, 'visita', '', 1); mete(d, m, '*', 'hora', String(hora = elige(HORA.map((n, h) => [h, n]))), 1); mete(0, m, '*', 'origen', origen, 1);
      while (p && pasos++ < 6) {
        let va = '', dur = 0;
        if (antes) mete(0, m, antes, 'camino', p, 1);
        if (p === casa) {
          const paso = []; if (raton) C.push({ d, h: hora, paso });
          for (let i = 0; i < bloques.length; i++) {
            // cada parte pierde a alguien; la tercera, bastante más: así el ejemplo tiene algo que arreglar
            if (i && !si(i === 3 ? .66 : m ? .84 : .9)) break;
            const b = bloques[i], t = [6, 14, 11, 9, 7, 6, 5, 4][i % 8] * (m ? .8 : 1) * (.3 + azar() * 1.4); dur += t; mete(0, m, p, 'bloque', b, 1, t >= (M.para || 3) ? 1 : 0, t); paso.push([b, t, 0]);
            if (si(.015)) clic(p, b, i % 2 ? '!img' : '!p');
            if (internos.length && si(i ? .05 : .14)) { const a = internos[Math.floor(azar() * Math.min(internos.length, i ? internos.length : 1))]; clic(p, b, a); paso[i][2] = 1; va = a.slice(1); break; }
            if (contacto.length && si(i === bloques.length - 1 ? .2 : i ? .012 : .035)) { clic(p, b, contacto[Math.floor(azar() * contacto.length)]); paso[i][2] = 1; hizo = true; break; }
          }
        } else {
          dur = (20 + 30 * azar()) * (m ? .85 : 1);
          if (contacto.length && si(.17)) { clic(p, 'main', contacto[Math.floor(azar() * contacto.length)]); hizo = true; }
          else if (si(.34)) { va = si(.45) ? casa : otras[Math.floor(azar() * otras.length)]; }
        }
        mete(0, m, p, 'vista', '', 1, una('vista:' + p), dur || 4);
        antes = p; p = va;
      }
      for (const g in grupos) if (grupos[g].some((x) => [...K].some((h) => casaE(x, h)))) { mete(0, m, '*', 'grupo', g, 1); K.add('grupo:' + g); }
      if (hizo && K.has('grupo:' + M.final)) mete(0, m, '*', 'origen', origen, 0, 1);
    }
    for (let t = Date.parse(desde); t <= Date.parse(hasta); t += 86400000) {
      const d = new Date(t).toISOString().slice(0, 10), n = Math.round(23 * SEMANA[(new Date(t).getUTCDay() + 6) % 7] * (.8 + (t / 86400000 * 7919 % 41) / 100));
      s = t / 86400000 * 131 % 233280;
      for (let i = 0; i < n; i++) visita(d, si(.74), i);
      mete(0, true, '*', 'sin-gesto', '', 2);
    }
    return { primero: '2026-01-01', filas: Object.values(F), puntos: [], caminos: C };
  };

  // el camino de cada ratón de esas mismas visitas (ratones.js): qué partes vio y cuánto se quedó en cada una es lo de arriba; cómo
  // movió la mano se inventa, siempre igual. G: el alto y la altura de cada bloque en la web, en pantallas, y dónde está su botón
  r.USO_DEMO.ratones = function (D, G, e) {
    return D.caminos.map((c, n) => {
      let s = 1 + (Date.parse(c.d) / 86400000 * 131 + n * 7919) % 233279; const azar = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; for (let i = 0; i < 5; i++) azar();
      const h = String(c.h).padStart(2, '0') + ':' + String(Math.floor(azar() * 60)).padStart(2, '0'), V = c.paso.filter((x) => G.bloques[x[0]]);
      if (!V.length || (c.d === e.hoy && h > e.ahora)) return null;
      const suave = (f) => (f <= 0 ? 0 : f >= 1 ? 1 : f * f * (3 - 2 * f)), fondo = Math.max(...Object.values(G.bloques).map((b) => b.y + b.h)) - 1;
      // la página baja a golpes de rueda; la mano salta de un sitio a otro y se para
      const bajas = [], manos = [], pincha = []; let t = 0, y = 0, x = .3 + azar() * .4, v = .25 + azar() * .5;
      V.forEach(([k, dura, clic], i) => {
        const b = G.bloques[k], fin = Math.min(fondo, Math.max(y, b.y + Math.max(0, b.h - 1) * .92 - (b.h < 1 ? (1 - b.h) / 2 : 0))), entra = Math.min(fondo, Math.max(y, b.y - (b.h < 1 ? (1 - b.h) / 2 : 0))), sale = t + dura;
        if (i) { bajas.push([t, .5, entra - y]); y = entra; }
        const golpes = Math.max(0, Math.round((fin - y) / .35)), de = (fin - y) / (golpes || 1), hueco = Math.max(.1, dura - 1.2) / (golpes || 1);
        for (let g = 0; g < golpes; g++) { bajas.push([t + .6 + hueco * (g + azar() * .5), Math.min(.4, hueco * .9), de]); y += de; }
        for (let a = t + .3 + azar(); a < sale - (clic ? 1.6 : .4); a += .7 + azar() * azar() * 5) {
          const q = azar(), bo = b.boton, X = q < .4 && bo ? bo.x : q < .75 ? .27 : .68, Y = q < .4 ? .72 : q < .75 ? .35 : .5;
          const nx = Math.max(.03, Math.min(.96, X + (azar() - .5) * .3)), nv = Math.max(.12, Math.min(.94, Y + (azar() - .5) * .36)); manos.push([a, .25 + azar() * .45, nx - x, nv - v]); x = nx; v = nv;
        }
        if (clic && b.boton) { const Y = b.boton.pegado ? b.boton.y : b.y + b.boton.y - y; if (Y > .05 && Y < .97) { manos.push([sale - 1.3, .7, b.boton.x - x, Y - v]); x = b.boton.x; v = Y; pincha.push(sale - .3); } }
        t = sale;
      });
      const en = (L, q, k) => L.reduce((a, m) => a + (q > m[0] ? m[k] * suave((q - m[0]) / m[1]) : 0), 0), x0 = x - manos.reduce((a, m) => a + m[2], 0), v0 = v - manos.reduce((a, m) => a + m[3], 0), P = []; let u = '';
      const apunta = (q, clic) => {
        const X = x0 + en(manos, q, 2), W = v0 + en(manos, q, 3), Y = en(bajas, q, 2) + W, k = Object.keys(G.bloques).find((z) => Y >= G.bloques[z].y && Y < G.bloques[z].y + G.bloques[z].h); if (!k) return;
        const p = [q, k, Math.round(X * 1000) / 1000, Math.round((Y - G.bloques[k].y) / G.bloques[k].h * 10000) / 10000, Math.round(W * 1000) / 1000, clic]; if (!clic && u === p.slice(1, 4).join()) return; u = p.slice(1, 4).join(); P.push(p);
      };
      for (let q = 0; q < t; q = Math.round((q + .2) * 10) / 10) { apunta(q, 0); const z = pincha.find((o) => o > q && o <= q + .2); if (z) apunta(z, 1); }
      return P.length ? { d: c.d, h, s: Math.round(t * 10) / 10, P } : null;
    }).filter(Boolean).sort((a, b) => (a.d + a.h < b.d + b.h ? 1 : -1)).slice(0, 60);
  };

  // ——— para ver el ejemplo encima de la web (mapa.js), donde hay más botones que en la simulación ———
  // Lo que ya tiene cifra no se toca. Lo demás se inventa a partir de su nombre: el mismo botón sale siempre con la misma cifra
  const suerte = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  // una sola de las páginas que se ven juntas: su trocito de las visitas de todas
  r.USO_DEMO.parte = function (R, id) {
    const f = .06 + suerte(id) * .2, P = { vista: { n: Math.round(R.vista.n * f), v: Math.round(R.vista.v * f), s: R.vista.s * f }, clics: {}, bloques: {}, total: 0 };
    for (const k in R.clics) { const n = Math.round(R.clics[k].n * f), v = Math.min(n, Math.round(R.clics[k].v * f)); if (n) { P.clics[k] = { n, v, s: 0 }; P.total += n; } }
    return P;
  };
  r.USO_DEMO.completa = function (R, claves, bloques, M) {
    const mete = (k, n, v) => { R.clics[k] = { n, v: Math.min(n, v, R.vista.v), s: 0 }; R.total += n; }, V = R.vista.v;
    // a qué lleva una clave; las páginas de una misma carpeta («carpeta/*» en el mapa de la web) son lo mismo
    const destino = (k) => { const a = k.split('|')[1], g = a[0] === '>' && M.paginas.find((x) => x[0].slice(-1) === '*' && a.slice(1).indexOf(x[0].slice(0, -1)) === 0); return g ? '>' + g[0] : a; };
    if (!R.demo) {   // la primera vez: lo que en la simulación estaba en un trozo que la página no tiene se reparte entre los suyos
      const donde = new Set(claves.map((k) => k.split('|')[0])), sueltas = R.demo = Object.keys(R.clics).filter((k) => k.split('|')[1][0] !== '!' && !donde.has(k.split('|')[0]));
      R.fijos = new Set(Object.keys(R.clics).filter((k) => sueltas.indexOf(k) < 0).map(destino));
    }
    for (const k of R.demo) if (R.clics[k] && claves.length) {
      const L = [...new Set(claves)].filter((x) => !R.clics[x] && destino(x) === destino(k)); if (!L.length) continue;
      const { n, v } = R.clics[k], w = L.map((x) => Math.pow(suerte(x), 4) + .01), W = w.reduce((a, x) => a + x, 0); delete R.clics[k]; R.total -= n;
      let da = 0, van = 0; L.forEach((x, i) => { da += w[i] / W * n; const toca = Math.round(da) - van; van += toca; mete(x, toca, Math.ceil(toca * v / n)); });
    }
    if (!R.trozos) {
      R.trozos = true;
      if (!bloques.some((b) => R.bloques[b]) && R.vista.n) {
        let n = R.vista.n; const T = bloques.map((b, i) => { if (i) n = Math.round(n * (.78 + suerte('b' + b) * .2)); return { b, n, w: n * (.25 + suerte('t' + b)) }; }), W = T.reduce((a, t) => a + t.w, 0);
        for (const t of T) R.bloques[t.b] = { n: t.n, v: Math.round(t.n * (.35 + suerte('p' + t.b) * .5)), s: R.vista.s * t.w / W };
      }
    }
    for (const k of claves) if (!R.clics[k]) { const h = suerte(k), n = R.fijos.has(destino(k)) || h < .1 ? 0 : Math.round(V * (.003 + .055 * h * h * h) * 1.1); mete(k, n, Math.round(n / 1.1)); }
  };
  if (typeof module === 'object' && module.exports) module.exports = r.USO_DEMO;
})(typeof window === 'undefined' ? {} : window);
