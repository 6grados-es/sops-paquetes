const NOMBRES = { suscrito: "Suscrito", sin_permiso: "Sin permiso", baja: "De baja", borrador: "Borrador", enviando: "Saliendo", enviada: "Enviada", parada: "Parada" };
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let D, E, abierta = null;

async function api(ruta, cuerpo = {}) {
  const r = await fetch(ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.mensaje);
  return j;
}
const hacer = async (accion, datos) => (await api("/api/hacer", { accion, datos })).r;
let reloj;
function avisar(t) { $("#aviso").textContent = t; clearTimeout(reloj); reloj = setTimeout(() => ($("#aviso").textContent = ""), 7000); }
const intentar = (f) => async (...a) => { try { await f(...a); } catch (e) { avisar(e.message); } };
const datosDe = (form) => Object.fromEntries(new FormData(form));
const etiqueta = (e) => `<span class="estado ${e}">${NOMBRES[e]}</span>`;

function preguntar(html, boton) {
  const d = $("#dialogo");
  d.innerHTML = `<form method="dialog">${html}<div class="botones"><button value="no" formnovalidate>Cancelar</button><button class="si" value="si">${boton}</button></div></form>`;
  d.returnValue = "";
  d.showModal();
  return new Promise((ok) => d.addEventListener("close", () => ok(d.returnValue === "si" ? datosDe(d.querySelector("form")) : null), { once: true }));
}

async function cargar() {
  E = await api("/api/estado");
  try { D = await hacer("panel"); } catch (e) {
    $("#modo").textContent = e.message;
    $("#vista").innerHTML = `<div class="caja"><button id="desc">Volver a la práctica</button></div>`;
    $("#desc").onclick = async () => { await api("/api/desconectar"); cargar(); };
    return;
  }
  $("#modo").textContent = E.conectado ? "Conectado a tu Google: lo que mandes sale de tu correo." : "Modo práctica: gente inventada. No sale ningún correo.";
  pintar();
}
function pintar() {
  const v = location.hash.slice(1).split("/")[0] || "inicio";
  document.querySelectorAll("#nav a").forEach((a) => a.toggleAttribute("aria-current", a.hash === "#" + v));
  ({ inicio, cartas, personas, flujos })[v]?.();
}

function inicio() {
  const a = D.ajustes, n = (e) => D.personas.filter((p) => p.estado === e).length;
  $("#vista").innerHTML = `<h1>Inicio</h1>
  <div class="tres">${["suscrito", "sin_permiso", "baja"].map((e) => `<div class="caja cifra"><b>${n(e)}</b>${NOMBRES[e]}</div>`).join("")}</div>
  ${D.dudosos.length ? `<div class="caja"><h2>En duda: míralo en «Enviados»</h2>${D.dudosos.map((d, i) => `<div class="fila"><span class="quien">${esc(d.email)}<small>carta ${esc(d.carta)}: se cortó al enviar</small></span><button data-llego="${i}">Sí salió</button><button data-repetir="${i}">No salió: enviar</button></div>`).join("")}</div>` : ""}
  <div class="dos">
    <div class="caja"><h2>Hoy</h2><p>${D.hoy} enviadas. Quedan ${D.quedan} de tu tope.</p><div class="botones"><a class="boton" href="#cartas">Escribir la carta</a><a class="boton" target="_blank" href="${esc(a.url || "/")}?p=alta">Ver mi formulario de alta</a></div></div>
    <div class="caja"><h2>Tu parte en internet</h2>${E.conectado
      ? `<p>Conectada. La lista vive en tu hoja de Google.</p><button id="desc">Desconectar</button>`
      : `<form id="con"><label>Dirección de tu app web<input name="url" placeholder="https://script.google.com/macros/s/…/exec" required></label><label>Clave<input name="clave" type="password" required autocomplete="off"></label><button>Conectar</button></form><p><small>Pídele a tu IA «Conecta mi cuenta de Google». La clave la pegas tú aquí.</small></p>`}</div>
  </div>
  <form class="caja" id="aj"><h2>Tus datos</h2>
    <div class="dos"><label>Quién escribe (tu nombre)<input name="remite" value="${esc(a.remite)}"></label><label>Tus servicios<input name="servicios" value="${esc(a.servicios)}"></label>
    <label>Tu correo de prueba<input name="prueba" type="email" value="${esc(a.prueba)}"></label><label>Tope de correos al día<input name="tope_dia" type="number" min="1" max="1500" value="${esc(a.tope_dia)}"></label></div>
    <label>Línea del pie (domicilio profesional y NIF, si te toca)<input name="pie" value="${esc(a.pie)}"></label>
    <label>Tu texto de privacidad<textarea name="privacidad">${esc(a.privacidad)}</textarea></label>
    <button class="si">Guardar</button></form>`;
  $("#aj").onsubmit = intentar(async (x) => { x.preventDefault(); await hacer("ajustes", datosDe(x.target)); avisar("Guardado."); await cargar(); });
  if ($("#con")) $("#con").onsubmit = intentar(async (x) => { x.preventDefault(); await api("/api/conectar", datosDe(x.target)); avisar("Conectado."); await cargar(); });
  if ($("#desc")) $("#desc").onclick = intentar(async () => { await api("/api/desconectar"); await cargar(); });
  document.querySelectorAll("[data-llego],[data-repetir]").forEach((b) => (b.onclick = intentar(async () => {
    const d = D.dudosos[b.dataset.llego ?? b.dataset.repetir];
    await hacer("dudoso", { carta: d.carta, email: d.email, llego: "llego" in b.dataset }); await cargar();
  })));
}

