// Fabrica tus claves EN TU ORDENADOR. Las ejecutas tú, en tu terminal: no las pegues en ningún chat.
//   node entrada/secretos.mjs            → ENTRADA_SECRETO y ENTRADA_CODIGO_DUENO
//   node entrada/secretos.mjs equipo     → además pide la contraseña del equipo y guarda solo su huella matemática
// Todo va al archivo entrada.secretos.env (no se sube). Copia cada línea a tu panel y borra el archivo.
import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { cifrarClave } from "./nucleo.mjs";

const azar = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
const lineas = [];
if (process.argv[2] === "equipo") {
  if (!process.stdin.isTTY) { console.log("Ejecútalo tú en una terminal: hay que teclear la contraseña."); process.exit(2); }
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const escribir = rl._writeToOutput.bind(rl);
  let callado = false;
  rl._writeToOutput = (s) => { if (!callado) escribir(s); };
  const preguntar = (q) => new Promise((ok) => { callado = false; rl.question(q, (r) => { process.stdout.write("\n"); ok(r); }); callado = true; });
  const uno = await preguntar("Contraseña del equipo (12 o más, no se ve): ");
  const dos = await preguntar("Repítela: ");
  rl.close();
  if (uno !== dos || uno.length < 12) { console.log("No coinciden o tiene menos de 12 caracteres. No se ha guardado nada."); process.exit(1); }
  lineas.push("CLAVE_EQUIPO_HASH=" + (await cifrarClave(uno)));
} else lineas.push("ENTRADA_SECRETO=" + azar(), "ENTRADA_CODIGO_DUENO=" + azar());
const archivo = "entrada.secretos.env";
try { writeFileSync(archivo, lineas.join("\n") + "\n", { flag: "a", mode: 0o600 }); }
catch { console.log("No he podido escribir " + archivo); process.exit(1); }
console.log(`Guardado en ${archivo}. Ábrelo tú, copia cada línea a las variables de tu panel y bórralo.`);
