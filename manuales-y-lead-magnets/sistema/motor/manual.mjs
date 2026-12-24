#!/usr/bin/env node
// El sistema:  node motor/manual.mjs <orden>. Los manuales se crean con la skill manual-crear y se juzgan con manual-juez.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { RAIZ, generar } from "./generar.mjs";
import { servir } from "./panel.mjs";

const [orden, a] = process.argv.slice(2);
const AYUDA = `Órdenes:
  generar            saca web, texto, lead magnet, panel y los PDF ya exportados
  panel [puerto]     abre el panel en tu ordenador
  publicar           sube el panel a tu cuenta de Vercel`;

async function hacer() {
  const { manuales, fallos, sinHacer, salida, cambiada, hechos } = await generar();
  fallos.forEach((f) => console.log(`MAL · ${f}`));
  sinHacer.forEach((id) => console.log(`${id}: aún sin maquetar (no tiene manual.html)`));
  if (!cambiada) { console.log("No se ha cambiado la salida anterior."); return 1; }
  if (fallos.length) console.log("Los que fallan conservan su versión anterior, si la tenían; el resto sí se ha actualizado.");
  manuales.forEach((m) => console.log(`${m.id} · v${m.version} · ${m.estado}${m.pdf === "no" ? " · sin PDF todavía" : m.pdf === "antes" ? " · PDF de antes de los cambios" : ""}`));
  console.log(`${manuales.length} manuales en ${join(salida, "public")}`);
  return !fallos.length ? 0 : hechos ? 2 : 1; // 2: solo alguno ha fallado
}

try {
  if (orden === "generar") process.exitCode = await hacer();
  else if (orden === "panel") {
    const pub = join(RAIZ, "salida", "public");
    if (!existsSync(pub) && (await hacer()) === 1) process.exit(1);
    servir(pub, Number(a) || 4800);
  } else if (orden === "publicar") {
    if ((await hacer()) === 1) process.exit(1);
    const r = spawnSync("npx", ["--yes", "vercel", "deploy", "--prod"], { cwd: join(RAIZ, "salida"), stdio: "inherit", shell: process.platform === "win32" });
    if (r.status) process.exit(r.status);
    console.log("Si el panel pide contraseña y no te deja entrar, falta ponerla: mira «Publicarlo» en el LEEME.");
  } else console.log(AYUDA);
} catch (x) { console.error(`MAL · ${x.message}`); process.exitCode = 1; }