async function vistaPrevia(id, donde) {
  const m = await hacer("vista", { id });
  if (!donde.isConnected) return;
  donde.innerHTML = `<p class="asunto">${esc(m.asunto)}</p><iframe sandbox title="Vista previa"></iframe>`;
  donde.querySelector("iframe").srcdoc = `<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:16px">${m.html}`;
}
const listaAvisos = (a) => `<ul class="avisos">${a.bloquean.map((t) => `<li class="no">${esc(t)}</li>`).join("")}${a.mirar.map((t) => `<li>${esc(t)}</li>`).join("")}${a.bloquean.length || a.mirar.length ? "" : `<li class="ok">${a.palabras} palabras. Sin avisos.</li>`}</ul>`;

function cartas() {
  const id = Number(location.hash.split("/")[1]), c = D.cartas.find((x) => x.id === id);
  if (!c) {
    $("#vista").innerHTML = `<h1>Cartas</h1><div class="botones"><button class="si" id="nueva">Carta nueva</button></div><div class="caja" style="margin-top:14px">${D.cartas.map((x) => `<div class="fila"><a class="quien" href="#cartas/${x.id}">${esc(x.asunto || "Sin asunto")}<small>${x.envios.enviado} enviadas${x.envios.pendiente ? ` · ${x.envios.pendiente} pendientes` : ""}${x.envios.fallo ? ` · ${x.envios.fallo} fallidas` : ""}</small></a>${etiqueta(x.estado)}</div>`).join("") || "Todavía no hay ninguna."}</div>`;
    $("#nueva").onclick = intentar(async () => { const r = await hacer("carta_guardar", {}); await cargar(); location.hash = "cartas/" + r.id; });
    return;
  }
  abierta = c.id;
  const fija = c.estado !== "borrador";
  $("#vista").innerHTML = `<h1>${fija ? "Carta" : "Editar la carta"} ${etiqueta(c.estado)}</h1>
  <div class="dos"><form class="caja" id="ed">${listaAvisos(c.avisos)}
    <label>Asunto<input name="asunto" value="${esc(c.asunto)}" ${fija ? "disabled" : ""}></label>
    <label>Texto. {nombre} pone el nombre de quien lee; el pie con la baja se añade solo<textarea class="larga" name="texto" ${fija ? "disabled" : ""}>${esc(c.texto)}</textarea></label>
    <div class="botones">${fija ? "" : `<button class="si">Guardar</button>`}<button type="button" id="probar">Mandármela a mí</button>
    ${c.estado === "enviando" ? `<button type="button" class="rojo" id="parar">Parar</button>` : c.estado === "enviada" ? "" : `<button type="button" class="rojo" id="enviar">Enviar a mi lista…</button>`}</div></form>
    <div class="caja" id="previa"></div></div>`;
  vistaPrevia(c.id, $("#previa")).catch((e) => avisar(e.message));
  const guardar = async () => { if (!fija) await hacer("carta_guardar", { id: c.id, ...datosDe($("#ed")) }); };
  const yGuardar = (f) => intentar(async () => { await guardar(); await f(); await cargar(); });
  $("#ed").onsubmit = (x) => { x.preventDefault(); yGuardar(async () => avisar("Guardada."))(); };
  const mandar = (accion, frase) => yGuardar(async () => { const r = await hacer(accion, { id: c.id }); avisar(`${frase} ${r.para}.${E.conectado ? "" : " Práctica: no ha salido; está en la carpeta buzon-de-pruebas."}`); });
  $("#probar").onclick = mandar("probar", "Prueba para");
  if ($("#parar")) $("#parar").onclick = intentar(async () => { await hacer("envio_parar", { id: c.id }); await cargar(); });
  if ($("#enviar")) $("#enviar").onclick = yGuardar(async () => {
    const r = await hacer("envio_preparar", { id: c.id });
    const si = await preguntar(`<h2>Va a ${r.personas} ${r.personas === 1 ? "persona" : "personas"}</h2><p>Hoy salen como mucho ${r.hoy}. Nadie la recibe dos veces.</p><label>Escribe ${r.personas} para decir que sí<input name="n" inputmode="numeric" required pattern="${r.personas}"></label>`, "Enviar");
    if (!si) return;
    await hacer("envio_empezar", { id: c.id, confirmo: Number(si.n), sello: r.sello });
    avisar(E.conectado ? "En marcha: de 10 en 10, cada 10 minutos." : "Práctica: no ha salido ningún correo. Están en buzon-de-pruebas.");
  });
}

