// El dato crudo del uso de la web, sin saber quién es nadie: solo totales por día, salvo los ratones (abajo). No interpreta nada y vale para cualquier web.
//   GET  /api/uso?estado                → si la web tiene que medir y cómo (lo lee uso-medir.js)
//   POST /api/uso                       → 204: suma lo de una página vista
//   GET  /api/uso?mapa                  → el mapa de la web (nombres de páginas, partes y botones), para el panel
//   GET  /api/uso?desde=…&hasta=…       → el dato crudo entre dos días, solo con la llave (cabecera x-llave)
//   GET  /api/uso?ratones&desde=…&hasta=… → el camino del ratón de las 60 últimas visitas que dijeron que sí, con la misma llave
//   GET  /api/uso?ratones&movil&desde=…   → lo mismo, el del dedo en los móviles
//   GET  /api/uso?medir · ?panel · ?archivo=… → en una aplicación, el guion que mide y el panel salen también de aquí (archivos.mjs)
// Los ratones, apagados de serie: solo con USO_RATON=si y USO_RECORRIDO=si, los dos. Aquí ya no son totales: se guarda el camino del ratón,
// o del dedo, de cada visita, solo en la portada del mapa y solo de quien dice que sí a un aviso que lo cuenta (uso-medir.js).
// No lee ni guarda la IP, y no apunta en ningún registro lo que llega.
//
// Cómo se guarda: un hash por día, «uso:d:AAAA-MM-DD». Cada campo es un total: «móvil página qué clave n|v|t».
//   qué       página        clave              n                 v (visitas)             t (décimas de segundo)
//   visita    donde entra   ''                 visitas           —                       —
//   hora      *             0 a 23             visitas           —                       —
//   origen    *             google, instagram… visitas           cuántas llegan al final —
//   vista     la página     ''                 veces vista       en cuántas visitas      tiempo en la página
//   bloque    la página     el trozo           veces que se llega en cuántas se para    tiempo con el trozo a la vista
//   clic      la página     trozo|a dónde      clics o toques    en cuántas visitas      —
//   destino   *             a dónde            clics o toques    en cuántas visitas      —
//   camino    de qué página a qué página       veces             —                       —
//   hecho     *             lo que avisa la web veces            en cuántas visitas      —
//   grupo     *             el grupo del mapa  visitas que hicieron algo de esa lista
//   sin-gesto *             ''                 páginas abiertas sin tocar nada: no son una visita
//
// Los ratones van aparte: una lista por día, «uso:r:AAAA-MM-DD», con un trozo de visita en cada línea. Se borra sola a los 30 días.
import { createHash, timingSafeEqual } from 'node:crypto';
import MAPA from './_uso-mapa.mjs';
import NOMBRES_WEB from './_uso-nombres.mjs';
const ARCHIVOS = null;   // en una aplicación, poner.mjs lo cambia por los archivos del panel

