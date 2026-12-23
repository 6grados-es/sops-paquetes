// Paso 2 entero: carpeta secreta, permisos, programas y clave. Uso: node preparar.mjs
import { copyFileSync, mkdirSync, chmodSync, realpathSync, existsSync } from "node:fs";
import { execFileSync, execSync } from "node:child_process";
import { homedir, userInfo } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [may, men] = process.versions.node.split(".").map(Number);
if (may < 22 || (may === 22 && men < 15)) {
  console.log(`Tu Node es ${process.versions.node} y hace falta 22.15 o más.`);
  process.exit(1);
}
const aqui = dirname(fileURLToPath(import.meta.url));
const antigua = join(homedir(), ".config", "enable-banking");
if (existsSync(join(antigua, "privada.pem"))) {
  console.log(`Ya tienes una conexión en ${antigua}: no creo otra. Trabaja en esa carpeta.`);
  process.exit(0);
}
const d = join(homedir(), ".enable-banking");
mkdirSync(d, { recursive: true });
if (realpathSync(d).includes("OneDrive")) {
  console.log("La carpeta cae dentro de OneDrive (se copiaría a internet). Paro aquí.");
  process.exit(1);
}
if (process.platform === "win32") {
  execFileSync("icacls", [d, "/inheritance:r", "/grant:r", `${userInfo().username}:(OI)(CI)F`], { stdio: "ignore" });
} else chmodSync(d, 0o700);
// Los que ya estén en la carpeta mandan: pueden ser más nuevos que los de esta skill.
for (const f of ["clave.mjs", "banco.mjs"]) {
  if (existsSync(join(d, f))) console.log(`Ya hay ${f}: no lo piso.`);
  else copyFileSync(join(aqui, f), join(d, f));
}
// Sin "npm init": falla porque el nombre de la carpeta empieza por punto.
execSync("npm install --prefix . node-forge@1 --no-audit --no-fund", { cwd: d, stdio: "inherit" });
execFileSync(process.execPath, ["clave.mjs"], { cwd: d, stdio: "inherit" });
console.log(`Carpeta: ${d}`);
