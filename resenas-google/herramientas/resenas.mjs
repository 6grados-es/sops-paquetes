#!/usr/bin/env node
// Ficha y reseñas de Google. No envía nada: solo lee y escribe en la carpeta que le digas.
//   node resenas.mjs revisar <carpeta>
//   node resenas.mjs semana <carpeta> [--hoy AAAA-MM-DD]
//   node resenas.mjs enviado|opinado|no-escribir <carpeta> <número…> [--hoy AAAA-MM-DD]
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const ih = args.indexOf('--hoy');
const hoy = ih >= 0 ? args.splice(ih, 2)[1] : new Date().toLocaleDateString('sv-SE');
const [orden, carpeta, ...numeros] = args;
const salir = (m) => { console.error(m); process.exit(2); };
if (!orden || !carpeta) salir('Uso: node resenas.mjs revisar|semana|enviado|opinado|no-escribir <carpeta>');
if (!/^\d{4}-\d{2}-\d{2}$/.test(hoy || '')) salir('--hoy va como AAAA-MM-DD');
const leer = (f) => { const r = join(carpeta, f); if (!existsSync(r)) salir(`Falta ${r}`); return readFileSync(r, 'utf8').replace(/^\uFEFF/, ''); };
const ficha = () => { try { return JSON.parse(leer('ficha.json')); } catch (e) { return salir('ficha.json no se puede leer: ' + e.message); } };

