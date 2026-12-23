// La hoja «Mi oferta»: la escribe desde oferta.json, hace la suma y avisa de lo que no cuadra.
// Uso: node hoja.mjs oferta.json [mi-oferta.md]
import { readFileSync, writeFileSync } from "node:fs";
const [entrada, salida = "mi-oferta.md"] = process.argv.slice(2);
if (!entrada) { console.log("Uso: node hoja.mjs oferta.json [salida.md]"); process.exit(2); }
const o = JSON.parse(readFileSync(entrada, "utf8"));
const faltan = ["cliente", "actividad", "noQuiere", "quiere", "promesa", "principal", "garantia", "precio"].filter((k) => !o[k]);
if (faltan.length) { console.log(`Faltan en oferta.json: ${faltan.join(", ")}`); process.exit(1); }
const bonos = o.bonos || [], eur = (n) => `${Number(n).toLocaleString("es-ES", { useGrouping: "always" })} €`;
const sueltos = [o.principal, ...bonos];
if (sueltos.some((x) => !x.nombre || !(Number(x.suelto) > 0))) { console.log("Cada solución necesita «nombre» y «suelto» (su precio por separado)."); process.exit(1); }
const suma = sueltos.reduce((t, x) => t + Number(x.suelto), 0), valorBonos = suma - Number(o.principal.suelto);
const falla = [], avisos = [];
if (!(Number(o.precio) > 0 && Number(o.precio) < suma)) falla.push(`El precio de todo junto (${eur(o.precio)}) tiene que ser menor que la suma por separado (${eur(suma)}).`);
if (bonos.length < 1 || bonos.length > 3) falla.push("Van de 1 a 3 bonos.");
if (bonos.some((b) => !b.duda)) falla.push("Cada bono quita una duda concreta: falta «duda» en alguno.");
if (valorBonos <= Number(o.principal.suelto)) avisos.push("Los bonos no valen más que la solución principal. No los infles.");
const hoja = `# MI OFERTA

1. **Mi cliente:** ${o.cliente}
2. **Lo que hace:** ${o.actividad}
3. **No quiere / Quiere:** ${o.noQuiere} / ${o.quiere}
4. **Mi promesa:** ${o.promesa}
5. **Lo que se lleva:** ${o.principal.nombre}
6. **Bonos, garantía y precio:**
${bonos.map((b) => `   - ${b.nombre} (contra «${b.duda}»)`).join("\n")}
   - Garantía: ${o.garantia}
   - Precio: ${eur(o.precio)}. Por separado serían ${eur(suma)}.
${o.porQueAhora ? `   - Por qué ahora: ${o.porQueAhora}\n` : ""}
**Por comprobar, y a qué tres clientes se lo pregunto:**
${(o.porComprobar || []).map((x) => `- ${x}`).join("\n") || "- (nada apuntado)"}
- A quién: ${(o.tresClientes || []).join(", ") || "(faltan tres nombres)"}
`;
writeFileSync(salida, hoja);
if ((o.tresClientes || []).length < 3) avisos.push("Faltan personas: pide tres del grupo elegido.");
for (const x of falla) console.log(`FALLA: ${x}`);
for (const x of avisos) console.log(`AVISO: ${x}`);
console.log(`Suma por separado: ${eur(suma)} · Todo junto: ${eur(o.precio)}. Hoja en ${salida}`);
process.exitCode = falla.length ? 1 : 0;
