// Tu parte en internet. Se pega en script.google.com junto a Nucleo.gs (ver la skill).
// Ojo: en una app web, cualquiera puede llamar a las funciones de aquí que no acaben en «_». Las que hay están pensadas para eso.

var TABLAS_ = ["personas", "cartas", "envios"];

/** Ejecútala una vez desde el editor: pide tu permiso, crea tu hoja y deja la clave en el registro. */
function preparar() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty("HOJA")) p.setProperty("HOJA", SpreadsheetApp.create("Mi carta semanal (lista)").getId());
  if (!p.getProperty("CLAVE")) p.setProperty("CLAVE", token_());
  if (!ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === "continuarEnvio"; }))
    ScriptApp.newTrigger("continuarEnvio").timeBased().everyMinutes(10).create();
  MailApp.getRemainingDailyQuota();
  Logger.log("Clave para tu panel (no la pegues en ningún chat): " + p.getProperty("CLAVE"));
}

/** Cada 10 minutos: si hay una carta que aprobaste a medias, manda otro lote. */
function continuarEnvio() {
  conCandado_(function () {
    var p = PropertiesService.getScriptProperties(), antes = Number(p.getProperty("ULTIMO") || 0);
    if (Date.now() - antes < 5 * 60 * 1000) return;
    p.setProperty("ULTIMO", String(Date.now()));
    var e = leer_();
    Nucleo.accion(e, "tanda", { max: 10 }, entorno_(e));
  });
}

function doGet(x) {
  var q = (x && x.parameter) || {}, que = q.p === "baja" || q.p === "privacidad" ? q.p : "alta";
  var e = leer_();
  return HtmlService.createHtmlOutput(Nucleo.pagina(e, que, q.t, "google")).setTitle("La carta semanal").addMetaTag("viewport", "width=device-width, initial-scale=1");
}

// Las dos cosas que puede hacer quien abre tu página.
function publicoAlta(d) { return conCandado_(function () { var e = leer_(); return Nucleo.publico.alta(e, d || {}, entorno_(e)); }); }
function publicoBaja(d) { return conCandado_(function () { var e = leer_(); return Nucleo.publico.baja(e, d || {}, entorno_(e)); }); }

// Tu panel entra por aquí, siempre con tu clave.
function doPost(x) {
  var salida;
  try {
    var q = JSON.parse(x.postData.contents), clave = PropertiesService.getScriptProperties().getProperty("CLAVE");
    if (!clave || q.clave !== clave) salida = { error: "La clave no coincide." };
    else salida = conCandado_(function () {
      var e = leer_();
      // La dirección de tu página es la que ha usado el panel para llegar aquí: de ahí salen los enlaces de baja.
      if (/^https:\/\/script\.google\.com\/(a\/macros\/[^\/]+|a\/[^\/]+\/macros|macros)\/s\/[\w-]+\/exec$/.test(q.url || "")) e.ajustes.url = q.url;
      return { r: Nucleo.accion(e, q.accion, q.datos, entorno_(e)) };
    });
  } catch (err) {
    salida = { error: err && err.aviso ? err.message : "Algo ha fallado en tu Google. Mira «Ejecuciones» en el editor." };
    if (!(err && err.aviso)) console.error(err);
  }
  return ContentService.createTextOutput(JSON.stringify(salida)).setMimeType(ContentService.MimeType.JSON);
}

function conCandado_(f) {
  var c = LockService.getScriptLock();
  c.waitLock(60000);
  try { return f(); } finally { c.releaseLock(); }
}
function token_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""); }

function hoja_(nombre) {
  var id = PropertiesService.getScriptProperties().getProperty("HOJA");
  if (!id) throw new Error("Falta ejecutar «preparar».");
  var libro = SpreadsheetApp.openById(id);
  return libro.getSheetByName(nombre) || libro.insertSheet(nombre);
}
// Una fila por cosa: su número en la primera columna es el dato entero; las demás son para que la leas tú.
var COLUMNAS_ = { personas: ["email", "nombre", "estado", "fecha_permiso", "prueba"], cartas: ["id", "asunto", "estado"], envios: ["carta", "email", "estado", "en"], ajustes: ["remite"] };
function filas_(nombre) {
  var h = hoja_(nombre), n = h.getLastRow();
  return n < 2 ? [] : h.getRange(2, 1, n - 1, 1).getValues().filter(function (f) { return f[0]; }).map(function (f) { return JSON.parse(f[0]); });
}
var LEIDO_ = {};
function leer_() {
  var e = Nucleo.vacio(), a = filas_("ajustes")[0];
  if (a) e.ajustes = a;
  TABLAS_.forEach(function (t) { e[t] = filas_(t); });
  TABLAS_.concat("ajustes").forEach(function (t) { LEIDO_[t] = JSON.stringify(e[t]); });
  return e;
}
// Todo se guarda como texto (con ' delante): así un nombre que empiece por «=» no se vuelve una fórmula.
function guardar_(e) {
  TABLAS_.concat("ajustes").forEach(function (t) {
    var ahora = JSON.stringify(e[t]);
    if (ahora === LEIDO_[t]) return;
    var cols = COLUMNAS_[t], lista = t === "ajustes" ? [e.ajustes] : e[t];
    var tabla = [["dato"].concat(cols)].concat(lista.map(function (o) {
      return ["'" + JSON.stringify(o)].concat(cols.map(function (c) { return "'" + String(o[c] == null ? "" : o[c]); }));
    }));
    var h = hoja_(t), antes = h.getLastRow();
    // Una hoja nueva tiene 1.000 filas: con más gente o más envíos hay que hacer sitio antes de escribir.
    if (h.getMaxRows() < tabla.length) h.insertRowsAfter(h.getMaxRows(), tabla.length - h.getMaxRows());
    // Primero se escribe encima y luego se limpia lo que sobra: si se corta, no te quedas sin lista.
    h.getRange(1, 1, tabla.length, tabla[0].length).setValues(tabla);
    if (antes > tabla.length) h.getRange(tabla.length + 1, 1, antes - tabla.length, tabla[0].length).clearContent();
    SpreadsheetApp.flush();
    LEIDO_[t] = ahora;
  });
}
function entorno_(e) {
  return {
    ahora: function () { return new Date().toISOString(); },
    token: token_,
    guardar: function () { guardar_(e); },
    cupo: function () { return MailApp.getRemainingDailyQuota(); },
    enviar: function (m) { MailApp.sendEmail(m.para, m.asunto, m.texto, { htmlBody: m.html, name: m.nombre }); },
    pausa: function () { Utilities.sleep(1000); }
  };
}