function tamano(ruta) {
  const b = readFileSync(ruta);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

function revisar() {
  const f = ficha(), mal = [], ojo = [];
  const hay = (v) => typeof v === 'string' ? v.trim() !== '' : !!v;
  const atiende = f.atiende;
  if (!hay(f.nombre)) mal.push('Falta el nombre.');
  else if (/\d{9}|www\.|\.com|\.es\b|barat|mejor|oferta/i.test(f.nombre) || (f.nombre.length > 6 && f.nombre === f.nombre.toUpperCase()))
    mal.push('El nombre lleva de más: va como en tu cartel, sin teléfono, web, eslogan ni todo en mayúsculas.');
  if (!hay(f.categoria)) mal.push('Falta la categoría principal.');
  if ((f.categorias_extra || []).length > 3) ojo.push('Muchas categorías de más: Google pide las mínimas.');
  if (!['local', 'voy', 'las dos'].includes(atiende)) mal.push('En «atiende» pon local, voy o las dos.');
  if (f.enseñar_direccion) {
    if (atiende === 'voy') mal.push('Si vas tú al cliente, la dirección se oculta.');
    if (!f.cartel) mal.push('Para enseñar la dirección hace falta un cartel fijo con el nombre del negocio.');
    if (!hay(f.direccion)) mal.push('Falta la dirección.');
  }
  if ((atiende === 'voy' || !f.enseñar_direccion) && !(f.zonas || []).length) mal.push('Falta la zona a la que vas.');
  if ((f.zonas || []).length > 20) mal.push('Google deja 20 zonas como mucho.');
  if (f.solo_con_cita && hay(f.horario)) ojo.push('Si solo atiendes con cita, Google pide no poner horario.');
  if (!f.solo_con_cita && !hay(f.horario)) mal.push('Falta el horario (o di que es solo con cita).');
  if (!hay(f.telefono) && !hay(f.web)) mal.push('Falta un teléfono o una web.');
  const d = f.descripcion || '';
  if (!hay(d)) mal.push('Falta la descripción.');
  if (d.length > 750) mal.push(`La descripción tiene ${d.length} caracteres y el tope es 750.`);
  if (/https?:|www\.|€|\d{9}|descuento|oferta|gratis|rebaja/i.test(d)) mal.push('En la descripción sobran enlaces, precios, ofertas o teléfonos.');
  const dir = join(carpeta, 'fotos');
  const fotos = existsSync(dir) ? readdirSync(dir).filter((x) => !x.startsWith('.')) : [];
  const piden = ['logo', 'portada', ...(atiende === 'voy' ? [] : ['fachada', 'interior']), 'trabajo', 'equipo'];
  for (const n of piden) if (!fotos.some((x) => x.toLowerCase().startsWith(n))) mal.push(`Falta la foto «${n}».`);
  for (const x of fotos) {
    const r = join(dir, x), kb = statSync(r).size / 1024;
    if (!/\.(jpe?g|png)$/i.test(x)) { mal.push(`${x}: Google pide JPG o PNG.`); continue; }
    if (kb < 10 || kb > 5120) mal.push(`${x}: pesa ${Math.round(kb)} kB y va entre 10 kB y 5 MB.`);
    const t = tamano(r);
    if (!t) ojo.push(`${x}: no he podido leer su tamaño.`);
    else if (Math.min(...t) < 250) mal.push(`${x}: mide ${t[0]}×${t[1]} y el mínimo es 250×250.`);
  }
  for (const m of mal) console.log('FALTA  ' + m);
  for (const m of ojo) console.log('MIRA   ' + m);
  console.log(mal.length ? `${mal.length} cosas por arreglar.` : 'La ficha está completa según lo que mira este guion.');
  process.exitCode = mal.length ? 1 : 0;
}

function clientes() {
  const lineas = leer('clientes.csv').split(/\r?\n/).filter((l) => l.trim());
  if (!lineas.length) salir('clientes.csv está vacío');
  const cab = lineas[0].split(';').map((x) => x.trim().toLowerCase());
  for (const c of ['nombre', 'telefono', 'atendido']) if (!cab.includes(c)) salir(`A clientes.csv le falta la columna «${c}» (separada por ;)`);
  if (cab.some((c) => /contento|nota|satisf|estrella|puntu/.test(c))) console.log('AVISO: no elijo por nota ni por lo contento que quedó: se pide a todos.');
  return lineas.slice(1).map((l, i) => {
    const v = l.split(';'); const o = { n: i + 1 };
    cab.forEach((c, j) => { o[c] = (v[j] || '').trim(); });
    return o;
  });
}
const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const suma = (f, n) => new Date(Date.parse(f) + n * 864e5).toISOString().slice(0, 10);
const laborable = (f) => { let d = f; while ([0, 6].includes(new Date(d).getUTCDay())) d = suma(d, 1); return d; };
const historia = () => existsSync(join(carpeta, 'historial.json')) ? JSON.parse(leer('historial.json')) : {};
const clave = (c) => c.telefono.replace(/\D/g, '').slice(-9) || c.nombre.toLowerCase();
const rellena = (t, c, f) => t.replaceAll('[NOMBRE]', c.nombre.split(' ')[0]).replaceAll('[YO]', f.tu_nombre)
  .replaceAll('[NEGOCIO]', f.nombre).replaceAll('[ENLACE]', f.enlace_resenas);
const MENSAJE = 'Hola, [NOMBRE]. Soy [YO], de [NEGOCIO]. Gracias por confiar en nosotros. ¿Me dejas tu opinión en Google? Cuéntalo tal como te fue, bueno o malo: [ENLACE] Si no te apetece, sin problema.';
const RECORDATORIO = 'Hola, [NOMBRE]. Por si se te pasó, te dejo otra vez el enlace para tu opinión: [ENLACE] No te escribo más con esto. ¡Gracias!';

function semana() {
  const f = ficha(), h = historia();
  if (!/^https:\/\/\S+$/.test(f.enlace_resenas || '')) salir('Falta «enlace_resenas» en ficha.json: cópialo en Google con «Consigue más reseñas» > «Copiar».');
  if (!f.tu_nombre || !f.nombre) salir('Faltan «tu_nombre» y «nombre» en ficha.json.');
  const espera = Number.isInteger(f.dias_despues) ? f.dias_despues : 1;
  const nuevos = [], antiguos = [], recordar = [], avisos = [], vistos = new Set();
  for (const c of clientes()) {
    const k = clave(c), e = h[k] || {};
    if (vistos.has(k)) continue; vistos.add(k);
    if (/no.?escribir|opinado/i.test(c.estado || '') || e.no_escribir || e.opinado) continue;
    if (e.enviado) {
      if (!e.recordado && dias(e.enviado, hoy) >= 3) recordar.push(c);
      continue;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c.atendido) || Number.isNaN(Date.parse(c.atendido))) { avisos.push(`Cliente ${c.n}: la fecha «${c.atendido}» no va como AAAA-MM-DD.`); continue; }
    if (dias(c.atendido, hoy) > 14) antiguos.push(c);
    else if (dias(hoy, suma(c.atendido, espera)) <= 6) nuevos.push(c);
  }
  antiguos.sort((a, b) => b.atendido.localeCompare(a.atendido));
  const bloque = (c, texto, cuando) => {
    const tel = c.telefono.replace(/\D/g, ''), t = rellena(texto, c, f);
    const wa = tel.length === 9 ? '34' + tel : tel.replace(/^00/, '');
    return `## ${c.n}. ${c.nombre} · ${cuando}\n${c.que ? c.que + '\n' : ''}\n> ${t}\n\n${wa.length >= 11 ? `[Abrir en WhatsApp](https://wa.me/${wa}?text=${encodeURIComponent(t)})` : 'Sin teléfono válido: mándaselo por donde hables con esa persona.'}\n`;
  };
  const partes = [`# Reseñas · semana del ${hoy}\n\nNada de esto está enviado. Revisa y envía tú.\n`];
  for (const c of nuevos) { const d = suma(c.atendido, espera); partes.push(bloque(c, f.mensaje || MENSAJE, d <= hoy ? 'hoy' : `el ${d}`)); }
  let dia = laborable(hoy), enDia = 0, cuantos = 0;
  for (const c of antiguos.slice(0, 15)) {
    if (enDia === 3) { dia = laborable(suma(dia, 1)); enDia = 0; }
    enDia++; cuantos++; partes.push(bloque(c, f.mensaje || MENSAJE, `el ${dia} (cliente de antes)`));
  }
  for (const c of recordar) partes.push(bloque(c, RECORDATORIO, 'un solo recordatorio'));
  if (avisos.length) partes.push('## Revisa\n' + avisos.map((a) => '- ' + a).join('\n'));
  mkdirSync(join(carpeta, 'borradores'), { recursive: true });
  const sale = join(carpeta, 'borradores', hoy + '.md');
  writeFileSync(sale, partes.join('\n'));
  console.log(`${nuevos.length} recién atendidos, ${cuantos} de antes (quedan ${antiguos.length - cuantos}), ${recordar.length} recordatorios, ${avisos.length} avisos.`);
  console.log(`Borradores en ${sale}. No se ha enviado nada.`);
}

function apuntar() {
  if (!numeros.length) salir('Di los números de la lista. Ejemplo: enviado mi-ficha-google 1 2');
  const lista = clientes(), h = historia();
  for (const x of numeros) {
    const c = lista.find((c) => c.n === Number(x));
    if (!c) salir(`No hay cliente ${x}`);
    const e = h[clave(c)] || {};
    if (orden === 'enviado') { if (e.enviado) e.recordado = hoy; else e.enviado = hoy; }
    else e[orden === 'opinado' ? 'opinado' : 'no_escribir'] = hoy;
    h[clave(c)] = e; console.log(`Apuntado: cliente ${c.n}, ${orden}.`);
  }
  writeFileSync(join(carpeta, 'historial.json'), JSON.stringify(h, null, 2));
}

if (orden === 'revisar') revisar();
else if (orden === 'semana') semana();
else if (['enviado', 'opinado', 'no-escribir'].includes(orden)) apuntar();
else salir('Órdenes: revisar, semana, enviado, opinado, no-escribir');