// «producto/*»: las direcciones con algo variable dentro. En una aplicación valen también las que se escriban a mano en el mapa
const DEL_MAPA = ARCHIVOS ? MAPA.paginas.map((x) => x[0]) : [];
const RUTAS = [...new Set([...(NOMBRES_WEB.rutas || []), ...DEL_MAPA.filter((p) => p.includes('*'))])];
const PAGINAS = new Set([...NOMBRES_WEB.paginas, ...RUTAS, ...DEL_MAPA]), NOMBRES = new Set([...NOMBRES_WEB.nombres, ...(ARCHIVOS ? [...MAPA.partes.bloques.map((x) => x[0]), ...Object.keys(MAPA.comunes || {})] : [])]), FUERA = new Set([...NOMBRES_WEB.fuera, 'wa.me']);
// de dónde viene la visita: del nombre de la web solo se guarda en cuál de estas cae
const ORIGEN = [['ia', /chatgpt|openai|claude|perplexity|gemini|copilot/], ['correo', /mail|newsletter|correo/], ['google', /google|gclid/], ['otros-buscadores', /bing|duckduckgo|ecosia|yahoo|qwant|brave/], ['instagram', /instagram|^ig$/], ['facebook', /facebook|^fb$|fb\.me/], ['tiktok', /tiktok/], ['whatsapp', /whatsapp|wa\.me/], ['youtube', /youtube|youtu\.be/], ['cartel', /^qr$|cartel|tarjeta/]];
const origen = (v) => (!v ? 'directo' : (ORIGEN.find((o) => o[1].test(v)) || ['otra-web'])[0]);
const ETIQUETAS = new Set('a address article aside body button canvas dd details div dl dt figure figcaption footer form h1 h2 h3 h4 header hr iframe img input label li main nav ol option p path picture section select small source span strong b i em summary svg textarea ul video'.split(' '));
const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|^whatsapp|pingdom|monitor|curl|wget|python|node/i;
const GUARDA = 750 * 86400;   // los días se borran solos antes de los 25 meses
const MAX_DIAS = 400;
const GUARDA_RATON = 30 * 86400, TROZOS = 1000, VISITAS = 60, PESA = 3e6;   // trozos guardados al día, visitas que se enseñan y letras que caben en una respuesta

const entero = (v, max) => { const n = Math.floor(Number(v)); return n > 0 ? Math.min(n, max) : 0; };
// Lo que manda el navegador no se cree: solo nombres que están en el código de la web, y números con tope. Lo desconocido se
// cuenta como «otra» u «otro»: así una página nueva no se pierde y nunca entra un texto suelto.
const texto = (v) => (typeof v === 'string' ? v : '');
const casaRuta = (r, p) => { if (r === 'cualquiera') return true; const a = r.split('/'), b = p.split('/'); return (a.at(-1) === '*' ? b.length >= a.length : b.length === a.length) && a.every((x, i) => x === '*' || x === b[i]); };
const pag = (v) => RUTAS.find((r) => casaRuta(r, v)) || (PAGINAS.has(v) ? v : 'otra');
const nom = (v) => { const s = v.replace(/-\d{1,2}$/, ''); return NOMBRES.has(v) || ETIQUETAS.has(v) || NOMBRES.has(s) || ETIQUETAS.has(s) ? v : 'otro'; };
const donde = (v) => {
  if (v === '>tel:' || v === '>mail:' || v === '>fuera') return v;
  if (v[0] === '>' && v.includes('.')) return FUERA.has(v.slice(1)) ? v : '>fuera';
  if (v[0] === '>') return '>' + pag(v.slice(1));
  return v[0] === '#' || v[0] === '!' ? v[0] + nom(v.slice(1)) : '';
};
const HECHOS = new Set(MAPA.hechos || []), GRUPOS = MAPA.grupos || {};
const CLAVE = {
  visita: () => '', vista: () => '', 'sin-gesto': () => '', hora: () => '',
  bloque: nom, camino: pag, destino: donde, origen,
  clic: (k) => { const [b, a, mas] = k.split('|'); return a && mas === undefined && donde(a) ? nom(b) + '|' + donde(a) : null; },
  hecho: (k) => (HECHOS.has(k) ? k : null),
  grupo: (k) => (Object.hasOwn(GRUPOS, k) ? k : null),
};
const DE_TODA = new Set(['hora', 'origen', 'destino', 'hecho', 'grupo', 'sin-gesto']);

export function ahora(cuando = new Date()) { // el día y la hora de la web, no los del aparato de quien visita
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: MAPA.zona || 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(cuando).map((x) => [x.type, x.value]));
  return { dia: p.year + '-' + p.month + '-' + p.day, hora: String(Number(p.hour)), minuto: p.hour + ':' + p.minute };
}

