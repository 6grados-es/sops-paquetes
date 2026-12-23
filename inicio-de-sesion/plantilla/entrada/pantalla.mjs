// Las pantallas. La de entrada es la misma elijas lo que elijas: solo cambian los botones que salen.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const CSS = `
:root{color-scheme:light dark;--f:#f4f4f2;--c:#fff;--t:#161616;--s:#66665f;--b:#d9d9d3;--a:#161616;--at:#fff;--m:#a4161a}
@media (prefers-color-scheme:dark){:root{--f:#111;--c:#1b1b1b;--t:#f2f2ee;--s:#a2a29a;--b:#383835;--a:#f2f2ee;--at:#111;--m:#ff8a8d}}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:var(--f);color:var(--t);font:16px/1.45 system-ui,sans-serif}
main{width:100%;max-width:380px;background:var(--c);border:1px solid var(--b);border-radius:16px;padding:28px 24px}
h1{margin:0 0 4px;font-size:22px;overflow-wrap:anywhere}p{margin:0 0 16px;color:var(--s);overflow-wrap:anywhere}
form{margin:0 0 4px}label{display:block;font-size:14px;margin:0 0 4px}
input,select{width:100%;padding:12px;margin:0 0 12px;border:1px solid var(--b);border-radius:10px;background:var(--c);color:var(--t);font:inherit}
button,.b{display:block;width:100%;padding:12px;margin:0 0 10px;border:1px solid var(--a);border-radius:10px;background:var(--a);color:var(--at);font:600 16px system-ui,sans-serif;text-align:center;text-decoration:none;cursor:pointer}
.sec{background:transparent;color:var(--t);border-color:var(--b)}button:disabled{opacity:.5}
.o{display:flex;align-items:center;gap:10px;color:var(--s);font-size:13px;margin:14px 0}.o::before,.o::after{content:"";flex:1;border-top:1px solid var(--b)}
#aviso{color:var(--m);margin:8px 0 0;min-height:1px}#aviso.bien{color:var(--s)}.menor{font-size:13px;margin:14px 0 0}.menor a{color:var(--s)}
[hidden]{display:none!important}`;

// Lo que comparten las pantallas en el navegador.
const COMUN = `
const $=(s)=>document.querySelector(s);
const avisar=(t,bien)=>{$("#aviso").textContent=t||"";$("#aviso").className=bien?"bien":""};
const pedir=async(ruta,d)=>{const r=await fetch(ruta,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(d||{})});const j=await r.json().catch(()=>({error:"Algo ha fallado. Prueba otra vez."}));if(!j.ok)throw new Error(j.error||"No se ha podido.");return j};
const aB=(b)=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");
const deB=(s)=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),(c)=>c.charCodeAt(0));
const ir=(v)=>location.assign(v||"/");
const hacer=(el,f)=>el&&el.addEventListener(el.tagName==="FORM"?"submit":"click",async(e)=>{e.preventDefault();const b=el.tagName==="FORM"?el.querySelector("button"):el;b.disabled=true;avisar("");try{await f(el)}catch(x){avisar(x.name==="NotAllowedError"?"No se ha completado. Vuelve a pulsar.":x.message)}b.disabled=false});
async function crearHuella(t){
  const o=await pedir("/entrar/huella/alta-reto",{t});
  const c=await navigator.credentials.create({publicKey:{challenge:deB(o.reto),rp:{id:o.rp,name:document.title},user:{id:deB(o.usuario),name:o.correo,displayName:o.correo},pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],authenticatorSelection:{residentKey:"required",userVerification:"required"},attestation:"none",timeout:60000}});
  return pedir("/entrar/huella/alta",{t,id:aB(c.rawId),clientDataJSON:aB(c.response.clientDataJSON),authenticatorData:aB(c.response.getAuthenticatorData()),spki:aB(c.response.getPublicKey()),alg:c.response.getPublicKeyAlgorithm()});
}`;

const marco = (nombre, nonce, titulo, cuerpo, js) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(titulo)} · ${esc(nombre)}</title><style nonce="${nonce}">${CSS}</style></head><body><main>${cuerpo}<p id="aviso" role="alert"></p></main><script nonce="${nonce}">${COMUN}${js}</script></body></html>`;

export function pantalla({ nombre, nonce, activas, vuelve = "/", aviso = "" }) {
  const bloques = [];
  const rapidas = [];
  if (activas.huella) rapidas.push(`<button type="button" id="huella">Entrar con huella o cara</button>`);
  if (activas.google) rapidas.push(`<a class="b sec" id="google" href="/entrar/google?vuelve=${encodeURIComponent(vuelve)}">Entrar con Google</a>`);
  if (rapidas.length) bloques.push(rapidas.join(""));
  if (activas.usuario) bloques.push(`<form id="usuario"><label for="correo">Tu correo</label><input id="correo" type="email" autocomplete="username" required maxlength="200"><label for="clave-u">Tu contraseña</label><input id="clave-u" type="password" autocomplete="current-password" required maxlength="200"><button>Entrar</button></form>`);
  if (activas.equipo) bloques.push(`<form id="equipo"><label for="clave-e">Contraseña del equipo</label><input id="clave-e" type="password" autocomplete="off" required maxlength="200"><button class="${bloques.length ? "sec" : ""}">Entrar con la del equipo</button></form>`);
  const alta = activas.usuario || activas.huella ? `<p class="menor"><a href="/entrar/alta">¿Primera vez? Tengo una invitación</a></p>` : "";
  return marco(nombre, nonce, "Entrar", `<h1>${esc(nombre)}</h1><p>Entra para continuar.</p>${bloques.join('<div class="o">o</div>')}${alta}`, `
const V=${JSON.stringify(vuelve).replace(/</g, "\\u003c")};
avisar(${JSON.stringify(aviso).replace(/</g, "\\u003c")});
hacer($("#equipo"),async()=>ir((await pedir("/entrar/equipo",{clave:$("#clave-e").value,vuelve:V})).vuelve));
hacer($("#usuario"),async()=>ir((await pedir("/entrar/usuario",{correo:$("#correo").value,clave:$("#clave-u").value,vuelve:V})).vuelve));
hacer($("#huella"),async()=>{const o=await pedir("/entrar/huella/reto");const c=await navigator.credentials.get({publicKey:{challenge:deB(o.reto),rpId:o.rp,userVerification:"required",timeout:60000}});ir((await pedir("/entrar/huella/entrar",{id:aB(c.rawId),clientDataJSON:aB(c.response.clientDataJSON),authenticatorData:aB(c.response.authenticatorData),signature:aB(c.response.signature),vuelve:V})).vuelve)});`);
}

