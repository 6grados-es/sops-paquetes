// ical.mjs — entiende un calendario iCal (.ics) y saca las citas de unos días. Sin dependencias.
// Las horas salen ya en la zona de quien mira. Lo que no entiende, lo avisa; no se lo inventa.

const DIA = 864e5;
const SEMANA = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
// Nombres de zona de Windows que pueden llegar en invitaciones hechas con Outlook.
const ZONAS_WINDOWS = { 'Romance Standard Time': 'Europe/Paris', 'W. Europe Standard Time': 'Europe/Berlin', 'Central Europe Standard Time': 'Europe/Budapest', 'Central European Standard Time': 'Europe/Warsaw',
  'GMT Standard Time': 'Europe/London', 'Greenwich Standard Time': 'Atlantic/Reykjavik', 'Eastern Standard Time': 'America/New_York', 'Central Standard Time': 'America/Chicago',
  'Mountain Standard Time': 'America/Denver', 'Pacific Standard Time': 'America/Los_Angeles', 'SA Pacific Standard Time': 'America/Bogota', 'Argentina Standard Time': 'America/Argentina/Buenos_Aires',
  'Central Standard Time (Mexico)': 'America/Mexico_City', 'UTC': 'UTC' };

const formatos = new Map();
function formato(zona) {
  if (!formatos.has(zona)) formatos.set(zona, new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  return formatos.get(zona);
}
export function zonaValida(zona) { try { formato(zona); return true; } catch { return false; } }

// «Hora de pared» = la que marca el reloj de una zona, guardada como si fuera UTC.
export function aPared(instante, zona) {
  const p = {}; for (const x of formato(zona).formatToParts(new Date(instante))) p[x.type] = +x.value;
  return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
}
export function aInstante(pared, zona) {
  const antes = aPared(pared - DIA, zona) - (pared - DIA), despues = aPared(pared + DIA, zona) - (pared + DIA);
  const valen = [pared - antes, pared - despues].filter(t => aPared(t, zona) === pared);
  // Hora repetida (octubre): la primera. Hora que no existe (marzo): se corre hacia delante.
  return valen.length ? Math.min(...valen) : pared - antes;
}
export const isoDia = n => new Date(n * DIA).toISOString().slice(0, 10);
export const numDia = iso => Math.floor(Date.parse(iso + 'T00:00:00Z') / DIA);
export const textoPared = ms => new Date(ms).toISOString().slice(0, 16);

// ---------- leer el archivo ----------
function linea(l) {
  let i = 0, comillas = false;
  const cortes = [];
  for (; i < l.length; i++) {
    const c = l[i];
    if (c === '"') comillas = !comillas;
    else if (!comillas && c === ';') cortes.push(i);
    else if (!comillas && c === ':') break;
  }
  if (i === l.length) return null;
  const limites = [...cortes, i], params = {};
  for (let k = 0; k < cortes.length; k++) {
    const trozo = l.slice(limites[k] + 1, limites[k + 1]), igual = trozo.indexOf('=');
    if (igual > 0) params[trozo.slice(0, igual).toUpperCase()] = trozo.slice(igual + 1).replace(/^"|"$/g, '');
  }
  return { nombre: l.slice(0, limites[0]).toUpperCase(), params, valor: l.slice(i + 1) };
}
const texto = v => String(v || '').replace(/\\([nN,;\\])/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c));

export function leerIcal(contenido) {
  const lineas = String(contenido).replace(/^\uFEFF/, '').replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  if (!lineas.some(l => l.trim() === 'BEGIN:VCALENDAR')) throw new Error('no-es-calendario');
  if (!lineas.some(l => l.trim() === 'END:VCALENDAR')) throw new Error('cortado');
  const cal = { nombre: '', zona: '', eventos: [] }, pila = [];
  let ev = null;
  for (const l of lineas) {
    const p = linea(l); if (!p) continue;
    if (p.nombre === 'BEGIN') { pila.push(p.valor.toUpperCase()); if (p.valor.toUpperCase() === 'VEVENT') ev = { exdate: [], rdate: [] }; continue; }
    if (p.nombre === 'END') { if (pila.pop() === 'VEVENT' && ev) { cal.eventos.push(ev); ev = null; } continue; }
    const donde = pila[pila.length - 1];
    if (donde === 'VCALENDAR') { if (p.nombre === 'X-WR-CALNAME') cal.nombre = texto(p.valor); if (p.nombre === 'X-WR-TIMEZONE') cal.zona = p.valor.trim(); continue; }
    if (donde !== 'VEVENT' || !ev) continue;   // las alarmas de dentro de la cita no cuentan
    if (p.nombre === 'EXDATE' || p.nombre === 'RDATE') ev[p.nombre.toLowerCase()].push(p);
    else if (['UID', 'SUMMARY', 'LOCATION', 'DTSTART', 'DTEND', 'DURATION', 'RRULE', 'RECURRENCE-ID', 'STATUS', 'SEQUENCE'].includes(p.nombre)) ev[p.nombre] = p;
  }
  return cal;
}

