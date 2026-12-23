// La cuenta antes de gastar.
// node cuenta.mjs --cobra 80 --gasta 20 --veces 2 --puede-perder 100 --de-cada 5 --recupero-iva si
import { leerCuenta, opciones, eur } from "./reglas.mjs";
try {
  const c = leerCuenta(opciones(process.argv.slice(2)));
  console.log(`MI PAPEL ANTES DE GASTAR
Un cliente me deja en los primeros 30 días: ${eur(c.mes)}
Un cliente me deja en un año: ${eur(c.ano)}
Por un cliente pago como mucho: ${eur(c.topeCliente)}
Por un contacto pago como mucho: ${eur(c.topeContacto)} (cuento 1 venta de cada ${c.deCada})
Mi tope (lo que puedo perder): ${eur(c.tope)}
En Meta tecleo, como presupuesto total: ${eur(c.teclea)}
Días de la ronda: ${c.dias}
Paro antes si llevo ${eur(c.paraSinContacto)} gastados y ningún contacto.`);
  if (c.tope < c.topeCliente) console.log("Ojo: tu tope es menor que tu máximo por cliente. Con tan poco, no conseguir ninguno no prueba que el anuncio no funcione.");
} catch (e) { console.log(e.message); process.exit(1); }
