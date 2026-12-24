// Del catálogo de una tienda al archivo de productos de Google Merchant Center.
//   node catalogo.mjs revisar <carpeta>   lee tienda.json y catalogo.csv y escribe salida/
//   node catalogo.mjs web <carpeta>       abre cada ficha publicada y compara precio, disponibilidad, foto y robots.txt
//   node catalogo.mjs nuevo <carpeta>     crea la carpeta con un ejemplo inventado
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Copia a mano: cpSync se cae en Windows con Node 22 si la ruta lleva tildes o ñ.
function copiar(de, a, vale = () => true) {
  if (!vale(de)) return;
  if (!statSync(de).isDirectory()) { mkdirSync(dirname(a), { recursive: true }); copyFileSync(de, a); return; }
  mkdirSync(a, { recursive: true });
  for (const x of readdirSync(de)) copiar(join(de, x), join(a, x), vale);
}

const AQUI = dirname(fileURLToPath(import.meta.url));
const AYUDA = 'https://support.google.com/merchants/answer/';
const R = { espec: AYUDA + '7052112?hl=es', fichas: AYUDA + '13889434?hl=es', gtin: AYUDA + '6324461?hl=es', falso: AYUDA + '6149993?hl=es', imagen: AYUDA + '6324350?hl=es', precio: AYUDA + '12159029?hl=es', web: AYUDA + '12153802?hl=es' };

// ---------- lectura ----------
const plano = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
function csv(texto) {
  texto = texto.replace(/^\uFEFF/, '');
  const primera = texto.split(/\r?\n/)[0];
  const sep = [';', '\t', ','].sort((a, b) => primera.split(b).length - primera.split(a).length)[0];
  const filas = []; let fila = [], celda = '', dentro = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (dentro) { if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++; } else if (c === '"') dentro = false; else celda += c; }
    else if (c === '"' && celda === '') dentro = true;
    else if (c === sep) { fila.push(celda); celda = ''; }
    else if (c === '\n') { fila.push(celda.replace(/\r$/, '')); filas.push(fila); fila = []; celda = ''; }
    else celda += c;
  }
  if (celda !== '' || fila.length) { fila.push(celda.replace(/\r$/, '')); filas.push(fila); }
  const cab = filas.shift().map(c => plano(c).replace(/\s+/g, '_'));
  return filas.filter(f => f.some(c => c.trim())).map(f => Object.fromEntries(cab.map((c, i) => [c, (f[i] ?? '').trim()])));
}
const ALIAS = { id: ['id', 'codigo', 'sku'], nombre: ['nombre', 'titulo', 'producto'], descripcion: ['descripcion'], precio: ['precio', 'pvp'], stock: ['stock', 'disponible', 'disponibilidad'], foto: ['foto', 'imagen'], enlace: ['enlace', 'url', 'pagina'], marca: ['marca'], gtin: ['gtin', 'ean', 'codigo_de_barras'], referencia: ['referencia', 'mpn', 'referencia_fabricante'], estado: ['estado'], grupo: ['grupo'], color: ['color'], talla: ['talla'], genero: ['genero'], edad: ['edad'], ropa: ['ropa'], escrito_con_ia: ['escrito_con_ia'], medida: ['medida'], medida_base: ['medida_base'] };
function normalizar(f) { const p = {}; for (const [k, nombres] of Object.entries(ALIAS)) p[k] = nombres.map(n => f[n]).find(v => v !== undefined && v !== '') ?? ''; return p; }
function precio(t) {
  let s = String(t).replace(/€|eur/gi, '').replace(/\s/g, '');
  if (!s) return null;
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else s = s.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Number(s);
}
function disponibilidad(t) {
  const s = plano(t);
  if (s === '') return null;
  if (/^\d+$/.test(s)) return Number(s) > 0 ? 'in_stock' : 'out_of_stock';
  if (['si', 's', 'in_stock', 'en stock', 'disponible'].includes(s)) return 'in_stock';
  if (['no', 'n', 'out_of_stock', 'agotado', 'sin stock'].includes(s)) return 'out_of_stock';
  return null;
}
export function digitoBien(g) {
  if (!/^\d+$/.test(g) || ![8, 12, 13, 14].includes(g.length)) return false;
  const d = [...g].map(Number), control = d.pop();
  const suma = d.reverse().reduce((a, n, i) => a + n * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (suma % 10)) % 10 === control;
}
function gtinRestringido(g) {
  if (g.length === 8) return false;
  const t = g.length === 14 ? g.slice(1) : g.padStart(13, '0');
  return /^(02|04|2|05|98|99)/.test(t);
}

