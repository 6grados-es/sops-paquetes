// Las pruebas. Todo inventado, en carpetas temporales, sin tocar Google ni tus archivos.
//   node probar.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { leerIcal, citasEntre } from '../modulo/ical.mjs';
import { crearCalendario, mirarDireccion } from '../modulo/calendario.mjs';
import { googleFalso, SECRETA, LLAVE, RENOVABLE, LISTA } from './google-de-mentira.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), SCRIPTS = path.dirname(AQUI);
let hechas = 0; const mal = [];
const prueba = async (nombre, fn) => { try { await fn(); hechas++; } catch (e) { mal.push(nombre + '\n    ' + String(e.message).split('\n').slice(0, 30).join('\n    ')); } };
const temporal = () => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'cal-')));

// Las pruebas encienden un servidor en este ordenador. Si no dejan (la caja de seguridad de Claude), se dice y ya.
await new Promise(ok => { const s = http.createServer(); s.on('error', e => { console.log(`No se puede probar aquí: este ordenador no deja abrir un puerto (${e.code}). Con Claude, pídele que lo lance fuera de su caja de seguridad.`); process.exit(2); }); s.listen(0, '127.0.0.1', () => s.close(ok)); });

// ---------- el calendario de ejemplo, con los resultados sacados a mano ----------
const taller = leerIcal(fs.readFileSync(path.join(AQUI, 'calendarios/taller.ics'), 'utf8'));
const dm = s => s.slice(5).replace('T', ' ');
const semana = (lunes, zona = 'Europe/Madrid') => citasEntre(taller, lunes, 7, zona).citas.map(c => `${dm(c.inicio)} > ${dm(c.fin)} ${c.titulo}`);
const ESPERADO = {
  '2026-10-19': ['10-18 22:00 > 10-20 08:00 Guardia', '10-19 08:00 > 10-19 08:30 Abrir el taller', '10-19 10:00 > 10-19 11:00 Equipo', '10-20 15:00 > 10-20 16:00 Llamada con Nueva York',
    '10-21 > 10-22 Fiesta local', '10-21 08:00 > 10-21 08:30 Abrir el taller', '10-21 12:30 > 10-21 14:00 Montaje', '10-21 18:00 > 10-21 19:00 Curso', '10-22 > 10-23 Cumpleaños', '10-22 09:00 > 10-22 10:00 Videollamada',
    '10-23 > 10-27 Feria', '10-23 09:30 > 10-23 10:00 Proveedor', '10-24 11:00 > 10-24 12:00 Presupuesto, cocina; y baño'],
  '2026-10-26': ['10-23 > 10-27 Feria', '10-26 10:00 > 10-26 11:00 Equipo', '10-27 14:00 > 10-27 15:00 Llamada con Nueva York', '10-30 12:00 > 10-30 12:30 Facturas', '10-30 17:00 > 10-30 18:00 Cierre del mes', '10-31 > 11-01 Día 31'],
  '2026-11-02': ['11-03 15:00 > 11-03 16:00 Llamada con Nueva York', '11-06 09:30 > 11-06 10:00 Proveedor'],
  '2026-11-09': ['11-10 12:00 > 11-10 13:00 Equipo (movida)', '11-10 15:00 > 11-10 16:00 Llamada con Nueva York'],
  '2026-11-16': ['11-17 15:00 > 11-17 16:00 Llamada con Nueva York', '11-20 09:30 > 11-20 10:00 Proveedor'],
  '2026-11-23': ['11-24 15:00 > 11-24 16:00 Llamada con Nueva York', '11-26 20:00 > 11-26 21:00 Cena anual', '11-27 17:00 > 11-27 18:00 Cierre del mes'],
  '2026-11-30': ['11-30 09:00 > 11-30 09:30 Equipo (aplazada)', '11-30 10:00 > 11-30 11:00 Equipo', '11-30 12:00 > 11-30 12:30 Facturas', '12-01 15:00 > 12-01 16:00 Llamada con Nueva York', '12-04 09:30 > 12-04 10:00 Proveedor']
};
const ordenadas = l => [...l].sort();
for (const [lunes, debe] of Object.entries(ESPERADO)) await prueba('semana del ' + lunes, () => assert.deepEqual(ordenadas(semana(lunes)), ordenadas(debe)));
await prueba('hora que no existe en marzo: 2:30 pasa a 3:30; las demás semanas, 2:30', () => {
  assert.ok(semana('2026-03-23').includes('03-29 03:30 > 03-29 03:45 Turno de noche'), semana('2026-03-23').join(' | '));
  assert.ok(semana('2026-03-16').includes('03-22 02:30 > 03-22 02:45 Turno de noche'));
  assert.ok(semana('2026-03-30').includes('04-05 02:30 > 04-05 02:45 Turno de noche'));
  assert.ok(!semana('2026-04-06').some(x => x.includes('Turno')), 'COUNT=4 no se respeta');
});
await prueba('quien mira desde México ve la de las 10:00 de Madrid a las 03:00', () => assert.ok(semana('2026-10-26', 'America/Mexico_City').includes('10-26 03:00 > 10-26 04:00 Equipo')));
await prueba('lo que no entiende lo avisa', () => {
  const r = citasEntre(leerIcal(fs.readFileSync(path.join(AQUI, 'calendarios/raro.ics'), 'utf8')), '2026-10-19', 7, 'Europe/Madrid');
  assert.match(r.avisos.join(' '), /No entiendo cómo se repite «Cada hora»/); assert.match(r.avisos.join(' '), /Marte\/Base/); assert.match(r.avisos.join(' '), /1 cita que no se ha podido leer/);
  assert.equal(r.citas.length, 2);
});
await prueba('archivo cortado o que no es un calendario', () => { assert.throws(() => leerIcal('<html>'), /no-es-calendario/); assert.throws(() => leerIcal('BEGIN:VCALENDAR\nBEGIN:VEVENT\n'), /cortado/); });
await prueba('direcciones mal pegadas, en una frase', () => {
  assert.ok(mirarDireccion(SECRETA).url); assert.ok(mirarDireccion(SECRETA.replace('https', 'webcal')).url);
  assert.match(mirarDireccion('hola').error, /no es una dirección/);
  assert.match(mirarDireccion('https://calendar.google.com/calendar/embed?src=x').error, /no es la dirección secreta/);
  assert.match(mirarDireccion('https://calendar.google.com/calendar/ical/x/public/basic.ics').error, /pública/);
  assert.match(mirarDireccion('https://malo.ejemplo/calendar/ical/x/private-1/basic.ics').error, /no es la dirección secreta/);
  assert.match(mirarDireccion('https://calendar.google.com/calendar/ical/x/private-…/basic.ics').error, /le falta un trozo/);
});

