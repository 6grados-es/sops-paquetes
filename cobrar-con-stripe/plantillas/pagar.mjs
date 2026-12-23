// POST /api/pagar  {"items":[{"id":"mi-producto","cantidad":1}]}  → {"url":"https://checkout.stripe.com/…"}
// GET  /api/pagar  → {"cesta":false|"prueba"|"oculta"|"todos"}: en qué modo está el cobro.
import { CATALOGO, ENVIO_CENTIMOS, TIENDA } from './_catalogo.mjs';

export function sesion(items, web) {
  if (!Array.isArray(items) || !items.length || items.length > 20) return null;
  const f = new URLSearchParams({ mode: 'payment', locale: 'es', success_url: web + '/?pago=hecho', cancel_url: web + '/?pago=cancelado', 'metadata[tienda]': TIENDA, 'payment_intent_data[metadata][tienda]': TIENDA }); // la segunda marca llega al cargo, para las devoluciones
  const resumen = [];
  for (let n = 0; n < items.length; n++) {
    const id = String((items[n] || {}).id), q = Number((items[n] || {}).cantidad);
    if (!Object.hasOwn(CATALOGO, id) || !Number.isInteger(q) || q < 1 || q > 50) return null;
    const l = 'line_items[' + n + ']';
    f.set(l + '[quantity]', q);
    f.set(l + '[price_data][currency]', 'eur');
    f.set(l + '[price_data][unit_amount]', CATALOGO[id].centimos); // el precio, siempre del servidor
    f.set(l + '[price_data][product_data][name]', CATALOGO[id].nombre);
    resumen.push(id + '*' + q);
  }
  f.set('metadata[items]', resumen.join(',').slice(0, 500));
  if (ENVIO_CENTIMOS) {
    f.set('shipping_address_collection[allowed_countries][0]', 'ES');
    f.set('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
    f.set('shipping_options[0][shipping_rate_data][display_name]', 'Envío');
    f.set('shipping_options[0][shipping_rate_data][fixed_amount][amount]', ENVIO_CENTIMOS);
    f.set('shipping_options[0][shipping_rate_data][fixed_amount][currency]', 'eur');
  }
  return f;
}

// false: falta una variable · prueba: clave de prueba · oculta: cobra de verdad pero aún no se enseña · todos: abierta
export function estado(env) {
  const v = (n) => String(env[n] || '').trim();
  if (!v('STRIPE_SECRET') || !v('STRIPE_WEBHOOK_SECRET') || !v('SITIO')) return { cesta: false };
  if (v('STRIPE_SECRET').includes('_test_')) return v('CESTA_PRUEBA') === 'abierta' ? { cesta: 'prueba', abierta: true } : { cesta: 'prueba' };
  return { cesta: v('CESTA') === 'abierta' ? 'todos' : 'oculta' };
}

export default async function handler(req, res) {
  const fin = (codigo, obj) => { res.statusCode = codigo; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
  if (req.method === 'GET') return fin(200, estado(process.env));
  if (req.method !== 'POST') return fin(405, { error: 'metodo' });
  const clave = String(process.env.STRIPE_SECRET || '').trim();
  const web = String(process.env.SITIO || '').trim().replace(/\/+$/, '');
  if (!clave || !web) return fin(503, { error: 'sin-configurar' });
  let b = req.body;
  try { if (typeof b === 'string' || Buffer.isBuffer(b)) b = JSON.parse(String(b)); } catch { b = null; }
  const datos = sesion(b && b.items, web);
  if (!datos) return fin(400, { error: 'cesta' });
  try {
    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: 'Bearer ' + clave, 'Content-Type': 'application/x-www-form-urlencoded' }, body: datos.toString() });
    const j = await r.json();
    if (!r.ok) throw new Error((j.error && (j.error.code || j.error.message)) || String(r.status));
    fin(200, { url: j.url });
  } catch (e) {
    console.error('stripe:', e.message);
    fin(502, { error: 'stripe' });
  }
}
