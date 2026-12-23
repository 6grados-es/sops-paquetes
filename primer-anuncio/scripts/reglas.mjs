// Los números con los que se decide. Cámbialos solo aquí.
export const REGLAS = {
  comision: 0.03,        // Meta añade un 3 % por anuncios vistos en España, fuera del presupuesto
  iva: 0.21,             // se suma al coste si no puedes recuperar el IVA
  parte: 3,              // por un cliente pagas como mucho la tercera parte de lo que te deja en un año
  vecesPrueba: 2,        // tope de la prueba: dos veces lo que te deja un cliente en los primeros 30 días
  vecesSinContacto: 1,   // sin ningún contacto, paras al gastar una vez lo que te deja en los primeros 30 días
  clientesParaSubir: 2,  // con menos clientes que estos no se sube
  subida: 0.2,           // cuánto sube el tope de la ronda siguiente
  dias: 10,              // lo que dura una ronda
};

export function cuenta({ cobra, gasta, veces = 1, puedePerder, deCada = 5, recuperaIva = true, topeRonda }) {
  const mes = cobra - gasta, ano = mes * veces;
  if (!(mes > 0)) throw new Error("Un cliente no te deja nada: cobra menos o igual de lo que te cuesta. Arregla el precio antes de pagar anuncios.");
  const topeCliente = Math.floor(ano / REGLAS.parte);
  const topeContacto = Math.floor((topeCliente / deCada) * 100) / 100;
  const prueba = REGLAS.vecesPrueba * mes;
  // topeRonda: el tope de esta ronda si ya lo subiste en una anterior.
  const tope = Math.floor(topeRonda ?? (puedePerder === undefined ? prueba : Math.min(prueba, puedePerder)));
  const factor = (1 + REGLAS.comision) * (recuperaIva ? 1 : 1 + REGLAS.iva);
  return { mes, ano, topeCliente, topeContacto, deCada, tope, factor, puedePerder,
    teclea: Math.floor(tope / factor), paraSinContacto: Math.min(REGLAS.vecesSinContacto * mes, tope), dias: REGLAS.dias };
}

export function decidir(c, { anuncios, clientes, terminada = false }) {
  const gastado = anuncios.reduce((s, a) => s + a.gasto, 0);
  const real = gastado * c.factor;
  const contactos = anuncios.reduce((s, a) => s + a.contactos, 0);
  const porAnuncio = anuncios.map((a) => {
    const coste = a.contactos ? (a.gasto * c.factor) / a.contactos : null;
    let que;
    if (coste !== null) que = coste <= c.topeContacto ? "se queda" : "fuera";
    else que = a.gasto * c.factor >= c.topeContacto ? "fuera" : "sin veredicto";
    return { ...a, coste, que };
  });
  const fin = terminada || gastado >= c.teclea * 0.95;
  let veredicto, porque;
  if (contactos === 0 && real >= c.paraSinContacto) {
    veredicto = "PARA"; porque = "Has gastado lo que te deja un cliente y no ha llegado ningún contacto. Cambia lo que ofreces o la primera línea.";
  } else if (!fin) {
    veredicto = "ESPERA"; porque = "La ronda no ha terminado. No toques nada: cambiar algo hace que Meta vuelva a aprender.";
  } else if (clientes === undefined) {
    veredicto = "APAGA Y CUENTA"; porque = "La ronda ha terminado. Apaga, contesta a cada contacto y vuelve en una semana con cuántos te han comprado.";
  } else if (clientes === 0) {
    veredicto = "PARA"; porque = contactos ? "Te escriben y no compran. Revisa qué contestas y cuánto tardas, antes de gastar más." : "La ronda acabó sin contactos.";
    if (c.tope < c.topeCliente) porque += " Con un tope tan pequeño esto no prueba que no funcione, pero no repitas igual.";
  } else if (real / clientes > c.ano) {
    veredicto = "PARA"; porque = "Cada cliente te ha costado más de lo que te deja en un año.";
  } else if (real / clientes > c.topeCliente) {
    veredicto = "SIGUE CAMBIANDO UNA COSA"; porque = "En un año recuperas lo gastado, pero ganas menos de lo que buscas. Repite con el mismo tope, solo si puedes perderlo otra vez, y cambia una cosa: lo que ofreces, la primera línea o cómo contestas.";
  } else if (clientes >= REGLAS.clientesParaSubir) {
    const nuevo = Math.floor(c.tope * (1 + REGLAS.subida));
    if (c.puedePerder === undefined || nuevo <= c.puedePerder) {
      veredicto = "SUBE"; porque = `Otra ronda con un tope de ${nuevo} €, solo si puedes perderlos.`;
    } else {
      veredicto = "SIGUE"; porque = `Sale a cuenta. Otra ronda con el mismo tope. Para subir a ${nuevo} € tienes que poder perderlos.`;
    }
  } else {
    veredicto = "SIGUE"; porque = "Sale a cuenta, pero un solo cliente puede ser suerte. Repite con el mismo tope, solo si puedes perderlo otra vez.";
  }
  return { gastado, real, contactos, clientes: clientes ?? null, costeContacto: contactos ? real / contactos : null,
    costeCliente: clientes ? real / clientes : null, veredicto, porque, porAnuncio };
}

export const eur = (n) => (Math.round(n * 100) / 100).toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " €";
export const num = (s) => Number(String(s).replace("€", "").replace(",", ".").trim());
export function opciones(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith("--")) o[argv[i].slice(2)] = argv[i + 1]?.startsWith("--") || argv[i + 1] === undefined ? "si" : argv[++i];
  return o;
}
export function leerCuenta(o) {
  for (const k of ["cobra", "gasta", "puede-perder"]) if (!(num(o[k]) >= 0)) throw new Error(`Falta --${k} con un número.`);
  return cuenta({ cobra: num(o.cobra), gasta: num(o.gasta), veces: o.veces ? num(o.veces) : 1,
    puedePerder: num(o["puede-perder"]), deCada: o["de-cada"] ? num(o["de-cada"]) : 5, recuperaIva: o["recupero-iva"] !== "no", topeRonda: o.tope === undefined ? undefined : num(o.tope) });
}