// ---------- reglas ----------
const PROMO = /(env[ií]o gratis|env[ií]o gratuito|oferta|rebaja|descuento|\bgratis\b|\bchollo\b|\d+\s?% de|\bcompra ya\b)/i;
const COPIA = /\b(r[eé]plicas?|imitaci[oó]n(es)?|clon(es)?|falsificaci[oó]n|copia (de|exacta))\b/i;
const EXT = /\.(jpe?g|webp|png|gif|bmp|tiff?)$/i;
const esRopa = p => /^(si|s|x|1)$/.test(plano(p.ropa));

export function revisarProducto(p, tienda, repetidos) {
  const mal = [], aviso = [];
  const M = (que, como, fuente) => mal.push({ que, como, fuente });
  const A = (que, como, fuente) => aviso.push({ que, como, fuente });
  const dominio = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  if (!p.id) M('No tiene código propio.', 'Ponle uno corto y que no cambie nunca (columna id).', R.espec);
  else if (p.id.length > 50) M('El código pasa de 50 caracteres.', 'Acórtalo.', R.espec);
  else if (repetidos.has(p.id)) M(`El código ${p.id} está repetido.`, 'Cada producto, un código distinto.', R.espec);
  if (/\s/.test(p.id)) A(`El código «${p.id}» lleva espacios.`, 'Quítalos o pon un guion, en el catálogo y donde lo uses.', R.espec);
  if (!p.nombre) M('No tiene nombre.', 'Escribe qué es, como lo buscaría quien compra.', R.espec);
  else {
    if (p.nombre.length > 150) M('El nombre pasa de 150 caracteres.', 'Acórtalo.', R.espec);
    if (PROMO.test(p.nombre)) M('El nombre lleva texto de anuncio (oferta, envío gratis…).', 'Deja solo qué es el producto.', R.espec);
    if (p.nombre.length > 6 && p.nombre === p.nombre.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(p.nombre)) M('El nombre está todo en mayúsculas.', 'Escríbelo en minúsculas normales.', R.espec);
  }
  if (!p.descripcion) M('No tiene descripción.', 'Escribe dos o tres frases con lo que es, de qué está hecho y su tamaño.', R.espec);
  else {
    if (p.descripcion.length > 5000) M('La descripción pasa de 5.000 caracteres.', 'Acórtala.', R.espec);
    if (PROMO.test(p.descripcion)) A('La descripción habla de ofertas o envíos.', 'Quítalo: va en la configuración de envíos, no en el texto.', R.espec);
  }
  if (COPIA.test(p.nombre + ' ' + p.descripcion)) M('El texto dice que es réplica, imitación, clon o copia.', 'Google no admite falsificaciones. Si no lo es, quita esas palabras; si imita a una marca, no lo subas.', R.falso);
  const pr = precio(p.precio);
  if (pr === null) M('No tiene precio.', 'Pon el precio con IVA, el mismo que se paga en tu web.', R.espec);
  else if (Number.isNaN(pr)) M(`No entiendo el precio «${p.precio}».`, 'Escríbelo como 12,50.', R.espec);
  else if (pr === 0) M('El precio es 0.', 'Google no admite precio 0.', R.espec);
  if (!disponibilidad(p.stock)) M(p.stock ? `No entiendo la disponibilidad «${p.stock}».` : 'No dice si hay existencias.', 'Columna stock: sí, no o el número de unidades.', R.espec);
  if (!p.enlace) M('No tiene página propia.', 'Cada producto necesita la dirección de su página.', R.fichas);
  else if (!/^https?:\/\//.test(p.enlace)) M('La dirección de la página no empieza por https://.', 'Cópiala entera de la barra del navegador.', R.espec);
  else if (tienda.web && dominio(p.enlace) !== dominio(tienda.web)) M('La página no es de tu web.', `Tiene que ser de ${dominio(tienda.web)}, la web que verificas en Google.`, R.espec);
  else {
    if (p.enlace.startsWith('http://')) A('La página va sin candado (http).', 'Usa https.', AYUDA + '9158778?hl=es');
    if (new URL(p.enlace).pathname.replace(/\/$/, '') === '') M('La dirección es la portada, no la página del producto.', 'Pon la página de ese producto.', R.fichas);
  }
  const host = u => { try { return new URL(u).hostname; } catch { return ''; } };
  const otroHost = u => host(tienda.web) && host(u) && host(u) !== host(tienda.web);
  if (otroHost(p.enlace) && dominio(p.enlace) === dominio(tienda.web)) A(`El enlace va por ${host(p.enlace)} y tu web es ${host(tienda.web)} (con y sin www).`, 'Cópialo tal como sale en la barra del navegador.', R.espec);
  if (otroHost(p.foto)) A(`La foto está en ${host(p.foto)} y tu web es ${host(tienda.web)}.`, 'Si es solo el www, cópiala como sale en la barra. Si es otro dominio, comprueba que es de tu tienda.', R.imagen);
  if (!p.foto) M('No tiene foto.', 'Pon la dirección de una foto del producto real.', R.espec);
  else if (!/^https?:\/\//.test(p.foto)) M('La foto es un archivo de tu ordenador, no una dirección de internet.', 'Súbela a tu web y copia su dirección.', R.espec);
  else if (!EXT.test(p.foto.split('?')[0])) A('La dirección de la foto no acaba en .jpg, .png o .webp.', 'Comprueba que al abrirla sale solo la foto.', R.imagen);
  const usado = plano(p.estado);
  if (usado && !['nuevo', 'usado', 'reacondicionado', 'new', 'used', 'refurbished'].includes(usado)) M(`No entiendo el estado «${p.estado}».`, 'Pon nuevo, usado o reacondicionado.', R.espec);
  const nuevo = !usado || ['nuevo', 'new'].includes(usado);
  if (/^(n\/a|generico|sin marca|no existe|ninguna|-)$/.test(plano(p.marca))) M(`«${p.marca}» no vale como marca.`, 'Pon la marca del fabricante; si lo haces tú, el nombre de tu tienda.', R.espec);
  else if (!p.marca && nuevo) M('No tiene marca.', 'Pon la del fabricante; si lo haces tú, el nombre de tu tienda.', R.espec);
  if (p.gtin) {
    const g = p.gtin.replace(/[\s-]/g, '');
    if (!digitoBien(g)) M(`El código de barras ${g} está mal (la última cifra no cuadra o le faltan cifras).`, 'Cópialo otra vez de la etiqueta. Nunca lo inventes.', R.gtin);
    else if (gtinRestringido(g)) M(`El código de barras ${g} es de uso interno o de cupones.`, 'Ese número no sirve fuera de tu tienda: deja la casilla vacía.', R.gtin);
  } else if (!p.referencia && plano(p.marca) !== plano(tienda.marca_propia)) A('Va sin código de barras ni referencia del fabricante.', 'Si el fabricante le puso código de barras, cópialo: sin él puede verse menos. Si lo haces tú, está bien así.', AYUDA + '160161?hl=es');
  const ropa = plano(p.ropa);
  if (ropa && !esRopa(p) && !/^(no|n|0)$/.test(ropa)) M(`La columna ropa dice «${p.ropa}» y solo admite sí o no.`, 'Pon sí en ropa y calzado (con color, talla, género y edad) y no en lo demás.', R.espec);
  if (esRopa(p)) {
    for (const [campo, nombre] of [['color', 'color'], ['talla', 'talla'], ['genero', 'género'], ['edad', 'grupo de edad']]) if (!p[campo]) M(`Es ropa o calzado y le falta ${nombre}.`, `Rellena la columna ${campo}.`, R.espec);
    if (p.genero && !GENERO[plano(p.genero)]) M(`No entiendo el género «${p.genero}».`, 'Pon hombre, mujer o unisex.', R.espec);
    if (p.edad && !EDAD[plano(p.edad)]) M(`No entiendo la edad «${p.edad}».`, 'Pon adulto, niño, bebé o recién nacido.', R.espec);
  }
  return { p, mal, aviso, precio: pr };
}
const GENERO = { hombre: 'male', male: 'male', mujer: 'female', female: 'female', unisex: 'unisex' };
const EDAD = { adulto: 'adult', adult: 'adult', nino: 'kids', nina: 'kids', kids: 'kids', bebe: 'infant', infant: 'infant', toddler: 'toddler', 'recien nacido': 'newborn', newborn: 'newborn' };
const ESTADO = { '': 'new', nuevo: 'new', new: 'new', usado: 'used', used: 'used', reacondicionado: 'refurbished', refurbished: 'refurbished' };

// ---------- salida ----------
const x = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const eur = n => `${n.toFixed(2)} EUR`;
const ia = p => /^(si|s|x|1)$/.test(plano(p.escrito_con_ia));
function atributos(r, tienda) {
  const { p } = r, g = p.gtin.replace(/[\s-]/g, '');
  const a = [['id', p.id]];
  const conIa = t => ({ digital_source_type: 'trained_algorithmic_media', content: t });
  if (ia(p)) a.push(['structured_title', conIa(p.nombre)], ['structured_description', conIa(p.descripcion)]);
  else a.push(['title', p.nombre], ['description', p.descripcion]);
  a.push(['link', p.enlace], ['image_link', p.foto], ['availability', disponibilidad(p.stock)], ['price', eur(r.precio)], ['condition', ESTADO[plano(p.estado)]]);
  if (p.marca) a.push(['brand', p.marca]);
  if (g) a.push(['gtin', g]);
  if (p.referencia) a.push(['mpn', p.referencia]);
  if (!g && !p.referencia) a.push(['identifier_exists', 'no']);
  if (p.grupo) a.push(['item_group_id', p.grupo]);
  if (p.color) a.push(['color', p.color]);
  if (p.talla) a.push(['size', p.talla]);
  if (esRopa(p)) a.push(['gender', GENERO[plano(p.genero)]], ['age_group', EDAD[plano(p.edad)]]);
  if (p.medida) a.push(['unit_pricing_measure', p.medida], ['unit_pricing_base_measure', p.medida_base || p.medida]);
  if (tienda.envio_en_archivo && tienda.envio) a.push(['shipping', { country: 'ES', service: tienda.envio.servicio || 'Estándar', price: eur(costeEnvio(tienda, r.precio)) }]);
  return a;
}
const costeEnvio = (t, pr) => t.envio.gratis_desde && pr >= t.envio.gratis_desde ? 0 : Number(t.envio.precio);
function xml(lista, tienda) {
  const et = (n, v) => typeof v === 'object' ? `      <g:${n}>\n${Object.entries(v).map(([k, w]) => `        <g:${k}>${x(w)}</g:${k}>`).join('\n')}\n      </g:${n}>` : `      <g:${n}>${x(v)}</g:${n}>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n  <channel>\n    <title>${x(tienda.nombre || 'Mi tienda')}</title>\n    <link>${x(tienda.web || '')}</link>\n    <description>Productos de ${x(tienda.nombre || 'mi tienda')}</description>\n${lista.map(r => `    <item>\n${atributos(r, tienda).map(([n, v]) => et(n, v)).join('\n')}\n    </item>`).join('\n')}\n  </channel>\n</rss>\n`;
}
function fichaJsonLd(r, tienda) {
  const { p } = r, g = p.gtin.replace(/[\s-]/g, '');
  const oferta = { '@type': 'Offer', url: p.enlace, price: r.precio.toFixed(2), priceCurrency: 'EUR', availability: 'https://schema.org/' + (disponibilidad(p.stock) === 'in_stock' ? 'InStock' : 'OutOfStock'), itemCondition: 'https://schema.org/' + { new: 'NewCondition', used: 'UsedCondition', refurbished: 'RefurbishedCondition' }[ESTADO[plano(p.estado)]] };
  if (tienda.envio && tienda.envio.precio !== undefined) {
    oferta.shippingDetails = { '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: costeEnvio(tienda, r.precio).toFixed(2), currency: 'EUR' }, shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'ES' } };
  }
  const d = tienda.devoluciones;
  if (d && d.dias) oferta.hasMerchantReturnPolicy = { '@type': 'MerchantReturnPolicy', applicableCountry: 'ES', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: Number(d.dias), returnMethod: 'https://schema.org/ReturnByMail', returnFees: 'https://schema.org/' + (d.paga_el_envio === 'tienda' ? 'FreeReturn' : 'ReturnFeesCustomerResponsibility') };
  const j = { '@context': 'https://schema.org', '@type': 'Product', sku: p.id, name: p.nombre, description: p.descripcion, image: [p.foto], offers: oferta };
  if (p.marca) j.brand = { '@type': 'Brand', name: p.marca };
  if (g) j.gtin = g;
  if (p.referencia) j.mpn = p.referencia;
  if (p.color) j.color = p.color;
  if (p.talla) j.size = p.talla;
  return `<script type="application/ld+json">\n${JSON.stringify(j, null, 2).replace(/</g, '\\u003c')}\n</script>\n`;
}
const nombreArchivo = id => id.replace(/[^\w.-]+/g, '-');

function cargar(carpeta) {
  const rt = join(carpeta, 'tienda.json'), rc = join(carpeta, 'catalogo.csv');
  if (!existsSync(rt) || !existsSync(rc)) { console.error(`Faltan tienda.json o catalogo.csv en ${carpeta}. Crea un ejemplo con: node catalogo.mjs nuevo <carpeta>`); process.exit(2); }
  let tienda;
  try { tienda = JSON.parse(readFileSync(rt, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { console.error('tienda.json tiene un fallo de escritura: ' + e.message); process.exit(2); }
  const prods = csv(readFileSync(rc, 'utf8')).map(normalizar);
  const cuenta = new Map(); for (const p of prods) cuenta.set(p.id, (cuenta.get(p.id) || 0) + 1);
  const repetidos = new Set([...cuenta].filter(([k, n]) => k && n > 1).map(([k]) => k));
  return { tienda, lista: prods.map(p => revisarProducto(p, tienda, repetidos)) };
}
function revisar(carpeta) {
  const { tienda, lista } = cargar(carpeta);
  const salida = join(carpeta, 'salida'), fichas = join(salida, 'fichas');
  rmSync(fichas, { recursive: true, force: true }); mkdirSync(fichas, { recursive: true });
  const bien = lista.filter(r => !r.mal.length), mal = lista.filter(r => r.mal.length);
  writeFileSync(join(salida, 'google-productos.xml'), xml(bien, tienda));
  for (const r of bien) writeFileSync(join(fichas, nombreArchivo(r.p.id) + '.html'), fichaJsonLd(r, tienda));
  const linea = m => `   - ${m.que}\n     Arreglo: ${m.como}`;
  let t = '', md = `# Revisión del catálogo\n\n${lista.length} productos: ${bien.length} listos para subir, ${mal.length} por corregir.\n`;
  for (const [i, r] of lista.entries()) {
    const nombre = `${r.p.id || 'fila ' + (i + 2)} · ${r.p.nombre || '(sin nombre)'}`;
    const marca = r.mal.length ? '❌ CORREGIR' : r.aviso.length ? '⚠️  LISTO, CON AVISO' : '✅ LISTO';
    t += `\n${marca}  ${nombre}\n` + [...r.mal, ...r.aviso].map(linea).join('\n') + (r.mal.length + r.aviso.length ? '\n' : '');
    md += `\n## ${marca} ${nombre}\n` + r.mal.map(m => `- **Corregir:** ${m.que} ${m.como} ([regla de Google](${m.fuente}))`).join('\n') + (r.mal.length && r.aviso.length ? '\n' : '') + r.aviso.map(m => `- Aviso: ${m.que} ${m.como} ([ayuda](${m.fuente}))`).join('\n') + '\n';
  }
  writeFileSync(join(salida, 'informe.md'), md);
  console.log(t.trimEnd());
  console.log(`\n${lista.length} productos: ${bien.length} en el archivo, ${mal.length} fuera hasta que los corrijas.`);
  console.log(`Archivo para Google: ${join(salida, 'google-productos.xml')}`);
  if (!tienda.envio) console.log('Falta el envío en tienda.json: en España Google lo pide (en la cuenta o en el archivo).');
  return mal.length ? 1 : 0;
}

// ---------- la web publicada ----------
export function medidas(b) {
  if (b.length > 24 && b.toString('ascii', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length - 9) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const k = b.toString('ascii', 12, 16);
    if (k === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (k === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  }
  return null;
}
export function bloqueado(robots, agente, ruta) {
  const grupos = []; let g = null, ultimoEraAgente = false;
  for (const l of robots.split(/\r?\n/)) {
    const m = l.replace(/#.*/, '').match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i); if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === 'user-agent') { if (!ultimoEraAgente) grupos.push(g = { agentes: [], reglas: [] }); g.agentes.push(m[2].toLowerCase()); ultimoEraAgente = true; }
    else { ultimoEraAgente = false; if (g && (k === 'allow' || k === 'disallow') && m[2]) g.reglas.push([k, m[2]]); }
  }
  const propios = grupos.filter(x => x.agentes.includes(agente.toLowerCase()));
  const reglas = (propios.length ? propios : grupos.filter(x => x.agentes.includes('*'))).flatMap(x => x.reglas);
  const casa = patron => new RegExp('^' + patron.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$$/, '(?!.)')).test(ruta);
  const gana = reglas.filter(([, p]) => casa(p)).sort((a, b) => b[1].length - a[1].length || (a[0] === 'allow' ? -1 : 1))[0];
  return !!gana && gana[0] === 'disallow';
}
function jsonLd(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const j = JSON.parse(m[1]); const andar = o => { if (Array.isArray(o)) o.forEach(andar); else if (o && typeof o === 'object') { if ([].concat(o['@type']).includes('Product')) out.push(o); andar(o['@graph']); } }; andar(j); } catch { out.push({ roto: true }); }
  }
  return out;
}
async function pedir(u) { return fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (comprobador de catalogo)' } }); }
async function web(carpeta) {
  const { lista } = cargar(carpeta);
  const bien = lista.filter(r => !r.mal.length);
  if (!bien.length) { console.log('No hay productos listos que mirar. Corrige primero con «revisar».'); return 1; }
  const robots = new Map(); let fallos = 0, cerradas = new Set();
  for (const r of bien) {
    const { p } = r, f = [], av = [];
    try {
      const u = new URL(p.enlace);
      if (!robots.has(u.origin)) { let t = ''; try { const q = await pedir(u.origin + '/robots.txt'); if (q.ok) t = await q.text(); } catch {} robots.set(u.origin, t); }
      for (const bot of ['Googlebot', 'OAI-SearchBot', 'PerplexityBot']) if (bloqueado(robots.get(u.origin), bot, u.pathname)) (bot === 'Googlebot' ? f : av).push(`robots.txt le cierra la puerta a ${bot}.`);
      const q = await pedir(p.enlace);
      if (!q.ok) f.push(`La página contesta ${q.status}.`);
      else {
        const html = await q.text();
        if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html)) f.push('La página pide a Google que no la enseñe (noindex).');
        const visible = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&euro;/g, '€');
        const e = r.precio.toFixed(2), [ent, dec] = e.split('.');
        const miles = ent.replace(/\B(?=(\d{3})+$)/g, '[. ]?');
        const cifra = dec === '00' ? `${miles}([.,]00)?` : `${miles}[.,]${dec}`;
        if (!new RegExp(`(?<![\\d.,])${cifra}\\s*(€|EUR)|(€|EUR)\\s*${cifra}(?![\\d])`).test(visible)) f.push(`No veo el precio ${e.replace('.', ',')} € escrito en la página.`);
        const prods = jsonLd(html);
        if (!prods.length) av.push('La página no lleva los datos del producto (salida/fichas).');
        else if (prods.some(j => j.roto)) av.push('Hay datos en la página que no se pueden leer.');
        else {
          const of = [].concat(prods[0].offers || [])[0] || {};
          if (of.price !== undefined && Math.abs(Number(String(of.price).replace(',', '.')) - r.precio) > 0.001) f.push(`Los datos de la página dicen ${of.price} € y tu catálogo ${e} €.`);
          const hay = disponibilidad(p.stock) === 'in_stock';
          if (of.availability && /InStock/.test(of.availability) !== hay) f.push(`La página dice ${/InStock/.test(of.availability) ? 'que hay' : 'que no hay'} existencias y tu catálogo, lo contrario.`);
        }
      }
      const foto = await pedir(p.foto);
      if (!foto.ok) f.push(`La foto contesta ${foto.status}.`);
      else if (!/^image\//.test(foto.headers.get('content-type') || '')) f.push('La dirección de la foto no devuelve una imagen.');
      else {
        const m = medidas(Buffer.from(await foto.arrayBuffer())), minimo = esRopa(p) ? 250 : 100;
        if (m && (m[0] < minimo || m[1] < minimo)) f.push(`La foto mide ${m[0]}×${m[1]}: es menos del mínimo de Google (${minimo}×${minimo}).`);
        else if (m && (m[0] < 500 || m[1] < 500)) av.push(`La foto mide ${m[0]}×${m[1]}: desde el 31-ene-2027 Google pide 500×500 como poco.`);
      }
    } catch (e) { f.push('No he podido abrirlo: ' + (e.cause?.code || e.message)); }
    if (f.length) fallos++;
    console.log(`${f.length ? '❌' : av.length ? '⚠️ ' : '✅'} ${p.id} · ${p.nombre}` + [...f, ...av].map(l => `\n   - ${l}`).join(''));
  }
  console.log(`\n${bien.length} fichas miradas: ${bien.length - fallos} cuadran, ${fallos} no.`);
  return fallos ? 1 : 0;
}

const [orden, carpeta = 'mi-catalogo'] = process.argv.slice(2);
if (orden === 'revisar') process.exitCode = revisar(carpeta);
else if (orden === 'web') process.exitCode = await web(carpeta);
else if (orden === 'nuevo') {
  if (existsSync(join(carpeta, 'catalogo.csv'))) { console.error(`${carpeta} ya tiene un catálogo: no lo piso.`); process.exit(2); }
  mkdirSync(carpeta, { recursive: true });
  for (const a of ['tienda.json', 'catalogo.csv']) copiar(join(AQUI, '..', 'ejemplo', a), join(carpeta, a));
  // La carpeta de trabajo no se sube ni se publica con la web.
  const ignorar = join(dirname(resolve(carpeta)), '.gitignore'), linea = basename(resolve(carpeta)) + '/';
  const antes = existsSync(ignorar) ? readFileSync(ignorar, 'utf8') : '';
  if (!antes.split(/\r?\n/).includes(linea)) writeFileSync(ignorar, antes + (antes && !antes.endsWith('\n') ? '\n' : '') + linea + '\n');
  console.log(`Creada ${carpeta} con un ejemplo inventado de 6 productos.`);
} else if (orden !== undefined) { console.error('Uso: node catalogo.mjs revisar|web|nuevo <carpeta>'); process.exit(2); }
