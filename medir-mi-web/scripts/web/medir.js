/* medir-mi-web · cuenta visitas y clics para escribirte. Sin cookies y sin identificador.
   Abre tuweb/?no-contar para que este navegador no cuente (tus propias visitas). */
(function () {
  try {
    var q = new URLSearchParams(location.search);
    if (q.has("no-contar")) localStorage.setItem("medir-no", "1");
    if (q.has("contar")) localStorage.removeItem("medir-no");
    if (localStorage.getItem("medir-no")) return;
  } catch (e) {}
  function manda(dato) {
    dato.p = location.pathname;
    var texto = JSON.stringify(dato);
    if (navigator.sendBeacon) navigator.sendBeacon("/api/medir", texto);
    else fetch("/api/medir", { method: "POST", body: texto, keepalive: true });
  }
  var casa = location.hostname.replace(/^www\./, ""), antes = "";
  try { antes = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch (e) {}
  var entra = antes !== casa; // llega de fuera: es una visita nueva
  var marca = new URLSearchParams(location.search).get("utm_source");
  manda({ t: "v", e: entra, o: entra ? marca || antes || "directo" : "" });

  var ya = {}; // cada canal cuenta una vez por página vista
  function contacto(canal) {
    if (ya[canal]) return;
    ya[canal] = true;
    manda({ t: "c", c: canal });
    document.dispatchEvent(new CustomEvent("medir:contacto", { detail: canal }));
  }
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("a[href], [data-contar]");
    if (!a) return;
    var h = a.getAttribute("href") || "";
    var canal = a.getAttribute("data-contar") ||
      (/wa\.me\/|api\.whatsapp\.com|^whatsapp:/i.test(h) ? "whatsapp" :
       /^tel:/i.test(h) ? "telefono" : /^mailto:/i.test(h) ? "correo" : "");
    if (canal) contacto(canal);
  }, true);
  document.addEventListener("submit", function (ev) {
    var f = ev.target;
    if (f.matches && !f.matches("[data-no-contar], [role=search]")) contacto("formulario");
  }, true);
})();