await prueba('una serie vieja sale bien, respeta COUNT y no tarda', () => {
  const uno = (i, extra) => `BEGIN:VEVENT\nUID:v${i}\nDTSTART;TZID=Europe/Madrid:20180101T090000\nRRULE:FREQ=DAILY${extra}\nSUMMARY:V\nEND:VEVENT\n`;
  const lee = t => citasEntre(leerIcal('BEGIN:VCALENDAR\n' + t + 'END:VCALENDAR'), '2026-12-21', 7, 'Europe/Madrid').citas;
  assert.equal(lee(uno(0, ';COUNT=3280')).length, 4); assert.equal(lee(uno(0, ';COUNT=10')).length, 0);
  const antes = Date.now(); assert.equal(lee(Array.from({ length: 300 }, (_, i) => uno(i, '')).join('')).length, 2100); assert.ok(Date.now() - antes < 10000, 'tarda ' + (Date.now() - antes) + ' ms');
});

// ---------- el servidor, con el Google de mentira ----------
const g = await googleFalso({ hoy: '2026-12-24' });
const dichos = [];   // todo lo que sale por HTTP
const consola = []; const errorDeSiempre = console.error; console.error = (...a) => consola.push(a.join(' '));
async function levantar(carpeta, extra = {}) {
  const cal = crearCalendario({ carpeta, proyecto: temporal(), zona: 'Europe/Madrid', googleDePrueba: g.url, ...extra });
  const s = http.createServer(async (req, res) => { if (!(await cal.manejar(req, res))) { res.writeHead(404); res.end('otra cosa de la app'); } });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  const puerto = s.address().port, base = 'http://127.0.0.1:' + puerto;
  const pide = (ruta, { metodo = 'GET', cuerpo, cabeceras = {} } = {}) => new Promise((ok, no) => {
    const r = http.request({ host: '127.0.0.1', port: puerto, path: ruta, method: metodo, headers: cabeceras }, x => {
      let t = ''; x.on('data', c => { t += c; }); x.on('end', () => { dichos.push(t + JSON.stringify(x.headers)); let j; try { j = JSON.parse(t); } catch {} ok({ status: x.statusCode, j, t, cabeceras: x.headers }); }); });
    r.on('error', no); r.end(cuerpo);
  });
  const manda = (ruta, cuerpo, cabeceras = {}) => pide(ruta, { metodo: 'POST', cuerpo: JSON.stringify(cuerpo), cabeceras: { origin: base, 'content-type': 'application/json', ...cabeceras } });
  return { s, pide, manda, base, carpeta };
}
const carpetaCon = archivos => { const d = temporal(); for (const [n, c] of Object.entries(archivos)) fs.writeFileSync(path.join(d, n), c); return d; };