// De lo que llega a los totales que hay que sumar: { 'm p q k n': cuánto }
export function limpia(b, hora) {
  const suma = {};
  if (!b || typeof b !== 'object') return suma;
  const m = b.m === 1 ? 1 : 0;
  for (const f of (Array.isArray(b.f) ? b.f : []).slice(0, 150)) {
    if (!Array.isArray(f) || !Object.hasOwn(CLAVE, texto(f[1]))) continue;
    const q = f[1], k = CLAVE[q](texto(f[2])), una = ['visita', 'hora', 'origen', 'sin-gesto', 'grupo'].includes(q);
    if (k === null || (k === '' && q === 'destino')) continue;
    const n = entero(f[3], una ? 1 : 50), v = una && q !== 'origen' ? 0 : entero(f[4], 1), t = q === 'vista' || q === 'bloque' ? entero(f[5], 36000) : 0;
    const base = m + ' ' + (DE_TODA.has(q) ? '*' : pag(texto(f[0]))) + ' ' + q + ' ' + (q === 'hora' ? hora : k) + ' ';
    for (const [c, x] of [['n', n], ['v', v], ['t', t]]) if (x) suma[base + c] = (suma[base + c] || 0) + x;
  }
  return suma;
}

// El trozo del camino del ratón o del dedo: o entero y con sentido, o nada. «i» es un número al azar que solo une los trozos de una página abierta.
const conCamino = () => [process.env.USO_RATON, process.env.USO_RECORRIDO].every((v) => (v || '').trim() === 'si');
export function camino(b) {
  const r = b && b.r, ent = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  if (!r || typeof r !== 'object' || !conCamino() || (b.m !== 0 && b.m !== 1) || pag(texto(b.p)) !== MAPA.partes.pagina || !/^[a-z0-9]{8,16}$/.test(texto(r.i)) || !ent(r.n, 60) || !ent(r.d, 6000)) return null;
  if (!Array.isArray(r.b) || !r.b.length || r.b.length > 40 || !Array.isArray(r.q) || !r.q.length || r.q.length > 400) return null;
  const bl = r.b.map((x) => nom(texto(x))); let t = 0;
  for (const p of r.q) { if (!Array.isArray(p) || p.length < 5 || p.length > 6 || !ent(p[0], 6000) || p[0] < t || !ent(p[1], bl.length - 1) || !ent(p[2], 1000) || !ent(p[3], 10000) || !ent(p[4], 1000) || (p.length === 6 && p[5] !== 1 && !(p[5] === 2 && b.m === 1))) return null; t = p[0]; }
  const { dia, minuto } = ahora(new Date(Date.now() - entero(r.h, 3 * 3600000)));
  return { dia, linea: { i: r.i, n: r.n, h: minuto, s: Math.max(r.d, t), b: bl, q: r.q, m: b.m } };
}
// Tres órdenes: el trozo, el tope del día y la caducidad, una fecha fija que sale del propio día: escribir más no la mueve.
export const caduca = (dia) => Date.parse(dia + 'T00:00:00Z') / 1000 + 86400 + GUARDA_RATON;   // 30 días desde que ese día acaba
const guardaCamino = ({ dia, linea }) => { const k = 'uso:r:' + dia; return almacen([['RPUSH', k, JSON.stringify(linea)], ['LTRIM', k, -TROZOS, -1], ['EXPIREAT', k, caduca(dia)]]); };
// Las últimas visitas entre dos días, la más nueva primero: [{d, h, s, trozos:[{b,q}…]}…]. El número al azar no sale de aquí.
export async function caminos(desde, hasta, movil) {
  const salen = [], limite = Date.now() - GUARDA_RATON * 1000 - 86400000; let pesa = 0;
  for (let t = Date.parse(hasta + 'T12:00:00Z'); t >= Math.max(limite, Date.parse(desde + 'T12:00:00Z')) && salen.length < VISITAS && pesa < PESA; t -= 86400000) {
    const d = new Date(t).toISOString().slice(0, 10); if (t > Date.now() + 86400000 * 2) continue;
    const V = new Map();
    for (const l of (await almacen([['LRANGE', 'uso:r:' + d, 0, -1]]))[0] || []) { const x = JSON.parse(l); if ((x.m === 1) !== movil) continue; (V.get(x.i) || V.set(x.i, []).get(x.i)).push(x); }
    const L = [...V.values()].map((T) => { T.sort((a, b) => a.n - b.n); return { d, h: T.map((x) => x.h).sort()[0], s: Math.max(...T.map((x) => x.s)), trozos: T.map((x) => ({ b: x.b, q: x.q })) }; }).sort((a, b) => (a.h < b.h ? 1 : -1));
    for (const v of L) { pesa += JSON.stringify(v).length; if (salen.length >= VISITAS || pesa > PESA) break; salen.push(v); }
  }
  return salen;
}

