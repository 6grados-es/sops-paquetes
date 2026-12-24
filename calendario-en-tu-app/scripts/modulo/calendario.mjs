// calendario.mjs — tu Google Calendar dentro de tu aplicación. Sin dependencias (Node 18 o más).
//
//   import { crearCalendario } from './calendario/calendario.mjs';
//   const calendario = crearCalendario();
//   // en tu servidor, lo primero de cada petición:
//   if (await calendario.manejar(req, res)) return;          // con Express: app.use(async (req, res, next) => (await calendario.manejar(req, res)) || next());
//   // y en tu página:  <div data-calendario></div><script src="/api/calendario/pantalla.js"></script>
//
// Dos caminos, según lo que haya en tu carpeta privada (~/.config/calendario-en-tu-app/):
//   direccion-secreta.txt    → solo mirar (una «Dirección secreta en formato iCal» por línea)
//   google-calendario.json   → mirar y apuntar (la llave que descargas de Google Cloud) + «Conectar»
//
// Solo contesta a tu propio ordenador. No escribe en los registros ni la dirección, ni la llave, ni el permiso.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { leerIcal, citasEntre, aInstante, aPared, textoPared, isoDia, numDia, zonaValida } from './ical.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RUTA = '/api/calendario';
const P_EVENTOS = 'https://www.googleapis.com/auth/calendar.events';
const P_LISTA = 'https://www.googleapis.com/auth/calendar.calendarlist.readonly';
const CASILLA = 'Faltaba marcar alguna casilla. Pulsa «Conectar» otra vez y deja marcadas las dos de Calendar.';
const DE_AQUI = /^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/;

export const carpetaPrivada = () => process.env.CALENDARIO_CARPETA || path.join(os.homedir(), '.config', 'calendario-en-tu-app');
const err = (status, mensaje, extra) => Object.assign(new Error(mensaje), { status, extra });
const dentro = (hijo, padre) => { const r = path.relative(padre, hijo); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };
const real = p => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };

// Lee las líneas del archivo de direcciones y dice qué le pasa a cada una, sin repetirla nunca.
export function mirarDireccion(linea) {
  let u; try { u = new URL(linea.trim().replace(/^webcal:/i, 'https:')); } catch { return { error: 'Eso no es una dirección. La buena empieza por https://calendar.google.com/calendar/ical/ y acaba en /basic.ics.' }; }
  if (u.protocol !== 'https:' || u.host !== 'calendar.google.com' || !u.pathname.startsWith('/calendar/ical/') || !u.pathname.endsWith('/basic.ics'))
    return { error: 'Eso no es la dirección secreta. La buena empieza por https://calendar.google.com/calendar/ical/ y acaba en /basic.ics.' };
  if (/\/public\/basic\.ics$/.test(u.pathname)) return { error: 'Esa es la dirección pública. Copia la que pone «Dirección secreta en formato iCal».' };
  if (!/\/private-[A-Za-z0-9]+\/basic\.ics$/.test(u.pathname)) return { error: 'A esa dirección le falta un trozo. Cópiala entera con el botón de copiar de Google.' };
  return { url: u };
}
export function leerDirecciones(carpeta) {
  let t; try { t = fs.readFileSync(path.join(carpeta, 'direccion-secreta.txt'), 'utf8'); } catch { return []; }
  return t.replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#')).map(mirarDireccion);
}
export function leerLlave(carpeta) {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(carpeta, 'google-calendario.json'), 'utf8').replace(/^\uFEFF/, '')), g = j.web || j.installed || j;
    return g.client_id && g.client_secret ? { id: g.client_id, secreto: g.client_secret, vueltas: j.web ? g.redirect_uris || [] : null } : { mala: true };
  } catch (e) { return e.code === 'ENOENT' ? null : { mala: true }; }
}

