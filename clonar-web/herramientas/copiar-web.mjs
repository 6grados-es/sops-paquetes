// Descarga lo que se ve de una web PROPIA (o con permiso): páginas, estilos, letras, fotos y textos.
// Solo lee. No entra en formularios, cestas ni cuentas.
//
//   node copiar-web.mjs https://tu-web.es material/original --tengo-permiso [--max 30]
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, extname, resolve } from 'node:path';

const args = process.argv.slice(2);
const [origen, salida] = args;
const max = Number(args[args.indexOf('--max') + 1]) > 0 && args.includes('--max') ? Number(args[args.indexOf('--max') + 1]) : 30;
if (!origen || !salida || !/^https?:\/\//.test(origen)) { console.error('Uso: node copiar-web.mjs https://tu-web.es material/original --tengo-permiso [--max 30]'); process.exit(2); }
if (!args.includes('--tengo-permiso')) {
  console.error('PARA. Antes de copiar, pregunta a la persona: «¿Esta web es tuya, o tienes permiso escrito de su dueño?»\nSolo si dice que sí, lanza otra vez con --tengo-permiso. Si no, no se copia.');
  process.exit(3);
}
const base = new URL(origen);
const casa = u => u.hostname.replace(/^www\./, '') === base.hostname.replace(/^www\./, '') && u.port === base.port;
const absoluta = (h, desde) => { try { const u = new URL(h.replace(/&amp;/g, '&'), desde); u.hash = ''; return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; } };
const texto = h => h.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<\/(p|h\d|li|div|section|header|footer|nav|main|article|ul|td|tr|a)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&euro;/g, '€').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
for (const d of ['paginas', 'archivos']) mkdirSync(join(salida, d), { recursive: true });

