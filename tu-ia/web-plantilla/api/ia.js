// La web de tus clientes. Solo entra quien tiene código. Cada pregunta se cuenta antes de llamar al modelo y se devuelve si falla.
// El texto de las preguntas y de las respuestas no se guarda ni se registra.
// Variables (se ponen en la pantalla de Vercel, nunca en un chat):
//   ANTHROPIC_API_KEY · UPSTASH_REDIS_REST_URL y _TOKEN (o KV_REST_API_URL y _TOKEN)
//   TOPE_CLIENTE (30) · TOPE_MES (1000) · MODELO (claude-haiku-5-5) · APAGADA=si para cerrarla
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NO_LO_SE, LARGO_PREGUNTA, cargar, buscar, contexto, encargo, comprobarCitas, cabecera, trozo } from '../lib/comun.mjs';

const DATOS = join(process.cwd(), 'datos');
const json = (f) => JSON.parse(readFileSync(join(DATOS, f), 'utf8'));
let cache;
const datos = () => (cache ||= { base: cargar(json('indice.json').docs), ajustes: json('ajustes.json'), clientes: json('clientes.json') });
const entero = (v, d) => (v !== undefined && v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0 ? Number(v) : d);

function responder(res, estado, o) {
  res.statusCode = estado;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(o));
}
async function cuerpo(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  let s = '';
  for await (const d of req) { s += d; if (s.length > 30000) throw new Error('largo'); }
  return JSON.parse(s);
}

async function redis(comandos) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  const r = await fetch(`${url}/pipeline`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(comandos), signal: AbortSignal.timeout(5000) });
  const j = await r.json();
  if (!r.ok || j.some((x) => x.error)) throw new Error('contador');
  return j.map((x) => x.result);
}
const claves = (id) => { const mes = new Date().toISOString().slice(0, 7); return [`ia:${mes}:${id}`, `ia:${mes}:total`]; };
const topes = () => ({ cliente: entero(process.env.TOPE_CLIENTE, 30), mes: entero(process.env.TOPE_MES, 1000) });
async function gastar(id) {
  const [c, t] = claves(id);
  const [n, , total] = await redis([['INCR', c], ['EXPIRE', c, 3456000], ['INCR', t], ['EXPIRE', t, 3456000]]);
  if (n > topes().cliente || total > topes().mes) {
    await devolver(id);
    return { ok: false, motivo: total > topes().mes ? 'total' : 'cliente' };
  }
  return { ok: true, quedan: Math.max(0, Math.min(topes().cliente - n, topes().mes - total)) };
}
const devolver = (id) => redis(claves(id).map((k) => ['DECR', k]));

const HERRAMIENTAS = [{ name: 'buscar', description: 'Busca en los documentos con otras palabras cuando los trozos que tienes no bastan.',
  input_schema: { type: 'object', properties: { consulta: { type: 'string', description: 'Palabras clave y sinónimos' } }, required: ['consulta'], additionalProperties: false } }];

async function modelo(sistema, messages, conHerramientas, fin) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    signal: AbortSignal.timeout(Math.max(1000, fin - Date.now())),
    body: JSON.stringify({ model: process.env.MODELO || 'claude-haiku-5-5', max_tokens: 6000, output_config: { effort: 'low' },
      system: [{ type: 'text', text: sistema, cache_control: { type: 'ephemeral' } }], tools: HERRAMIENTAS, tool_choice: { type: conHerramientas ? 'auto' : 'none' }, messages }),
  });
  if (!r.ok) { const e = new Error('modelo'); e.status = r.status; e.sinSaldo = r.status === 402 || /credit balance/i.test(await r.text()); throw e; }
  return r.json();
}

