// Lee tu WhatsApp por Zernio y prepara las respuestas. Este guion solo lee; se envía con el conector y tu sí (SKILL.md).
// Uso: node whatsapp.mjs llave | comprobar | pendientes [--dias 7] | pagina <borradores.json>
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir, platform } from "node:os";
import { join } from "node:path";

const casa = homedir();
const carpetaLlave = join(casa, ".config", "whatsapp-zernio");
const fichero = join(carpetaLlave, "llave.txt");
const trabajo = join(casa, "whatsapp-borradores");
const HUECO = "PEGA_AQUI_TU_LLAVE";
// La dirección solo se puede cambiar a este mismo ordenador, para las pruebas:
// así la llave no puede acabar en otro sitio.
const pedida = process.env.ZERNIO_API_BASE || "";
const BASE = /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(pedida) ? pedida : "https://api.zernio.com";

class Aviso extends Error {}

function privado(ruta, texto) {
  writeFileSync(ruta, texto, { mode: 0o600 });
  try { chmodSync(ruta, 0o600); } catch {}
}

function llave() {
  mkdirSync(carpetaLlave, { recursive: true, mode: 0o700 });
  if (!existsSync(fichero)) privado(fichero, HUECO + "\n");
  if (process.env.WHATSAPP_ZERNIO_SIN_ABRIR !== "1") {
    try {
      if (platform() === "darwin") execFileSync("open", ["-e", fichero]);
      else if (platform() === "win32") execFileSync("cmd", ["/c", "start", "", "notepad", fichero]);
    } catch {}
  }
  console.log(`Archivo de la llave: ${fichero}`);
  console.log(`Borra ${HUECO}, pega ahí tu llave de Zernio, guarda y cierra. No la pegues en el chat.`);
}

function leerLlave() {
  const texto = existsSync(fichero) ? readFileSync(fichero, "utf8").replace(/^\uFEFF/, "").trim() : "";
  if (!texto || texto === HUECO) throw new Aviso("Falta la llave. Ejecuta: node whatsapp.mjs llave");
  if (/\s/.test(texto)) throw new Aviso("El archivo de la llave tiene más cosas que la llave. Deja solo la llave, en una línea.");
  return texto;
}

// La única función que habla con Zernio. Solo sabe leer (GET).
async function leer(ruta, params = {}) {
  const url = new URL(BASE + ruta);
  for (const [k, v] of Object.entries(params)) if (v !== undefined) url.searchParams.set(k, v);
  const clave = leerLlave();
  let r;
  try { r = await fetch(url, { headers: { Authorization: `Bearer ${clave}` } }); }
  catch { throw new Aviso("No llego a Zernio. Mira si hay internet y vuelve a probar."); }
  if (r.ok) return r.json();
  let error = {};
  try { error = (await r.json()).error ?? {}; } catch {}
  if (r.status === 401) throw new Aviso("Zernio no acepta la llave (401). Crea otra en zernio.com y vuelve a guardarla.");
  if (r.status === 402) throw new Aviso("Zernio pide un pago (402). Mira tu plan en zernio.com.");
  if (r.status === 403) throw new Aviso(`Zernio no deja leer eso con esta llave (403). ${error.message ?? ""}`.trim());
  if (r.status === 429) throw new Aviso("Demasiadas peticiones (429). Espera un minuto y repite.");
  throw new Aviso(`Zernio ha contestado ${r.status}. ${error.message ?? ""}`.trim());
}

async function cuentas() {
  const { data = [] } = await leer("/v2/accounts", { platform: "whatsapp", limit: 100 });
  if (!data.length) throw new Aviso("La llave funciona, pero no hay ningún WhatsApp conectado en Zernio.");
  return data;
}

const cifras = (t) => String(t ?? "").replace(/\D/g, "");

async function comprobar() {
  for (const c of await cuentas()) {
    const fin = cifras(c.username).slice(-4);
    const roto = c.needsReconnection || c.isActive === false;
    console.log(`WhatsApp ${fin ? "acabado en " + fin : "sin número visible"}: ${roto ? "HAY QUE VOLVER A CONECTARLO en zernio.com" : "conectado"}`);
  }
}

const cuando = (m) => m.sentAt || m.createdAt || "";

async function pendientes(dias) {
  await cuentas();
  const desde = Date.now() - dias * 864e5;
  const chats = [];
  let cursor, miradas = 0, sinLeer = 0, cortado = false;
  vueltas: do {
    const pagina = await leer("/v2/conversations", { platform: "whatsapp", limit: 50, cursor });
    for (const c of pagina.data ?? []) {
      if (Date.parse(c.updatedTime) < desde) continue;
      if (c.isGroup || c.contactBlocked || c.status === "archived" || !c.id) continue;
      if (miradas >= 200) { cortado = true; break vueltas; }
      miradas++;
      let mensajes;
      try {
        ({ data: mensajes = [] } = await leer(`/v2/conversations/${encodeURIComponent(c.id)}/messages`, { sort: "sent-desc", limit: 12 }));
      } catch (e) {
        if (/401|402|429/.test(e.message)) throw e;
        sinLeer++; continue;
      }
      const utiles = mensajes.filter((m) => !m.isDeleted);
      const ultimo = utiles[0];
      if (!ultimo || ultimo.direction !== "incoming" || Date.parse(cuando(ultimo)) < desde) continue;
      const numero = cifras(c.participantId);
      chats.push({
        n: chats.length + 1,
        id: c.id,
        nombre: c.participantName || c.participantUsername || "Sin nombre",
        // Solo se usa como teléfono si tiene pinta de teléfono.
        telefono: /^\+?\d{8,15}$/.test(c.participantId ?? "") ? numero : "",
        cuando: cuando(ultimo),
        mensajes: utiles.reverse().map((m) => ({
          de: m.direction === "incoming" ? "cliente" : "tú",
          cuando: cuando(m),
          texto: m.message || (m.attachments?.length ? "[archivo: foto, audio o documento]" : "[mensaje sin texto]"),
        })),
      });
    }
    cursor = pagina.pagination?.hasMore ? pagina.pagination.nextCursor : undefined;
  } while (cursor);
  mkdirSync(trabajo, { recursive: true, mode: 0o700 });
  const salida = join(trabajo, "pendientes.json");
  privado(salida, JSON.stringify({ dias, chats }, null, 1));
  console.log(`Chats sin contestar de los últimos ${dias} días: ${chats.length} (mirados ${miradas}).`);
  if (sinLeer) console.log(`No he podido leer ${sinLeer} chat(s): no salen en la lista.`);
  if (cortado) console.log("Hay más de 200 chats en ese plazo: repite con menos días.");
  console.log(`Guardado en: ${salida}`);
}

