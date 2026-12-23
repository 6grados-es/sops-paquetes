/* medir-mi-web · aviso de cookies para Google Analytics.
   Nada de Google se carga hasta que la persona pulsa Aceptar. Rechazar es igual de fácil.
   Uso: <script src="/aviso.js" data-ga="G-XXXXXXX" data-privacidad="/privacidad" defer></script> */
(function () {
  var yo = document.currentScript;
  var ID = yo.getAttribute("data-ga"), INFO = yo.getAttribute("data-privacidad") || "/privacidad";
  var FUENTE = "https://www.googletagmanager.com/gtag/js";
  var K = "aviso-medir", DOS_ANOS = 730 * 86400000;
  function leer() {
    try {
      var d = JSON.parse(localStorage.getItem(K));
      return d && Date.now() - d.t < DOS_ANOS ? d.v : null;
    } catch (e) { return null; }
  }
  function guardar(v) { try { localStorage.setItem(K, JSON.stringify({ v: v, t: Date.now() })); } catch (e) {} }
  var cargado = false;
  function cargar() {
    if (cargado) return;
    cargado = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    // La cookie dura 13 meses y no se alarga sola con cada visita.
    window.gtag("config", ID, { cookie_expires: 34128000, cookie_update: false });
    var s = document.createElement("script");
    s.async = true;
    s.src = FUENTE + "?id=" + encodeURIComponent(ID);
    document.head.appendChild(s);
    document.addEventListener("medir:contacto", function (e) { window.gtag("event", "contactar", { canal: e.detail }); });
  }
  function borrarCookies() {
    var partes = location.hostname.split("."), dominios = [""];
    for (var i = 0; i < partes.length - 1; i++) dominios.push("; domain=." + partes.slice(i).join("."));
    document.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (/^_ga/.test(n)) dominios.forEach(function (d) { document.cookie = n + "=; max-age=0; path=/" + d; });
    });
  }
  function boton(texto, alPulsar) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = texto;
    b.style.cssText = "flex:1;min-width:130px;padding:12px;border:2px solid #111;border-radius:8px;background:#fff;color:#111;font:600 15px system-ui;cursor:pointer";
    b.onclick = alPulsar;
    return b;
  }
  function aviso() {
    if (document.getElementById("aviso-medir")) return;
    var c = document.createElement("div");
    c.id = "aviso-medir";
    c.setAttribute("role", "dialog");
    c.setAttribute("aria-label", "Cookies de medición");
    c.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;max-width:520px;margin:auto;z-index:2147483647;background:#fff;color:#111;border:2px solid #111;border-radius:12px;padding:16px;font:15px/1.45 system-ui;box-shadow:0 8px 30px rgba(0,0,0,.25)";
    var t = document.createElement("p");
    t.style.margin = "0 0 12px";
    t.textContent = "¿Nos dejas medir tu visita con Google Analytics? Si aceptas, Google guarda una cookie en tu navegador para saber qué páginas ves. ";
    var a = document.createElement("a");
    a.href = INFO; a.textContent = "Más información"; a.style.color = "#111";
    t.appendChild(a);
    var f = document.createElement("div");
    f.style.cssText = "display:flex;gap:10px;flex-wrap:wrap";
    f.appendChild(boton("Rechazar", function () {
      var tenia = cargado;
      guardar("no"); window["ga-disable-" + ID] = true; borrarCookies(); c.remove();
      if (tenia) location.reload();
    }));
    f.appendChild(boton("Aceptar", function () { guardar("si"); window["ga-disable-" + ID] = false; c.remove(); cargar(); }));
    c.appendChild(t); c.appendChild(f);
    document.body.appendChild(c);
  }
  function cambiar() {
    var l = document.createElement("button");
    l.type = "button";
    l.id = "cambiar-cookies";
    l.textContent = "Cambiar mis cookies";
    l.style.cssText = "background:none;border:0;padding:8px;font:13px system-ui;text-decoration:underline;color:inherit;cursor:pointer";
    l.onclick = aviso;
    (document.querySelector("footer") || document.body).appendChild(l);
  }
  if (!ID) return;
  cambiar();
  var v = leer();
  if (v === "si") cargar();
  else if (v !== "no") aviso();
})();