await prueba('sin nada: lo dice y no llama a Google', async () => {
  const a = await levantar(temporal()), r = await a.pide('/api/calendario');
  assert.equal(r.j.modo, 'nada'); assert.equal((await a.pide('/otra')).status, 404); a.s.close();
});
await prueba('solo mirar: la semana de la dirección secreta', async () => {
  const a = await levantar(carpetaCon({ 'direccion-secreta.txt': '# comentario\r\n' + SECRETA + '\r\n' })), r = await a.pide('/api/calendario?dia=2026-10-22');
  assert.equal(r.j.modo, 'mirar'); assert.equal(r.j.desde, '2026-10-19'); assert.equal(r.j.citas.length, 13); assert.ok(r.j.citas.every(c => c.editable === false));
  assert.equal(r.j.citas[0].calendario, 'Taller de ejemplo'); a.s.close();
});
for (const [nombre, modo, direccion, frase] of [['dirección restablecida', { ical: 404 }, SECRETA, /ya no existe/], ['Google manda a otra dirección', { ical: 'salto' }, SECRETA, /manda a otra dirección/], ['devuelve una web', { ical: 'web' }, SECRETA, /no devuelve un calendario/], ['mal pegada', {}, 'calendar.google.com/loquesea', /no es una dirección/]])
  await prueba(nombre, async () => { g.modo = modo; const a = await levantar(carpetaCon({ 'direccion-secreta.txt': direccion })), r = await a.pide('/api/calendario'); g.modo = {}; assert.equal(r.status >= 400, true); assert.match(r.j.error, frase); a.s.close(); });
await prueba('sin internet: una frase, sin la dirección', async () => {
  const a = await levantar(carpetaCon({ 'direccion-secreta.txt': SECRETA }), { googleDePrueba: 'http://127.0.0.1:1' }), r = await a.pide('/api/calendario');
  assert.match(r.j.error, /No hay conexión con Google Calendar/); a.s.close();
});

const llave = JSON.stringify(LLAVE);
await prueba('conectar de principio a fin, y lo que pide a Google', async () => {
  const a = await levantar(carpetaCon({ 'google-calendario.json': llave }));
  let e = (await a.pide('/api/calendario/estado')).j;
  assert.equal(e.llave, true); assert.equal(e.conectado, false); assert.equal(e.vuelta, a.base + '/api/calendario/vuelta'); assert.equal(e.vueltaSinApuntar, true);
  assert.match((await a.pide('/api/calendario')).j.modo, /nada/);
  const ida = await a.pide('/api/calendario/conectar'), url = new URL(ida.cabeceras.location);
  assert.deepEqual(url.searchParams.get('scope').split(' ').sort(), ['https://www.googleapis.com/auth/calendar.calendarlist.readonly', 'https://www.googleapis.com/auth/calendar.events']);
  assert.equal(url.searchParams.get('access_type'), 'offline');
  const salto = await fetch(url, { redirect: 'manual' }), vuelta = new URL(salto.headers.get('location'));
  const fin = await a.pide(vuelta.pathname + vuelta.search);
  assert.equal(fin.status, 302, fin.t); e = (await a.pide('/api/calendario/estado')).j;
  assert.equal(e.conectado, true); assert.equal(e.cuenta, 'ana@ejemplo.test');
  if (process.platform !== 'win32') assert.equal(fs.statSync(path.join(a.carpeta, 'permiso.json')).mode & 0o777, 0o600);
  assert.equal((await a.pide(vuelta.pathname + vuelta.search)).status, 400, 'la misma vuelta no vale dos veces');
  a.s.close();
});
const conectada = (extra = {}) => levantar(carpetaCon({ 'google-calendario.json': llave, 'permiso.json': JSON.stringify({ refresh_token: RENOVABLE, cuenta: 'ana@ejemplo.test' }), ...extra }));
async function intentoConectar() {
  const a = await levantar(carpetaCon({ 'google-calendario.json': llave }));
  const ida = await a.pide('/api/calendario/conectar'), salto = await fetch(ida.cabeceras.location, { redirect: 'manual' }), v = new URL(salto.headers.get('location'));
  const r = await a.pide(v.pathname + v.search); const hay = fs.existsSync(path.join(a.carpeta, 'permiso.json')); a.s.close(); return { r, hay };
}
for (const [nombre, preparar, frase] of [['casilla sin marcar', () => { g.alcance = LISTA; }, /Faltaba marcar alguna casilla/], ['dice que no', () => { g.modo = { niega: true }; }, /No has dado permiso/], ['API apagada al conectar', () => { g.modo = { apagada: true }; }, /Falta activar/]])
  await prueba('conectar: ' + nombre, async () => { const antes = g.alcance; preparar(); const { r, hay } = await intentoConectar(); g.modo = {}; g.alcance = antes; assert.equal(r.status >= 400, true); assert.match(r.t, frase); assert.equal(hay, false, 'no debe guardar permiso'); });
