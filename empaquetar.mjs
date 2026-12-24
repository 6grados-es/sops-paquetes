// Rehace zip/<paquete>.zip desde cada carpeta. Siempre sale el mismo archivo: mismo orden y misma fecha.
//   node empaquetar.mjs              escribe los ZIP y quita los que sobran
//   node empaquetar.mjs --comprobar  no escribe nada; falla si algún ZIP no coincide con su carpeta
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = dirname(fileURLToPath(import.meta.url));
const salida = join(repo, 'zip');
const comprobar = process.argv.includes('--comprobar');
const FUERA = /^(ORIGEN\.json|comprobar-origen\.(mjs|sh)|\.DS_Store|Thumbs\.db|desktop\.ini|__MACOSX|__pycache__|node_modules|\.git|\._.*|.*\.pyc)$/;

const orden = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const lista = (carpeta) => readdirSync(join(repo, carpeta), { withFileTypes: true })
  .filter((e) => !FUERA.test(e.name))
  .flatMap((e) => (e.isDirectory() ? lista(`${carpeta}/${e.name}`) : [`${carpeta}/${e.name}`]))
  .sort(orden);

const TABLA = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = TABLA[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const campos = (...pares) => { const b = Buffer.alloc(pares.reduce((t, [n]) => t + n, 0)); let i = 0; for (const [n, v] of pares) { if (n === 2) b.writeUInt16LE(v, i); else b.writeUInt32LE(v, i); i += n; } return b; };

// Sin comprimir: así el archivo no depende de la versión de Node que lo haga.
function zip(rutas) {
  const trozos = [], indice = [];
  let sitio = 0;
  const FECHA = (46 << 9) | (1 << 5) | 1; // 1-1-2026
  for (const ruta of rutas) {
    const nombre = Buffer.from(ruta), datos = readFileSync(join(repo, ruta));
    const comun = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, FECHA], [4, crc(datos)], [4, datos.length], [4, datos.length], [2, nombre.length], [2, 0]];
    const local = Buffer.concat([campos([4, 0x04034b50], ...comun), nombre, datos]);
    const modo = /\.(sh|command)$/.test(ruta) ? 0o100755 : 0o100644;
    indice.push(Buffer.concat([campos([4, 0x02014b50], [2, 0x0314], ...comun, [2, 0], [2, 0], [2, 0], [4, (modo << 16) >>> 0], [4, sitio]), nombre]));
    trozos.push(local);
    sitio += local.length;
  }
  const cola = Buffer.concat(indice);
  return Buffer.concat([...trozos, cola, campos([4, 0x06054b50], [2, 0], [2, 0], [2, rutas.length], [2, rutas.length], [4, cola.length], [4, sitio], [2, 0])]);
}

const paquetes = readdirSync(repo, { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !['zip', 'comun-web', 'node_modules'].includes(e.name) && existsSync(join(repo, e.name, 'README.md')))
  .map((e) => e.name).sort(orden);

const mal = [];
if (!comprobar) mkdirSync(salida, { recursive: true });
for (const p of paquetes) {
  // Los guiones comunes van dentro si el README o la skill los usan.
  const conComunes = ['SKILL.md', 'README.md'].some((f) => existsSync(join(repo, p, f)) && readFileSync(join(repo, p, f), 'utf8').includes('comun-web/'));
  const nuevo = zip([...lista(p), ...(conComunes ? lista('comun-web') : [])]);
  const ruta = join(salida, `${p}.zip`);
  if (!comprobar) writeFileSync(ruta, nuevo);
  else if (!existsSync(ruta)) mal.push(`falta zip/${p}.zip`);
  else if (!readFileSync(ruta).equals(nuevo)) mal.push(`zip/${p}.zip no coincide con su carpeta`);
}
for (const f of existsSync(salida) ? readdirSync(salida) : []) {
  if (FUERA.test(f) || paquetes.includes(f.replace(/\.zip$/, '')) && f.endsWith('.zip')) continue;
  if (comprobar) mal.push(`sobra zip/${f}`);
  else rmSync(join(salida, f), { recursive: true });
}
if (mal.length) { console.log(mal.join('\n') + '\nArréglalo con: node empaquetar.mjs (y git add zip)'); process.exit(1); }
console.log(`${paquetes.length} paquetes ${comprobar ? 'al día' : 'empaquetados'}.`);
