// Paso 1: separa tu lista por tipo de teléfono. Todo en tu ordenador; solo imprime cuántos hay.
// Uso: node separar.mjs lista.csv [carpeta de salida]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const [archivo, salida = "lista-separada"] = process.argv.slice(2);
if (!archivo) { console.log("Uso: node separar.mjs lista.csv [carpeta de salida]"); process.exit(2); }
let texto = readFileSync(archivo, "utf8").replace(/^\uFEFF/, "");
if (texto.includes("\uFFFD")) texto = readFileSync(archivo, "latin1");
const cabecera = texto.split(/\r?\n/)[0];
const sep = [";", "\t", ","].sort((a, b) => cabecera.split(b).length - cabecera.split(a).length)[0];
const filas = []; let fila = [], campo = "", comillas = false;
for (let i = 0; i < texto.length; i++) {
  const c = texto[i];
  if (comillas) {
    if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
    else if (c === '"') comillas = false;
    else campo += c;
  } else if (c === '"' && campo === "") comillas = true;
  else if (c === sep) { fila.push(campo); campo = ""; }
  else if (c === "\n" || c === "\r") {
    if (c === "\r" && texto[i + 1] === "\n") i++;
    fila.push(campo); filas.push(fila); fila = []; campo = "";
  } else campo += c;
}
if (campo !== "" || fila.length) { fila.push(campo); filas.push(fila); }
const [titulos, ...datos] = filas.filter((f) => f.some((x) => x.trim() !== ""));
const columnas = titulos.map((t, i) => [t, i]).filter(([t]) => /tel|m[oó]vil|phone|whatsapp|fijo/i.test(t)).map(([, i]) => i);
if (!columnas.length) { console.log("No veo ninguna columna de teléfono: ponle de título «Teléfono»."); process.exit(1); }
// Primero busca teléfonos españoles (aunque vengan dos en la misma celda); si no hay, se queda con las cifras.
const numeros = (celda) => {
  if (/^\s*(\+|00)(?!\s*34)/.test(celda)) return [celda.replace(/\D/g, "")];
  const es = celda.match(/(?<!\d)(?:(?:\+|00)?34[\s.-]*)?[6-9](?:[\s.-]*\d){8}(?!\d)/g);
  return es ? es.map((n) => n.replace(/\D/g, "").slice(-9)) : [celda.replace(/\D/g, "")];
};
const montones = { "con-movil": [], "con-fijo": [], "sin-telefono": [] };
let raros = 0;
for (const f of datos) {
  const todos = columnas.flatMap((i) => numeros(f[i] || "")).filter(Boolean);
  if (todos.some((n) => /^[67]\d{8}$/.test(n))) montones["con-movil"].push(f);
  else if (todos.some((n) => /^[89]\d{8}$/.test(n))) montones["con-fijo"].push(f);
  else { montones["sin-telefono"].push(f); if (todos.length) raros++; }
}
mkdirSync(salida, { recursive: true });
const csv = (f) => f.map((x) => (/[";,\t\r\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x)).join(";");
for (const [nombre, lista] of Object.entries(montones))
  writeFileSync(join(salida, `${nombre}.csv`), "\uFEFF" + [titulos, ...lista].map(csv).join("\r\n") + "\r\n");
const [m, f, s] = Object.values(montones).map((x) => x.length);
console.log(`Con móvil: ${m} · Con fijo: ${f} · Sin teléfono: ${s}`);
console.log(`Suman ${m + f + s} de ${datos.length} filas. ${m + f + s === datos.length ? "Cuadra." : "NO cuadra: recuenta."}`);
if (raros) console.log(`Dentro de «sin teléfono» hay ${raros} con un número que no reconozco: míralos.`);