function personas() {
  $("#vista").innerHTML = `<h1>Personas</h1>
  <div class="botones"><button class="si" id="alta">Añadir persona</button><label class="boton" style="margin:0">Importar lista (CSV)<input id="csv" type="file" accept=".csv,text/csv" hidden></label></div>
  <label style="margin-top:12px">Buscar<input id="busca" type="search"></label><div class="caja" id="lista"></div>`;
  const lista = () => {
    const q = $("#busca").value.toLowerCase();
    $("#lista").innerHTML = D.personas.map((p, i) => ({ p, i })).filter(({ p }) => `${p.nombre} ${p.email}`.toLowerCase().includes(q)).map(({ p, i }) =>
      `<div class="fila"><span class="quien">${esc(p.nombre || "Sin nombre")}<small>${esc(p.email)}${p.prueba ? " · " + esc(p.prueba.length > 60 ? p.prueba.slice(0, 57) + "…" : p.prueba) : ""}</small></span>${etiqueta(p.estado)}
      ${p.estado === "sin_permiso" ? `<button data-permiso="${i}">Me dijo que sí</button>` : ""}${p.estado !== "baja" ? `<button data-baja="${i}">Dar de baja</button>` : `<button data-volver="${i}">Pidió volver</button>`}</div>`).join("") || "Nadie.";
    document.querySelectorAll("[data-permiso]").forEach((b) => (b.onclick = intentar(async () => {
      const p = D.personas[b.dataset.permiso];
      const r = await preguntar(`<h2>${esc(p.email)}</h2><label>¿Cómo y cuándo te dijo que sí?<input name="prueba" required></label>`, "Apuntar");
      if (r) { await hacer("persona_permiso", { email: p.email, ...r }); await cargar(); }
    })));
    document.querySelectorAll("[data-volver]").forEach((b) => (b.onclick = intentar(async () => {
      const p = D.personas[b.dataset.volver];
      const r = await preguntar(`<h2>${esc(p.email)} quiere volver</h2><p>Queda «Sin permiso» hasta que marque la casilla o apuntes su sí.</p><label>¿Cómo y cuándo te lo pidió?<input name="prueba" required></label>`, "Dejar volver");
      if (r) { await hacer("persona_volver", { email: p.email, ...r }); await cargar(); }
    })));
    document.querySelectorAll("[data-baja]").forEach((b) => (b.onclick = intentar(async () => {
      const p = D.personas[b.dataset.baja];
      if (await preguntar(`<h2>¿Dar de baja a ${esc(p.email)}?</h2><p>Solo vuelve si te lo pide.</p>`, "Dar de baja")) { await hacer("persona_baja", { email: p.email }); await cargar(); }
    })));
  };
  lista();
  $("#busca").oninput = lista;
  $("#alta").onclick = intentar(async () => {
    const r = await preguntar(`<h2>Añadir persona</h2><label>Correo<input name="email" type="email" required></label><label>Nombre<input name="nombre"></label><label>Si te dijo que sí, cómo y cuándo (vacío: «Sin permiso»)<input name="prueba"></label>`, "Añadir");
    if (r) { await hacer("persona_nueva", r); await cargar(); }
  });
  $("#csv").onchange = intentar(async (x) => {
    const f = x.target.files[0]; if (!f) return;
    if (f.size > 2e6) return avisar("Ese archivo pasa de 2 MB: pártelo en trozos.");
    const bytes = await f.arrayBuffer();
    let csv; // Excel no siempre guarda en UTF-8
    try { csv = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { csv = new TextDecoder("windows-1252").decode(bytes); }
    const si = await preguntar(`<h2>Importar ${esc(f.name)}</h2><p>Solo queda «Suscrito» quien tenga permiso, fecha y prueba.</p><label><span><input type="checkbox" name="clientes" style="display:inline;width:auto"> A los marcados como clientes les ofrecí negarse al apuntar sus datos.</span></label>`, "Importar");
    x.target.value = "";
    if (!si) return;
    const r = await hacer("importar", { csv, clientes_avisados: !!si.clientes });
    avisar(`Nuevas ${r.nuevas}, suscritas ${r.suscritas}, sin permiso ${r.sin_permiso}, de baja sin tocar ${r.de_baja}, mal escritas ${r.mal}.`); await cargar();
  });
}

function flujos() {
  const b = D.ajustes.bienvenida;
  $("#vista").innerHTML = `<h1>Flujos</h1>
  <div class="camino"><span class="nodo">Se apunta y marca la casilla</span>→<span class="nodo ${b.activa ? "" : "apagado"}">Correo de bienvenida ${b.activa ? "(encendido)" : "(apagado)"}</span></div>
  <div class="dos"><form class="caja" id="bv"><h2>Bienvenida: un solo correo</h2>
    <label>Asunto<input name="asunto" value="${esc(b.asunto)}"></label><label>Texto<textarea class="larga" name="texto">${esc(b.texto)}</textarea></label>
    <div class="botones"><button class="si">Guardar</button><button type="button" id="probar">Mandármela a mí</button><button type="button" id="on" class="${b.activa ? "" : "rojo"}">${b.activa ? "Apagar" : "Encender"}</button></div></form>
    <div class="caja" id="previa"></div></div>`;
  vistaPrevia("bienvenida", $("#previa")).catch((e) => avisar(e.message));
  const guardar = () => hacer("bienvenida", datosDe($("#bv")));
  $("#bv").onsubmit = intentar(async (x) => { x.preventDefault(); await guardar(); avisar("Guardado."); await cargar(); });
  $("#probar").onclick = intentar(async () => { await guardar(); const r = await hacer("probar", { id: "bienvenida" }); await cargar(); avisar(`Prueba para ${r.para}.${E.conectado ? "" : " Práctica: no ha salido."}`); });
  $("#on").onclick = intentar(async () => { await guardar(); await hacer("bienvenida", { activa: !b.activa }); await cargar(); });
}

addEventListener("hashchange", pintar);
cargar().catch((e) => avisar(e.message));