for (const [nombre, modo, frase] of [['permiso caducado', { caducado: true }, /ha caducado/], ['API apagada', { apagada: true }, /Falta activar «Google Calendar API»/], ['casilla sin marcar', { sinCasilla: true }, /casilla/],
  ['demasiado deprisa', { deprisa: true }, /más despacio/], ['llave que Google no reconoce', { llaveMala: true }, /no reconoce la llave/], ['pase rechazado', { sinPase: true }, /ya no vale/]])
  await prueba('leyendo: ' + nombre, async () => { g.modo = modo; const a = await conectada(), r = await a.pide('/api/calendario?dia=2026-12-24'); g.modo = {}; assert.equal(r.status >= 400, true); assert.match(r.j.error, frase); a.s.close(); });

await prueba('ver, elegir calendarios, crear, mover, renombrar y borrar sin avisar a nadie', async () => {
  const a = await conectada(); g.visto.length = 0;
  let r = (await a.pide('/api/calendario?dia=2026-12-24')).j;
  assert.equal(r.modo, 'apuntar'); assert.equal(r.desde, '2026-12-21');
  assert.deepEqual(r.citas.map(c => c.titulo).sort(), ['Entrega de material', 'Inventario', 'Llamada semanal', 'Presupuesto de la cocina', 'Reunión de la comunidad', 'Visita a una obra']);
  assert.equal(r.citas.find(c => c.id === 'ajena').editable, false); assert.equal(r.citas.find(c => c.id === 'e1').inicio, '2026-12-24T09:30');
  assert.equal((await a.manda('/api/calendario/elegir', { ids: ['fiestas@ejemplo.test'] })).status, 200);
  r = (await a.pide('/api/calendario?dia=2026-12-24')).j; assert.deepEqual(r.citas.map(c => c.titulo), ['Festivo inventado']); assert.equal(r.citas[0].editable, false);
  await a.manda('/api/calendario/elegir', { ids: ['ana@ejemplo.test', 'obras@ejemplo.test'] });
  const c = (await a.manda('/api/calendario/cambiar', { accion: 'crear', titulo: 'Prueba', inicio: '2026-12-25T10:00', fin: '2026-12-25T11:00' })).j.cita;
  assert.equal(c.inicio, '2026-12-25T10:00'); assert.equal(c.calId, 'ana@ejemplo.test');
  const m = (await a.manda('/api/calendario/cambiar', { accion: 'mover', id: c.id, calId: c.calId, inicio: '2026-12-26T12:00', fin: '2026-12-26T13:00' })).j.cita; assert.equal(m.inicio, '2026-12-26T12:00');
  assert.equal((await a.manda('/api/calendario/cambiar', { accion: 'renombrar', id: c.id, calId: c.calId, titulo: 'Prueba 2' })).j.cita.titulo, 'Prueba 2');
  assert.equal((await a.manda('/api/calendario/cambiar', { accion: 'mover', id: 'dia', calId: 'ana@ejemplo.test', inicio: '2026-12-26', fin: '2026-12-28' })).j.cita.fin, '2026-12-28');
  assert.equal((await a.manda('/api/calendario/cambiar', { accion: 'borrar', id: c.id, calId: c.calId })).status, 200);
  assert.equal((await a.manda('/api/calendario/cambiar', { accion: 'borrar', id: c.id, calId: c.calId })).status, 404);
  assert.match((await a.manda('/api/calendario/cambiar', { accion: 'borrar', id: 'ajena', calId: 'ana@ejemplo.test' })).j.error, /no la puedes cambiar/);
  assert.equal((await a.manda('/api/calendario/cambiar', { accion: 'borrar', id: 'f1', calId: 'fiestas@ejemplo.test' })).status, 403);
  assert.equal((await a.manda('/api/calendario/cambiar', { accion: 'crear', titulo: 'x', inicio: '2026-12-25T11:00', fin: '2026-12-25T10:00' })).status, 400);
  const escrituras = g.visto.filter(v => v.metodo !== 'GET' && v.ruta.startsWith('/calendar/'));
  assert.equal(escrituras.length, 5); assert.ok(escrituras.every(v => v.ruta.endsWith('?sendUpdates=none')), 'alguna escritura avisa a invitados');
  assert.equal((await a.manda('/api/calendario/desconectar', {})).status, 200); assert.equal(fs.existsSync(path.join(a.carpeta, 'permiso.json')), false); a.s.close();
});
await prueba('volver a conectar conserva los calendarios elegidos; si son de otra cuenta, no cuentan', async () => {
  const elegidos = async e => { const a = await conectada({ 'elegidos.json': JSON.stringify(e) }); const j = (await a.pide('/api/calendario/lista')).j; a.s.close(); return j.calendarios.filter(c => c.elegido).map(c => c.id).sort(); };
  assert.deepEqual(await elegidos(['fiestas@ejemplo.test']), ['fiestas@ejemplo.test']);
  assert.deepEqual(await elegidos(['de-otra@ejemplo.test']), ['ana@ejemplo.test', 'obras@ejemplo.test']);
  assert.deepEqual(await elegidos([]), []);
  const a = await levantar(carpetaCon({ 'google-calendario.json': llave, 'elegidos.json': '["obras@ejemplo.test"]' }));
  const salto = await fetch((await a.pide('/api/calendario/conectar')).cabeceras.location, { redirect: 'manual' }), v = new URL(salto.headers.get('location'));
  assert.equal((await a.pide(v.pathname + v.search)).status, 302);
  assert.equal(fs.readFileSync(path.join(a.carpeta, 'elegidos.json'), 'utf8'), '["obras@ejemplo.test"]'); a.s.close();
});
await prueba('otra web, otro nombre u otro ordenador no pueden leer ni tocar', async () => {
  const a = await conectada(); g.visto.length = 0;
  const b = { accion: 'borrar', id: 'e1', calId: 'ana@ejemplo.test' };
  assert.equal((await a.manda('/api/calendario/cambiar', b, { origin: 'https://mala.ejemplo' })).status, 403);
  assert.equal((await a.manda('/api/calendario/cambiar', b, { origin: 'http://localhost:1' })).status, 403);
  assert.equal((await a.pide('/api/calendario/cambiar', { metodo: 'POST', cuerpo: JSON.stringify(b), cabeceras: { 'content-type': 'application/json' } })).status, 403);
  assert.equal((await a.manda('/api/calendario/cambiar', b, { 'content-type': 'text/plain' })).status, 403);
  assert.equal((await a.pide('/api/calendario', { cabeceras: { host: 'mala.ejemplo' } })).status, 403);
  assert.equal((await a.pide('/api/calendario', { cabeceras: { 'x-forwarded-for': '203.0.113.9' } })).status, 403);
  assert.equal((await a.pide('/api/calendario/conectar', { cabeceras: { 'sec-fetch-site': 'cross-site' } })).status, 403);
  assert.equal(g.visto.length, 0, 'llegó algo a Google');
  const r = await a.pide('/api/calendario/estado'); assert.equal(r.cabeceras['access-control-allow-origin'], undefined);
  // desde otra máquina de la red, aunque mienta en el nombre
  let code; await crearCalendario({ carpeta: a.carpeta, proyecto: temporal() }).manejar({ method: 'GET', url: '/api/calendario', headers: { host: 'localhost' }, socket: { remoteAddress: '192.168.1.20' } }, { writeHead(c) { code = c; }, end() {} });
  assert.equal(code, 403); a.s.close();
});
await prueba('las claves no pueden vivir dentro de la aplicación', () => { const d = temporal(); assert.throws(() => crearCalendario({ carpeta: path.join(d, 'claves'), proyecto: d }), /dentro de la carpeta/); });
await prueba('ni la dirección, ni el secreto, ni los permisos salen por pantalla o por los registros', () => {
  const todo = dichos.join('\n') + consola.join('\n');
  for (const s of ['private-0123456789abcdef', LLAVE.web.client_secret, RENOVABLE, 'Bearer pase']) assert.ok(!todo.includes(s), 'sale ' + s.slice(0, 6) + '…');
});
console.error = errorDeSiempre;