async function contestar(pregunta, historia) {
  const { base, ajustes } = datos();
  const { texto } = contexto(base, pregunta, historia);
  const messages = [{ role: 'user', content: texto }];
  let busquedas = 0;
  // Todas las vueltas juntas tienen que caber en los 60 s de la función: si Vercel la corta, la pregunta no se devuelve.
  const fin = Date.now() + 45000;
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    const m = await modelo(encargo(ajustes, base.docs), messages, vuelta < 3, fin);
    if (m.stop_reason === 'tool_use') {
      busquedas++;
      messages.push({ role: 'assistant', content: m.content }, { role: 'user', content: m.content.filter((b) => b.type === 'tool_use')
        .map((b) => ({ type: 'tool_result', tool_use_id: b.id, content: buscar(base, String(b.input?.consulta || '').slice(0, LARGO_PREGUNTA)).map(trozo).join('\n\n') || 'Nada.' })) });
      continue;
    }
    if (m.stop_reason === 'refusal') return { rehusa: true };
    let final = m.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    // «No lo sé» sin haber buscado: una vuelta más, buscando.
    if (final.startsWith(NO_LO_SE) && !busquedas && vuelta < 2) {
      messages.push({ role: 'assistant', content: m.content }, { role: 'user', content: 'Antes de darlo por perdido, usa «buscar» con otras palabras. Después contesta otra vez, entero.' });
      busquedas++;
      continue;
    }
    if (m.stop_reason === 'max_tokens') final += '\n\n(Se ha quedado a medias. Pregunta por una parte.)';
    return { texto: final };
  }
  return {};
}

export default async function handler(req, res) {
  try {
    const u = new URL(req.url, 'http://x'), que = u.searchParams.get('r');
    const { base, ajustes, clientes } = datos();
    if (que === 'inicio') return responder(res, 200, { nombre: ajustes.nombre, de: ajustes.de, ejemplos: [], documentos: 0, pideCodigo: true });
    if (process.env.APAGADA === 'si') return responder(res, 503, { error: 'Ahora mismo está apagada.' });
    const codigo = String(req.headers['x-codigo'] || '');
    const huella = createHash('sha256').update(codigo).digest('hex');
    const cliente = codigo && clientes.find((c) => c.huella === huella);
    if (!cliente) return responder(res, 401, { error: 'Ese código no vale. Pídeselo a quien te ha invitado.' });
    if (que === 'trozo') {
      const d = base.docs.find((x) => x.id === u.searchParams.get('id'));
      if (!d) return responder(res, 404, { error: 'Esa página no existe.' });
      if (u.searchParams.get('pdf') && d.tipo === 'guia') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Cache-Control', 'private, no-store');
        return res.end(readFileSync(join(DATOS, 'paginas', ...d.id.split('/')) + '.pdf'));
      }
      return responder(res, 200, { cab: cabecera(d), titulo: d.titulo, tipo: d.tipo, marca: d.marca, texto: d.texto });
    }
    if (que !== 'preguntar' || req.method !== 'POST') return responder(res, 404, { error: 'No existe.' });
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return responder(res, 403, { error: 'Petición no válida.' });
    let b;
    try { b = await cuerpo(req); } catch { return responder(res, 400, { error: 'Petición no válida.' }); }
    const pregunta = String(b?.pregunta || '').trim();
    if (!pregunta || pregunta.length > LARGO_PREGUNTA) return responder(res, 400, { error: `Escribe una pregunta de menos de ${LARGO_PREGUNTA} letras.` });
    if (!process.env.ANTHROPIC_API_KEY) return responder(res, 503, { error: 'Todavía no está encendida.' });
    let c;
    // Sin contador no se contesta: es lo que frena el gasto.
    try { c = await gastar(cliente.id); } catch { return responder(res, 503, { error: 'Todavía no está encendida.' }); }
    if (!c.ok) return responder(res, 429, { error: c.motivo === 'total' ? 'Este mes ya no quedan preguntas. Vuelven el día 1.' : 'Has gastado tus preguntas de este mes. Vuelven el día 1.' });
    try {
      const x = await contestar(pregunta, b.historia);
      if (!x.texto) {
        await devolver(cliente.id);
        return responder(res, 502, { error: x.rehusa ? 'A eso no puedo contestar.' : 'No me ha salido respuesta. Pregúntalo de otra forma.' });
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      return res.end(JSON.stringify({ tipo: 'fin', texto: x.texto, citas: comprobarCitas(x.texto, base.docs), quedan: c.quedan }) + '\n');
    } catch (e) {
      await devolver(cliente.id).catch(() => {});
      console.error('[ia]', e.status || e.name);
      return responder(res, 502, { error: e.sinSaldo || e.status === 401 || e.status === 403 ? 'Ahora mismo no puedo contestar. Avisa a quien te ha invitado.' : e.status === 429 ? 'Hay mucha gente preguntando. Prueba en un minuto.' : 'La respuesta no llega. Vuelve a intentarlo.' });
    }
  } catch (e) {
    console.error('[ia]', e.name);
    return responder(res, 500, { error: 'Algo ha fallado.' });
  }
}
