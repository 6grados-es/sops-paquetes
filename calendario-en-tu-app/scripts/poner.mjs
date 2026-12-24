// poner.mjs — mete el calendario en la carpeta de tu aplicación (o en una nueva, para la pantalla sola).
//   node poner.mjs <carpeta> [--aunque-este-publicada] [--puerto 4721]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), ip = args.indexOf('--puerto'), dada = args.find((a, i) => !a.startsWith('--') && !(ip >= 0 && i === ip + 1));
if (!dada) { console.log('Uso: node poner.mjs <carpeta de tu aplicación>'); process.exit(2); }
// Si el 4710 está ocupado, el número elegido queda escrito en abrir.command y abrir.cmd.
const puerto = ip >= 0 ? Number(args[ip + 1]) : 0;
if (ip >= 0 && !(Number.isInteger(puerto) && puerto > 0 && puerto < 65536)) { console.log('--puerto lleva un número, por ejemplo --puerto 4721'); process.exit(2); }
const conPuerto = puerto ? '--puerto ' + puerto + ' ' : '';
const app = path.resolve(dada), modulo = path.join(path.dirname(fileURLToPath(import.meta.url)), 'modulo');
const privada = path.resolve(process.env.CALENDARIO_CARPETA || path.join(os.homedir(), '.config', 'calendario-en-tu-app'));
const rel = path.relative(app, privada);
if (app === path.resolve(os.homedir()) || (!rel.startsWith('..') && !path.isAbsolute(rel))) { console.log('Elige la carpeta de tu aplicación, no tu carpeta de usuario: las claves no pueden quedar dentro.'); process.exit(1); }

// ¿Esta carpeta sale a internet?
const hay = f => fs.existsSync(path.join(app, f));
const senales = ['vercel.json', '.vercel', 'netlify.toml', '.netlify', 'firebase.json', 'wrangler.toml', 'render.yaml', 'fly.toml', 'railway.json', 'CNAME', '.github/workflows'].filter(hay);
// La copia en internet puede estar apuntada en una carpeta de más arriba (tu web dentro de un proyecto).
for (let d = app; d !== path.dirname(d) && d !== path.resolve(os.homedir()); d = path.dirname(d))
  try { if (/^\s*url\s*=/m.test(fs.readFileSync(path.join(d, '.git', 'config'), 'utf8'))) { senales.push('copia en GitHub u otro sitio'); break; } } catch {}
if (senales.length && !args.includes('--aunque-este-publicada')) {
  console.log(`PARA: parece que esta aplicación está publicada en internet (${senales.join(', ')}).
Enseñar ahí tu calendario se lo enseñaría a cualquiera. Este módulo solo contesta en tu propio ordenador:
en la web publicada el calendario NO saldrá. Si aun así quieres ponerlo en esta carpeta, dilo y se repite
con --aunque-este-publicada. No se ha copiado nada.`);
  process.exit(3);
}

const destino = path.join(app, 'calendario');
if (fs.existsSync(destino) && !(fs.statSync(destino).isDirectory() && !fs.readdirSync(destino).length)) {
  if (!fs.existsSync(path.join(destino, 'calendario.mjs'))) { console.log(`Ya hay una carpeta «calendario» que no es de este módulo (${destino}). No la toco.`); process.exit(1); }
  const vieja = path.join(app, 'calendario-anterior-' + Date.now());
  fs.renameSync(destino, vieja); console.log('La copia anterior queda en ' + vieja);
}
fs.mkdirSync(destino, { recursive: true });
for (const f of ['calendario.mjs', 'ical.mjs', 'pantalla.js', 'pantalla.css', 'servidor.mjs']) fs.copyFileSync(path.join(modulo, f), path.join(destino, f));
// Para abrirlo con doble clic. Si la aplicación son páginas sueltas, se sirven junto al calendario.
const sueltas = fs.readdirSync(app).some(f => f.toLowerCase().endsWith('.html'));
fs.writeFileSync(path.join(destino, 'abrir.command'), '#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nPATH="$PATH:/usr/local/bin:/opt/homebrew/bin"\nexec node servidor.mjs ' + (sueltas ? '--web .. ' : '') + conPuerto + '--abrir\n', { mode: 0o755 });
fs.writeFileSync(path.join(destino, 'abrir.cmd'), '@echo off\r\ncd /d "%~dp0"\r\nnode servidor.mjs ' + (sueltas ? '--web .. ' : '') + conPuerto + '--abrir\r\npause\r\n');
console.log(`Puesto en ${destino}

Pantalla sola:  node "${path.join(destino, 'servidor.mjs')}" ${conPuerto}--abrir
Panel de páginas sueltas:  node "${path.join(destino, 'servidor.mjs')}" --web "${app}" ${conPuerto}--abrir
  y en su página:  <div data-calendario></div><script src="/api/calendario/pantalla.js"></script>
Aplicación con servidor en Node:
  import { crearCalendario } from './calendario/calendario.mjs';
  const calendario = crearCalendario();
  if (await calendario.manejar(req, res)) return;   // lo primero de cada petición`);