// ---------- fechas ----------
function fecha(valor, params, zonaCal, avisos) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(String(valor).trim());
  if (!m) return null;
  const pared = Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  if (!m[4]) return { dia: true, n: Math.floor(pared / DIA) };
  let zona = m[7] ? 'UTC' : zonaCal;
  if (!m[7] && params.TZID) {
    const t = params.TZID.replace(/^\/[^/]+\/[^/]+\//, '');
    if (zonaValida(t)) zona = t; else if (ZONAS_WINDOWS[t]) zona = ZONAS_WINDOWS[t];
    else avisos.add(`No conozco la zona horaria «${t.slice(0, 60)}»: esa cita puede salir a otra hora.`);
  }
  return { dia: false, pared, zona, instante: aInstante(pared, zona) };
}
function duracion(v) {
  const m = /^\+?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(String(v || '').trim());
  if (!m) return null;
  return (+(m[1] || 0) * 7 + +(m[2] || 0)) * DIA + +(m[3] || 0) * 36e5 + +(m[4] || 0) * 6e4 + +(m[5] || 0) * 1e3;
}

// ---------- repeticiones ----------
const diaSemana = n => (((n + 4) % 7) + 7) % 7;   // 0 = domingo
const partes = n => { const d = new Date(n * DIA); return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()]; };
const inicioMes = (a, m) => Math.floor(Date.UTC(a, m, 1) / DIA);

function diasDeRango(desde, hasta, byday) {   // los «2TU», «-1FR» o «MO» dentro de un mes o de un año
  const out = [];
  for (const b of byday) {
    const todos = []; for (let d = desde; d < hasta; d++) if (diaSemana(d) === b.dia) todos.push(d);
    if (!b.ord) out.push(...todos);
    else { const d = todos[b.ord > 0 ? b.ord - 1 : todos.length + b.ord]; if (d !== undefined) out.push(d); }
  }
  return out;
}
function diasDelMes(a, m, r, diaInicio) {
  const primero = inicioMes(a, m), siguiente = inicioMes(a, m + 1), largo = siguiente - primero;
  const porNumero = r.bymonthday && r.bymonthday.map(x => (x > 0 ? x : largo + x + 1)).filter(x => x >= 1 && x <= largo).map(x => primero + x - 1);
  if (r.byday) { const s = diasDeRango(primero, siguiente, r.byday); return porNumero ? s.filter(d => porNumero.includes(d)) : s; }
  if (porNumero) return porNumero;
  return diaInicio <= largo ? [primero + diaInicio - 1] : [];   // el 31 no existe todos los meses: ese mes no sale
}

function regla(rrule) {
  const r = {}; for (const t of rrule.split(';')) { const [k, v] = t.split('='); if (k && v !== undefined) r[k.toUpperCase()] = v.toUpperCase(); }
  if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(r.FREQ) || r.BYWEEKNO || r.BYYEARDAY || r.BYHOUR || r.BYMINUTE || r.BYSECOND) return null;
  const num = v => (v ? v.split(',').map(Number) : null);
  const byday = r.BYDAY ? r.BYDAY.split(',').map(x => { const m = /^([+-]?\d+)?([A-Z]{2})$/.exec(x.trim()); return m && SEMANA.includes(m[2]) ? { ord: +(m[1] || 0), dia: SEMANA.indexOf(m[2]) } : null; }) : null;
  if (byday && byday.includes(null)) return null;
  return { freq: r.FREQ, cada: Math.max(1, +r.INTERVAL || 1), veces: r.COUNT ? +r.COUNT : null, hasta: r.UNTIL || null, byday, bymonthday: num(r.BYMONTHDAY), bymonth: num(r.BYMONTH), bysetpos: num(r.BYSETPOS), wkst: Math.max(0, SEMANA.indexOf(r.WKST || 'MO')) };
}

