// La pantalla, solo en tu ordenador.
import http from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { ajustes, indice, ruta, join, PROGRAMA } from './base.mjs';
import { LARGO_PREGUNTA, cabecera } from './comun.mjs';
import { preguntar } from './preguntar.mjs';

const json = (r, c, o) => { r.writeHead(c, { 'content-type': 'application/json; charset=utf-8' }); r.end(JSON.stringify(o)); };
const cuerpo = (q) => new Promise((ok, mal) => { let s = ''; q.on('data', (d) => { s += d; if (s.length > 30000) { mal(new Error('Demasiado largo.')); q.destroy(); } }); q.on('end', () => { try { ok(JSON.parse(s)); } catch (e) { mal(e); } }); });
const PDFJS = join(PROGRAMA, 'node_modules', 'pdfjs-dist', 'legacy', 'build');

export function servir(puerto = Number(process.env.PUERTO || 4812)) {
  const { docs } = indice();
  const porId = new Map(docs.map((d) => [d.id, d]));
  let enMarcha = 0;
  const s = http.createServer(async (q, r) => {
    // Solo este ordenador: ni otra web ni otro nombre de máquina.
    const host = q.headers.host || '';
    if (!/^(localhost|127\.0\.0\.1):\d+$/.test(host)) return json(r, 403, { error: 'Solo desde este ordenador.' });
    if (q.method === 'POST' && q.headers.origin !== `http://${host}`) return json(r, 403, { error: 'Origen no permitido.' });
    try {
      const u = new URL(q.url, 'http://x'), que = u.searchParams.get('r');
      if (u.pathname === '/api/ia') {
        const a = ajustes();
        if (que === 'inicio') return json(r, 200, { nombre: a.nombre, de: a.de, ejemplos: a.ejemplos || [], documentos: new Set(docs.map((d) => d.titulo)).size, pideCodigo: false });
        if (que === 'trozo') {
          const d = porId.get(u.searchParams.get('id'));
          if (!d) return json(r, 404, { error: 'Esa página no existe.' });
          if (u.searchParams.get('pdf') && d.tipo === 'guia') {
            r.writeHead(200, { 'content-type': 'application/pdf' });
            return createReadStream(ruta('corpus', 'paginas', ...d.id.split('/')) + '.pdf').pipe(r);
          }
          return json(r, 200, { cab: cabecera(d), titulo: d.titulo, tipo: d.tipo, marca: d.marca, texto: d.texto });
        }
        if (que === 'preguntar' && q.method === 'POST') {
          const b = await cuerpo(q);
          const p = String(b.pregunta || '').trim();
          if (!p || p.length > LARGO_PREGUNTA) return json(r, 400, { error: `Escribe una pregunta de menos de ${LARGO_PREGUNTA} letras.` });
          if (enMarcha >= 2) return json(r, 429, { error: 'Ya hay dos preguntas a la vez. Espera un momento.' });
          r.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' });
          const corte = new AbortController();
          r.on('close', () => { if (!r.writableEnded) corte.abort(); });
          const manda = (o) => r.writableEnded || r.write(JSON.stringify(o) + '\n');
          enMarcha++;
          try {
            const x = await preguntar(p, b.historia, manda, corte.signal);
            manda({ tipo: 'fin', texto: x.texto, citas: x.citas });
          } catch (e) { manda({ tipo: 'error', error: e.message }); }
          finally { enMarcha--; r.end(); }
          return;
        }
        return json(r, 404, { error: 'No existe.' });
      }
      const f = u.pathname === '/' ? join(PROGRAMA, 'publico', 'index.html')
        : /^\/pdfjs\/pdf(\.worker)?\.min\.mjs$/.test(u.pathname) ? join(PDFJS, u.pathname.slice(7)) : null;
      if (!f || !existsSync(f)) return json(r, 404, { error: 'No está.' });
      r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
      createReadStream(f).pipe(r);
    } catch (e) { if (!r.headersSent) json(r, 400, { error: e.message }); else r.end(); }
  });
  s.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${puerto} está ocupado. Cierra la otra ventana o usa la variable PUERTO.` : e.message); process.exit(1); });
  s.listen(puerto, '127.0.0.1', () => console.log(`Tu asistente: http://localhost:${puerto}  (Ctrl+C para apagarlo)`));
}
