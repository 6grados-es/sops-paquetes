// Las reglas de la carta. Este mismo archivo corre en tu ordenador (panel) y en tu Google (envío), para que no digan cosas distintas.
// Todo va dentro de «Nucleo»: en Apps Script, una función suelta la podría llamar cualquiera que abra tu página.
var Nucleo = (function () {
  var TOPE_INTENTOS = 3;
  var VERSION_CASILLA = 1;
  var EMAIL = /^[^\s@,;:<>"()]+@[^\s@,;:<>"()]+\.[^\s@,;:<>"()]+$/;

  function fallo(mensaje) { var e = new Error(mensaje); e.aviso = true; throw e; }
  function txt(v, max) { return String(v == null ? "" : v).trim().slice(0, max || 200); }
  function linea(v, max) { return txt(String(v == null ? "" : v).replace(/[\r\n\t]+/g, " "), max); }
  // El nombre lo escribe cualquiera en el formulario y luego sale en un correo: solo letras, para que no cuele enlaces.
  function nombreLimpio(v) { return linea(v, 40).replace(/[^A-Za-zÀ-ÿ' \-]/g, "").trim(); }
  function correo(v) { var c = String(v == null ? "" : v).trim().toLowerCase(); if (c.length > 120 || !EMAIL.test(c)) fallo("Ese correo no está bien escrito."); return c; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // Recortar en silencio haría salir media carta: si no cabe, se dice.
  function largo(v, max) { var s = String(v == null ? "" : v).replace(/\r\n/g, "\n").trim(); if (s.length > max) fallo("Es demasiado largo: caben " + max + " letras y tiene " + s.length + ". No he guardado nada."); return s; }
  function huecos(t) { return String(t || "").match(/\[[^\]\n]{1,60}\]/g) || []; }
  function dia(iso) { return String(iso).slice(0, 10); }

  function vacio() {
    return {
      ajustes: { remite: "", servicios: "", prueba: "", privacidad: "", pie: "", url: "", tope_dia: 100,
        bienvenida: { activa: false, asunto: "Ya estás dentro", texto: "Hola {nombre},\n\nYa estás dentro. Cada [DÍA] te mando [QUÉ].\n\n¿Qué es lo que más te cuesta ahora? Contéstame a este correo." } },
      personas: [], cartas: [], envios: []
    };
  }

  function persona(e, email) { for (var i = 0; i < e.personas.length; i++) if (e.personas[i].email === email) return e.personas[i]; return null; }
  function carta(e, id) { for (var i = 0; i < e.cartas.length; i++) if (e.cartas[i].id === Number(id)) return e.cartas[i]; return fallo("Esa carta no existe."); }
  function nueva(e, ent, email, nombre) {
    var p = { email: email, nombre: nombre, estado: "sin_permiso", origen: "", prueba: "", fecha_permiso: "", baja_en: "", alta: ent.ahora(), token: ent.token() };
    e.personas.push(p); return p;
  }
  function permitir(p, ent, origen, prueba, fecha) { p.estado = "suscrito"; p.origen = origen; p.prueba = prueba; p.fecha_permiso = fecha || ent.ahora(); }
  function darBaja(e, p, ent) {
    p.estado = "baja"; p.baja_en = p.baja_en || ent.ahora();
    e.envios.forEach(function (v) { if (v.email === p.email && v.estado === "pendiente") v.estado = "saltado"; });
  }
  function textoCasilla(a) {
    return "Sí, quiero recibir por correo la carta semanal de " + (a.remite || "[TU NOMBRE]") + ", con consejos y alguna oferta de " + (a.servicios || "[TUS SERVICIOS]") + ". Puedo darme de baja en cada correo.";
  }

  // ---------- la carta ----------
  function avisos(c) {
    var bloquean = [], mirar = [], h = huecos(c.asunto + "\n" + c.texto);
    if (!txt(c.asunto)) bloquean.push("Falta el asunto.");
    if (!txt(c.texto, 20000)) bloquean.push("Falta el texto.");
    if (h.length) bloquean.push("Quedan huecos sin rellenar: " + h.join(" "));
    var n = txt(c.texto, 20000).split(/\s+/).filter(Boolean).length;
    if (n && (n < 100 || n > 400)) mirar.push("Tiene " + n + (n === 1 ? " palabra" : " palabras") + "; lo cómodo de leer está entre 100 y 400.");
    var enlaces = String(c.texto || "").match(/https?:\/\/[^\s)]+/g) || [];
    if (enlaces.length > 1) mirar.push("Hay " + enlaces.length + " enlaces: deja una sola petición.");
    return { bloquean: bloquean, mirar: mirar, palabras: n };
  }
  function enlaceBaja(a, p) { return a.url + "?p=baja&t=" + p.token; }
  // El mensaje que sale: el texto, y debajo, siempre, quién escribe y cómo darse de baja.
  function mensaje(a, c, p) {
    var pila = String(p.nombre || "").split(" ")[0];
    function poner(t) { return String(t).replace(/( ?)\{nombre\}/g, function (_, s) { return pila ? s + pila : ""; }); }
    var cuerpo = poner(c.texto).trim();
    var motivo = p.origen === "cliente" ? "porque eres cliente" : "porque te apuntaste";
    var pie = "Te escribe " + a.remite + " " + motivo + "." + (a.pie ? " " + a.pie : "");
    var baja = enlaceBaja(a, p);
    var parrafos = cuerpo.split(/\n{2,}/).map(function (b) {
      return "<p style=\"margin:0 0 16px\">" + esc(b).replace(/https?:\/\/[^\s<]+[^\s<.,;:)]/g, function (u) { return "<a href=\"" + u + "\">" + u + "</a>"; }).replace(/\n/g, "<br>") + "</p>";
    }).join("");
    return {
      para: p.email, nombre: a.remite, asunto: linea(poner(c.asunto), 150),
      texto: cuerpo + "\n\n--\n" + pie + "\nDarme de baja: " + baja + "\nO responde «baja» a este correo.",
      html: "<div style=\"font:16px/1.55 Arial,sans-serif;color:#141414;max-width:560px\">" + parrafos +
        "<p style=\"margin:28px 0 0;padding-top:14px;border-top:1px solid #ddd;font-size:13px;color:#666\">" + esc(pie) + "<br><a href=\"" + esc(baja) + "\">Darme de baja</a>. O responde «baja» a este correo.</p></div>"
    };
  }
  function listoParaEnviar(a) {
    if (!a.remite) fallo("Falta tu nombre en «Tus datos»: sin decir quién escribe no sale nada.");
    if (!a.url) fallo("Falta la dirección de tu página: sin enlace de baja no sale nada.");
  }
  function destinatarios(e) { return e.personas.filter(function (p) { return p.estado === "suscrito"; }); }
  // El «sí» vale para esta carta tal cual y para estas personas: si cambia algo, se vuelve a preguntar.
  function sello(c, lista) {
    var s = c.id + "|" + c.asunto + "|" + c.texto + "|" + lista.map(function (p) { return p.email; }).sort().join(","), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36) + "-" + lista.length;
  }
  function enviadosHoy(e, ent) { var hoy = dia(ent.ahora()); return e.envios.filter(function (v) { return v.estado === "enviado" && dia(v.en) === hoy; }).length; }
  // Cuántas se pueden mandar aún hoy: tu tope y el que le quede a tu cuenta de Google, el menor.
  function quedan(e, ent) { return Math.max(0, Math.min((Number(e.ajustes.tope_dia) || 100) - enviadosHoy(e, ent), ent.cupo())); }
  function cuenta(e, id) {
    var r = { pendiente: 0, enviado: 0, fallo: 0, intentando: 0, saltado: 0 };
    e.envios.forEach(function (v) { if (v.carta === String(id)) r[v.estado]++; });
    return r;
  }
  function cerrar(e) {
    e.cartas.forEach(function (c) { if (c.estado === "enviando" && !cuenta(e, c.id).pendiente) c.estado = "enviada"; });
  }

  // Un lote. Antes de mandar se apunta «intentando»; «enviado», solo cuando Google contesta. Lo que se quede en
  // «intentando» (se cortó en medio) no se repite solo: lo miras en Enviados y decides.
  function tanda(e, ent, max, solo) {
    var hechos = 0, fallos = 0, parado = "", a = e.ajustes;
    var cola = e.envios.filter(function (v) {
      if (v.estado !== "pendiente" || (solo && v.carta !== solo)) return false;
      if (v.carta === "bienvenida") return a.bienvenida.activa;
      return carta(e, v.carta).estado === "enviando";
    });
    for (var i = 0; i < cola.length && hechos + fallos < (max || 10); i++) {
      var v = cola[i], p = persona(e, v.email);
      if (!p || p.estado === "baja" || (v.carta !== "bienvenida" && p.estado !== "suscrito")) { v.estado = "saltado"; continue; }
      if (quedan(e, ent) <= 0) { parado = "cupo"; break; }
      listoParaEnviar(a);
      var m = mensaje(a, v.carta === "bienvenida" ? a.bienvenida : carta(e, v.carta), p);
      v.estado = "intentando"; v.en = ent.ahora(); ent.guardar();
      try { ent.enviar(m); v.estado = "enviado"; v.en = ent.ahora(); hechos++; }
      catch (err) { v.intentos++; v.estado = v.intentos < TOPE_INTENTOS ? "pendiente" : "fallo"; fallos++; }
      ent.guardar();
      if (ent.pausa) ent.pausa();
    }
    cerrar(e); ent.guardar();
    return { enviados: hechos, fallos: fallos, parado: parado };
  }
  function encolar(e, id, email) {
    for (var i = 0; i < e.envios.length; i++) if (e.envios[i].carta === String(id) && e.envios[i].email === email) return false;
    e.envios.push({ carta: String(id), email: email, estado: "pendiente", intentos: 0, en: "" }); return true;
  }

  // ---------- importar ----------
  function csv(t) {
    t = String(t || "").replace(/^\uFEFF/, "");
    var sep = (t.split("\n")[0].match(/;/g) || []).length > (t.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
    var filas = [], f = [], c = "", q = false;
    for (var i = 0; i < t.length; i++) {
      var x = t[i];
      if (q) { if (x === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (x === '"') q = false; else c += x; }
      else if (x === '"') q = true;
      else if (x === sep) { f.push(c); c = ""; }
      else if (x === "\n") { f.push(c.replace(/\r$/, "")); filas.push(f); f = []; c = ""; }
      else c += x;
    }
    if (c || f.length) { f.push(c.replace(/\r$/, "")); filas.push(f); }
    return filas.filter(function (r) { return r.join("").trim(); });
  }
  function si(v) { return /^(s[ií]|s|yes|x|1|true)$/i.test(String(v || "").trim()); }
  // Nadie queda suscrito sin prueba. Un cliente, solo si confirmas que al apuntar sus datos se le ofreció negarse.
  function importar(e, ent, d) {
    var filas = csv(d.csv);
    if (filas.length < 2) fallo("El archivo está vacío o le falta la fila de títulos.");
    var t = filas[0].map(function (x) { return x.trim().toLowerCase(); });
    function col(f, n) { var i = t.indexOf(n); return i < 0 ? "" : txt(f[i]); }
    if (t.indexOf("email") < 0 && t.indexOf("correo") < 0) fallo("El archivo necesita una columna «email».");
    var r = { nuevas: 0, suscritas: 0, sin_permiso: 0, de_baja: 0, mal: 0 };
    filas.slice(1).forEach(function (f) {
      var email;
      try { email = correo(col(f, "email") || col(f, "correo")); } catch (x) { r.mal++; return; }
      var p = persona(e, email);
      if (p && p.estado === "baja") { r.de_baja++; return; }
      if (!p) { p = nueva(e, ent, email, nombreLimpio(col(f, "nombre"))); r.nuevas++; }
      if (p.estado === "suscrito") return;
      var prueba = col(f, "prueba"), fecha = col(f, "fecha");
      if (si(col(f, "permiso")) && prueba && fecha) { permitir(p, ent, "importado", linea(prueba), linea(fecha, 30)); r.suscritas++; }
      else if (si(col(f, "cliente")) && d.clientes_avisados === true && !/^(no|n|0|false)$/i.test(col(f, "permiso"))) { permitir(p, ent, "cliente", "Cliente al que se le ofreció negarse al apuntar sus datos (lo confirmas tú)."); r.suscritas++; }
      else r.sin_permiso++;
    });
    return r;
  }

  // ---------- lo que se puede pedir ----------
  var ACCIONES = {
    panel: function (e, d, ent) {
      return {
        ajustes: e.ajustes, casilla: textoCasilla(e.ajustes),
        personas: e.personas.map(function (p) { return { email: p.email, nombre: p.nombre, estado: p.estado, prueba: p.prueba, fecha_permiso: p.fecha_permiso, baja_en: p.baja_en }; }),
        cartas: e.cartas.map(function (c) { return { id: c.id, asunto: c.asunto, texto: c.texto, estado: c.estado, avisos: avisos(c), envios: cuenta(e, c.id) }; }),
        bienvenida: cuenta(e, "bienvenida"),
        dudosos: e.envios.filter(function (v) { return v.estado === "intentando"; }),
        hoy: enviadosHoy(e, ent), quedan: quedan(e, ent)
      };
    },
    ajustes: function (e, d) {
      var a = e.ajustes;
      ["remite", "servicios", "pie"].forEach(function (k) { if (k in d) a[k] = linea(d[k], 200); });
      if ("privacidad" in d) a.privacidad = largo(d.privacidad, 5000);
      if ("prueba" in d) a.prueba = d.prueba ? correo(d.prueba) : "";
      if ("tope_dia" in d) { var n = Math.floor(Number(d.tope_dia)); if (!(n >= 1 && n <= 1500)) fallo("El tope al día va de 1 a 1.500."); a.tope_dia = n; }
      return { ok: true };
    },
    persona_nueva: function (e, d, ent) {
      var email = correo(d.email);
      if (persona(e, email)) fallo("Esa persona ya está.");
      var p = nueva(e, ent, email, nombreLimpio(d.nombre));
      if (txt(d.prueba)) permitir(p, ent, "a mano", linea(d.prueba));
      return { estado: p.estado };
    },
    persona_permiso: function (e, d, ent) {
      var p = persona(e, correo(d.email)) || fallo("No está en tu lista.");
      if (p.estado === "baja") fallo("Se dio de baja: no se le puede volver a apuntar desde aquí.");
      if (!txt(d.prueba)) fallo("Escribe cómo y cuándo te dijo que sí. Sin eso se queda «Sin permiso».");
      permitir(p, ent, "a mano", linea(d.prueba));
      return { ok: true };
    },
    // Solo desde tu panel, cuando la persona te lo pide. Vuelve «Sin permiso»: el sí lo da ella en el formulario (o lo apuntas tú).
    persona_volver: function (e, d, ent) {
      var p = persona(e, correo(d.email)) || fallo("No está en tu lista.");
      if (p.estado !== "baja") fallo("Esa persona no está de baja.");
      if (!txt(d.prueba)) fallo("Escribe cómo y cuándo te pidió volver.");
      p.estado = "sin_permiso"; p.baja_en = ""; p.fecha_permiso = ""; p.prueba = "Pidió volver: " + linea(d.prueba);
      e.envios = e.envios.filter(function (v) { return !(v.email === p.email && v.carta === "bienvenida" && v.estado === "saltado"); });
      return { ok: true };
    },
    persona_baja: function (e, d, ent) {
      var p = persona(e, correo(d.email)) || fallo("No está en tu lista.");
      darBaja(e, p, ent); cerrar(e); return { ok: true };
    },
    importar: function (e, d, ent) { return importar(e, ent, d); },
    carta_guardar: function (e, d) {
      var c = d.id ? carta(e, d.id) : null;
      if (c && c.estado !== "borrador") fallo("Esa carta ya salió o está saliendo: haz una nueva.");
      var asunto = "asunto" in d ? linea(d.asunto, 150) : null, texto = "texto" in d ? largo(d.texto, 20000) : null;
      // La misma carta dos veces serían dos números, y la segunda volvería a salir a toda la lista.
      if (!c) { var igual = e.cartas.filter(function (x) { return x.asunto === (asunto || "") && x.texto === (texto || ""); })[0]; if (igual) return { id: igual.id, avisos: avisos(igual), repetida: true, estado: igual.estado }; }
      if (!c) { c = { id: e.cartas.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1, asunto: "", texto: "", estado: "borrador" }; e.cartas.push(c); }
      if (asunto !== null) c.asunto = asunto;
      if (texto !== null) c.texto = texto;
      return { id: c.id, avisos: avisos(c) };
    },
    carta_borrar: function (e, d) {
      var c = carta(e, d.id);
      if (c.estado !== "borrador") fallo("Solo se borran borradores.");
      e.cartas.splice(e.cartas.indexOf(c), 1); return { ok: true };
    },
    vista: function (e, d) {
      var c = d.id === "bienvenida" ? e.ajustes.bienvenida : carta(e, d.id);
      var a = {}; for (var k in e.ajustes) a[k] = e.ajustes[k];
      a.remite = a.remite || "[TU NOMBRE]";
      return mensaje(a, c, { email: "quien-lee@ejemplo.com", nombre: "Ana", origen: "", token: "ejemplo" });
    },
    bienvenida: function (e, d) {
      var b = e.ajustes.bienvenida;
      if ("asunto" in d) b.asunto = linea(d.asunto, 150);
      if ("texto" in d) b.texto = largo(d.texto, 5000);
      if ("activa" in d) b.activa = d.activa === true;
      // Con huecos no se enciende: le llegaría «Cada [DÍA]» a la primera persona que se apunte.
      if (b.activa && avisos(b).bloquean.length) { if (d.activa === true) fallo("No se puede encender: " + avisos(b).bloquean.join(" ")); b.activa = false; }
      return { activa: b.activa };
    },
    envio_preparar: function (e, d, ent) {
      var c = carta(e, d.id);
      if (c.estado !== "borrador" && c.estado !== "parada") fallo("Esa carta ya salió o está saliendo.");
      var av = avisos(c); if (av.bloquean.length) fallo(av.bloquean.join(" "));
      listoParaEnviar(e.ajustes);
      var lista = porEnviar(e, c);
      if (!lista.length) fallo("No hay nadie «Suscrito» a quien mandársela.");
      return { personas: lista.length, hoy: Math.min(lista.length, quedan(e, ent)), sello: sello(c, lista) };
    },
    envio_empezar: function (e, d, ent) {
      var c = carta(e, d.id), r = ACCIONES.envio_preparar(e, d, ent);
      if (Number(d.confirmo) !== r.personas || d.sello !== r.sello) fallo("Falta tu sí para este envío, o la carta o la lista han cambiado. Vuelve a mirar el número.");
      if (e.cartas.some(function (x) { return x.estado === "enviando"; })) fallo("Ya hay una carta saliendo. Espera a que termine o párala.");
      porEnviar(e, c).forEach(function (p) {
        if (!encolar(e, c.id, p.email)) e.envios.forEach(function (v) { if (v.carta === String(c.id) && v.email === p.email && v.estado === "saltado") v.estado = "pendiente"; });
      });
      c.estado = "enviando"; return { personas: r.personas };
    },
    envio_parar: function (e, d) {
      var c = carta(e, d.id);
      if (c.estado !== "enviando") fallo("Esa carta no está saliendo.");
      c.estado = "parada"; return { ok: true };
    },
    dudoso: function (e, d) {
      var v = e.envios.filter(function (x) { return x.estado === "intentando" && x.carta === String(d.carta) && x.email === d.email; })[0] || fallo("Ese envío ya no está en duda.");
      if (d.llego === true) v.estado = "enviado";
      else if (d.llego === false) { v.estado = "pendiente"; if (v.carta !== "bienvenida") carta(e, v.carta).estado = "enviando"; }
      else fallo("Di si lo ves en Enviados.");
      cerrar(e); return { ok: true };
    }
  };
  // A quién le falta esta carta: los suscritos que no la tienen ya enviada, en duda o fallada del todo.
  function porEnviar(e, c) {
    return destinatarios(e).filter(function (p) { return !e.envios.some(function (v) { return v.carta === String(c.id) && v.email === p.email && v.estado !== "saltado" && v.estado !== "pendiente"; }); });
  }

  // Las que tocan el correo. «probar» solo va a tu dirección de prueba.
  var CON_CORREO = {
    probar: function (e, d, ent) { return aMi(e, d, ent); },
    tanda: function (e, d, ent) { return tanda(e, ent, d.max); }
  };
  function aMi(e, d, ent) {
    var a = e.ajustes;
    if (!a.prueba) fallo("Pon tu dirección de prueba en «Tus datos».");
    listoParaEnviar(a);
    var c = d.id === "bienvenida" ? a.bienvenida : carta(e, d.id);
    ent.enviar(mensaje(a, c, persona(e, a.prueba) || { email: a.prueba, nombre: "", origen: "", token: "prueba" }));
    return { para: a.prueba };
  }

  function accion(e, nombre, datos, ent) {
    var f = Object.prototype.hasOwnProperty.call(ACCIONES, nombre) ? ACCIONES[nombre] : Object.prototype.hasOwnProperty.call(CON_CORREO, nombre) ? CON_CORREO[nombre] : null;
    if (!f) fallo("No sé hacer eso.");
    var r = f(e, datos || {}, ent);
    if (nombre !== "panel" && nombre !== "vista") ent.guardar();
    return r;
  }

  // ---------- lo que ve la gente ----------
  var publico = {
    alta: function (e, d, ent) {
      var a = e.ajustes, listo = { ok: true };
      if (!a.remite || !a.privacidad) fallo("Este formulario todavía no está listo.");
      if (txt(d.web)) return listo; // casilla trampa: solo la rellenan los programas
      var email = correo(d.email), p = persona(e, email);
      if (p && p.estado === "baja") return listo; // cualquiera puede escribir un correo ajeno: la baja no se deshace sola
      if (!p) {
        var hoy = dia(ent.ahora());
        if (e.personas.filter(function (x) { return x.web && dia(x.alta) === hoy; }).length >= 200) fallo("Hoy no se admiten más altas. Prueba mañana.");
        p = nueva(e, ent, email, nombreLimpio(d.nombre));
        p.web = true; // el tope es para el formulario: importar tu lista no debe cerrarlo
      }
      var nuevaSi = d.acepta === true && p.estado !== "suscrito";
      if (nuevaSi) permitir(p, ent, "formulario", "Casilla v" + VERSION_CASILLA + ": " + textoCasilla(a));
      var bienvenida = nuevaSi && a.bienvenida.activa && encolar(e, "bienvenida", email);
      ent.guardar();
      if (bienvenida) try { tanda(e, ent, 5, "bienvenida"); } catch (x) { /* queda pendiente para el siguiente repaso */ }
      return listo;
    },
    baja: function (e, d, ent) {
      var p = porToken(e, d.t) || fallo("Este enlace no vale. Responde «baja» al correo.");
      darBaja(e, p, ent); cerrar(e);
      ent.guardar(); // si no se puede guardar, lanza y la página no dice «Hecho»
      return { ok: true };
    }
  };
  function porToken(e, t) { t = String(t || ""); if (t.length < 20) return null; for (var i = 0; i < e.personas.length; i++) if (e.personas[i].token === t) return e.personas[i]; return null; }

  function marco(titulo, dentro, guion) {
    return "<!doctype html><html lang=\"es\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex\"><link rel=\"icon\" href=\"data:,\"><title>" + esc(titulo) + "</title><style>" +
      "*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;justify-content:center;align-items:flex-start;padding:48px 20px;background:#fff;color:#141414;font:17px/1.5 system-ui,-apple-system,'Segoe UI',Arial,sans-serif}" +
      "main{width:100%;max-width:420px}h1{font-size:27px;line-height:1.2;margin:0 0 14px}p{margin:0 0 18px}label{display:block;margin:0 0 14px;font-size:15px}input[type=text],input[type=email]{display:block;width:100%;margin-top:4px;padding:12px;font:inherit;border:1px solid #999;border-radius:8px}" +
      ".casilla{display:flex;gap:10px;align-items:flex-start}.casilla input{width:22px;height:22px;flex:none;margin:1px 0 0}button{width:100%;min-height:48px;font:inherit;font-weight:600;border:0;border-radius:8px;background:#141414;color:#fff;cursor:pointer}button:disabled{opacity:.5}a{color:inherit;font-weight:700;text-decoration:none}" +
      ".trampa{position:absolute;left:-9999px}#aviso{margin-top:14px;color:#a11}small{color:#666}</style></head><body><main>" + dentro + "</main>" + (guion ? "<script>" + guion + "<\/script>" : "") + "</body></html>";
  }
  // «en» dice cómo llama la página a tu parte: en Google, con google.script.run; en tu ordenador, con fetch.
  function llamada(en) {
    return en === "google"
      ? "function llamar(f,d,ok,mal){google.script.run.withSuccessHandler(ok).withFailureHandler(mal)[f](d)}"
      : "function llamar(f,d,ok,mal){fetch('/publico',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({f:f,d:d})}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.mensaje);ok(j)})}).catch(mal)}";
  }
  function pagina(e, que, t, en) {
    var a = e.ajustes;
    if (que === "privacidad") return marco("Privacidad", "<h1>Privacidad</h1><p style=\"white-space:pre-wrap\">" + esc(a.privacidad || "Falta el texto de privacidad.") + "</p>");
    if (que === "baja") {
      var p = porToken(e, t);
      if (!p) return marco("Enlace incompleto", "<h1>Este enlace no vale</h1><p>Responde «baja» al correo y te quito yo.</p>");
      if (p.estado === "baja") return marco("Ya estás de baja", "<h1>Ya estás de baja</h1><p>No recibirás más cartas.</p>");
      return marco("Darte de baja", "<div id=\"caja\"><h1>¿Te doy de baja?</h1><p>" + esc(p.email.charAt(0) + "•••" + p.email.slice(p.email.indexOf("@"))) + " dejará de recibir la carta de " + esc(a.remite) + ".</p><button id=\"b\">Darme de baja</button><p id=\"aviso\" role=\"alert\"></p></div>",
        llamada(en) + "var b=document.getElementById('b');b.onclick=function(){b.disabled=true;llamar('publicoBaja',{t:" + JSON.stringify(p.token) + "},function(){document.getElementById('caja').innerHTML='<h1>Hecho</h1><p>No te escribo más.</p>'},function(){b.disabled=false;document.getElementById('aviso').textContent='No se ha podido guardar. Prueba otra vez o responde «baja» al correo.'})}");
    }
    if (!a.remite || !a.privacidad) return marco("Todavía no", "<h1>Todavía no está listo</h1><p>Falta el nombre de quien escribe o el texto de privacidad.</p>");
    return marco("La carta de " + a.remite, "<div id=\"caja\"><h1>La carta semanal de " + esc(a.remite) + "</h1><form id=\"f\"><label>Tu nombre<input type=\"text\" name=\"nombre\" autocomplete=\"given-name\"></label><label>Tu correo<input type=\"email\" name=\"email\" required autocomplete=\"email\"></label>" +
      "<label class=\"trampa\" aria-hidden=\"true\">No rellenes<input type=\"text\" name=\"web\" tabindex=\"-1\" autocomplete=\"off\"></label><label class=\"casilla\"><input type=\"checkbox\" name=\"acepta\"><span>" + esc(textoCasilla(a)) + "</span></label><p><small>La casilla es opcional. <a href=\"" + esc(en === "google" ? a.url : "/") + "?p=privacidad\" target=\"_blank\">Qué hago con tus datos</a>.</small></p><button>Enviar</button><p id=\"aviso\" role=\"alert\"></p></form></div>",
      llamada(en) + "var f=document.getElementById('f');f.onsubmit=function(x){x.preventDefault();var b=f.querySelector('button');b.disabled=true;var m=f.elements.acepta.checked;llamar('publicoAlta',{nombre:f.elements.nombre.value,email:f.elements.email.value,web:f.elements.web.value,acepta:m},function(){document.getElementById('caja').innerHTML='<h1>Recibido</h1><p>'+(m?'Ya tengo tus datos. Si te habías dado de baja antes, escríbeme y te apunto de nuevo.':'Ya tengo tus datos. Como no has marcado la casilla, no te mandaré la carta.')+'</p>'},function(){b.disabled=false;document.getElementById('aviso').textContent='No se ha podido. Revisa el correo y prueba otra vez.'})}");
  }

  return { vacio: vacio, accion: accion, publico: publico, pagina: pagina };
})();
