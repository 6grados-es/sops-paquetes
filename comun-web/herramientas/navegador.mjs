// Abre un navegador sin ventana y sin sonido, y sirve una carpeta en local. Lo usan los demás guiones.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join, resolve, extname, sep, basename, dirname } from 'node:path';
import { homedir } from 'node:os';

export async function abreNavegador() {
  // Playwright puede estar en la carpeta desde la que se llama o en ~/capturas (fuera de la web).
  let chromium;
  for (const base of [process.cwd(), join(homedir(), 'capturas')]) {
    try { ({ chromium } = createRequire(join(base, 'x.js'))('playwright')); break; } catch {}
  }
  if (!chromium) {
    console.error('Falta Playwright. Instálalo fuera de tu web:\n  mkdir ~/capturas\n  cd ~/capturas\n  npm install playwright\n  npx playwright install chromium\ny vuelve a lanzar este guion.');
    process.exit(2);
  }
  const args = ['--mute-audio', '--disable-audio-output'];
  try { return await chromium.launch({ channel: 'chrome', args }); }  // tu Chrome, si lo tienes
  catch { return await chromium.launch({ args }); }
}

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };

// Si le das una dirección la usa; si le das una carpeta o un .html, lo sirve en local mientras dure el guion.
export async function direccionDe(destino) {
  if (/^https?:\/\//.test(destino)) return { url: destino, cerrar() {} };
  let raiz = resolve(destino), pagina = '';
  if (!existsSync(raiz)) { console.error(`No existe ${raiz}`); process.exit(2); }
  if (statSync(raiz).isFile()) { pagina = encodeURIComponent(basename(raiz)); raiz = dirname(raiz); }
  const servidor = createServer((req, res) => {
    let ruta = join(raiz, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (ruta !== raiz && !ruta.startsWith(raiz + sep)) { res.writeHead(403); return res.end(); }
    if (existsSync(ruta) && statSync(ruta).isDirectory()) ruta = join(ruta, 'index.html');
    if (!existsSync(ruta) && existsSync(ruta + '.html')) ruta += '.html';
    if (!existsSync(ruta)) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'content-type': TIPOS[extname(ruta).toLowerCase()] || 'application/octet-stream' });
    res.end(readFileSync(ruta));
  });
  await new Promise(r => servidor.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${servidor.address().port}/${pagina}`, cerrar: () => servidor.close() };
}

export function opciones(argv) {
  const sueltos = [], o = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      o[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    } else sueltos.push(argv[i]);
  }
  return { sueltos, o };
}
