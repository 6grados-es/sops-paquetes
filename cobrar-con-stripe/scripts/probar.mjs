// Prueba el cobro sin Stripe y sin claves:  node probar.mjs <carpeta api de tu web>
// Usa un secreto inventado, no llama a internet y manda un pago «sin pagar»: tu _al-pagar.mjs no se ejecuta.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pathToFileURL } from 'node:url';

const api = path.resolve(process.argv[2] || 'api');
const trae = (f) => import(pathToFileURL(path.join(api, f)).href);
const { CATALOGO, TIENDA } = await trae('_catalogo.mjs');
const crear = await trae('pagar.mjs'), aviso = await trae('pagado.mjs');

let mal = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLO') + ' · ' + m); if (!c) mal++; };
const id = Object.keys(CATALOGO)[0];

const f = crear.sesion([{ id, cantidad: 2, centimos: 1, precio: 0.01 }], 'https://ejemplo.invalid');
ok(f && f.get('line_items[0][price_data][unit_amount]') === String(CATALOGO[id].centimos), 'el precio sale del servidor');
ok(crear.sesion([{ id: 'no-existe', cantidad: 1 }], 'x') === null && crear.sesion([{ id, cantidad: -1 }], 'x') === null, 'no se cuela un producto ni una cantidad rara');

const secreto = 'secreto-inventado-para-probar';
process.env.STRIPE_WEBHOOK_SECRET = secreto + '\n';
const cuerpo = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: 'cs_test_prueba', livemode: false, payment_status: 'unpaid', metadata: { tienda: TIENDA } } } });
const firma = (k, t = Math.floor(Date.now() / 1000)) => 't=' + t + ',v1=' + crypto.createHmac('sha256', k).update(t + '.' + cuerpo).digest('hex');
const manda = (cabecera) => new Promise((si, no) => {
  const req = Object.assign(Readable.from([Buffer.from(cuerpo)]), { method: 'POST', headers: { 'stripe-signature': cabecera } });
  const res = { statusCode: 200, setHeader() {}, end() { si(this.statusCode); } };
  aviso.default(req, res).catch(no);
});
ok(await manda(firma('otro')) === 400, 'una firma falsa no entra');
ok(await manda(firma(secreto, 1)) === 400, 'una firma vieja no entra');
ok(await manda(firma(secreto)) === 200, 'la firma buena entra aunque el secreto lleve un salto de línea');

// el alojamiento ya ha leído el cuerpo y lo deja aparte: tiene que entrar igual
for (const campo of ['rawBody', 'body']) {
  const leido = Readable.from([]);
  Object.assign(leido, { method: 'POST', headers: { 'stripe-signature': firma(secreto) }, [campo]: campo === 'rawBody' ? Buffer.from(cuerpo) : cuerpo });
  const res = await new Promise((si, no) => { const r = { statusCode: 200, setHeader() {}, end() { si(this.statusCode); } }; aviso.default(leido, r).catch(no); });
  ok(res === 200, 'entra también con el cuerpo ya leído en req.' + campo);
}

// devolución: con 0 céntimos devueltos, para que tu alDevolver no se ejecute
const marca = f && f.get('payment_intent_data[metadata][tienda]');
ok(marca === TIENDA, 'la marca de la web llega al cargo (sirve para las devoluciones)');
const devol = (tienda) => JSON.stringify({ type: 'charge.refunded', data: { object: { id: 'ch_test_prueba', livemode: false, amount_refunded: 0, metadata: { tienda } } } });
const contesta = (texto) => new Promise((si, no) => {
  const t = Math.floor(Date.now() / 1000);
  const req = Object.assign(Readable.from([Buffer.from(texto)]), { method: 'POST', headers: { 'stripe-signature': 't=' + t + ',v1=' + crypto.createHmac('sha256', secreto).update(t + '.' + texto).digest('hex') } });
  const r = { statusCode: 200, setHeader() {}, end(x) { si(r.statusCode + ' ' + x); } };
  aviso.default(req, r).catch(no);
});
ok(await contesta(devol(TIENDA)) === '200 {"ignorado":"sin-devolucion"}', 'el aviso de devolución (charge.refunded) se reconoce');
ok(await contesta(devol('otra')) === '200 {"ignorado":"ajeno"}', 'una devolución de otra cosa se ignora');

const base = { STRIPE_WEBHOOK_SECRET: 'x', SITIO: 'x' }, prueba = { ...base, STRIPE_SECRET: 'rk_test_inventada' }, real = { ...base, STRIPE_SECRET: 'rk_live_inventada' };
const estados = [{}, prueba, { ...prueba, CESTA_PRUEBA: 'abierta' }, real, { ...real, CESTA: 'abierta' }].map((e) => JSON.stringify(crear.estado(e)));
ok(estados.join() === '{"cesta":false},{"cesta":"prueba"},{"cesta":"prueba","abierta":true},{"cesta":"oculta"},{"cesta":"todos"}', 'GET /api/pagar dice en qué modo está el cobro');

const raiz = [api, path.dirname(api), path.dirname(path.dirname(api))];
ok(raiz.some((d) => fs.existsSync(path.join(d, '.vercelignore'))), 'hay .vercelignore');
console.log(mal ? mal + ' FALLOS' : 'TODO BIEN');
process.exit(mal ? 1 : 0);
