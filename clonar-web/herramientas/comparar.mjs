// Compara original y copia: orden de los listados, noindex y a dónde lleva «comprar».
//
//   node comparar.mjs https://original/listado http://copia/listado --selector ".producto h2" [--comprar "a.comprar"]
import { abreNavegador, direccionDe, opciones } from '../../comun-web/herramientas/navegador.mjs';

const { sueltos, o } = opciones(process.argv.slice(2));
if (sueltos.length < 2 || !o.selector) { console.error('Uso: node comparar.mjs <listado original> <listado copia> --selector ".producto h2" [--comprar "a.comprar"]'); process.exit(2); }
const nav = await abreNavegador();
async function lee(destino) {
  const s = await direccionDe(destino);
  const page = await nav.newPage();
  await page.goto(s.url, { waitUntil: 'networkidle' });
  const nombres = await page.$$eval(o.selector, els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  const noindex = await page.$eval('meta[name="robots"]', m => /noindex/i.test(m.content)).catch(() => false);
  const comprar = o.comprar ? await page.$$eval(String(o.comprar), els => els.map(e => e.href || '')) : [];
  await page.close(); s.cerrar();
  return { nombres, noindex, comprar };
}
const a = await lee(sueltos[0]), b = await lee(sueltos[1]);
await nav.close();
const fallos = [];
if (!a.nombres.length) fallos.push('en la original no encuentro nada con ese selector');
if (a.nombres.length !== b.nombres.length) fallos.push(`la original tiene ${a.nombres.length} y la copia ${b.nombres.length}`);
const i = a.nombres.findIndex((n, k) => n !== b.nombres[k]);
if (i >= 0) fallos.push(`el orden cambia en el puesto ${i + 1}: «${a.nombres[i]}» frente a «${b.nombres[i] ?? '(nada)'}»`);
if (!b.noindex) fallos.push('la copia no lleva noindex en esta página');
if (o.comprar) {
  if (!b.comprar.length) fallos.push('no encuentro los botones de comprar en la copia');
  const casa = new URL(/^https?:/.test(sueltos[0]) ? sueltos[0] : 'http://x').host.replace(/^www\./, '');
  const malos = b.comprar.filter(h => { try { return new URL(h).host.replace(/^www\./, '') !== casa; } catch { return true; } });
  if (malos.length) fallos.push(`${malos.length} botón(es) de comprar no van a la tienda original`);
}
console.log(`Original: ${a.nombres.length} · copia: ${b.nombres.length}`);
console.log(fallos.length ? 'FALLOS:\n- ' + fallos.join('\n- ') : 'Mismo número y mismo orden, con noindex' + (o.comprar ? ' y comprar lleva a la original.' : '.'));
process.exit(fallos.length ? 1 : 0);
