#!/usr/bin/env node
// Órdenes de tu carta. Sin argumentos, las lista.
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CASA, PUERTO, conexion, desconectar, hacer, vaciarPractica } from "./almacen.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const [orden, ...resto] = process.argv.slice(2);
const opcion = (n) => { const i = resto.indexOf(n); return i < 0 ? undefined : resto[i + 1] ?? ""; };
const ESTADOS = { suscrito: "Suscrito", sin_permiso: "Sin permiso", baja: "De baja" };
const AYUDA = `node carta.mjs <orden>
  panel [--abrir]              abre el panel en este ordenador
  estado                       cuánta gente, qué cartas y qué queda por mirar
  ajustes <archivo.json>       tu nombre, servicios, correo de prueba, privacidad
  borrador-carta <archivo>     guarda una carta (1.ª línea: el asunto). Con --id N la cambia
  importar <lista.csv> [--clientes-avisados]
  probar <id|bienvenida>       te la manda solo a tu dirección de prueba
  enviar <id>                  dice a cuántas personas iría. No envía
  enviar <id> --si <número> --sello <sello>
                               envía, tras el «sí» a ese número; el sello lo da la orden anterior
  parar <id>                   para una carta que está saliendo
  baja <correo>                da de baja a alguien
  volver <correo> "<cómo lo pidió>"  quien se dio de baja y pide volver
  bienvenida                   enseña la que hay
  bienvenida <archivo> | --encender | --apagar
  google                       prepara los tres archivos que se pegan en script.google.com
  desconectar                  vuelve a la práctica (no borra nada de tu Google)
  ejemplo --si                 rehace los datos inventados de la práctica (guarda copia)`;

