// El dato crudo del uso de la web, sin saber quién es nadie: solo totales por día. No interpreta nada y vale para cualquier web.
//   GET  /api/uso?estado                → si la web tiene que medir y cómo (lo lee uso-medir.js)
//   POST /api/uso                       → 204: suma lo de una página vista
//   GET  /api/uso?mapa                  → el mapa de la web (nombres de páginas, partes y botones), para el panel
//   GET  /api/uso?desde=…&hasta=…       → el dato crudo entre dos días, solo con la llave (cabecera x-llave)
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
import { createHash, timingSafeEqual } from 'node:crypto';
import MAPA from './_uso-mapa.mjs';
import NOMBRES_WEB from './_uso-nombres.mjs';

const PAGINAS = new Set(NOMBRES_WEB.paginas), NOMBRES = new Set(NOMBRES_WEB.nombres), FUERA = new Set([...NOMBRES_WEB.fuera, 'wa.me']);
// de dónde viene la visita: del nombre de la web solo se guarda en cuál de estas cae
const ORIGEN = [['ia', /chatgpt|openai|claude|perplexity|gemini|copilot/], ['correo', /mail|newsletter|correo/], ['google', /google|gclid/], ['otros-buscadores', /bing|duckduckgo|ecosia|yahoo|qwant|brave/], ['instagram', /instagram|^ig$/], ['facebook', /facebook|^fb$|fb\.me/], ['tiktok', /tiktok/], ['whatsapp', /whatsapp|wa\.me/], ['youtube', /youtube|youtu\.be/], ['cartel', /^qr$|cartel|tarjeta/]];
const origen = (v) => (!v ? 'directo' : (ORIGEN.find((o) => o[1].test(v)) || ['otra-web'])[0]);
const ETIQUETAS = new Set('a address article aside body button canvas dd details div dl dt figure figcaption footer form h1 h2 h3 h4 header hr iframe img input label li main nav ol option p path picture section select small source span strong b i em summary svg textarea ul video'.split(' '));
const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|^whatsapp|pingdom|monitor|curl|wget|python|node/i;
const GUARDA = 750 * 86400;   // los días se borran solos antes de los 25 meses
const MAX_DIAS = 400;

const entero = (v, max) => { const n = Math.floor(Number(v)); return n > 0 ? Math.min(n, max) : 0; };
// Lo que manda el navegador no se cree: solo nombres que están en el código de la web, y números con tope. Lo desconocido se
// cuenta como «otra» u «otro»: así una página nueva no se pierde y nunca entra un texto suelto.
const texto = (v) => (typeof v === 'string' ? v : '');
const pag = (v) => (PAGINAS.has(v) ? v : 'otra');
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
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: MAPA.zona || 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(cuando).map((x) => [x.type, x.value]));
  return { dia: p.year + '-' + p.month + '-' + p.day, hora: String(Number(p.hour)) };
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

    if (peticion.method === 'GET' && url.searchParams.has('estado')) {
      if (!hayAlmacen() || copia) return fin(200, { mide: false });
      return fin(200, { mide: true, prueba: process.env.USO_PRUEBA === '1', quieto: MAPA.quieto || 30, para: MAPA.para || 3, final: MAPA.final, grupos: GRUPOS, sinVisita: MAPA.sinVisita || [] }, 'public, max-age=300');
    }
    if (peticion.method === 'GET' && url.searchParams.has('mapa')) return fin(200, MAPA);

    if (peticion.method === 'POST') {
      try {
        if (!hayAlmacen() || copia || ROBOT.test(peticion.headers.get('user-agent') || '')) return fin(204);
        // solo desde la propia web: el navegador pone Origin y otra página no lo puede cambiar
        if (String(peticion.headers.get('origin') || '').replace(/^https?:\/\//, '') !== casa) return fin(204);
        const cuerpo = await peticion.text();
        if (cuerpo.length > 20000) return fin(204);
        const { dia, hora } = ahora(), suma = limpia(JSON.parse(cuerpo), hora), campos = Object.entries(suma);
        if (campos.length) await almacen([['EVAL', SUMA, 2, 'uso:d:' + dia, 'uso:primero', GUARDA, dia, ...campos.flat()]]);
      } catch (e) { console.error(/almacén/.test(e.message) ? e.message : 'uso: paquete roto'); } // nunca lo que ha llegado
      return fin(204);
    }

    if (peticion.method !== 'GET') return fin(405);
    if (!(process.env.LLAVE_INFORME || '').trim()) return fin(503, { error: 'sin-llave' });
    if (!llaveBien(peticion.headers.get('x-llave'))) return fin(401, { error: 'sin-permiso' });
    if (!hayAlmacen()) return fin(503, { error: 'sin-almacen' });
    const F = /^20\d\d-\d\d-\d\d$/, desde = url.searchParams.get('desde') || '', hasta = url.searchParams.get('hasta') || '';
    if (!F.test(desde) || !F.test(hasta) || !(desde <= hasta)) return fin(400, { error: 'fechas' });
    try { return fin(200, { datos: await datos(desde, hasta) }); }
    catch (e) { console.error(e.message); return fin(502, { error: 'almacen' }); }
  },
};