const cola = [base.href], vistas = new Set(), recursos = new Map(), paginas = [], fallos = [], omitidas = new Set();
// Cestas y cuentas no se visitan: se mira cada tramo entero de la dirección («cartera» sí se copia).
const privada = u => /\/(cart|carrito|cesta|checkout|account|cuenta|mi-cuenta|my-account|login|logout|admin|wp-admin)(\.\w+)?(\/|$)/i.test(u.pathname) || /add[-_]to[-_]cart/i.test(u.search);
const nombre = u => {
  const limpio = (u.pathname.replace(/\/+$/, '').split('/').pop() || 'inicio').replace(/[^\w.-]+/g, '-').slice(-50);
  const ext = extname(limpio);
  return `${limpio.slice(0, limpio.length - ext.length)}-${createHash('sha1').update(u.href).digest('hex').slice(0, 6)}${ext}`;
};
async function guarda(u, desde) {
  if (!u || recursos.has(u.href)) return;
  recursos.set(u.href, null);
  try {
    const r = await fetch(u, { headers: { referer: desde } });
    if (!r.ok) return fallos.push(`${r.status} ${u.href}`);
    const tipo = r.headers.get('content-type') || '';
    if (/text\/html/.test(tipo)) return;
    const datos = Buffer.from(await r.arrayBuffer());
    if (datos.length > 25e6) return fallos.push(`demasiado grande: ${u.href}`);
    let n = nombre(u);
    if (!extname(n)) n += '.' + (tipo.split(';')[0].split('/')[1] || 'bin').replace('javascript', 'js').replace('svg+xml', 'svg').replace('jpeg', 'jpg');
    writeFileSync(join(salida, 'archivos', n), datos);
    recursos.set(u.href, `archivos/${n}`);
    if (/text\/css/.test(tipo)) for (const m of datos.toString('utf8').matchAll(/url\(\s*['"]?([^'")]+)|@import\s+['"]([^'"]+)/g)) if (!(m[1] || m[2]).startsWith('data:')) await guarda(absoluta(m[1] || m[2], u), u.href);
  } catch (e) { fallos.push(`${e.message} ${u.href}`); }
}

// El mapa del sitio, si lo hay, enseña las páginas que no están enlazadas.
try {
  const r = await fetch(new URL('/sitemap.xml', base));
  if (r.ok) for (const m of (await r.text()).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) { const u = absoluta(m[1], base); if (u && casa(u)) cola.push(u.href); }
} catch {}

while (cola.length && paginas.length < max) {
  const url = cola.shift();
  if (vistas.has(url)) continue;
  vistas.add(url);
  let r;
  try { r = await fetch(url); } catch (e) { fallos.push(`${e.message} ${url}`); continue; }
  if (!r.ok) { fallos.push(`${r.status} ${url}`); continue; }
  if (!/text\/html/.test(r.headers.get('content-type') || '')) continue;
  const html = await r.text();
  const u = new URL(r.url);
  if (!casa(u)) continue;
  const archivo = `paginas/${nombre(u).replace(/\.html?$/, '')}.html`;
  writeFileSync(join(salida, archivo), html);
  const imagenes = [];
  for (const m of html.matchAll(/<(img|source|script|link|meta|video|a)\b([^>]*)>/gi)) {
    const [, etiqueta, resto] = m;
    const at = Object.fromEntries([...resto.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)].map(x => [x[1].toLowerCase(), x[3] ?? x[4]]));
    const t = etiqueta.toLowerCase();
    if (t === 'a') { const d = absoluta(at.href || '', u); if (d && casa(d)) privada(d) ? omitidas.add(d.pathname) : cola.push(d.href); continue; }
    const fuentes = [at.src, at['data-src'], at.poster, t === 'link' && /stylesheet|icon|preload/i.test(at.rel || '') ? at.href : null, t === 'meta' && at.property === 'og:image' ? at.content : null,
      ...[at.srcset, at['data-srcset']].filter(Boolean).flatMap(s => s.split(/,\s+|(?<=\s[\d.]+[xw]),/).map(p => p.trim().split(/\s+/)[0]))];
    for (const f of fuentes.filter(f => f && !f.startsWith('data:'))) {
      const d = absoluta(f, u);
      // Las estadísticas y rastreadores no se copian.
      if (!d || /googletagmanager|google-analytics|facebook\.net|hotjar|clarity\.ms|doubleclick/.test(d.hostname)) continue;
      await guarda(d, u.href);
      if ((t === 'img' || t === 'source') && !imagenes.some(i => i.url === d.href)) imagenes.push({ url: d.href, alt: at.alt || '', archivo: recursos.get(d.href) });
    }
  }
  for (const m of html.matchAll(/url\(\s*(?:&quot;|['"])?([^'")&]+)/g)) if (!m[1].startsWith('data:')) await guarda(absoluta(m[1], u), u.href);
  paginas.push({ url: u.href, archivo, titulo: (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').trim(), textos: texto(html.replace(/<head[\s\S]*?<\/head>/i, '')), imagenes, enlaces: [...html.matchAll(/<a\b[^>]*href=["']([^"']+)/gi)].map(x => x[1]), trozosNext: /self\.__next_f\.push/.test(html) });
}
const guardados = [...recursos].filter(([, a]) => a);
writeFileSync(join(salida, 'inventario.json'), JSON.stringify({ origen: base.href, fecha: new Date().toISOString().slice(0, 10), paginas, archivos: Object.fromEntries(guardados), fallos, omitidas: [...omitidas] }, null, 1));
const sinTexto = paginas.filter(p => p.textos.length < 3).length;
console.log(`Copiado en ${resolve(salida)}: ${paginas.length} páginas, ${guardados.length} archivos, ${fallos.length} fallos (lista en inventario.json).`);
if (omitidas.size) console.log(`No se han visitado (cesta o cuenta): ${[...omitidas].join(', ')}`);
if (cola.some(u => !vistas.has(u))) console.log(`Quedan páginas sin bajar (tope ${max}). Sube --max si las quieres.`);
if (paginas.some(p => p.trozosNext)) console.log('La web es Next.js: parte de la página llega en trozos ocultos (self.__next_f.push). Hay que recomponerlos.');
if (sinTexto) console.log(`${sinTexto} página(s) casi sin texto: se pintan en el navegador. Míralas con capturas.mjs.`);