// Suma todos los totales de una vez. Upstash cobra 1 orden por el EVAL y 1 por cada llamada de dentro: así una página vista
// cuesta 3 órdenes (5 la primera del día) lleve los totales que lleve, en vez de una por total.
export const SUMA = `local campos = { '_' }
for i = 3, #ARGV, 2 do campos[#campos + 1] = ARGV[i] end
local antes = redis.call('HMGET', KEYS[1], unpack(campos))
local pon = {}
for i = 2, #campos do
  pon[#pon + 1] = campos[i]
  pon[#pon + 1] = string.format('%.0f', (tonumber(antes[i]) or 0) + tonumber(ARGV[2 * i]))
end
local nuevo = not antes[1]
if nuevo then pon[#pon + 1] = '_' pon[#pon + 1] = '1' end
redis.call('HSET', KEYS[1], unpack(pon))
if nuevo then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
  redis.call('SET', KEYS[2], ARGV[2], 'EX', ARGV[1], 'NX')
end
return #campos - 1`;

export async function almacen(ordenes) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const clave = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !clave) throw new Error('falta el almacén');
  const r = await fetch(url.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + clave }, body: JSON.stringify(ordenes) });
  if (!r.ok) throw new Error('el almacén contesta ' + r.status);
  const salida = await r.json(), mal = salida.find((x) => x.error);
  if (mal) throw new Error('el almacén: ' + String(mal.error).slice(0, 80));
  return salida.map((x) => x.result);
}
const hayAlmacen = () => !!((process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) && (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN));

// comparación que tarda lo mismo acierte o no
function llaveBien(dada) {
  const buena = (process.env.LLAVE_INFORME || '').trim();
  const h = (s) => createHash('sha256').update(s).digest();
  return !!buena && timingSafeEqual(h(String(dada || '').trim()), h(buena));
}

export async function datos(desde, hasta) {
  const dias = [];
  for (let t = Date.parse(desde + 'T12:00:00Z'); t <= Date.parse(hasta + 'T12:00:00Z') && dias.length < MAX_DIAS; t += 86400000) dias.push(new Date(t).toISOString().slice(0, 10));
  const [primero, ...hashes] = await almacen([['GET', 'uso:primero'], ...dias.map((d) => ['HGETALL', 'uso:d:' + d])]);
  const filas = new Map();
  dias.forEach((d, i) => {
    const h = hashes[i] || [];
    for (let j = 0; j < h.length; j += 2) {
      if (h[j] === '_') continue;
      const [m, p, q, k, c] = h[j].split(' '), dia = q === 'hora' || q === 'visita' ? d : null, id = [dia, m, p, q, k].join(' ');
      let f = filas.get(id);
      if (!f) filas.set(id, (f = { d: dia, m: m === '1', p, q, k, n: 0, v: 0, t: 0 }));
      f[c] += Number(h[j + 1]);
    }
  });
  return { primero: primero || null, filas: [...filas.values()], puntos: [] };
}