// Los días de la serie, en orden, a partir del primero (que siempre cuenta) y hasta el día `tope`.
function* diasDeSerie(r, primero, tope) {
  yield primero;
  const [a0, m0, d0] = partes(primero);
  for (let k = 0; k < 200000; k++) {
    let dias = [], desde;
    if (r.freq === 'DAILY') {
      desde = primero + k * r.cada;
      const [a, m, d] = partes(desde), largo = inicioMes(a, m + 1) - inicioMes(a, m);
      const vale = (!r.byday || r.byday.some(b => b.dia === diaSemana(desde))) && (!r.bymonthday || r.bymonthday.some(x => (x > 0 ? x : largo + x + 1) === d));
      dias = vale ? [desde] : [];
    } else if (r.freq === 'WEEKLY') {
      desde = primero - ((diaSemana(primero) - r.wkst + 7) % 7) + 7 * k * r.cada;
      dias = (r.byday ? r.byday.map(b => b.dia) : [diaSemana(primero)]).map(x => desde + ((x - r.wkst + 7) % 7));
    } else if (r.freq === 'MONTHLY') {
      const total = a0 * 12 + m0 + k * r.cada, a = Math.floor(total / 12), m = total % 12;
      desde = inicioMes(a, m); dias = diasDelMes(a, m, r, d0);
    } else {
      const a = a0 + k * r.cada; desde = inicioMes(a, 0);
      if (r.byday && !r.bymonth && !r.bymonthday) dias = diasDeRango(desde, inicioMes(a + 1, 0), r.byday);
      else for (const m of r.bymonth ? r.bymonth.map(x => x - 1) : r.bymonthday ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : [m0]) dias.push(...diasDelMes(a, m, r, d0));
    }
    if (desde > tope) return;
    if (r.bymonth && r.freq !== 'YEARLY') dias = dias.filter(d => r.bymonth.includes(partes(d)[1] + 1));
    dias = [...new Set(dias)].sort((x, y) => x - y);
    if (r.bysetpos) dias = [...new Set(r.bysetpos.map(p => dias[p > 0 ? p - 1 : dias.length + p]).filter(d => d !== undefined))].sort((x, y) => x - y);
    for (const d of dias) if (d > primero) yield d;
  }
}