// ---------- como lo hace la persona: instalar, poner, preparar y encender ----------
const casa = temporal(), env = { PATH: process.env.PATH, HOME: casa, USERPROFILE: casa, SystemRoot: process.env.SystemRoot || '', CALENDARIO_PRUEBAS_GOOGLE: g.url };
const correr = (args, cwd) => new Promise(ok => { const p = spawn(process.execPath, args, { env, cwd }); let t = ''; p.stdout.on('data', c => { t += c; }); p.stderr.on('data', c => { t += c; }); p.on('close', code => ok({ code, t })); });
const app = path.join(casa, 'mi-panel'); fs.mkdirSync(app); fs.writeFileSync(path.join(app, 'index.html'), '<!doctype html><title>Mi panel</title><div data-calendario></div><script src="/api/calendario/pantalla.js"></script>'); fs.writeFileSync(path.join(app, '.env'), 'NO=salir');
await prueba('poner el módulo; si la aplicación está publicada, se para', async () => {
  const pub = path.join(casa, 'publicada'); fs.mkdirSync(pub); fs.writeFileSync(path.join(pub, 'vercel.json'), '{}');
  let r = await correr([path.join(SCRIPTS, 'poner.mjs'), pub]); assert.equal(r.code, 3); assert.match(r.t, /PARA/); assert.equal(fs.existsSync(path.join(pub, 'calendario')), false);
  r = await correr([path.join(SCRIPTS, 'poner.mjs'), pub, '--aunque-este-publicada']); assert.equal(r.code, 0, r.t); assert.ok(fs.existsSync(path.join(pub, 'calendario/calendario.mjs')));
  r = await correr([path.join(SCRIPTS, 'poner.mjs'), app]); assert.equal(r.code, 0, r.t);
  r = await correr([path.join(SCRIPTS, 'poner.mjs'), casa]); assert.equal(r.code, 1);
});
await prueba('una carpeta «calendario» vacía no bloquea, y un remoto de git más arriba frena', async () => {
  const vacia = path.join(casa, 'cortada'); fs.mkdirSync(path.join(vacia, 'calendario'), { recursive: true });
  let r = await correr([path.join(SCRIPTS, 'poner.mjs'), vacia]); assert.equal(r.code, 0, r.t);
  const repo = path.join(casa, 'proyecto'); fs.mkdirSync(path.join(repo, '.git'), { recursive: true }); fs.mkdirSync(path.join(repo, 'web'));
  fs.writeFileSync(path.join(repo, '.git/config'), '[remote "origin"]\n\turl = https://ejemplo.test/x.git\n');
  r = await correr([path.join(SCRIPTS, 'poner.mjs'), path.join(repo, 'web')]); assert.equal(r.code, 3, r.t);
});
await prueba('abrir.command sirve el panel de páginas sueltas', async () => {
  const dir = path.join(app, 'calendario'), linea = /exec node (.*)/.exec(fs.readFileSync(path.join(dir, 'abrir.command'), 'utf8'))[1];
  assert.equal(linea, 'servidor.mjs --web .. --abrir'); assert.match(fs.readFileSync(path.join(dir, 'abrir.cmd'), 'utf8'), /servidor\.mjs --web \.\. --abrir/);
  const p = spawn(process.execPath, [...linea.replace(' --abrir', '').split(' '), '--puerto', '0'], { env, cwd: dir });
  let t = '';
  try {
    await new Promise((ok, no) => { p.stdout.on('data', c => { t += c; if (t.includes('Déjalo abierto')) ok(); }); p.on('exit', () => no(new Error('no arranca: ' + t))); });
    assert.match(await (await fetch(/Tu calendario: (\S+)/.exec(t)[1].replace('localhost', '127.0.0.1') + '/')).text(), /<title>Mi panel/);
  } finally { p.kill(); }
});
await prueba('poner con --puerto lo recuerdan abrir.command y abrir.cmd', async () => {
  const d = temporal();
  let r = await correr([path.join(SCRIPTS, 'poner.mjs'), '--puerto', '4721', d]); assert.equal(r.code, 0, r.t);
  assert.match(fs.readFileSync(path.join(d, 'calendario/abrir.command'), 'utf8'), /servidor\.mjs --puerto 4721 --abrir/);
  assert.match(fs.readFileSync(path.join(d, 'calendario/abrir.cmd'), 'utf8'), /servidor\.mjs --puerto 4721 --abrir/);
  r = await correr([path.join(SCRIPTS, 'poner.mjs'), d, '--puerto', 'x']); assert.equal(r.code, 2, r.t);
});
await prueba('preparar la dirección y la llave sin enseñarlas, y el estado cuenta las citas', async () => {
  const prep = path.join(SCRIPTS, 'preparar.mjs'), privada = path.join(casa, '.config', 'calendario-en-tu-app');
  let r = await correr([prep, 'direccion']); assert.equal(r.code, 0, r.t); assert.match(r.t, /pegadas: 0/);
  fs.appendFileSync(path.join(privada, 'direccion-secreta.txt'), SECRETA + '\n');
  r = await correr([prep, 'estado']); assert.match(r.t, /Lectura \(mirar\): \d+ citas/, r.t); assert.ok(!r.t.includes('private-'));
  fs.mkdirSync(path.join(casa, 'Downloads')); fs.writeFileSync(path.join(casa, 'Downloads/client_secret_123.json'), JSON.stringify({ web: { ...LLAVE.web, redirect_uris: ['http://localhost:4710/api/calendario/vuelta'] } }));
  fs.writeFileSync(path.join(casa, 'Downloads/client_secret_otra.json'), llave);   // de otra cosa y más nueva: no se toca
  r = await correr([prep, 'llave']); assert.equal(r.code, 0, r.t); assert.ok(!r.t.includes(LLAVE.web.client_secret));
  assert.ok(fs.existsSync(path.join(privada, 'google-calendario.json'))); assert.deepEqual(fs.readdirSync(path.join(casa, 'Downloads')), ['client_secret_otra.json']);
  r = await correr([prep, 'llave']); assert.equal(r.code, 1, r.t); assert.match(r.t, /no las toco/);
});
await prueba('la pantalla sola y junto a un panel de páginas sueltas', async () => {
  const p = spawn(process.execPath, [path.join(app, 'calendario/servidor.mjs'), '--puerto', '0', '--web', app], { env });
  let t = '';
  try {
    await new Promise((ok, no) => { p.stdout.on('data', c => { t += c; if (t.includes('Déjalo abierto')) ok(); }); p.stderr.on('data', c => { t += c; }); p.on('exit', () => no(new Error('no arranca: ' + t))); });
    const base = /Tu calendario: (\S+)/.exec(t)[1].replace('localhost', '127.0.0.1');
    assert.match(await (await fetch(base + '/')).text(), /data-calendario/);
    assert.equal((await fetch(base + '/api/calendario/pantalla.js')).status, 200);
    assert.equal((await (await fetch(base + '/api/calendario')).json()).modo, 'mirar');
    for (const r of ['/.env', '/%2e%2e/%2e%2e/etc/hosts', '/..%2f.config%2fcalendario-en-tu-app%2fdireccion-secreta.txt']) assert.equal((await fetch(base + r)).status, 404, r);
  } finally { p.kill(); }
});
await prueba('instalar la habilidad en una carpeta de usuario vacía', async () => {
  const raiz = path.dirname(SCRIPTS);
  if (!fs.existsSync(path.join(raiz, 'instalar.mjs'))) return;   // ya instalada: no hay instalador al lado
  const r = await correr([path.join(raiz, 'instalar.mjs')]); assert.equal(r.code, 0, r.t);
  for (const f of ['SKILL.md', 'scripts/poner.mjs', 'scripts/modulo/ical.mjs', 'scripts/pruebas/probar.mjs']) assert.ok(fs.existsSync(path.join(casa, '.claude/skills/calendario-en-tu-app', f)), f);
});

g.servidor.close(); g.servidor.closeAllConnections();
console.log(mal.length ? `MAL ${mal.length} de ${hechas + mal.length}:\n- ${mal.join('\n- ')}` : `BIEN: ${hechas} pruebas.`);
process.exit(mal.length ? 1 : 0);