export default {
  async fetch(peticion) {
    const url = new URL(peticion.url, 'http://x');
    const casa = peticion.headers.get('x-forwarded-host') || peticion.headers.get('host') || url.host;
    const fin = (status, obj, cache) => (obj === undefined ? new Response(null, { status }) : Response.json(obj, { status, headers: { 'cache-control': cache || 'no-store' } }));
    const copia = process.env.VERCEL_ENV === 'preview';   // las copias de prueba de Vercel no cuentan

    const lee = peticion.method === 'GET' || peticion.method === 'HEAD', archivo = ARCHIVOS && lee && (url.searchParams.has('medir') ? 'uso-medir.js' : url.searchParams.has('panel') ? 'index.html' : url.searchParams.get('archivo'));
    if (archivo) {
      if (!Object.hasOwn(ARCHIVOS, archivo)) return fin(404, { error: 'archivo' });
      const tipo = { js: 'text/javascript', css: 'text/css', html: 'text/html' }[archivo.split('.').pop()] + '; charset=utf-8';
      return new Response(ARCHIVOS[archivo], { headers: { 'content-type': tipo, 'cache-control': archivo === 'uso-medir.js' ? 'public, max-age=3600' : 'no-cache', 'x-robots-tag': 'noindex' } });
    }
    if (peticion.method === 'GET' && url.searchParams.has('estado')) {
      if (!hayAlmacen() || copia) return fin(200, { mide: false });
      return fin(200, { mide: true, prueba: process.env.USO_PRUEBA === '1', quieto: MAPA.quieto || 30, para: MAPA.para || 3, final: MAPA.final, grupos: GRUPOS, sinVisita: MAPA.sinVisita || [], recorrido: conCamino(), portada: MAPA.partes.pagina, rutas: RUTAS }, 'public, max-age=300');
    }
    if (peticion.method === 'GET' && url.searchParams.has('mapa')) return fin(200, { ...MAPA, rutas: RUTAS });

    if (peticion.method === 'POST') {
      try {
        if (!hayAlmacen() || copia || ROBOT.test(peticion.headers.get('user-agent') || '')) return fin(204);
        // solo desde la propia web: el navegador pone Origin y otra página no lo puede cambiar
        if (String(peticion.headers.get('origin') || '').replace(/^https?:\/\//, '') !== casa) return fin(204);
        const cuerpo = await peticion.text();
        if (cuerpo.length > 20000) return fin(204);
        const { dia, hora } = ahora(), b = JSON.parse(cuerpo), suma = limpia(b, hora), campos = Object.entries(suma);
        if (campos.length) await almacen([['EVAL', SUMA, 2, 'uso:d:' + dia, 'uso:primero', GUARDA, dia, ...campos.flat()]]);
        const c = camino(b); if (c) await guardaCamino(c);
      } catch (e) { console.error(/almacén/.test(e.message) ? e.message : 'uso: paquete roto'); } // nunca lo que ha llegado
      return fin(204);
    }

    if (peticion.method !== 'GET') return fin(405);
    if (!(process.env.LLAVE_INFORME || '').trim()) return fin(503, { error: 'sin-llave' });
    if (!llaveBien(peticion.headers.get('x-llave'))) return fin(401, { error: 'sin-permiso' });
    if (!hayAlmacen()) return fin(503, { error: 'sin-almacen' });
    const F = /^20\d\d-\d\d-\d\d$/, desde = url.searchParams.get('desde') || '', hasta = url.searchParams.get('hasta') || '';
    if (!F.test(desde) || !F.test(hasta) || !(desde <= hasta)) return fin(400, { error: 'fechas' });
    try { return fin(200, url.searchParams.has('ratones') ? { visitas: conCamino() ? await caminos(desde, hasta, url.searchParams.has('movil')) : [] } : { recorrido: conCamino(), datos: await datos(desde, hasta) }); }
    catch (e) { console.error(e.message); return fin(502, { error: 'almacen' }); }
  },
};
