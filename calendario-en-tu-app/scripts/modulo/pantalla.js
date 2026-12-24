// pantalla.js — la semana, dentro del elemento que lleve data-calendario. Todo lo que viene de Google se pinta como texto.
(function () {
  'use strict';
  var API = '/api/calendario';
  var raiz = document.querySelector('[data-calendario]');
  if (!raiz) return;
  var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = API + '/pantalla.css'; document.head.appendChild(css);
  var E = { dia: null, estado: null, datos: null, abierta: null, error: '', deshacer: null, reconectar: false, lista: null, turno: 0 };
  var DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function h(tipo, attrs) {
    var el = document.createElement(tipo), i;
    for (var k in attrs || {}) {
      if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = attrs[k];
      else el.setAttribute(k, attrs[k]);
    }
    for (i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (x) { if (x !== null && x !== undefined && x !== false) el.appendChild(typeof x === 'object' ? x : document.createTextNode(String(x))); });
    return el;
  }
  function mas(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function corto(iso) { return +iso.slice(8, 10) + ' de ' + MESES[+iso.slice(5, 7) - 1]; }
  function pedir(ruta, cuerpo) {
    return fetch(API + ruta, cuerpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) } : {})
      .catch(function () { throw new Error('No contesta tu aplicación. ¿Está encendida?'); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Algo ha fallado.'); e.conectar = j.conectar; throw e; } return j; }); });
  }
  function fallo(e) { E.error = e.message; E.reconectar = !!e.conectar; pintar(); }
  function cargar() {
    var turno = ++E.turno;
    return pedir('/estado').then(function (s) {
      E.estado = s;
      return pedir(E.dia ? '?dia=' + E.dia : '').then(function (d) { if (turno !== E.turno) return; E.datos = d; E.dia = d.desde; E.error = ''; E.reconectar = false; pintar(); });
    }).catch(function (e) { if (turno !== E.turno) return; E.datos = null; fallo(e); });
  }
  function ir(n) { E.dia = n === 0 ? null : mas(E.dia || E.estado.hoy, n); E.abierta = null; cargar(); }
  function cambiar(cuerpo, boton) {
    if (boton) boton.disabled = true;
    // Antes de mover o renombrar se apunta cómo estaba, para poder volver.
    var c = E.abierta || {}, antes = null, volviendo = cuerpo.deshaciendo;
    delete cuerpo.deshaciendo;
    if (volviendo) antes = null;
    else if (cuerpo.accion === 'renombrar') antes = { accion: 'renombrar', id: c.id, calId: c.calId, titulo: c.titulo };
    else if (cuerpo.accion === 'mover') antes = { accion: 'mover', id: c.id, calId: c.calId, inicio: c.inicio, fin: c.fin, todoElDia: c.todoElDia };
    pedir('/cambiar', cuerpo).then(function () { E.abierta = null; E.deshacer = antes; return cargar(); }).catch(fallo);
  }

  function campo(texto, tipo, valor, nombre) { return h('label', {}, h('span', {}, texto), h('input', { type: tipo, value: valor, name: nombre, required: 'required' })); }
  function formulario(c) {   // c vacío = cita nueva
    var nueva = !c.id, todo = !!c.todoElDia;
    var ini = c.inicio || E.formDia + 'T10:00', fin = c.fin || E.formDia + 'T11:00';
    var f = h('form', { class: 'cet-ficha' });
    var nombre = campo('Nombre', 'text', c.id ? c.titulo : '', 'titulo');
    var cuando = todo
      ? [campo('Primer día', 'date', c.inicio, 'di'), campo('Último día', 'date', mas(c.fin, -1), 'df')]
      : [campo('Empieza', 'date', ini.slice(0, 10), 'di'), campo('a las', 'time', ini.slice(11), 'hi'), campo('Acaba', 'date', fin.slice(0, 10), 'df'), campo('a las', 'time', fin.slice(11), 'hf')];
    function v(n) { return f.querySelector('[name=' + n + ']').value; }
    function horas() { return todo ? { inicio: v('di'), fin: mas(v('df'), 1), todoElDia: true } : { inicio: v('di') + 'T' + v('hi'), fin: v('df') + 'T' + v('hf') }; }
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (nueva) cambiar(Object.assign({ accion: 'crear', titulo: v('titulo') }, horas()), ev.submitter);
    });
    var botones = nueva
      ? [h('button', { type: 'submit', class: 'cet-si' }, 'Apuntar')]
      : [h('button', { type: 'button', class: 'cet-si', onclick: function (ev) { cambiar({ accion: 'renombrar', id: c.id, calId: c.calId, titulo: v('titulo') }, ev.target); } }, 'Cambiar el nombre'),
         h('button', { type: 'button', class: 'cet-si', onclick: function (ev) { if (f.reportValidity()) cambiar(Object.assign({ accion: 'mover', id: c.id, calId: c.calId }, horas()), ev.target); } }, 'Mover'),
         h('button', { type: 'button', class: 'cet-borrar', onclick: function (ev) {
           if (ev.target.dataset.seguro) cambiar({ accion: 'borrar', id: c.id, calId: c.calId }, ev.target);
           else { ev.target.dataset.seguro = '1'; ev.target.textContent = 'Pulsa otra vez para borrarla'; }
         } }, 'Borrar')];
    f.append(h('strong', {}, nueva ? 'Cita nueva (en tu calendario principal)' : c.titulo));
    if (c.repite) f.append(h('p', { class: 'cet-nota' }, 'Se repite: lo que cambies afecta solo a este día.'));
    if (c.invitados) f.append(h('p', { class: 'cet-nota' }, 'Tiene invitados. No se les avisa de los cambios.'));
    if (!nueva) f.append(h('p', { class: 'cet-nota' }, 'Si la borras, mira en la Papelera de Google Calendar: lo borrado suele quedar ahí 30 días.'));
    f.append(nombre, h('div', { class: 'cet-cuando' }, cuando), h('div', { class: 'cet-botones' }, botones, h('button', { type: 'button', onclick: function () { E.abierta = null; pintar(); } }, 'Cerrar')));
    return f;
  }

  function cita(c, dia) {
    var sigue = c.inicio.slice(0, 10) < dia, hora;
    if (c.todoElDia) hora = 'Todo el día';
    else {
      var acabaHoy = c.fin.slice(0, 10) === dia;
      hora = (sigue ? (acabaHoy ? 'hasta las ' + c.fin.slice(11) : 'Todo el día') : c.inicio.slice(11) + (acabaHoy ? '–' + c.fin.slice(11) : ' →'));
    }
    var dentro = [h('span', { class: 'cet-hora' }, hora), h('span', { class: 'cet-tit' }, c.titulo), c.lugar ? h('span', { class: 'cet-lugar' }, c.lugar) : null];
    var a = { class: 'cet-cita', style: 'border-left-color:' + (/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#039be5'), title: c.calendario };
    if (!c.editable) return h('div', a, dentro);
    a.type = 'button'; a.onclick = function () { E.abierta = c; pintar(); };
    return h('button', a, dentro);
  }
  function tocaEl(c, dia) {
    var ini = c.inicio.slice(0, 10);
    if (c.todoElDia) return ini <= dia && dia < c.fin;
    var ultimo = c.fin.slice(11) === '00:00' && c.fin.slice(0, 10) > ini ? mas(c.fin.slice(0, 10), -1) : c.fin.slice(0, 10);
    return ini <= dia && dia <= ultimo;
  }
  function boton(texto, fn, clase) { return h('button', { type: 'button', class: clase || '', onclick: fn }, texto); }
  function pasos(s) {
    return h('div', { class: 'cet-vacio' }, h('h3', {}, 'Falta preparar la conexión con Google'),
      h('p', {}, 'Para solo mirar: pega tu «Dirección secreta en formato iCal» en el archivo direccion-secreta.txt.'),
      h('p', {}, 'Para mirar y apuntar: guarda tu llave de Google como google-calendario.json.'),
      h('p', { class: 'cet-nota' }, 'Los dos van en ', h('code', {}, s.archivo), '. Tu Claude sabe hacerlo: pídele «pon mi calendario».'),
      h('p', { class: 'cet-nota' }, 'Dirección de vuelta para la llave: ', h('code', {}, s.vuelta)));
  }
  function elegir() {
    if (E.lista) { E.lista = null; return pintar(); }
    pedir('/lista').then(function (j) { E.lista = j.calendarios; pintar(); }).catch(fallo);
  }

  function pintar() {
    var s = E.estado, d = E.datos, hijos = [];
    if (s && s.llaveMala) hijos.push(h('p', { class: 'cet-mal' }, 'El archivo de la llave no vale. Vuelve a descargarlo de Google Cloud («Download JSON»).'));
    if (E.error) hijos.push(h('div', { class: 'cet-mal', role: 'alert' }, E.error));
    if (s && s.llave && (!s.conectado || E.reconectar)) {
      hijos.push(h('div', { class: 'cet-conectar' }, h('span', {}, h('strong', {}, 'Conecta tu Google Calendar'), ' para crear, mover y borrar citas. Deja marcadas las dos casillas.'),
        h('a', { href: API + '/conectar', class: 'cet-si' }, 'Conectar'),
        s.vueltaSinApuntar ? h('p', { class: 'cet-mal' }, 'Antes de conectar: añade en tu llave de Google Cloud esta dirección de vuelta, tal cual: ', h('code', {}, s.vuelta)) : null));
    }
    if (E.deshacer) hijos.push(h('p', { class: 'cet-aviso' }, E.deshacer.accion === 'mover' ? 'Cita movida. ' : 'Nombre cambiado. ',
      boton('Deshacer', function (ev) { var v = E.deshacer; E.abierta = null; cambiar(Object.assign({ deshaciendo: true }, v), ev.target); })));
    if (d && d.modo === 'nada') { if (!s.llave) hijos.push(pasos(s)); }
    else if (!d && E.error) hijos.push(boton('Volver a probar', function () { cargar(); }));
    else if (s) {
      var desde = d ? d.desde : E.dia || s.hoy;
      var apunta = d && d.modo === 'apuntar';
      hijos.push(h('div', { class: 'cet-barra' },
        boton('‹', function () { ir(-7); }), boton('Hoy', function () { ir(0); }), boton('›', function () { ir(7); }),
        h('h2', {}, 'Semana del ' + corto(desde) + ' de ' + desde.slice(0, 4)),
        apunta ? boton('Calendarios', elegir) : null,
        boton('Actualizar', function () { cargar(); }),
        apunta ? boton('Nueva cita', function () { E.formDia = s.hoy >= desde && s.hoy <= mas(desde, 6) ? s.hoy : desde; E.abierta = {}; pintar(); }, 'cet-si') : null,
        d && d.modo === 'mirar' ? h('span', { class: 'cet-nota' }, 'Solo mirar') : null));
      if (apunta && E.lista) hijos.push(h('div', { class: 'cet-ficha' }, h('strong', {}, 'Qué calendarios se ven'),
        E.lista.map(function (c) {
          return h('label', { class: 'cet-casilla' }, h('input', { type: 'checkbox', checked: c.elegido, onchange: function (ev) {
            c.elegido = ev.target.checked;
            pedir('/elegir', { ids: E.lista.filter(function (x) { return x.elegido; }).map(function (x) { return x.id; }) }).then(cargar).catch(fallo);
          } }), h('span', {}, c.nombre));
        }),
        h('p', { class: 'cet-nota' }, 'Cuenta: ' + (s.cuenta || '—')),
        h('div', { class: 'cet-botones' }, boton('Cerrar', function () { E.lista = null; pintar(); }), boton('Desconectar', function () { pedir('/desconectar', {}).then(function () { E.lista = null; return cargar(); }).catch(fallo); }, 'cet-borrar'))));
      if (apunta && E.abierta) hijos.push(formulario(E.abierta));
      if (d) {
        d.avisos.forEach(function (a) { hijos.push(h('p', { class: 'cet-aviso' }, a)); });
        var semana = h('div', { class: 'cet-semana' });
        for (var i = 0; i < 7; i++) {
          var dia = mas(d.desde, i), suyas = d.citas.filter(function (c) { return tocaEl(c, dia); });
          semana.appendChild(h('section', { class: 'cet-dia' + (dia === s.hoy ? ' cet-hoy' : '') },
            h('h4', {}, DIAS[i] + ' ' + +dia.slice(8, 10)),
            suyas.length ? suyas.map(function (c) { return cita(c, dia); }) : h('p', { class: 'cet-nada' }, 'Sin citas')));
        }
        hijos.push(semana);
      } else hijos.push(h('p', { class: 'cet-nota' }, 'Leyendo tu calendario…'));
    } else if (!E.error) hijos.push(h('p', { class: 'cet-nota' }, 'Leyendo tu calendario…'));
    raiz.classList.add('cet');
    raiz.replaceChildren.apply(raiz, hijos);
  }
  pintar();
  cargar();
})();
