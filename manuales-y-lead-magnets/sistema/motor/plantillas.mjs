// Lo que no sale de las skills: las páginas del lead magnet y el panel. Colores, letras, logo y textos vienen de marca.json.
export const e = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function lead(marca, p, conBoton) {
  if (!p?.titulo) throw new Error("lead-magnet.json: cada página necesita «titulo»");
  const t = (x) => e(String(x || "").replaceAll("{marca}", marca.nombre));
  return `<div class="ante">${t(p.antetitulo)}</div><h2>${t(p.titulo)}</h2><p>${t(p.texto)}</p>
<ul>${(p.puntos || []).map((x) => `<li>${t(x)}</li>`).join("")}</ul>${conBoton
    ? `<a class="boton" href="${e(marca.boton.url)}">${e(marca.boton.texto)}</a><p class="web">${e(marca.web)}</p>` : ""}`;
}

export function fijas(marca, album) {
  if (!album.delante || album.detras?.length !== 3) throw new Error("lead-magnet.json: hace falta «delante» (1 página) y «detras» con 3 páginas");
  return { delante: [lead(marca, album.delante, false)], detras: album.detras.map((p, i) => lead(marca, p, i === 2)) };
}

const LEAD = `.lead .ante{color:var(--acento);font-weight:700;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4mm}
.lead h2{font-family:var(--f-tit);font-size:2.6em;line-height:1.12;margin-bottom:8mm;text-wrap:balance}
.lead p{margin-bottom:6mm}.lead ul{padding-left:6mm;margin-bottom:10mm}.lead li{margin-bottom:4mm}
.lead .boton{display:inline-block;background:var(--acento);color:var(--papel);text-decoration:none;font-weight:700;padding:.8em 1.6em;border-radius:99px}
.lead .web{margin-top:6mm;color:var(--gris)}`;

/** Páginas A4 sueltas, para imprimirlas con imprimir.js junto a su marca.css. */
export const hojas = (marca, trozos) => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><link rel="stylesheet" href="marca.css"><style>
.pag{padding:32mm 22mm 24mm;font-size:14pt}.pie{position:absolute;left:22mm;bottom:10mm;font-size:8.5pt;color:var(--gris)}${LEAD}</style></head><body>
${trozos.map((h) => `<div class="pag"><div class="lead">${h}</div><div class="pie">${e(marca.nombre)}</div></div>`).join("\n")}</body></html>`;

/** La web del lead magnet: la web del manual con sus páginas delante y detrás. */
export function webLead(web, f) {
  const bloque = (hs) => hs.map((h) => `<section class="lead lead-web">${h}</section>`).join("");
  const abre = '<main class="w-columna">';
  if (!web.includes(abre) || !web.includes("</main>") || !web.includes("</head>")) throw new Error("la web del manual no tiene la forma esperada");
  const estilo = `<style>${LEAD}.lead-web{background:var(--suave);border-radius:18px;padding:28px 22px;margin:24px 0}.lead-web h2{font-size:1.8em;margin-bottom:14px}</style>`;
  // como en el PDF, lo de delante va tras la portada: antes de la segunda sección (si solo hay una, al principio)
  const segunda = [...web.matchAll(/<[a-z]+\b[^>]*class="[^"]*\bw-sec\b[^"]*"[^>]*>/g)][1];
  const con = segunda ? web.slice(0, segunda.index) + bloque(f.delante) + web.slice(segunda.index) : web.replace(abre, () => abre + bloque(f.delante));
  return con.replace("</head>", () => estilo + "</head>").replace("</main>", () => bloque(f.detras) + "</main>");
}

export function panel({ marca, logo, letras, manuales }) {
  const c = marca.colores, t = marca.tipografia || {};
  const fila = (titulo, abrir, ruta, pdf) => `<div class="salida"><b>${titulo}</b><a href="${ruta}">${abrir}</a>
