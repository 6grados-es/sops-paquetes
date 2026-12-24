// Copia la skill a tu carpeta de skills (Claude y, si lo tienes, Codex). Mac y Windows.
import { existsSync, mkdirSync, renameSync, copyFileSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Copia a mano: cpSync se cae en Windows con Node 22 si la ruta lleva tildes o ñ.
function copiar(de, a, vale = () => true) {
  if (!vale(de)) return;
  if (!statSync(de).isDirectory()) { mkdirSync(dirname(a), { recursive: true }); copyFileSync(de, a); return; }
  mkdirSync(a, { recursive: true });
  for (const x of readdirSync(de)) copiar(join(de, x), join(a, x), vale);
}
const aqui = dirname(fileURLToPath(import.meta.url)), nombre = basename(aqui);
const destinos = [join(homedir(), ".claude")];
if (existsSync(join(homedir(), ".codex"))) destinos.push(join(homedir(), ".codex"));
for (const base of destinos) {
  const skill = join(base, "skills", nombre);
  if (existsSync(skill)) {
    // La copia anterior se guarda fuera de "skills" para que no salga dos veces.
    const vieja = join(base, "skills-anteriores", `${nombre}-${Date.now()}`);
    mkdirSync(dirname(vieja), { recursive: true });
    renameSync(skill, vieja);
    console.log(`Ya la tenías: la anterior queda en ${vieja}`);
  }
  mkdirSync(skill, { recursive: true });
  for (const x of ["SKILL.md", "referencias", "scripts", "plantilla", "pruebas"])
    if (existsSync(join(aqui, x))) copiar(join(aqui, x), join(skill, x));
  console.log(`Instalada: ${skill}`);
}
console.log("Abre un chat nuevo para que aparezca.");