// ---------- las citas de unos días ----------
// desde: 'AAAA-MM-DD'; dias: cuántos; zona: la de quien mira.
export function citasEntre(cal, desde, dias, zona) {
  const avisos = new Set(), citas = [];
  const zonaCal = zonaValida(cal.zona) ? cal.zona : zona;
  const d0 = numDia(desde), d1 = d0 + dias;
  const t0 = aInstante(d0 * DIA, zona), t1 = aInstante(d1 * DIA, zona);
  const clave = f => (f.dia ? 'D' + f.n : 'T' + f.instante);

  const series = new Map();   // UID → { maestra, cambios }
  let rotas = 0, n = 0;
  for (const e of cal.eventos) {
    const uid = e.UID?.valor || 'sin-uid-' + n++;
    if (!series.has(uid)) series.set(uid, { maestra: null, cambios: new Map() });
    const s = series.get(uid), seq = +(e.SEQUENCE?.valor || 0);
    if (e['RECURRENCE-ID']) {
      const f = fecha(e['RECURRENCE-ID'].valor, e['RECURRENCE-ID'].params, zonaCal, avisos);
      if (f && (!s.cambios.has(clave(f)) || seq >= s.cambios.get(clave(f)).seq)) s.cambios.set(clave(f), { e, seq });
    } else if (!s.maestra || seq >= +(s.maestra.SEQUENCE?.valor || 0)) s.maestra = e;
  }

  const meter = (uid, e, ini, fin, cual) => {
    const base = { id: uid + '|' + cual, uid, titulo: texto(e.SUMMARY?.valor).trim() || '(sin título)', lugar: texto(e.LOCATION?.valor).trim(), repite: cual !== 'unica' };
    if (ini.dia) {
      const f = Math.max(fin.n, ini.n + 1);
      if (ini.n < d1 && f > d0) citas.push({ ...base, todoElDia: true, inicio: isoDia(ini.n), fin: isoDia(f), orden: ini.n * DIA });
    } else if (ini.instante < t1 && (fin.instante > t0 || ini.instante >= t0)) {
      citas.push({ ...base, todoElDia: false, inicio: textoPared(aPared(ini.instante, zona)), fin: textoPared(aPared(fin.instante, zona)), orden: ini.instante });
    }
  };
  const extremos = e => {
    const ini = e.DTSTART && fecha(e.DTSTART.valor, e.DTSTART.params, zonaCal, avisos);
    if (!ini) return null;
    const fin = e.DTEND && fecha(e.DTEND.valor, e.DTEND.params, zonaCal, avisos);
    const dur = e.DURATION ? duracion(e.DURATION.valor) : null;
    if (ini.dia) return { ini, largo: fin?.dia ? fin.n - ini.n : dur ? Math.round(dur / DIA) : 1 };
    return { ini, largo: fin && !fin.dia ? Math.max(0, fin.instante - ini.instante) : dur || 0 };
  };
  const acaba = (ini, largo) => (ini.dia ? { dia: true, n: ini.n + largo } : { dia: false, instante: ini.instante + largo });
  const cancelada = e => e.STATUS?.valor.trim().toUpperCase() === 'CANCELLED';

  for (const [uid, s] of series) {
    for (const [cual, c] of s.cambios) {   // una vez suelta movida o renombrada: manda ella, caiga donde caiga
      if (cancelada(c.e)) continue;
      const x = extremos(c.e); if (x) meter(uid, c.e, x.ini, acaba(x.ini, x.largo), cual); else rotas++;
    }
    const e = s.maestra; if (!e || cancelada(e)) continue;
    const x = extremos(e); if (!x) { rotas++; continue; }
    const { ini, largo } = x;
    const quitadas = new Set();
    for (const p of e.exdate) for (const v of p.valor.split(',')) { const f = fecha(v, p.params, zonaCal, avisos); if (f) quitadas.add(clave(f)); }
    const ya = new Set();
    const una = (oc, cual) => {
      const k = clave(oc), porDia = !oc.dia && quitadas.has('D' + Math.floor(aPared(oc.instante, ini.zona) / DIA));
      if (ya.has(k)) return; ya.add(k);
      if (!quitadas.has(k) && !porDia && !s.cambios.has(k)) meter(uid, e, oc, acaba(oc, largo), cual);
    };
    let r = null;
    if (e.RRULE) { r = regla(e.RRULE.valor); if (!r) avisos.add(`No entiendo cómo se repite «${(texto(e.SUMMARY?.valor) || 'una cita').slice(0, 60)}»: solo sale la primera vez. Mírala en Google Calendar.`); }
    if (!r) una(ini, e.RRULE || e.rdate.length ? clave(ini) : 'unica');
    else {
      const primero = ini.dia ? ini.n : Math.floor(ini.pared / DIA), hora = ini.dia ? 0 : ini.pared - primero * DIA;
      const lim = r.hasta && fecha(r.hasta, {}, ini.dia ? zonaCal : ini.zona, avisos);
      const tope = d1 + 2;
      // Las veces que acaban mucho antes de esta semana solo se cuentan: calcularles la hora tarda segundos en calendarios viejos.
      const util = d0 - Math.ceil(ini.dia ? largo : largo / DIA) - 3;
      let vez = 0;
      for (const d of diasDeSerie(r, primero, tope)) {
        if (d > tope) break;
        if (d < util) { if (r.veces !== null && vez >= r.veces) break; vez++; continue; }
        const oc = ini.dia ? { dia: true, n: d } : { dia: false, instante: aInstante(d * DIA + hora, ini.zona) };
        if (lim && vez > 0 && (lim.dia ? d > lim.n : ini.dia ? d > Math.floor(lim.pared / DIA) : oc.instante > lim.instante)) break;
        if (r.veces !== null && vez >= r.veces) break;
        vez++;
        una(oc, clave(oc));
      }
    }
    for (const p of e.rdate) for (const v of p.valor.split(',')) { const f = fecha(v.split('/')[0], p.params, zonaCal, avisos); if (f && f.dia === ini.dia) una(f, clave(f)); }
  }
  if (rotas) avisos.add(rotas === 1 ? 'Hay 1 cita que no se ha podido leer.' : `Hay ${rotas} citas que no se han podido leer.`);
  citas.sort((a, b) => a.orden - b.orden || a.titulo.localeCompare(b.titulo, 'es'));
  return { citas, avisos: [...avisos] };
}
