// Antes de subir o publicar: deja fuera claves, material/ y carpetas pesadas, y comprueba que no suben.
//
//   node limpio.mjs <carpeta de la web> [--vercel-extra CLAUDE.md]
//   node limpio.mjs <carpeta> --web https://tudominio.es --ruta material/prometer.md   (tiene que dar 404)
import { existsSync, readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { opciones } from './navegador.mjs';

const { sueltos, o } = opciones(process.argv.slice(2));
const carpeta = resolve(sueltos[0] || '.');
if (!existsSync(carpeta)) { console.error(`No existe la carpeta ${carpeta}`); process.exit(2); }
const mal = [];
const apunta = (archivo, lineas) => {
  const ruta = join(carpeta, archivo);
  const hay = existsSync(ruta) ? readFileSync(ruta, 'utf8') : '';
  const faltan = lineas.filter(l => !hay.split(/\r?\n/).includes(l));
  if (faltan.length) appendFileSync(ruta, `${hay && !hay.endsWith('\n') ? '\n' : ''}${faltan.join('\n')}\n`);
  console.log(`${archivo}: ${faltan.length ? 'añadido ' + faltan.join(' ') : 'ya estaba'}`);
};
const base = ['.env*', 'node_modules/', '.vercel', 'material/'];
apunta('.gitignore', base);
// Las notas para Claude se guardan en git, pero no salen en la web.
const web = [...base, 'CLAUDE.md', 'AGENTS.md', '.claude/'];
apunta('.vercelignore', o['vercel-extra'] ? [...new Set([...web, ...String(o['vercel-extra']).split(',')])] : web);

const git = (...a) => execFileSync('git', ['-C', carpeta, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
let esRepo = true;
try { git('rev-parse', '--git-dir'); } catch { esRepo = false; }
if (!esRepo) console.log('Aquí no hay git. Si vas a subir la carpeta con git, vuelve a lanzar esto después de «git init -b main» y antes de «git add».');
else {
  // .env.example y parecidos no llevan claves: se pueden subir.
  const prohibido = /(^|\/|')\.env(?!\.(example|sample|ejemplo|template)'?$)|node_modules|(^|\/|add ')material\//;
  const subiria = git('add', '-n', '.').split('\n').filter(l => prohibido.test(l));
  const subidos = git('ls-files').split('\n').filter(l => prohibido.test(l));
  if (subiria.length) mal.push(`«git add» subiría: ${subiria.join(', ')}`);
  if (subidos.length) mal.push(`ya están en git: ${subidos.join(', ')}. Sácalos sin borrarlos: git rm -r -q -f --cached --ignore-unmatch . y luego git add .`);
  try {
    const historia = git('log', '--all', '--oneline', '-n', '20', '--', '*.env*', ':(exclude)*.env.example', ':(exclude)*.env.sample', ':(exclude)*.env.ejemplo').trim();
    // No se puede borrar el pasado: avisa, pero no bloquea.
    if (historia) console.log(`AVISO PARA LA PERSONA: alguna vez se guardó un .env. Hay que cambiar esas claves en su servicio:\n${historia}`);
  } catch {}
}
if (o.web) {
  const url = new URL(String(o.ruta || 'material/prometer.md'), String(o.web).replace(/\/?$/, '/')).href;
  const r = await fetch(url, { redirect: 'follow' });
  console.log(`${url} responde ${r.status}`);
  if (r.status !== 404) mal.push(`${url} tenía que dar 404 y da ${r.status}: se ve algo privado`);
}
if (mal.length) { console.log('PARA:\n- ' + mal.join('\n- ')); process.exit(1); }
console.log(esRepo ? 'Limpio: no sube ninguna clave ni nada de material/.' : 'Apuntado. Todavía NO está comprobado (no hay git).');
