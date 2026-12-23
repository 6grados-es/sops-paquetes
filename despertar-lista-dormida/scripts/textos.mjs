// Apartados C y D del encargo: rellena las cinco plantillas y las tres respuestas, y las comprueba. No envía nada.
// Uso: node textos.mjs respuestas.json [salida]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const [entrada, salida = "textos"] = process.argv.slice(2);
if (!entrada) { console.log("Uso: node textos.mjs respuestas.json [carpeta de salida]"); process.exit(2); }
const r = JSON.parse(readFileSync(entrada, "utf8"));
const huecos = { "TU NOMBRE": r.nombre, "TU NEGOCIO": r.negocio, "LO QUE VENDES": r.vendes, "LA CAMPAÑA": r.campana,
  "LA OFERTA": r.oferta, IMPORTE: r.importe, PLAZO: r.plazo, DESPEDIDA: r.despedida };
const encargo = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "referencias", "encargo.md"), "utf8");
const [desde, hasta] = ["\nC · ESCRIBE", "\nD · COMPRUEBA"].map((m) => {
  if (encargo.split(m).length !== 2) { console.log(`El encargo no tiene una sola vez «${m.trim()}».`); process.exit(1); }
  return encargo.indexOf(m);
});
const trozo = encargo.slice(desde, hasta);
const rotulos = [["audio", "AUDIO ("], ["vale", "VALE ("], ["recompra", "RECOMPRA ("], ["correo", "CORREO ("], ["llamada", "GUION DE LLAMADA ("], ["respuestas", "RESPUESTAS ("]];
const textos = {}; let actual = null;
for (const linea of trozo.split("\n")) {
  const rotulo = rotulos.find(([, t]) => linea.startsWith(t));
  if (rotulo) { actual = rotulo[0]; textos[actual] = []; continue; }
  if (!actual || linea.startsWith("Solo si te digo que tengo un CRM")) continue;
  textos[actual].push(linea);
}
const avisos = [];
for (const [nombre] of rotulos) {
  let t = (textos[nombre] || []).join("\n").trim();
  if (!t) { console.log(`No encuentro la plantilla «${nombre}» en el encargo.`); process.exit(1); }
  if (!r.plazo) t = t.split("\n").map((l) => l
    .replace(/ y te lo mando en \[PLAZO\]/, "")
    .replace(/^Te lo mando a \{poblacion\} en \[PLAZO\]\.$/, "")).filter(Boolean).join("\n");
  textos[nombre] = t.replace(/\[([^\]\n]+)\]/g, (todo, k) => (huecos[k] ? String(huecos[k]).trim() : todo));
}
if (!r.plazo) avisos.push("No hay plazo de envío: he quitado las frases que lo nombraban.");
const juntos = Object.values(textos).join("\n");
const { respuestas, ...cinco } = textos;
const nRespuestas = respuestas.split("\n").filter((l) => l.startsWith("Si ")).length;
const llaves = [...new Set([...juntos.matchAll(/\{([^}]*)\}/g)].map((m) => m[1]))];
const validas = ["nombre", "poblacion", "codigo", "enlace", "hasta"];
const sinRellenar = [...juntos.matchAll(/\[[^\]\n]*\]/g)].length;
const conBaja = ["vale", "recompra", "correo", "llamada"].filter((n) => /no te escribo|«baja»|no vuelvo a hacerlo/.test(textos[n])).length;
const conNombre = Object.entries(cinco).filter(([, t]) => r.nombre && r.negocio && t.includes(r.nombre) && t.includes(r.negocio)).length;
mkdirSync(salida, { recursive: true });
for (const [nombre, t] of Object.entries(textos)) writeFileSync(join(salida, `${nombre}.txt`), t + "\n");
if (r.crm) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const [asunto, ...cuerpo] = textos.correo.split("\n");
  const html = cuerpo.map((l) => l.startsWith("Pedirlo ahora:")
    ? '<p><a href="{enlace}" style="background:#111;color:#fff;padding:12px 20px;text-decoration:none">Pedirlo ahora</a></p>'
    : `<p>${esc(l)}</p>`).join("\n");
  writeFileSync(join(salida, "correo.html"),
    `<!doctype html>\n<html lang="es"><head><meta charset="utf-8"><title>${esc(asunto.replace(/^Asunto: /, ""))}</title></head><body>\n${html}\n</body></html>\n`);
}
console.log(`- Textos escritos: ${Object.keys(cinco).length} de 5`);
console.log(`- Respuestas escritas: ${nRespuestas} de 3`);
console.log(`- Huecos [CORCHETES] sin rellenar: ${sinRellenar} (debe ser 0)`);
console.log(`- Llaves distintas que usas: ${llaves.length} de 5`);
console.log(`- Líneas de baja: ${conBaja} de 4`);
console.log(`- Textos que llevan tu nombre y tu negocio: ${conNombre} de 5`);
for (const a of avisos) console.log(`AVISO: ${a}`);
const malas = llaves.filter((l) => !validas.includes(l));
if (malas.length) console.log(`FALLA: llaves que no existen: ${malas.join(", ")}`);
console.log(`Guardados en ${salida}. No se ha enviado nada.`);
process.exitCode = sinRellenar || malas.length || conBaja < 4 || conNombre < 5 || nRespuestas < 3 ? 1 : 0;
