// En texto: dónde se va más gente y qué parte casi nadie ve. Los últimos 28 días (sin contar hoy) frente a los 28 de antes.
// Uso: node informe.mjs <carpeta de la web> <https://tuweb> [--hoy] [--dias 7]
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2), [carpeta, web] = args, soloHoy = args.includes("--hoy");
const dias = Math.min(200, Math.max(1, Number(args[args.indexOf("--dias") + 1]) || 28));
const para = (m) => { console.error(m); process.exit(1); };
if (!carpeta || !web) para("Uso: node informe.mjs <carpeta de la web> <https://tuweb> [--hoy] [--dias 7]");
const ruta = join(carpeta, ".medir-llave");
if (!existsSync(ruta)) para("No está .medir-llave en esa carpeta: ¿es la carpeta de la web? Se crea con poner.mjs.");
const U = { exports: {} };
new Function("module", readFileSync(join(dirname(fileURLToPath(import.meta.url)), "web/uso/analisis.js"), "utf8"))(U);
const { analiza, antesDe, POCAS } = U.exports;
async function pide(q) {
  const r = await fetch(new URL("/api/uso?" + q, web), { headers: { "x-llave": readFileSync(ruta, "utf8").trim() } }).catch((e) => para("No llego a la web: " + e.message));
  if (r.status === 401) para("La web no acepta la llave. Pon LLAVE_INFORME en tu alojamiento (en Vercel, con llave.mjs subir) y vuelve a publicar.");
  if (!r.ok) para(`La web contesta ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
const sitio = await pide("mapa");
U.exports.rutas(sitio.rutas);
const dia = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: sitio.zona }).format(new Date(Date.now() - n * 86400000));
const [desde, hasta] = soloHoy ? [dia(0), dia(0)] : [dia(dias), dia(1)];
const [a, b] = antesDe(desde, hasta), hora = Number(new Intl.DateTimeFormat("en-GB", { timeZone: sitio.zona, hour: "2-digit", hourCycle: "h23" }).format(new Date()));
const { datos } = await pide(`desde=${desde}&hasta=${hasta}`), { datos: antes } = await pide(`desde=${a}&hasta=${b}`);
const A = analiza({ datos, antes, sitio, desde, hasta, hora: soloHoy ? hora : null });
const es = (f) => f.split("-").reverse().join("/"), pct = (x, y) => (y ? Math.round((x / y) * 100) : 0), P = sitio.palabras;
const dice = (c) => (!c ? "" : ` (${c.mas > 0 ? c.mas + " más" : c.mas < 0 ? -c.mas + " menos" : "igual"} que antes${c.claro || !c.mas ? "" : ": puede ser casualidad"})`);

console.log(`${sitio.web} · ${soloHoy ? "HOY " + es(desde) : "del " + es(desde) + " al " + es(hasta)}\n`);
console.log(`Visitas: ${A.visitas}${dice(A.cambio?.visitas)} · ${P.varios.toLowerCase()}: ${A.final}${dice(A.cambio?.final)}`);
if (!A.visitas) para("Todavía no hay nada que contar.");
console.log("Camino: " + A.camino.pasos.map((p) => `${p.nombre} ${p.n}`).join(" → "));
if (A.pocas) {
  console.log(`\nCon menos de ${POCAS} visitas no se saca ninguna conclusión. Espera o enseña la web en más sitios.`);
} else {
  const i = A.camino.peor, p = i == null ? null : A.camino.pasos[i];
  if (p) console.log(`\nDÓNDE SE VA MÁS GENTE: después de «${p.nombre}» se van ${p.van} de ${p.n} (${pct(p.van, p.n)} %).`);
  const T = A.partes.partes, base = A.partes.base;
  if (T.length > 1 && base >= POCAS) {
    const peor = T.reduce((x, y) => (y.llegan < x.llegan ? y : x));
    console.log(`LA PARTE QUE MENOS SE VE: «${peor.nombre}»: llega el ${pct(peor.llegan, base)} % (${peor.llegan} de ${base}).`);
    let salto = null;
    for (let j = 1; j < T.length; j++) { const cae = T[j - 1].llegan - T[j].llegan; if (cae > 0 && (!salto || cae > salto.cae)) salto = { cae, antes: T[j - 1].nombre, despues: T[j].nombre }; }
    if (salto) console.log(`EL SALTO MÁS GRANDE de la portada: entre «${salto.antes}» y «${salto.despues}» se pierden ${salto.cae}.`);
  }
  if (A.horas.pico) console.log(`Hora fuerte: de ${A.horas.pico.de} a ${A.horas.pico.a || 24} h.`);
}
const lista = (L) => L.slice(0, 5).map((x) => `${x[0]} ${x[1]}`).join(" · ") || "nada todavía";
console.log("\nPulsan: " + lista(A.botones.map((x) => [x.nombre, x.visitas])));
console.log("Llegan de: " + lista(A.origenes.map((x) => [x.nombre, x.n])));
console.log("\n«Pulsar para escribir» no es haber escrito: los mensajes de verdad están en tu teléfono o tu correo.");