${pdf === "no" ? "" : `<a href="${ruta}manual.pdf">PDF</a>`}<button type="button" data-copiar="${ruta}">Copiar enlace web</button>${pdf === "no" ? "" : `<button type="button" data-copiar="${ruta}manual.pdf">Copiar enlace PDF</button>`}</div>`;
  const aviso = { no: "El PDF todavía no está: cuando la web esté como quieres, di «Vale: saca el PDF».", antes: "El PDF es de antes de los últimos cambios: di «Vale: saca el PDF» para ponerlo al día." };
  const tarjetas = manuales.map((x) => `<article><h2>${e(x.titulo)}</h2><p class="meta">Versión ${e(x.version)} · <span class="${x.estado === "Aprobado por el juez" ? "si" : "no"}">${e(x.estado)}</span></p><p>${e(x.frase)}</p>${aviso[x.pdf] ? `<p class="meta">${aviso[x.pdf]}</p>` : ""}
${fila("Para clientes", "Abrir web", `m/${x.id}/`, x.pdf)}${fila("Lead magnet", "Abrir lead magnet", `lm/${x.id}/`, x.pdf)}<p class="meta"><a href="m/${x.id}/manual.txt">Texto</a></p></article>`).join("");
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${e(marca.nombre)} · Manuales</title><style>${letras}
:root{--tinta:${e(c.tinta)};--papel:${e(c.papel)};--acento:${e(c.acento)};--suave:${e(c.suave)}}
*{box-sizing:border-box;margin:0;padding:0}
body{font:16px/1.5 ${String(t.texto || '"Inter",sans-serif').replace(/[<>{};]/g, "")};color:var(--tinta);background:var(--suave)}
h1,h2{font-family:${String(t.titulos || '"Fraunces",serif').replace(/[<>{};]/g, "")};line-height:1.15}
main{max-width:1100px;margin:0 auto;padding:28px 18px 60px;overflow-wrap:break-word}a{color:var(--acento)}
header{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:24px}header img{height:40px;max-width:240px;object-fit:contain}
.rejilla{display:grid;gap:18px;grid-template-columns:repeat(auto-fill,minmax(min(100%,460px),1fr))}
article{background:var(--papel);border-radius:16px;padding:22px}article h2{font-size:1.45em;margin-bottom:.3em}article p{margin-bottom:.8em}
.meta{font-size:.88em;opacity:.8}.si{color:var(--acento);font-weight:700}
.salida{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-top:1px solid #e3e5e8;padding:12px 0}.salida b{flex:1 0 100%}
.salida a,.salida button{font:inherit;font-size:.9em;border:1px solid var(--acento);color:var(--acento);background:none;border-radius:99px;padding:6px 13px;text-decoration:none;cursor:pointer}
#local{display:none;background:var(--papel);border-left:4px solid var(--acento);padding:10px 14px;margin-bottom:18px}</style></head><body>
<main><header><img src="${logo}" alt="${e(marca.nombre)}"><h1>Tus manuales (${manuales.length})</h1></header>
<p id="local">Estás viendo el panel en tu ordenador: estos enlaces solo te abren a ti. Para mandarlos a alguien, publica antes.</p>
<div class="rejilla">${tarjetas || "<p>Todavía no hay ninguno.</p>"}</div></main>
<script>if(/^(localhost|127\\.|\\[::1\\])/.test(location.hostname)||location.protocol==="file:")document.getElementById("local").style.display="block";
document.addEventListener("click",function(ev){var b=ev.target.closest("[data-copiar]");if(!b)return;
var t=new URL(b.dataset.copiar,location.href).href,antes=b.textContent,ok=function(){b.textContent="Copiado";setTimeout(function(){b.textContent=antes},1500)};
var mano=function(){window.prompt("Cópialo de aquí:",t)};
navigator.clipboard?navigator.clipboard.writeText(t).then(ok,mano):mano()})</script></body></html>`;
}
