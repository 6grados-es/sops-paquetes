// La llave del panel, sin enseñarla. Igual en Mac y en Windows (una tubería de PowerShell le mete saltos de línea).
// Uso: node llave.mjs subir <carpeta de la web>    la guarda en Vercel (LLAVE_INFORME, producción)
//      node llave.mjs copiar <carpeta de la web>   la deja en el portapapeles, lista para pegar
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const [orden, carpeta] = process.argv.slice(2), web = carpeta && resolve(carpeta);
const para = (m) => { console.error(m); process.exit(1); };
if (!["subir", "copiar"].includes(orden) || !web || !existsSync(web)) para("Uso: node llave.mjs subir|copiar <carpeta de la web>");
const fichero = join(web, ".medir-llave");
if (!existsSync(fichero)) para("No está .medir-llave: lanza antes poner.mjs.");
const llave = readFileSync(fichero, "utf8").trim(), windows = process.platform === "win32";
if (!/^[0-9a-f]{48}$/.test(llave)) para("El archivo .medir-llave no tiene la forma de siempre. No he hecho nada.");

const [programa, argumentos] = orden === "subir"
  ? ["npx", ["--yes", "vercel@latest", "env", "add", "LLAVE_INFORME", "production"]]
  : [windows ? "clip" : "pbcopy", []];
const r = spawnSync(programa, argumentos, { cwd: web, input: llave, encoding: "utf8", shell: windows });
const dicho = `${r.stdout || ""}${r.stderr || ""}`.replaceAll(llave, "[llave]").trim();
if (r.error || r.status !== 0) para(`No ha salido: ${r.error ? r.error.message : dicho || "sin mensaje"}`);
console.log(orden === "subir" ? "La llave está en Vercel. Hace falta publicar para que valga." : "La llave está copiada. Pégala en el panel.");
