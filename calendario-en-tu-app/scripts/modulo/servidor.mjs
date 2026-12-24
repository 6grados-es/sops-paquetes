// servidor.mjs — la pantalla del calendario, sola. Solo escucha en tu ordenador.
//   node servidor.mjs [--puerto 4710] [--web <carpeta de tu panel>] [--abrir]
// Con --web sirve también los archivos de esa carpeta: añade en su página  <div data-calendario></div><script src="/api/calendario/pantalla.js"></script>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { crearCalendario } from './calendario.mjs';

const args = process.argv.slice(2), valor = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const puerto = Number(valor('--puerto') ?? process.env.CALENDARIO_PUERTO ?? 4710);
const web = valor('--web') ? fs.realpathSync(path.resolve(valor('--web'))) : null;
const calendario = crearCalendario({ proyecto: web || path.dirname(fileURLToPath(import.meta.url)) });
const PAGINA = '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mi calendario</title><link rel="icon" href="data:,"><body style="margin:0;background:#fff"><main style="max-width:1180px;margin:0 auto"><div data-calendario></div></main><script src="/api/calendario/pantalla.js"></script>';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

// Un archivo de tu panel. Nunca los que empiezan por punto (.env, .git) ni nada de fuera de la carpeta.
function archivo(ruta) {
  try {
    let r = decodeURIComponent(ruta); if (r.endsWith('/')) r += 'index.html';
    if (r.split(/[\\/]/).some(t => t.startsWith('.'))) return null;
    const f = fs.realpathSync(path.join(web, r)), rel = path.relative(web, f);
    if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(t => t.startsWith('.')) || !TIPOS[path.extname(f).toLowerCase()] || !fs.statSync(f).isFile()) return null;
    return f;
  } catch { return null; }
}

async function atender(req, res) {
  if (await calendario.manejar(req, res)) return;
  const de = String(req.headers.host || '').toLowerCase();
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(de) || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(403); return res.end(); }
  const ruta = req.url.split('?')[0];
  const f = web && archivo(ruta);
  if (f) { res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f).toLowerCase()], 'X-Content-Type-Options': 'nosniff' }); return res.end(fs.readFileSync(f)); }
  if (ruta === '/' || ruta === '/calendario') { res.writeHead(200, { 'Content-Type': TIPOS['.html'], 'Content-Security-Policy': "frame-ancestors 'none'" }); return res.end(PAGINA); }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('No existe.');
}

const servidor = http.createServer(atender);
servidor.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${puerto} está ocupado. ¿Ya lo tienes abierto? Si no, usa --puerto con otro número.` : 'No se ha podido encender: ' + e.code); process.exit(1); });
servidor.listen(puerto, '127.0.0.1', () => {
  const real = servidor.address().port, url = 'http://localhost:' + real;
  http.createServer(atender).on('error', () => {}).listen(real, '::1');   // «localhost» puede ser cualquiera de las dos
  console.log(`Tu calendario: ${url}\nDirección de vuelta para la llave: ${url}/api/calendario/vuelta\nDéjalo abierto. Para apagarlo, cierra esta ventana (o Ctrl+C).`);
  if (args.includes('--abrir')) {
    const [orden, a] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
    spawn(orden, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  }
});
