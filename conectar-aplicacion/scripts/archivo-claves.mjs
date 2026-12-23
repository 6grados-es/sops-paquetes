// Vía «clave»: crea el archivo de claves fuera de cualquier repositorio, con la línea vacía.
// Nunca imprime el valor. Uso: node archivo-claves.mjs NOMBRE_DE_LA_LINEA [ruta]
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
const [linea, ruta = join(homedir(), ".claves", "claves.env")] = process.argv.slice(2);
if (!/^[A-Z][A-Z0-9_]*$/.test(linea || "")) {
  console.log("Uso: node archivo-claves.mjs NOMBRE_EN_MAYUSCULAS [ruta]  (ejemplo: GROQ_API_KEY)");
  process.exit(2);
}
const archivo = resolve(ruta);
mkdirSync(dirname(archivo), { recursive: true });
for (let d = realpathSync(dirname(archivo)); ; d = dirname(d)) {
  if (existsSync(join(d, ".git"))) { console.log(`${archivo} cae dentro de un repositorio (${d}). Elige otro sitio.`); process.exit(1); }
  if (d === dirname(d)) break;
}
const antes = existsSync(archivo) ? readFileSync(archivo, "utf8") : "";
const patron = new RegExp(`^\\s*(?:export\\s+)?${linea}\\s*=\\s*`);
const hay = antes.split(/\r?\n/).find((l) => patron.test(l));
if (hay === undefined) appendFileSync(archivo, `${antes && !antes.endsWith("\n") ? "\n" : ""}${linea}=\n`, { mode: 0o600 });
if (process.platform !== "win32") chmodSync(archivo, 0o600);
const llena = hay !== undefined && hay.replace(patron, "").trim() !== "";
console.log(`Archivo: ${archivo}`);
console.log(`${linea}: ${llena ? "ya tiene valor" : "vacía; pega la clave detrás del = y guarda"}`);