const esc = (t) => String(t).replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);
const hora = (iso) => (iso ? new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");

function pagina(rutaBorradores) {
  const origen = join(trabajo, "pendientes.json");
  if (!existsSync(origen)) throw new Aviso("Antes ejecuta: node whatsapp.mjs pendientes");
  const { chats } = JSON.parse(readFileSync(origen, "utf8"));
  if (!rutaBorradores || !existsSync(rutaBorradores)) throw new Aviso("Dime el archivo de borradores: node whatsapp.mjs pagina borradores.json");
  let lista;
  try { lista = JSON.parse(readFileSync(rutaBorradores, "utf8").replace(/^\uFEFF/, "")); }
  catch { throw new Aviso("El archivo de borradores no es un JSON válido."); }
  if (!Array.isArray(lista)) throw new Aviso('El archivo de borradores es una lista: [{"n":1,"borrador":"…"}]');
  const porN = new Map(lista.map((b) => [Number(b.n), b]));
  let con = 0;
  const tarjetas = chats.map((c) => {
    const b = porN.get(c.n) ?? {};
    if (b.borrador) con++;
    const ultimos = c.mensajes.slice(-5).map((m) => `<p class="${m.de === "tú" ? "yo" : "el"}"><small>${esc(m.de)} · ${esc(hora(m.cuando))}</small>${esc(m.texto)}</p>`).join("");
    const abrir = c.telefono
      ? `<button class="abrir" data-t="${esc(c.telefono)}">Abrir en mi WhatsApp</button>`
      : `<span>Sin teléfono: copia y busca el chat por su nombre.</span>`;
    return `<section><h2>${c.n}. ${esc(c.nombre)}</h2>${ultimos}${b.duda ? `<p class="duda">Antes de enviar: ${esc(b.duda)}</p>` : ""}<textarea rows="4" aria-label="Respuesta para ${esc(c.nombre)}">${esc(b.borrador ?? "")}</textarea><div><button class="copiar">Copiar</button> ${abrir}</div></section>`;
  }).join("\n");
  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Respuestas preparadas</title>
<style>body{font:16px/1.45 system-ui,sans-serif;max-width:640px;margin:24px auto;padding:0 16px;color:#121012}section{border:1px solid #dcd6d7;border-radius:12px;padding:16px;margin:16px 0}h2{font-size:18px;margin:0 0 8px}p{margin:6px 0;padding:8px 10px;border-radius:10px;background:#f3efef;white-space:pre-wrap}p.yo{margin-left:48px;background:#fff;border:1px solid #dcd6d7}small{display:block;color:#6e6668}.duda{background:#fff;border:2px solid #d8121b}textarea{width:100%;box-sizing:border-box;font:inherit;padding:10px;margin:8px 0}button{font:inherit;padding:8px 14px;border-radius:8px;border:1px solid #121012;background:#fff;cursor:pointer}.abrir{background:#121012;color:#fff}</style>
<h1>Respuestas preparadas</h1><p>Aún no se ha enviado nada. Dile a Claude cuáles envía, por su número. Si cambias una aquí, envíala tú con su botón.</p>
${tarjetas || "<p>No hay chats sin contestar.</p>"}
<script>
for (const s of document.querySelectorAll("section")) {
  const caja = s.querySelector("textarea");
  s.querySelector(".copiar").onclick = (e) => { caja.select(); document.execCommand("copy"); e.target.textContent = "Copiado"; };
  const a = s.querySelector(".abrir");
  if (a) a.onclick = () => window.open("https://wa.me/" + a.dataset.t + "?text=" + encodeURIComponent(caja.value), "_blank", "noopener");
}
</script></html>`;
  const salida = join(trabajo, "respuestas.html");
  privado(salida, html);
  console.log(`Página lista: ${salida}`);
  console.log(`${chats.length} chats, ${con} con respuesta preparada. Aún no se ha enviado nada.`);
}

const [orden, ...resto] = process.argv.slice(2);
try {
  if (orden === "llave") llave();
  else if (orden === "comprobar") await comprobar();
  else if (orden === "pendientes") {
    const i = resto.indexOf("--dias");
    const dias = i >= 0 ? Number(resto[i + 1]) : 7;
    if (!(dias > 0 && dias <= 180)) throw new Aviso("Los días van de 1 a 180.");
    await pendientes(dias);
  } else if (orden === "pagina") pagina(resto[0]);
  else console.log("Uso: node whatsapp.mjs llave | comprobar | pendientes [--dias 7] | pagina <borradores.json>");
} catch (e) {
  console.log(e instanceof Aviso ? e.message : `Algo ha fallado: ${e.message}`);
  process.exitCode = 1;
}
