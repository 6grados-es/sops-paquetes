// Instala la skill horas-ahorradas en Claude. No toca ninguna otra skill ni tus ajustes.
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

if (Number(process.versions.node.split(".")[0]) < 18) { console.error("Hace falta Node 18 o más nuevo: https://nodejs.org"); process.exit(1); }
const aqui = dirname(fileURLToPath(import.meta.url)), nombre = "horas-ahorradas";
const base = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
const skill = join(base, "skills", nombre);
if (existsSync(skill)) {
  // La copia anterior se guarda fuera de "skills" para que no salga dos veces.
  const vieja = join(base, "skills-anteriores", `${nombre}-${Date.now()}`);
  mkdirSync(dirname(vieja), { recursive: true });
  renameSync(skill, vieja);
  console.log(`Ya la tenías: la anterior queda en ${vieja}`);
}
// Copia a mano: cpSync falla en algunos Windows con tildes en la ruta.
const copiar = (de, a) => {
  mkdirSync(a, { recursive: true });
  for (const e of readdirSync(de, { withFileTypes: true }))
    e.isDirectory() ? copiar(join(de, e.name), join(a, e.name)) : copyFileSync(join(de, e.name), join(a, e.name));
};
copiar(join(aqui, "skills", nombre), skill);
console.log(`Instalada: ${skill}`);
console.log("Abre un chat nuevo en Claude y di: «Cuenta mis horas».");