const aviso = (m) => Object.assign(new Error(m), { aviso: true });
// Excel y PowerShell de Windows no siempre guardan en UTF-8: sin esto, «sí» y las tildes se pierden.
const leer = (ruta) => {
  if (!ruta) throw aviso("Falta el archivo.");
  let b;
  try { if (statSync(ruta).size > 2e6) throw aviso("Ese archivo pasa de 2 MB: pártelo en trozos."); b = readFileSync(ruta); }
  catch (e) { throw e.aviso ? e : aviso(`No puedo leer ${ruta}`); }
  let t;
  if (b[0] === 0xff && b[1] === 0xfe) t = new TextDecoder("utf-16le").decode(b);
  else try { t = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { t = new TextDecoder("windows-1252").decode(b); }
  t = t.replace(/^\uFEFF/, "");
  if (!t.trim()) throw aviso("Ese archivo está vacío. No he cambiado nada.");
  return t;
};
const partir = (t) => { const [a, ...b] = t.replace(/\r\n/g, "\n").split("\n"); return { asunto: a.replace(/^(asunto:|#)\s*/i, ""), texto: b.join("\n").trim() }; };
const id = (v) => (v === "bienvenida" ? v : Number(v));
const modo = () => (conexion() ? "Conectado a tu Google." : "PRÁCTICA: gente inventada, no sale ningún correo.");

try {
  if (orden === "panel") {
    const { arrancar } = await import("./servidor.mjs");
    const url = `http://127.0.0.1:${PUERTO}/`;
    try { await arrancar(); console.log(`Panel en ${url}\n${modo()}\nPara cerrarlo: Ctrl+C.`); }
    catch (e) {
      // Si el puerto lo tiene tu propio panel, no es un fallo: se abre ese.
      const otro = e.code === "EADDRINUSE" && await fetch(url + "api/estado", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(3000) }).then((r) => r.json()).catch(() => null);
      if (!otro || otro.carpeta !== CASA) throw e;
      console.log(`El panel ya estaba abierto en ${url}\n${modo()}`);
    }
    if (resto.includes("--abrir")) {
      const [p, a] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
      spawn(p, a, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
    }
  } else if (orden === "estado") {
    const p = await hacer("panel");
    const n = (e) => p.personas.filter((x) => x.estado === e).length;
    console.log(modo());
    console.log(`${p.personas.length} personas: ${Object.keys(ESTADOS).map((e) => `${n(e)} ${ESTADOS[e]}`).join(" · ")}`);
    for (const c of p.cartas) console.log(`Carta ${c.id} [${c.estado}] ${c.asunto} · enviadas ${c.envios.enviado}, pendientes ${c.envios.pendiente}, fallidas ${c.envios.fallo}`);
    console.log(`Bienvenida: ${p.ajustes.bienvenida.activa ? "encendida" : "apagada"} · hoy ${p.hoy} enviadas, quedan ${p.quedan}`);
    if (p.ajustes.url) console.log(`Formulario de alta: ${p.ajustes.url}?p=alta`);
    for (const d of p.dudosos) console.log(`EN DUDA carta ${d.carta} a ${d.email}: mírala en Enviados y márcala en el panel.`);
  } else if (orden === "ajustes") {
    let d;
    const t = leer(resto[0]);
    try { d = JSON.parse(t); } catch { throw aviso('Ese archivo no es un JSON. Por ejemplo: {"remite":"…","servicios":"…","prueba":"…","privacidad":"…"}'); }
    await hacer("ajustes", d); console.log("Guardado.");
  } else if (orden === "borrador-carta") {
    const r = await hacer("carta_guardar", { id: Number(opcion("--id")) || undefined, ...partir(leer(resto[0])) });
    console.log(r.repetida ? `Esa misma carta ya estaba: es la ${r.id} [${r.estado}]. No la he duplicado.` : `Carta ${r.id} guardada. ${r.avisos.palabras} ${r.avisos.palabras === 1 ? "palabra" : "palabras"}.`);
    for (const a of [...r.avisos.bloquean, ...r.avisos.mirar]) console.log(`- ${a}`);
  } else if (orden === "importar") {
    const r = await hacer("importar", { csv: leer(resto[0]), clientes_avisados: resto.includes("--clientes-avisados") });
    console.log(`Nuevas ${r.nuevas} · quedan suscritas ${r.suscritas} · sin permiso ${r.sin_permiso} · ya de baja (no se tocan) ${r.de_baja} · correos mal escritos ${r.mal}`);
  } else if (orden === "probar") {
    const r = await hacer(orden, { id: id(resto[0]) });
    console.log(`Prueba enviada solo a ${r.para}.${conexion() ? "" : " (práctica: está en la carpeta buzon-de-pruebas, no ha salido)"}`);
  } else if (orden === "enviar") {
    const r = await hacer("envio_preparar", { id: Number(resto[0]) });
    const si = opcion("--si");
    if (si === undefined) console.log(`Iría a ${r.personas} ${r.personas === 1 ? "persona" : "personas"} (${r.hoy} hoy). NO he enviado nada.\nPara enviar, con el sí de la persona a ese número: enviar ${resto[0]} --si ${r.personas} --sello ${r.sello}`);
    else {
      await hacer("envio_empezar", { id: Number(resto[0]), confirmo: Number(si), sello: opcion("--sello") });
      console.log(conexion() ? `En marcha: ${r.personas} en la lista, de 10 en 10 cada 10 minutos, hasta el tope del día.` : `Práctica: ${r.hoy} dejadas en buzon-de-pruebas. No ha salido ningún correo.`);
    }
  } else if (orden === "parar") { await hacer("envio_parar", { id: Number(resto[0]) }); console.log("Parada."); }
  else if (orden === "baja") { await hacer("persona_baja", { email: resto[0] }); console.log("De baja."); }
  else if (orden === "volver") { await hacer("persona_volver", { email: resto[0], prueba: resto.slice(1).join(" ") }); console.log("Puede volver: queda «Sin permiso» hasta que marque la casilla."); }
  else if (orden === "bienvenida" && !resto[0]) {
    const b = (await hacer("panel")).ajustes.bienvenida;
    console.log(`Bienvenida ${b.activa ? "encendida" : "apagada"}.\n${b.asunto}\n${b.texto}`);
  } else if (orden === "bienvenida") {
    const d = resto[0] === "--encender" ? { activa: true } : resto[0] === "--apagar" ? { activa: false } : partir(leer(resto[0]));
    const r = await hacer("bienvenida", d); console.log(`Guardada. Bienvenida ${r.activa ? "encendida" : "apagada"}.`);
  } else if (orden === "google") {
    const destino = join(AQUI, "..", "para-google"); mkdirSync(destino, { recursive: true });
    copyFileSync(join(AQUI, "nucleo.js"), join(destino, "Nucleo.gs"));
    for (const f of ["Codigo.gs", "appsscript.json"]) copyFileSync(join(AQUI, "google", f), join(destino, f));
    console.log(`En ${join(destino)}: Nucleo.gs, Codigo.gs y appsscript.json. Sigue la guía de conexión de la skill.`);
  } else if (orden === "desconectar") { desconectar(); console.log("Vuelves a la práctica."); }
  else if (orden === "ejemplo") {
    if (!resto.includes("--si")) throw aviso("Esto quita las cartas y la gente que hayas metido en la práctica. Si la persona dice que sí: ejemplo --si");
    const copia = vaciarPractica(); console.log(`Datos inventados rehechos.${copia ? ` Lo que había está en ${copia}` : ""}`);
  }
  else console.log(AYUDA);
} catch (e) {
  console.error(e.code === "EADDRINUSE" ? `El puerto ${PUERTO} está ocupado: ¿ya tienes el panel abierto?` : e.message);
  process.exitCode = 1;
}
