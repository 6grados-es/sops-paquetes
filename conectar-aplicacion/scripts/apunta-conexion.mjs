// Paso 4: apunta dónde vive la llave en conexiones.md (app, cuenta y sitio; sin claves).
// Uso: node apunta-conexion.mjs "Gmail" "personal" "cuenta de Claude" [conexiones.md]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const [app, cuenta, sitio, archivo = "conexiones.md"] = process.argv.slice(2);
const sitios = ["cuenta de Claude", "ordenador", "nube"];
if (!app || !cuenta || !sitios.includes(sitio)) {
  console.log(`Uso: node apunta-conexion.mjs "App" "cuenta" "${sitios.join("|")}" [archivo]`);
  process.exit(2);
}
if ([app, cuenta].some((x) => /[|\n]|\b(sk|pk|gsk|ghp|whsec)_|eyJ|[A-Za-z0-9_-]{32,}/.test(x))) {
  console.log("Eso parece una clave (o lleva una barra |). No la apunto.");
  process.exit(1);
}
const cabecera = "# Mis conexiones\n\n| App | Cuenta | Dónde vive la llave |\n|---|---|---|\n";
const antes = existsSync(archivo) ? readFileSync(archivo, "utf8") : cabecera;
const fila = `| ${app} | ${cuenta} | ${sitio} |`;
const lineas = antes.replace(/\n*$/, "").split("\n");
const i = lineas.findIndex((l) => l.startsWith(`| ${app} | ${cuenta} |`));
if (lineas[i] === fila) console.log("Ya estaba apuntada.");
else {
  // La misma app y cuenta solo sale una vez: si cambia de sitio, se cambia su fila.
  if (i < 0) lineas.push(fila); else lineas[i] = fila;
  writeFileSync(archivo, lineas.join("\n") + "\n");
  console.log(`Apuntada en ${archivo}: ${fila}`);
}
