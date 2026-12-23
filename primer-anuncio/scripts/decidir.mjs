// Para, sigue o sube. Los anuncios van como nombre:gastado:contactos, con el gasto que enseña Meta.
// node decidir.mjs --cobra 80 --gasta 20 --veces 2 --puede-perder 100 --anuncios "A:52.10:9,B:30:3,C:14.60:0" --clientes 2 --terminada
import { leerCuenta, opciones, decidir, eur, num } from "./reglas.mjs";
try {
  const o = opciones(process.argv.slice(2));
  if (!o.anuncios || o.anuncios === "si") throw new Error('Falta --anuncios "A:gastado:contactos,B:gastado:contactos".');
  const c = leerCuenta(o);
  const anuncios = o.anuncios.split(",").map((t) => {
    const [nombre, gasto, contactos] = t.split(":");
    if (!(num(gasto) >= 0) || !(num(contactos) >= 0)) throw new Error(`No entiendo «${t}». Va nombre:gastado:contactos.`);
    return { nombre: nombre.trim(), gasto: num(gasto), contactos: num(contactos) };
  });
  const d = decidir(c, { anuncios, clientes: o.clientes === undefined ? undefined : num(o.clientes), terminada: o.terminada === "si" });
  console.log(`${d.veredicto}
${d.porque}

Gastado según Meta: ${eur(d.gastado)}. Con comisión${c.factor > 1.1 ? " e IVA" : ""}: ${eur(d.real)} de ${eur(c.tope)}.
Contactos: ${d.contactos}${d.costeContacto === null ? "" : ` · cada uno ${eur(d.costeContacto)} (máximo ${eur(c.topeContacto)})`}
Clientes: ${d.clientes ?? "aún sin contar"}${d.costeCliente === null ? "" : ` · cada uno ${eur(d.costeCliente)} (máximo ${eur(c.topeCliente)})`}
${d.porAnuncio.map((a) => `Anuncio ${a.nombre}: ${a.que}${a.coste === null ? ", sin contactos" : `, ${eur(a.coste)} por contacto`}`).join("\n")}`);
} catch (e) { console.log(e.message); process.exit(1); }
