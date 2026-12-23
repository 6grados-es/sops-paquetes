// Las tres cifras de los últimos 7 días (sin contar hoy) frente a los 7 de antes.
// Uso: node informe.mjs <carpeta de la web> <https://tuweb> [--hoy]
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [carpeta, web] = process.argv.slice(2), soloHoy = process.argv.includes("--hoy");
const para = (m) => { console.error(m); process.exit(1); };
if (!carpeta || !web) para("Uso: node informe.mjs <carpeta de la web> <https://tuweb> [--hoy]");
const ruta = join(carpeta, ".medir-llave");
if (!existsSync(ruta)) para("No está .medir-llave en esa carpeta: ¿es la carpeta de la web? Se crea con poner.mjs.");
const r = await fetch(new URL("/api/informe?dias=15", web), { headers: { "x-llave": readFileSync(ruta, "utf8").trim() } })
  .catch((e) => para("No llego a la web: " + e.message));
if (r.status === 401) para("La web no acepta la llave. Sube LLAVE_INFORME a Vercel y vuelve a publicar.");
if (!r.ok) para(`La web contesta ${r.status}: ${(await r.text()).slice(0, 200)}`);
const datos = await r.json();
const fechas = Object.keys(datos).sort().reverse(); // hoy primero

function suma(dias) {
  const t = { visitas: 0, vistas: 0, escribir: 0, origenes: {}, canales: {}, paginas: {} };
  for (const f of dias) for (const [campo, n] of Object.entries(datos[f] || {})) {
    const [tipo, pagina, extra] = campo.split("|");
    if (tipo === "e") t.visitas += n;
    if (tipo === "v") { t.vistas += n; t.paginas[pagina] = (t.paginas[pagina] || 0) + n; }
    if (tipo === "o") t.origenes[extra] = (t.origenes[extra] || 0) + n;
    if (tipo === "c") { t.escribir += n; t.canales[extra] = (t.canales[extra] || 0) + n; }
  }
  return t;
}
const orden = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(" · ") || "nada todavía";
const dia = (f) => f.split("-").reverse().join("/");

if (soloHoy) {
  const h = suma(fechas.slice(0, 1));
  console.log(`HOY ${dia(fechas[0])}: ${h.visitas} visitas · ${h.vistas} páginas vistas · ${h.escribir} pulsaron para escribirte`);
  console.log("De dónde: " + orden(h.origenes));
} else {
  const a = suma(fechas.slice(1, 8)), b = suma(fechas.slice(8, 15));
  const vs = (x, y) => `${x} (la semana de antes, ${y})`;
  console.log(`Del ${dia(fechas[7])} al ${dia(fechas[1])}\n`);
  console.log(`1. Visitas: ${vs(a.visitas, b.visitas)} · páginas vistas: ${a.vistas}`);
  console.log(`2. De dónde: ${orden(a.origenes)}`);
  console.log(`3. Pulsaron para escribirte: ${vs(a.escribir, b.escribir)} · ${orden(a.canales)}`);
  console.log(`\nPáginas más vistas: ${orden(a.paginas)}`);
}
