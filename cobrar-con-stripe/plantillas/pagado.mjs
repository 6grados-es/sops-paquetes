// POST /api/pagado  — lo llama Stripe cuando alguien paga o se le devuelve dinero, firmado con STRIPE_WEBHOOK_SECRET.
// 200 apuntado (o no es de esta web) · 400 firma mala · 503 falló lo tuyo y Stripe lo reintenta.
import crypto from 'node:crypto';
import { TIENDA } from './_catalogo.mjs';
import * as tuyo from './_al-pagar.mjs';

export function firmaBuena(cuerpo, cabecera, secreto, ahora = Math.floor(Date.now() / 1000)) {
  if (!cuerpo || !cabecera || !secreto) return false;
  const partes = String(cabecera).split(',').map((x) => x.split('='));
  const t = Number((partes.find((p) => p[0] === 't') || [])[1]);
  if (!t || Math.abs(ahora - t) > 300) return false;
  const esperada = crypto.createHmac('sha256', secreto).update(t + '.').update(cuerpo).digest();
  return partes.filter((p) => p[0] === 'v1').some((p) => { const b = Buffer.from(p[1] || '', 'hex'); return b.length === esperada.length && crypto.timingSafeEqual(b, esperada); });
}

// La firma se comprueba con el cuerpo tal cual llega. Según dónde publiques, puede venir en sitios distintos.
async function crudo(req) {
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody;
  const trozos = [];
  for await (const t of req) trozos.push(Buffer.from(t));
  if (trozos.length) return Buffer.concat(trozos);
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body);
  return null; // ya leído y convertido: no se puede comprobar la firma
}

export default async function handler(req, res) {
  const fin = (codigo, obj) => { res.statusCode = codigo; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
  if (req.method !== 'POST') return fin(405, { error: 'metodo' });
  let cuerpo;
  try { cuerpo = await crudo(req); } catch { cuerpo = null; }
  // trim: un salto de línea pegado al secreto hace que Stripe cobre y aquí no se apunte nada
  if (!firmaBuena(cuerpo, req.headers['stripe-signature'], String(process.env.STRIPE_WEBHOOK_SECRET || '').trim())) return fin(400, { error: 'firma' });
  let ev;
  try { ev = JSON.parse(cuerpo.toString('utf8')); } catch { return fin(400, { error: 'cuerpo' }); }
  const s = (ev.data && ev.data.object) || {};
  // Una devolución llega como «cargo», no como sesión de pago: lleva la marca que puso pagar.mjs.
  if (ev.type === 'charge.refunded') {
    if (!s.metadata || s.metadata.tienda !== TIENDA) return fin(200, { ignorado: 'ajeno' });
    if (!s.amount_refunded) return fin(200, { ignorado: 'sin-devolucion' });
    try { await tuyo.alDevolver?.(s); }
    catch (e) { console.error('al devolver:', e.message); return fin(503, { error: 'al-devolver' }); }
    return fin(200, { ok: true });
  }
  if (ev.type !== 'checkout.session.completed' && ev.type !== 'checkout.session.async_payment_succeeded') return fin(200, { ignorado: ev.type });
  if (!s.metadata || s.metadata.tienda !== TIENDA) return fin(200, { ignorado: 'ajeno' });
  if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') return fin(200, { ignorado: 'sin-pagar' });
  try { await tuyo.alPagar(s); }
  catch (e) { console.error('al pagar:', e.message); return fin(503, { error: 'al-pagar' }); }
  return fin(200, { ok: true });
}
export const config = { api: { bodyParser: false } };
