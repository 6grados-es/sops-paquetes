// Pone tu asistente en la carpeta MiIA de tu usuario y las dos skills en Claude. No pisa tu material, tus preguntas ni tus ajustes.
import { cpSync, existsSync, mkdirSync, renameSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

if (Number(process.versions.node.split('.')[0]) < 20) { console.error('Hace falta Node 20 o más nuevo: https://nodejs.org'); process.exit(1); }
const aqui = dirname(fileURLToPath(import.meta.url));
const casa = join(homedir(), 'MiIA');
mkdirSync(casa, { recursive: true });
for (const x of ['ia.mjs', 'lib', 'publico', 'web-plantilla', 'package.json', 'LEEME.md', 'PUBLICAR.md']) cpSync(join(aqui, x), join(casa, x), { recursive: true });
const nuevo = !existsSync(join(casa, 'material'));
if (nuevo) {
  for (const x of ['material', 'preguntas.md', 'ajustes.json', 'privados.txt']) if (!existsSync(join(casa, x))) cpSync(join(aqui, 'ejemplo', x), join(casa, x), { recursive: true });
}
for (const nombre of ['ia-preparar', 'ia-examinar']) {
  const skill = join(homedir(), '.claude', 'skills', nombre);
  if (existsSync(skill)) {
    const vieja = join(homedir(), '.claude', 'skills-anteriores', `${nombre}-${Date.now()}`);
    mkdirSync(dirname(vieja), { recursive: true });
    renameSync(skill, vieja);
    console.log(`Ya la tenías: la anterior queda en ${vieja}`);
  }
  cpSync(join(aqui, 'skills', nombre), skill, { recursive: true });
  console.log(`Skill instalada: ${skill}`);
}
console.log('Bajando las dos piezas que leen PDF (hace falta internet)…');
const r = spawnSync('npm install --omit=dev --omit=optional --no-audit --no-fund', { cwd: casa, stdio: 'inherit', shell: true });
if (r.status) { console.error(`No se han podido bajar. Con internet, entra en ${casa} y lanza: npm install`); process.exit(1); }
console.log(`\nListo en ${casa}.${nuevo ? ' Lleva un ejemplo inventado (Vivero Las Jaras) para probar.' : ''}\nAbre un chat nuevo en Claude y di: «Prepara mi asistente».`);