export function crearCalendario(opciones = {}) {
  const carpeta = path.resolve(opciones.carpeta || carpetaPrivada());
  const proyecto = opciones.proyecto ? path.resolve(opciones.proyecto) : path.dirname(AQUI);
  if (dentro(real(carpeta), real(proyecto))) throw new Error('calendario: la carpeta de las claves no puede estar dentro de la carpeta de la aplicación');
  const zona = opciones.zona && zonaValida(opciones.zona) ? opciones.zona : Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';
  // Solo para las pruebas: un Google de mentira en este mismo ordenador.
  const falso = opciones.googleDePrueba || process.env.CALENDARIO_PRUEBAS_GOOGLE || '';
  if (falso && !/^http:\/\/127\.0\.0\.1:\d+$/.test(falso)) throw new Error('calendario: el Google de pruebas solo puede estar en 127.0.0.1');
  const G = falso ? { autorizar: falso + '/auth', token: falso + '/token', api: falso + '/calendar/v3' }
    : { autorizar: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', api: 'https://www.googleapis.com/calendar/v3' };

  const archivo = n => path.join(carpeta, n);
  const json = n => { try { return JSON.parse(fs.readFileSync(archivo(n), 'utf8')); } catch { return null; } };
  function guardar(n, datos) {
    fs.mkdirSync(carpeta, { recursive: true, mode: 0o700 });
    const tmp = archivo(n + '.' + process.pid + '.tmp');
    fs.writeFileSync(tmp, JSON.stringify(datos), { mode: 0o600 });
    fs.renameSync(tmp, archivo(n));
  }
  const permiso = () => { const p = json('permiso.json'); return p && p.refresh_token ? p : null; };
  const llave = () => leerLlave(carpeta);
  const llaveBuena = () => { const l = llave(); if (!l) throw err(503, 'Falta preparar la conexión con Google: no está la llave.'); if (l.mala) throw err(503, 'El archivo de la llave no vale. Vuelve a descargarlo de Google Cloud («Download JSON»).'); return l; };

  // ---------- solo mirar (iCal) ----------
  const guardados = new Map();   // dirección → { cal, hasta }
  async function bajar(u) {
    const k = u.href, y = guardados.get(k);
    if (y && y.hasta > Date.now()) return y.cal;
    let r, t;
    try {
      r = await fetch(falso ? falso + u.pathname : k, { redirect: 'manual' /* no se sigue a ningún otro sitio */, signal: AbortSignal.timeout(20000) });
      t = r.ok ? await r.text() : '';
    } catch { throw err(502, 'No hay conexión con Google Calendar. Comprueba internet y vuelve a probar.'); }   // el error original lleva la dirección dentro: no se repite
    if (r.status >= 300 && r.status < 400) throw err(502, 'Google manda a otra dirección en vez de dar el calendario. Copia la dirección secreta otra vez.');
    if (r.status === 404 || r.status === 410) throw err(502, 'Google dice que esa dirección ya no existe (se ha restablecido o está mal copiada). Copia la dirección secreta otra vez.');
    if (!r.ok) throw err(502, `Google Calendar no ha contestado bien (${r.status}). Prueba dentro de un rato.`);
    if (t.length > 3e7) throw err(502, 'Ese calendario es demasiado grande.');
    let cal; try { cal = leerIcal(t); } catch (e) { throw err(502, e.message === 'cortado' ? 'El calendario ha llegado a medias. Vuelve a probar.' : 'Esa dirección no devuelve un calendario. Copia la dirección secreta otra vez.'); }
    guardados.set(k, { cal, hasta: Date.now() + 60000 });
    return cal;
  }
  const PALETA = ['#039be5', '#33b679', '#8e24aa', '#f4511e', '#3f51b5', '#f6bf26'];
  async function leerMirando(desde, dias) {
    const dirs = leerDirecciones(carpeta), citas = [], avisos = [], fallos = [], vistas = new Set();
    let bien = 0;
    await Promise.all(dirs.map(async (d, i) => {
      try {
        if (d.error) throw err(400, d.error);
        const cal = await bajar(d.url), r = citasEntre(cal, desde, dias, zona);
        bien++; avisos.push(...r.avisos);
        for (const c of r.citas) citas.push({ ...c, color: PALETA[i % PALETA.length], calendario: cal.nombre || 'Calendario ' + (i + 1), editable: false });
      } catch (e) { if (!e.status) throw e; fallos.push((dirs.length > 1 ? `Línea ${i + 1}: ` : '') + e.message); }
    }));
    if (!bien) throw err(502, fallos.join(' ') || 'Todavía no hay ninguna dirección secreta pegada.');
    const unicas = citas.sort((a, b) => a.orden - b.orden).filter(c => { const k = c.uid + '|' + c.inicio; if (vistas.has(k)) return false; vistas.add(k); return true; });
    return { citas: unicas, avisos: [...new Set([...fallos, ...avisos])] };
  }

  // ---------- mirar y apuntar (la API) ----------
  let pase = null;   // { acceso, caduca }
  async function pedirToken(campos) {
    const l = llaveBuena();
    let r, j;
    try {
      r = await fetch(G.token, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: l.id, client_secret: l.secreto, ...campos }), signal: AbortSignal.timeout(15000) });
      j = await r.json().catch(() => ({}));
    } catch { throw err(502, 'No hay conexión con Google. Comprueba internet y vuelve a probar.'); }
    if (r.ok && j.access_token) return j;
    if (j.error === 'invalid_grant') throw err(409, 'El permiso de Google ha caducado o lo has quitado. Pulsa «Conectar» otra vez. Si te pasa cada 7 días, la llave está en modo de prueba.', { conectar: true });
    if (j.error === 'invalid_client') throw err(503, 'Google no reconoce la llave. Vuelve a descargarla (o crea un secreto nuevo) y guárdala otra vez.');
    throw err(502, `Google no ha dado acceso (${String(j.error || r.status).slice(0, 60)}).`);
  }
  async function acceso() {
    const p = permiso();
    if (!p) throw err(409, 'Conecta tu Google Calendar.', { conectar: true });
    if (pase && pase.de === p.refresh_token && Date.now() < pase.caduca) return pase.acceso;
    const j = await pedirToken({ refresh_token: p.refresh_token, grant_type: 'refresh_token' });
    pase = { de: p.refresh_token, acceso: j.access_token, caduca: Date.now() + ((j.expires_in || 3600) - 120) * 1000 };
    return pase.acceso;
  }
  function errorDeGoogle(status, j) {
    const m = String(j?.error?.message || ''), razones = JSON.stringify(j?.error || {});
    if (/accessNotConfigured|SERVICE_DISABLED|has not been used|is disabled/i.test(razones)) return err(502, 'Falta activar «Google Calendar API» en el proyecto de Google Cloud. Actívala, espera un par de minutos y vuelve a probar.');
    if (/insufficientPermissions|insufficient authentication scopes|SCOPE_INSUFFICIENT/i.test(razones)) return err(409, CASILLA, { conectar: true });
    if (status === 429 || /rateLimitExceeded|userRateLimitExceeded|quotaExceeded/.test(razones)) return err(429, 'Google pide ir más despacio. Espera un minuto.');
    if (/forbiddenForNonOrganizer|requiredAccessLevel/.test(razones)) return err(403, 'Esa cita no la puedes cambiar: la organiza otra persona o el calendario es solo de lectura.');
    if (status === 404 || status === 410) return err(404, 'Esa cita ya no está en Google Calendar.');
    return err(502, `Google ha contestado con un error (${status}: ${m.slice(0, 120) || 'sin explicación'}).`);
  }
  async function google(metodo, ruta, cuerpo, reintento) {
    const t = await acceso();
    let r, j;
    try {
      r = await fetch(G.api + ruta, { method: metodo, headers: { Authorization: 'Bearer ' + t, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined, signal: AbortSignal.timeout(15000) });
      j = r.status === 204 ? {} : await r.json().catch(() => ({}));
    } catch { throw err(502, 'No hay conexión con Google Calendar. Comprueba internet y vuelve a probar.'); }
    if (r.status === 401) { pase = null; if (!reintento) return google(metodo, ruta, cuerpo, true); throw err(409, 'El permiso de Google ya no vale. Pulsa «Conectar» otra vez.', { conectar: true }); }
    if (!r.ok) throw errorDeGoogle(r.status, j);
    return j;
  }
  async function todas(ruta, q) {
    let items = [], pagina = '';
    do {
      const p = new URLSearchParams(q); if (pagina) p.set('pageToken', pagina);
      const j = await google('GET', `${ruta}?${p}`);
      items = items.concat(j.items || []); pagina = j.nextPageToken || '';
    } while (pagina && items.length < 5000);
    return items;
  }
  async function calendarios() {
    const items = await todas('/users/me/calendarList', { maxResults: '250' }), guardada = json('elegidos.json');
    // Si lo guardado no tiene ningún calendario de esta cuenta, es de otra: vale lo que diga Google.
    const elegidos = Array.isArray(guardada) && (!guardada.length || items.some(c => guardada.includes(c.id))) ? guardada : null;
    return items.filter(c => !c.deleted && !c.hidden).map(c => ({ id: c.id, nombre: c.summaryOverride || c.summary || c.id, color: /^#[0-9a-f]{6}$/i.test(c.backgroundColor) ? c.backgroundColor : '#039be5',
      principal: !!c.primary, escribe: c.accessRole === 'owner' || c.accessRole === 'writer', elegido: elegidos ? elegidos.includes(c.id) : !!(c.primary || c.selected) }))
      .sort((a, b) => b.principal - a.principal || b.escribe - a.escribe || a.nombre.localeCompare(b.nombre, 'es'));
  }
  const sePuede = (e, cal) => !!(cal && cal.escribe && (!e.eventType || e.eventType === 'default') && (e.organizer?.self || e.guestsCanModify || e.organizer?.email === cal.id));
  function normal(e, cal) {
    const todoElDia = !e.start.dateTime, local = x => textoPared(aPared(Date.parse(x), zona));
    return { id: e.id, calId: cal.id, uid: e.iCalUID || e.id, titulo: e.summary || (e.visibility === 'private' ? 'Ocupado' : '(sin título)'), lugar: e.location || '', todoElDia,
      inicio: todoElDia ? e.start.date : local(e.start.dateTime), fin: todoElDia ? e.end.date : local(e.end.dateTime), orden: todoElDia ? numDia(e.start.date) * 864e5 : Date.parse(e.start.dateTime),
      color: cal.color, calendario: cal.nombre, editable: sePuede(e, cal), repite: !!e.recurringEventId, invitados: (e.attendees || []).filter(a => !a.self && !a.resource).length };
  }
  const limite = n => new Date(aInstante(n * 864e5, zona)).toISOString();
  async function leerApuntando(desde, dias) {
    const lista = await calendarios(), pedidos = lista.filter(c => c.elegido), d0 = numDia(desde);
    const q = { timeMin: limite(d0), timeMax: limite(d0 + dias), singleEvents: 'true', orderBy: 'startTime', maxResults: '2500' };
    const avisos = []; let ultimo = null, mal = 0;
    const leidos = await Promise.all(pedidos.map(c => todas(`/calendars/${encodeURIComponent(c.id)}/events`, q)
      .then(items => ({ c, items }), e => { if (e.extra) throw e; ultimo = e; mal++; avisos.push(`No se ha podido leer «${c.nombre}».`); return { c, items: [] }; })));
    if (pedidos.length && mal === pedidos.length) throw ultimo;
    const citas = [], vistas = new Map();
    for (const { c, items } of leidos) for (const e of items) {
      if (e.status === 'cancelled' || !e.start || !e.end) continue;
      const x = normal(e, c), k = x.uid + '|' + x.inicio, ya = vistas.get(k);
      if (!ya) { vistas.set(k, x); citas.push(x); } else if (!ya.editable && x.editable) Object.assign(ya, x);
    }
    if (!pedidos.length) avisos.push('No has elegido ningún calendario.');
    return { citas: citas.sort((a, b) => a.orden - b.orden), avisos };
  }

  // ---------- crear, mover, renombrar, borrar: siempre sin avisar a los invitados ----------
  function horas(b, todoElDia) {
    if (todoElDia) {
      const d = /^\d{4}-\d{2}-\d{2}$/;
      if (!d.test(b.inicio) || !d.test(b.fin) || !(numDia(b.fin) > numDia(b.inicio))) throw err(400, 'Esas fechas no valen: el último día no puede ser antes del primero.');
      return { start: { date: b.inicio }, end: { date: b.fin } };
    }
    const d = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    if (!d.test(b.inicio) || !d.test(b.fin) || !(Date.parse(b.fin + 'Z') > Date.parse(b.inicio + 'Z'))) throw err(400, 'Esas horas no valen: la cita tiene que acabar después de empezar.');
    return { start: { dateTime: b.inicio + ':00', timeZone: zona }, end: { dateTime: b.fin + ':00', timeZone: zona } };
  }
  const titulo = b => { const t = String(b.titulo || '').trim(); if (!t) throw err(400, 'Falta el nombre de la cita.'); return t.slice(0, 500); };
  async function cambiar(b) {
    if (!['crear', 'mover', 'renombrar', 'borrar'].includes(b.accion)) throw err(400, 'No sé hacer eso.');
    const lista = await calendarios(), q = '?sendUpdates=none';
    if (b.accion === 'crear') {
      const cal = lista.find(c => c.principal); if (!cal) throw err(400, 'No encuentro tu calendario principal.');
      const e = await google('POST', `/calendars/${encodeURIComponent(cal.id)}/events${q}`, { summary: titulo(b), ...horas(b, !!b.todoElDia) });
      return { cita: normal(e, cal) };
    }
    const cal = lista.find(c => c.id === b.calId);
    if (!cal || typeof b.id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(b.id)) throw err(400, 'Esa cita no la encuentro.');
    const ruta = `/calendars/${encodeURIComponent(cal.id)}/events/${encodeURIComponent(b.id)}`;
    const e = await google('GET', ruta);
    if (e.status === 'cancelled') throw err(404, 'Esa cita ya no está en Google Calendar.');
    if (!sePuede(e, cal)) throw err(403, 'Esa cita no la puedes cambiar: la organiza otra persona o el calendario es solo de lectura.');
    if (b.accion === 'borrar') { await google('DELETE', ruta + q); return { borrada: b.id }; }
    const cuerpo = b.accion === 'mover' ? horas(b, !e.start.dateTime) : { summary: titulo(b) };
    return { cita: normal(await google('PATCH', ruta + q, cuerpo), cal) };
  }

  // ---------- «Conectar» ----------
  const inicios = new Map();   // state → { vuelta, verificador, hasta }
  const vueltaDe = req => 'http://' + req.headers.host.toLowerCase() + RUTA + '/vuelta';
  function conectar(vuelta) {
    const l = llaveBuena();
    for (const [k, v] of inicios) if (v.hasta < Date.now()) inicios.delete(k);
    const state = crypto.randomBytes(24).toString('base64url'), verificador = crypto.randomBytes(48).toString('base64url');
    inicios.set(state, { vuelta, verificador, hasta: Date.now() + 10 * 60000 });
    return G.autorizar + '?' + new URLSearchParams({ client_id: l.id, redirect_uri: vuelta, response_type: 'code', scope: P_EVENTOS + ' ' + P_LISTA, access_type: 'offline', prompt: 'consent', state,
      code_challenge: crypto.createHash('sha256').update(verificador).digest('base64url'), code_challenge_method: 'S256' });
  }
  async function volver(vuelta, p) {
    const i = inicios.get(p.get('state') || ''); inicios.delete(p.get('state') || '');
    if (!i || i.hasta < Date.now() || i.vuelta !== vuelta) throw err(400, 'La conexión ha caducado. Pulsa «Conectar» otra vez.');
    const e = p.get('error');
    if (e === 'access_denied') throw err(400, 'No has dado permiso, así que no se ha conectado nada.');
    if (e || !p.get('code')) throw err(400, `Google no ha dado permiso (${String(e || 'sin código').slice(0, 60)}).`);
    const t = await pedirToken({ code: p.get('code'), grant_type: 'authorization_code', redirect_uri: vuelta, code_verifier: i.verificador });
    const dados = String(t.scope || '').split(' ');
    if (!dados.includes(P_EVENTOS) || !dados.includes(P_LISTA)) throw err(400, CASILLA);
    if (!t.refresh_token) throw err(400, 'Google no ha dado un permiso duradero. Pulsa «Conectar» otra vez.');
    let r, j;
    try { r = await fetch(G.api + '/users/me/calendarList?maxResults=250', { headers: { Authorization: 'Bearer ' + t.access_token }, signal: AbortSignal.timeout(15000) }); j = await r.json().catch(() => ({})); }
    catch { throw err(502, 'No hay conexión con Google. Pulsa «Conectar» otra vez.'); }
    if (!r.ok) throw errorDeGoogle(r.status, j);
    guardar('permiso.json', { refresh_token: t.refresh_token, cuenta: String((j.items || []).find(c => c.primary)?.id || ''), desde: new Date().toISOString() });
    pase = null;
  }

  // ---------- HTTP ----------
  const CABECERAS = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin' };
  const responder = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', ...CABECERAS }); res.end(JSON.stringify(obj)); };
  const irA = (res, a) => { res.writeHead(302, { Location: a, ...CABECERAS }); res.end(); };
  const escapar = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const volverA = /^\/(?!\/)/.test(opciones.volverA || '') ? opciones.volverA : '/';
  function aviso(res, code, t) {
    res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8', ...CABECERAS });
    res.end(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Calendario</title><body style="font:16px/1.5 system-ui,sans-serif;max-width:440px;margin:18vh auto;padding:0 20px;text-align:center;color:#171213;background:#fff"><p>${escapar(t)}</p><p><a href="${escapar(volverA)}" style="color:inherit">Volver</a></p>`);
  }
  function cuerpo(req) {
    if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);   // ya leído por express.json()
    return new Promise((ok, mal) => {
      let b = ''; req.on('data', c => { b += c; if (b.length > 1e5) { mal(err(413, 'Demasiado largo.')); req.destroy(); } });
      req.on('end', () => { try { const j = JSON.parse(b || '{}'); ok(j && typeof j === 'object' ? j : {}); } catch { mal(err(400, 'No lo he entendido.')); } });
      req.on('error', mal);
    });
  }
  function estado(req) {
    const l = llave(), p = permiso(), dirs = leerDirecciones(carpeta), vuelta = vueltaDe(req);
    return { zona, hoy: isoDia(Math.floor(aPared(Date.now(), zona) / 864e5)), llave: !!l && !l.mala, llaveMala: !!l?.mala, vuelta,
      vueltaSinApuntar: !!(l && !l.mala && l.vueltas && !l.vueltas.includes(vuelta)), conectado: !!(p && l && !l.mala), cuenta: p?.cuenta || null, direcciones: dirs.length, archivo: carpeta.replace(os.homedir(), '~') };
  }

  // Devuelve true si la petición era del calendario (y ya está contestada).
  async function manejar(req, res) {
    let url; try { url = new URL(req.originalUrl || req.url, 'http://x'); } catch { return false; }
    const ruta = url.pathname.replace(/\/$/, '');
    if (ruta !== RUTA && !ruta.startsWith(RUTA + '/')) return false;
    const sub = ruta.slice(RUTA.length), get = req.method === 'GET', post = req.method === 'POST', pagina = get && (sub === '/conectar' || sub === '/vuelta');
    try {
      // Solo este ordenador: ni otro de la red, ni una web publicada, ni un nombre raro que apunte aquí.
      const de = String(req.socket?.remoteAddress || '');
      if (!/^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/.test(de) || !DE_AQUI.test(String(req.headers.host || '').toLowerCase()) || req.headers['x-forwarded-for'] || req.headers.forwarded)
        throw err(403, 'El calendario solo se enseña en tu propio ordenador (http://localhost).');
      // Lo que cambia algo tiene que salir de tu propia página.
      if (!get && (String(req.headers.origin || '').toLowerCase() !== 'http://' + req.headers.host.toLowerCase() || !String(req.headers['content-type'] || '').startsWith('application/json'))) throw err(403, 'Petición rechazada: no viene de tu página.');
      if (get && sub === '/conectar' && req.headers['sec-fetch-site'] === 'cross-site') throw err(403, 'Pulsa «Conectar» desde tu propia página.');
      if (get && (sub === '/pantalla.js' || sub === '/pantalla.css')) {
        res.writeHead(200, { 'Content-Type': (sub.endsWith('js') ? 'text/javascript' : 'text/css') + '; charset=utf-8', ...CABECERAS });
        res.end(fs.readFileSync(path.join(AQUI, sub.slice(1))));
      }
      else if (get && sub === '/estado') responder(res, 200, estado(req));
      else if (get && sub === '') {
        const e = estado(req), dia = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('dia')) && !Number.isNaN(numDia(url.searchParams.get('dia'))) ? url.searchParams.get('dia') : e.hoy;
        const n = numDia(dia), desde = isoDia(n - ((((n + 3) % 7) + 7) % 7));   // el lunes de esa semana
        if (e.conectado) responder(res, 200, { desde, modo: 'apuntar', ...(await leerApuntando(desde, 7)) });
        else if (e.direcciones) responder(res, 200, { desde, modo: 'mirar', ...(await leerMirando(desde, 7)) });
        else responder(res, 200, { desde, modo: 'nada', citas: [], avisos: [] });
      }
      else if (get && sub === '/lista') responder(res, 200, { calendarios: await calendarios() });
      else if (get && sub === '/conectar') irA(res, conectar(vueltaDe(req)));
      else if (get && sub === '/vuelta') { await volver(vueltaDe(req), url.searchParams); irA(res, volverA); }
      else if (post && sub === '/cambiar') responder(res, 200, await cambiar(await cuerpo(req)));
      else if (post && sub === '/elegir') { const b = await cuerpo(req); if (!Array.isArray(b.ids)) throw err(400, 'No lo he entendido.'); guardar('elegidos.json', b.ids.filter(x => typeof x === 'string').slice(0, 50)); responder(res, 200, { ok: true }); }
      else if (post && sub === '/desconectar') { fs.rmSync(archivo('permiso.json'), { force: true }); pase = null; responder(res, 200, { ok: true }); }
      else responder(res, 404, { error: 'No existe.' });
    } catch (e) {
      if (!e.status) console.error('calendario: fallo interno (' + (e.code || e.name) + ')');
      if (res.headersSent) { try { res.end(); } catch {} }
      else if (pagina) aviso(res, e.status || 500, e.status ? e.message : 'Algo ha fallado.');
      else responder(res, e.status || 500, { error: e.status ? e.message : 'Algo ha fallado.', ...e.extra });
    }
    return true;
  }
  return { manejar, carpeta, zona };
}
