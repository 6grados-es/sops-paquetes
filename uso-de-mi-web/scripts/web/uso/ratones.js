// LOS RATONES A LA VEZ, apagado de serie (USO_RATON y USO_RECORRIDO, en api/uso.mjs): el camino de cada visita, encima de la web, como si todas hubieran entrado en el mismo momento. Es una capa más
// de mapa.js, que es quien abre la web en su marco. Se puede recorrer la página libremente, y ver dónde está cada uno, o seguir a
// uno: la página se mueve sola para que se vea lo que vio. En el móvil es un dedo: apoyado, arrastrando con su estela, o levantado.
// Vale para cualquier web.
// De cada visita: d día, h hora de entrada, s segundos que estuvo y P, sus puntos [segundo, bloque, x, y dentro del bloque, altura en su
// pantalla, 1 si pincha o toca · 2 si el dedo está apoyado], cinco por segundo como mucho. Entre dos puntos seguidos se va en línea recta; si no hay, es que no se movía.
(function (r) {
  'use strict';
  const ROJO = '#d11a0c', ADIOS = 1500;   // quien se va: en rojo, y lo que dura su despedida, en milésimas
  const PASO = .3;   // segundos: más separados que esto, entre medias el ratón estaba quieto
  const lee = (L) => L.map((v) => ({ d: v.d, h: v.h, s: v.s / 10, P: v.trozos.flatMap((t) => t.q.map((p) => [p[0] / 10, t.b[p[1]], p[2] / 1000, p[3] / 10000, p[4] / 1000, p[5] || 0])) })).filter((v) => v.P.length);
  // dónde está en el segundo t: entre qué dos puntos y a qué distancia de cada uno. Desde i, que casi siempre es el mismo o el siguiente
  function donde(P, t, i) {
    if (!(i >= 0) || i >= P.length || P[i][0] > t) i = 0;
    while (i + 1 < P.length && P[i + 1][0] <= t) i++;
    const a = P[i], b = P[i + 1]; if (!b) return { i, a, b: a, f: 0 };
    const de = Math.max(a[0], b[0] - PASO); return { i, a, b, f: t <= de ? 0 : (t - de) / (b[0] - de) };
  }
  // cada punto con el dedo apoyado sabe en cuál se apoyó: de ahí sale hacia dónde arrastra
  function apoyos(P) { P.forEach((p, i) => { if (p[5] === 2) p[6] = i && P[i - 1][5] === 2 ? P[i - 1][6] : i; }); return P; }
  const reloj = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const dura = (s) => (s < 60 ? Math.round(s) + ' s' : Math.floor(s / 60) + ' min' + (Math.round(s % 60) ? ' ' + Math.round(s % 60) + ' s' : ''));

  const ESTILO = '.rat{position:absolute;top:0;left:0;pointer-events:auto;border:0;background:none;padding:0;margin:0;cursor:pointer;display:block;width:0;height:0;-webkit-tap-highlight-color:transparent}' +
    '.rat svg{position:absolute;left:calc(-3px*var(--e,1));top:calc(-2px*var(--e,1));width:calc(26px*var(--e,1));height:calc(26px*var(--e,1));overflow:visible;fill:#0a0b09;stroke:#fff;stroke-width:1.6;stroke-linejoin:round}' +
    '.rat b{position:absolute;left:calc(17px*var(--e,1));top:calc(17px*var(--e,1));font:600 calc(13px*var(--e,1))/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#0a0b09;color:#fff;border:1px solid #fff;border-radius:99px;padding:.28em .55em .32em;white-space:nowrap}' +
    '.rat.suyo{z-index:3}.rat.suyo svg{fill:var(--suyo);width:calc(36px*var(--e,1));height:calc(36px*var(--e,1))}.rat.suyo b{background:var(--suyo);left:calc(24px*var(--e,1));top:calc(25px*var(--e,1));font-size:calc(15px*var(--e,1))}' +
    '.rat.ido{z-index:4;pointer-events:none}.rat.ido svg{fill:var(--rojo);animation:rat-sale 1.5s both}.rat.ido b{background:var(--rojo);animation:rat-dice 1.5s both}' +
    '.rat.ido::before{content:"";position:absolute;width:calc(70px*var(--e,1));height:calc(70px*var(--e,1));left:calc(-35px*var(--e,1));top:calc(-35px*var(--e,1));border:calc(4px*var(--e,1)) solid var(--rojo);border-radius:50%;animation:rat-aro .8s ease-out both}' +
    '@keyframes rat-sale{0%{transform:none}14%{transform:scale(1.7)}30%,55%{transform:scale(1.25);opacity:1}100%{transform:translate(0,calc(-70px*var(--e,1))) scale(.3);opacity:0}}@keyframes rat-dice{0%{transform:none}14%{transform:scale(1.3)}30%,65%{transform:none;opacity:1}100%{transform:none;opacity:0}}@keyframes rat-aro{0%{transform:scale(.1);opacity:1}100%{transform:none;opacity:0}}' +
    '@media(prefers-reduced-motion:reduce){.rat.ido svg,.rat.ido b,.rat.ido::before{animation:none}.rat.ido::before{display:none}}' +
    '.rat.izq b{left:auto!important;right:calc(12px*var(--e,1))}.con-suyo .rat:not(.suyo):not(.ido){opacity:.45}.onda{position:absolute;top:0;left:0;width:calc(54px*var(--e,1));height:calc(54px*var(--e,1));margin:calc(-27px*var(--e,1)) 0 0 calc(-27px*var(--e,1));border:calc(3px*var(--e,1)) solid #0a0b09;outline:1px solid #fff;border-radius:50%;pointer-events:none}.onda.suya{border-color:var(--suyo)}' +
    '.mas{position:absolute;left:50%;transform:translateX(-50%);pointer-events:auto;border:1px solid #0a0b09;border-radius:99px;background:#fff;color:#0a0b09;font:600 calc(15px*var(--e,1))/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:.5em .9em .55em;cursor:pointer;white-space:nowrap}.mas.ar{top:calc(88px*var(--e,1))}.mas.ab{bottom:calc(14px*var(--e,1))}.mas[hidden],.rat[hidden]{display:none}';
  const ESTILO_DEDO = '.dedo svg{left:calc(-14px*var(--e,1));top:calc(-3px*var(--e,1));width:calc(38px*var(--e,1));height:calc(38px*var(--e,1));stroke-width:1.3;opacity:.6;transform:translate(6%,12%) scale(1.06);transition:transform .16s,opacity .2s}.dedo svg path+path{fill:none;stroke-linecap:round}.dedo.toca svg{opacity:1;transform:none}' +
    '.dedo.suyo svg{left:calc(-18px*var(--e,1));top:calc(-4px*var(--e,1));width:calc(48px*var(--e,1));height:calc(48px*var(--e,1))}.dedo b{left:calc(22px*var(--e,1));top:calc(26px*var(--e,1))}.dedo.suyo b{left:calc(30px*var(--e,1));top:calc(34px*var(--e,1))}' +
    '.dedo i{position:absolute;display:block;pointer-events:none;opacity:0;transition:opacity .25s}.dedo .pisa{width:calc(46px*var(--e,1));height:calc(46px*var(--e,1));left:calc(-23px*var(--e,1));top:calc(-23px*var(--e,1));border-radius:50%;background:var(--tinta,#0a0b09);border:calc(2px*var(--e,1)) solid #fff;transform:scale(.4);transition:opacity .2s,transform .16s}.dedo.toca .pisa{opacity:.35;transform:none}' +
    '.dedo .cola{left:0;top:calc(-13px*var(--e,1));height:calc(26px*var(--e,1));transform-origin:0 50%;border-radius:99px;background:linear-gradient(90deg,var(--tinta,#0a0b09),transparent)}.dedo .cola{transition:opacity .6s}.dedo.toca .cola{opacity:.6;transition:opacity .08s}.dedo.suyo{--tinta:var(--suyo)}.dedo.ido{--tinta:var(--rojo)}' +
    '@media(prefers-reduced-motion:reduce){.dedo svg,.dedo i,.dedo .pisa{transition:none}}';
  const DEDO = '<i class="cola"></i><i class="pisa"></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14.500V3.900a2 2 0 0 1 4 0V9.300a2 2 0 0 1 4 .200v.700a2 2 0 0 1 3.800.700v.500a1.900 1.900 0 0 1 3.200 1.400V15.500a7 7 0 0 1-7 7h-1.700c-2.700 0-4.300-.900-5.700-2.500l-4-4.700a1.900 1.900 0 0 1 2.800-2.500z"/><path d="M11 9.300v3M15 10.200v2.300M18.800 11.200v1.900"/></svg>';
  const FLECHA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l15.500 9.300-7 1.400-3.700 6.300z"/></svg>';

  function capa(api) {
    const { S, esc, num, ico, boton } = api, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const J = { L: [], mv: false, t: 0, fin: 0, va: false, vel: 1, sigue: -1, estado: '' };
    let caja = null, V = null, lista = null, mando = null, pedido = 0, antes = 0, dicho = 0, mueve = false;
    const nombreDe = (b) => { const p = S.partes.bloques.find((x) => x[0] === b); return p ? p[1] : S.comunes[b] || 'Más abajo'; };
    const dia = (d, largo) => new Intl.DateTimeFormat('es-ES', { weekday: largo ? 'long' : 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));

    function entra(c) {
      if (caja === c && lista) return; caja = c; caja.classList.add('con-ratones'); caja.style.setProperty('--rojo', ROJO);
      lista = document.createElement('aside'); lista.className = 's-visitas'; lista.setAttribute('aria-label', 'Visitas');
      mando = document.createElement('div'); mando.className = 's-mando'; caja.append(lista, mando); pintaLista(); pintaMando();
    }
    function sale() { limpia(); if (lista) { lista.remove(); mando.remove(); lista = mando = null; } if (caja) caja.classList.remove('con-ratones'); caja = null; V = null; J.sigue = -1; pedido++; }
    function limpia() { if (!V) return; V.fix.querySelectorAll('.rat,.onda,.mas').forEach((x) => x.remove()); V.fix.classList.remove('con-suyo'); }

    // la web ya está en su marco, o han cambiado las fechas
    async function datos(v, e) {
      limpia(); V = v; V.host.style.setProperty('--suyo', getComputedStyle(document.documentElement).getPropertyValue('--acento').trim() || '#1f56d8'); V.host.style.setProperty('--rojo', ROJO);
      const mio = ++pedido; J.L = []; J.mv = !!e.mv; J.t = 0; J.sigue = -1; J.va = false; J.estado = 'trae'; pintaLista(); pintaMando();
      let L; try { L = e.demo ? window.USO_DEMO.ratones(e.datos, medidas(), e) : lee(await api.ratones(e.fechas, J.mv)); } catch (_) { L = null; }
      if (mio !== pedido || !V) return;
      J.estado = L ? '' : 'falla'; J.L = (L || []).sort((a, b) => (a.d + a.h < b.d + b.h ? 1 : -1)); J.fin = J.L.length ? Math.max(...J.L.map((x) => x.s)) + ADIOS / 1000 : 0;   // al final se han ido todos
      J.L.forEach((x, i) => {
        const b = V.d.createElement('button'); b.type = 'button'; b.className = 'rat' + (J.mv ? ' dedo' : ''); b.innerHTML = (J.mv ? DEDO : FLECHA) + '<b>' + esc(x.h) + '</b>'; b.setAttribute('aria-label', 'Seguir al que entró a las ' + x.h);
        b.onclick = () => sigue(i); V.fix.appendChild(b); x.el = b; x.i = 0; x.va = -1; x.baja = x.toca = 0; apoyos(x.P); x.uno = J.mv ? x.P.findIndex((p) => p[5]) : 0;
      });
      for (const k of ['ar', 'ab']) { const b = V.d.createElement('button'); b.type = 'button'; b.className = 'mas ' + k; b.hidden = true; b.onclick = () => salta(k); V.fix.appendChild(b); J[k] = { b, n: 0, y: 0 }; }
      J.va = !quieto && J.fin > 0; antes = 0; pintaLista(); pintaMando(); api.cuenta();
    }
    // para el ejemplo: qué alto tiene cada bloque de esta web y dónde está su botón, en pantallas
    function medidas() {
      const N = V.nombres, vh = V.w.innerHeight, sy = V.w.scrollY, G = { ancho: V.w.innerWidth / vh, bloques: {} };
      N.bloques.forEach((el, i) => {
        const r = el.getBoundingClientRect(); if (r.height < 8) return;
        const m = [].find.call(el.children, (c) => V.w.getComputedStyle(c).position === 'sticky'), b = [].find.call((m || el).querySelectorAll('a[href]'), (a) => /^>/.test(N.aDonde(a) || '') && a.getBoundingClientRect().width > 8);
        const q = b && b.getBoundingClientRect(), base = (m || el).getBoundingClientRect();
        G.bloques[N.llamados[i]] = { y: (r.top + sy) / vh, h: r.height / vh, boton: q && { x: (q.left + q.width * .5) / V.w.innerWidth, y: (q.top + q.height * .5 - base.top) / vh, pegado: !!m } };
      });
      return G;
    }

    // ——— seguir a uno, o moverse libremente ———
    function sigue(i) {
      if (i >= 0 && J.L[i] && J.t >= J.L[i].s) J.t = 0;   // ya se había ido: desde que entró
      J.sigue = i; if (i >= 0 && J.t < J.fin) J.va = true; pintaLista(); pintaMando();
    }
    function suelta() { if (J.sigue < 0) return false; sigue(-1); return true; }   // al mover la página con la rueda o el dedo
    function salta(k) { suelta(); V.w.scrollBy({ top: J[k].y - V.w.innerHeight * .5, behavior: quieto ? 'instant' : 'smooth' }); }

    const seFue = (x) => J.t >= x.s;
    // se va mientras se mira: su ratón se despide donde estaba y su línea de la lista, a la vez. Al saltar en el tiempo, no
    function vete(x, i, ya, seVe) {
      x.ido = !x.ido; x.adios = x.ido && seVe ? ya + ADIOS : 0;
      x.el.classList.toggle('ido', !!x.adios); x.el.querySelector('b').textContent = x.h + (x.adios ? ' se fue' : ''); dicho = 0;
      const f = lista && lista.querySelector('[data-visita="' + i + '"]'); if (f) f.classList.toggle('sale', !!x.adios);
    }
    // cada fotograma
    function pinta(ya) {
      if (!V || !J.L.length || !V.d.defaultView) return;
      const pasa = antes ? Math.min(.1, (ya - antes) / 1000) : 0, t0 = J.t; antes = ya;
      if (J.va && !mueve) { J.t = Math.min(J.fin, J.t + pasa * J.vel); if (J.t >= J.fin) { J.va = false; pintaMando(); } }
      const w = V.w, N = V.nombres, vw = V.d.documentElement.clientWidth, vh = w.innerHeight, R = {}, sitio = (p) => { const i = N.llamados.indexOf(p[1]); if (i < 0) return null; const r = R[i] || (R[i] = N.bloques[i].getBoundingClientRect()); return [r.left + p[2] * r.width, r.top + p[3] * r.height]; };
      J.L.forEach((x, i) => {
        if (seFue(x) !== !!x.ido) vete(x, i, ya, J.va && J.t > t0 && t0 < x.s);
        const d = donde(x.P, J.t, x.i), a = sitio(d.a), b = sitio(d.b); x.i = d.i; x.p = d.a; x.fuera = seFue(x) || !a || !b;
        if (a && b) { x.x = a[0] + (b[0] - a[0]) * d.f; x.y = a[1] + (b[1] - a[1]) * d.f; x.v = d.a[4] + (d.b[4] - d.a[4]) * d.f;
          if (d.i < x.uno) { const c = x.P[x.uno]; x.x = c[2] * vw; x.y += (c[4] - x.v) * vh; x.v = c[4]; }   // antes de tocar nada no se sabe dónde lo tiene: donde va a tocar
          if (J.mv) arrastra(x, d.a, sitio, vh, pasa, ya); }
        x.seVe = a && b && (!x.ido || x.adios > ya);
      });
      // la página va detrás del que se sigue: su ratón queda a la altura de la pantalla a la que lo tenía
      const m = J.L[J.sigue], ido = !!m && seFue(m); let baja = 0; if (ido !== J.ido) { J.ido = ido; pintaMando(); }
      if (m && !m.fuera) { const falta = m.y - m.v * vh, y = w.scrollY; if (Math.abs(falta) > 1) { w.scrollTo({ top: y + falta * (pasa && Math.abs(falta) < vh * 3 ? 1 - Math.exp(-pasa * 14) : 1), behavior: 'instant' }); baja = w.scrollY - y; } }
      const ar = { n: 0, y: -1e9 }, ab = { n: 0, y: 1e9 };
      J.L.forEach((x, i) => {
        const y = x.y - baja + (i === J.sigue ? 0 : x.baja), lejos = !x.seVe || y < -10 || y > vh + 4; if (x.el.hidden !== lejos) x.el.hidden = lejos;
        if (!x.fuera && y < -10) { ar.n++; ar.y = Math.max(ar.y, y); } if (!x.fuera && y > vh + 4) { ab.n++; ab.y = Math.min(ab.y, y); }
        if (lejos) return;
        const izq = x.x > vw - (x.ido ? 150 : 90); if (izq !== x.izq) { x.izq = izq; x.el.classList.toggle('izq', izq); }
        x.el.style.transform = 'translate(' + Math.min(vw - 8, x.x).toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        if (J.va && J.t > t0) for (let k = x.i; k >= 0 && x.P[k][0] > t0; k--) if (x.P[k][5] === 1) { onda(x.x, y, i === J.sigue); x.toca = ya + 350; }
      });
      for (const [k, z] of [['ar', ar], ['ab', ab]]) { const o = J[k], n = J.sigue < 0 ? z.n : 0; o.y = z.y; if (o.n !== n) { o.n = n; o.b.hidden = !n; o.b.textContent = (k === 'ar' ? '↑ ' : '↓ ') + num(n) + (k === 'ar' ? ' más arriba' : ' más abajo'); } }
      if (ya - dicho > 200) { dicho = ya; cuentaTiempo(); }
    }
    // el dedo: apoyado, con su estela desde donde se apoyó; levantado, medio transparente. Al arrastrar, la página va pegada al dedo, así
    // que siguiéndole se mueve ella; si no se sigue a nadie, se mueve el dedo lo que se movió en su pantalla, y al levantarlo vuelve
    function arrastra(x, a, sitio, vh, pasa, ya) {
      const c = a[5] === 2 && !x.ido ? x.P[a[6]] : null, s = c && sitio(c), k = x.el.querySelector('.cola').style; let largo = 0;
      if (s) {
        const dx = s[0] - x.x, dy = (c[4] - x.v) * vh; x.baja = s[1] - dy - x.y; largo = Math.hypot(dx, dy);
        if (largo > 12) k.transform = 'rotate(' + Math.atan2(dy, dx).toFixed(3) + 'rad)';
      } else x.baja *= Math.exp(-pasa * 9);
      if (s) k.width = (largo > 12 ? largo : 0).toFixed(0) + 'px';
      const t = !!s || x.toca > ya; if (t !== x.apoya) { x.apoya = t; x.el.classList.toggle('toca', t); }
    }
    function onda(x, y, suya) {
      const o = V.d.createElement('div'); o.className = 'onda' + (suya ? ' suya' : ''); V.fix.appendChild(o);
      const p = 'translate(' + x + 'px,' + y + 'px) scale('; o.animate([{ transform: p + '.2)', opacity: 1 }, { transform: p + '1)', opacity: 0 }], { duration: quieto ? 1 : 700, easing: 'ease-out' }).onfinish = () => o.remove();
    }

    // ——— la lista de visitas y los mandos ———
    function pintaLista() {
      if (!lista) return;
      const varios = new Set(J.L.map((x) => x.d)).size > 1; let d = '';
      lista.innerHTML = '<p class="s-cuantos"></p><div class="s-tira">' + J.L.map((x, i) => (varios && x.d !== d ? '<h3>' + esc(dia(d = x.d, true)) + '</h3>' : '') +
        '<button type="button" class="s-visita" data-visita="' + i + '" aria-pressed="' + (i === J.sigue) + '"><b>' + esc(x.h) + '</b><span class="s-rato">' + dura(x.s) + '</span><span class="s-ahora"></span></button>').join('') + '</div>';
      lista.querySelectorAll('[data-visita]').forEach((b) => { b.onclick = () => { const i = +b.dataset.visita; sigue(i === J.sigue ? -1 : i); const o = lista && lista.querySelector('[data-visita="' + i + '"]'); if (o) o.focus({ preventScroll: true }); }; });
      if (V) { V.fix.classList.toggle('con-suyo', J.sigue >= 0); J.L.forEach((x, i) => x.el && x.el.classList.toggle('suyo', i === J.sigue)); }
      const s = lista.querySelector('[aria-pressed=true]'), T = lista.querySelector('.s-tira'); if (s) { const a = s.getBoundingClientRect(), b = T.getBoundingClientRect(); T.scrollTop += a.top - b.top - b.height / 2 + a.height / 2; T.scrollLeft += a.left - b.left - b.width / 2 + a.width / 2; }
      cuentaTiempo();
    }
    function pintaMando() {
      if (!mando) return;
      const f = mando.contains(document.activeElement) && document.activeElement.dataset.foco, fin = J.fin > 0 && J.t >= J.fin, m = J.L[J.sigue], q = (k, t, i, p) => '<button type="button" data-foco="' + k + '" data-' + k + (k === 'uno' && m && seFue(m) ? ' class="pastilla fue"' : ' class="pastilla"') + (p === undefined ? '' : ' aria-pressed="' + p + '"') + '>' + (i ? ico(i) : '') + '<span>' + t + '</span></button>';
      mando.hidden = !J.L.length;
      mando.innerHTML = q('va', fin ? 'Otra vez' : J.va ? 'Parar' : 'Seguir', fin ? 'otra' : J.va ? 'pausa' : 'va') +
        '<div class="s-linea"><input type="range" min="0" max="' + J.fin.toFixed(1) + '" step="0.1" value="' + J.t.toFixed(1) + '" aria-label="Momento"><span class="s-reloj"></span></div>' +
        '<div class="grupo" role="group" aria-label="Velocidad">' + [1, 2, 4].map((n) => boton('vel', n, n + '×', J.vel === n)).join('') + '</div>' +
        '<div class="grupo" role="group" aria-label="Cómo se mira">' + q('libre', 'Moverme libre', 'mano', !m) + q('uno', m ? (seFue(m) ? 'El de las ' + esc(m.h) + ' se fue' : 'Siguiendo al de las ' + esc(m.h)) : 'Seguir a uno', J.mv ? 'dedo' : 'raton', !!m) + '</div>';
      const $ = (s) => mando.querySelector(s), i = $('input');
      $('[data-va]').onclick = () => { if (fin) J.t = 0; J.va = fin || !J.va; pintaMando(); };
      i.oninput = () => { mueve = true; J.t = +i.value; cuentaTiempo(); }; i.onchange = () => { mueve = false; J.t = +i.value; if (J.t < J.fin && !J.va && fin) J.va = true; pintaMando(); };
      mando.querySelectorAll('[data-vel]').forEach((b) => { b.onclick = () => { J.vel = +b.dataset.vel; pintaMando(); }; });
      $('[data-libre]').onclick = () => sigue(-1);
      // al que más le queda por delante
      $('[data-uno]').onclick = () => { if (m && !seFue(m)) return; sigue(J.L.reduce((a, x, n) => (x.s > J.L[a].s ? n : a), 0)); };
      if (f) { const x = mando.querySelector('[data-foco="' + f + '"]'); if (x) x.focus(); }
      cuentaTiempo();
    }
    function cuentaTiempo() {
      if (!lista) return;
      const quedan = J.L.filter((x) => !seFue(x)).length, pon = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
      pon(lista.querySelector('.s-cuantos'), J.estado === 'trae' ? 'Cargando…' : J.estado === 'falla' ? 'No se han podido traer. Revisa la conexión.' : !J.L.length ? 'Nadie ha dejado ver su ' + (J.mv ? 'dedo' : 'ratón') + ' en estas fechas.' : num(quedan) + ' de ' + num(J.L.length) + ' siguen en la página');
      lista.querySelectorAll('[data-visita]').forEach((b) => { const x = J.L[+b.dataset.visita], ido = seFue(x); b.classList.toggle('ido', ido); pon(b.querySelector('.s-ahora'), ido ? 'Se fue' : nombreDe(x.p ? x.p[1] : x.P[0][1])); });
      const i = mando.querySelector('input'); if (i && !mueve) i.value = J.t.toFixed(1); if (i) i.style.setProperty('--va', (J.fin ? J.t / J.fin * 100 : 0) + '%');
      pon(mando.querySelector('.s-reloj'), reloj(J.t) + ' de ' + reloj(J.fin));
    }
    return { entra, sale, datos, pinta, suelta, cuantos: () => J.L.length, dentro: () => !!lista };
  }
  const M = { capa, lee, donde, apoyos, ESTILO: ESTILO + ESTILO_DEDO };
  if (typeof module === 'object' && module.exports) module.exports = M; else r.USO_RATONES = M;
})(this);