export function paginaAlta({ nombre, nonce, activas }) {
  const algo = activas.usuario || activas.huella;
  const cuerpo = !algo ? `<h1>${esc(nombre)}</h1><p>Aquí no hace falta darse de alta.</p><a class="b" href="/entrar">Volver</a>` :
    `<h1>Date de alta</h1>
<form id="codigo"><label for="t">Tu código de invitación</label><input id="t" type="password" autocomplete="off" required minlength="20" maxlength="200"><button>Seguir</button></form>
<div id="paso" hidden><p>Vas a entrar como <b id="quien"></b></p>
${activas.usuario ? `<form id="nueva"><label for="n1">Elige una contraseña (8 o más)</label><input id="n1" type="password" autocomplete="new-password" required minlength="8" maxlength="200"><label for="n2">Repítela</label><input id="n2" type="password" autocomplete="new-password" required minlength="8" maxlength="200"><button>Guardar y entrar</button></form>` : ""}
${activas.usuario && activas.huella ? '<div class="o">o</div>' : ""}
${activas.huella ? `<button type="button" id="huella" class="${activas.usuario ? "sec" : ""}">Usar mi huella o cara</button>` : ""}</div>
<p class="menor"><a href="/entrar">Volver a la entrada</a></p>`;
  return marco(nombre, nonce, "Alta", cuerpo, `
let T="";
async function ver(t){const r=await pedir("/entrar/alta/ver",{t});T=t;$("#quien").textContent=r.correo;$("#codigo").hidden=true;$("#paso").hidden=false}
hacer($("#codigo"),()=>ver($("#t").value.trim()));
hacer($("#nueva"),async()=>{if($("#n1").value!==$("#n2").value)throw new Error("Las dos contraseñas no son iguales.");ir((await pedir("/entrar/alta/clave",{t:T,clave:$("#n1").value})).vuelve)});
hacer($("#huella"),async()=>ir((await crearHuella(T)).vuelve));
const h=new URLSearchParams(location.hash.slice(1)).get("t");
if(h&&$("#codigo")){history.replaceState(null,"",location.pathname);ver(h).catch((x)=>avisar(x.message))}`);
}

export function paginaCuenta({ nombre, nonce, activas, correo, esDueno, personas }) {
  const opciones = personas.map((p) => `<option>${esc(p)}</option>`).join("");
  const cuerpo = `<h1>Estás dentro</h1><p>${correo ? esc(correo) : "Con la contraseña del equipo"}</p>
<a class="b" href="/">Ir a ${esc(nombre)}</a>
${activas.huella && correo ? `<button type="button" id="huella" class="sec">Añadir huella en este aparato</button>` : ""}
${esDueno && (activas.usuario || activas.huella) ? `<div class="o">tu equipo</div><form id="invitar"><label for="persona">Persona</label><select id="persona">${opciones}</select><button class="sec">Crear enlace de invitación</button></form><input id="enlace" readonly hidden aria-label="Enlace de invitación"><button type="button" id="quitar" class="sec">Quitar su contraseña y huellas</button>` : ""}
<button type="button" id="salir" class="sec">Salir</button>`;
  return marco(nombre, nonce, "Tu cuenta", cuerpo, `
hacer($("#salir"),async()=>{await pedir("/entrar/salir");ir("/entrar")});
hacer($("#huella"),async()=>{await crearHuella();avisar("Huella añadida en este aparato.",true)});
hacer($("#invitar"),async()=>{const r=await pedir("/entrar/invitar",{correo:$("#persona").value});const e=$("#enlace");e.hidden=false;e.value=r.enlace;e.select();avisar("Cópialo y mándaselo solo a esa persona. Vale una vez y "+r.horas+" horas.",true)});
hacer($("#quitar"),async()=>{await pedir("/entrar/quitar",{correo:$("#persona").value});avisar("Hecho. Para que deje de entrar del todo, quítala también de la lista y publica.",true)});`);
}

export function paginaSinAcceso({ nombre, nonce, correo }) {
  return marco(nombre, nonce, "Sin acceso", `<h1>No tienes acceso</h1><p>${esc(correo)} no está en la lista de ${esc(nombre)}.</p><button type="button" id="salir">Salir</button>`, `
hacer($("#salir"),async()=>{await pedir("/entrar/salir");ir("/entrar")});`);
}
