// Instala el panel en la carpeta «mi-carta» de tu usuario y la skill en Claude. No borra tus datos.
import { cpSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

if (Number(process.versions.node.split(".")[0]) < 18) { console.error("Hace falta Node 18 o más nuevo: https://nodejs.org"); process.exit(1); }
const aqui = dirname(fileURLToPath(import.meta.url));
const casa = join(homedir(), "mi-carta"), app = join(casa, "app");
mkdirSync(casa, { recursive: true });
rmSync(app, { recursive: true, force: true }); // solo el programa: tus datos están en mi-carta/datos
cpSync(join(aqui, "app"), app, { recursive: true });
console.log(`Panel en: ${app}`);

const destinos = [process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude")];
if (existsSync(join(homedir(), ".codex"))) destinos.push(join(homedir(), ".codex"));
for (const base of destinos) {
  const skill = join(base, "skills", "carta-semanal");
  if (existsSync(skill)) {
    const vieja = join(base, "skills-anteriores", `carta-semanal-${Date.now()}`);
    mkdirSync(dirname(vieja), { recursive: true });
    renameSync(skill, vieja);
    console.log(`Ya la tenías: la anterior queda en ${vieja}`);
  }
  cpSync(join(aqui, "skills", "carta-semanal"), skill, { recursive: true });
  console.log(`Skill instalada: ${skill}`);
}
console.log("Listo. Abre un chat nuevo en Claude y di: «Abre mi panel de la carta».");
