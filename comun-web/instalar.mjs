// Copia una o varias skills (y los guiones comunes) donde tu asistente las lee.
//   node comun-web/instalar.mjs web-que-contesta [más skills]        (Claude Code)
//   node comun-web/instalar.mjs web-que-contesta --destino <carpeta> (otro asistente)
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const i = args.indexOf('--destino');
const destino = i >= 0 ? args.splice(i, 2)[1] : join(homedir(), '.claude', 'skills');
if (!args.length) { console.error('Di qué skill instalar. Ejemplo: node comun-web/instalar.mjs clonar-web'); process.exit(2); }
for (const s of args) if (!existsSync(join(repo, s, 'SKILL.md'))) { console.error(`No existe la skill ${s}`); process.exit(2); }
mkdirSync(destino, { recursive: true });
for (const s of [...args, 'comun-web']) {
  cpSync(join(repo, s), join(destino, s), { recursive: true, force: true });
  console.log(`Instalado: ${join(destino, s)}`);
}
console.log('Listo. Abre un chat nuevo para que aparezca la skill.');
