// Dónde se apunta lo que la puerta tiene que recordar: contraseñas (solo su huella matemática), invitaciones,
// huellas (solo su parte pública) e intentos fallidos. Las cuatro operaciones delicadas son de una sola vez.

// Para probar en tu ordenador: memoria, y un archivo si se le da. NO vale publicado (cada copia tendría la suya).
export function almacenLocal(archivo, fs) {
  let d = new Map();
  if (archivo && fs.existsSync(archivo)) d = new Map(Object.entries(JSON.parse(fs.readFileSync(archivo, "utf8"))));
  const guardar = () => { if (archivo) fs.writeFileSync(archivo, JSON.stringify(Object.fromEntries(d)), { mode: 0o600 }); };
  const vivo = (k) => { const x = d.get(k); if (x && x.caduca && x.caduca <= Date.now()) { d.delete(k); return undefined; } return x; };
  const fila = (v, ttl) => ({ v, caduca: ttl ? Date.now() + ttl * 1000 : null });
  return {
    async leer(k) { return vivo(k)?.v ?? null; },
    async poner(k, v, ttl) { d.set(k, fila(v, ttl)); guardar(); },
    async crear(k, v, ttl) { if (vivo(k)) return false; d.set(k, fila(v, ttl)); guardar(); return true; },
    async sacar(k) { const x = vivo(k); if (!x) return null; d.delete(k); guardar(); return x.v; },
    async cambiar(k, antes, despues) { const x = vivo(k); if (!x || JSON.stringify(x.v) !== JSON.stringify(antes)) return false; x.v = despues; guardar(); return true; },
    async borrar(k) { d.delete(k); guardar(); },
    // Suma un intento. La espera empieza de nuevo justo al llegar al tope; insistir después no la alarga.
    async sumar(k, ttl, tope) {
      const x = vivo(k) || fila(0, ttl); x.v += 1;
      if (x.v === tope) x.caduca = Date.now() + ttl * 1000;
      d.set(k, x); guardar(); return x.v;
    },
  };
}

// Publicado: una tabla en Supabase (entrada/base.sql). Se habla con ella SOLO desde el servidor con la clave secreta.
export function almacenSupabase(url, clave, pedir = fetch) {
  const base = url.replace(/\/+$/, "") + "/rest/v1/";
  const llamar = async (ruta, { metodo = "GET", cuerpo, prefiere } = {}) => {
    const h = { apikey: clave, authorization: "Bearer " + clave, "content-type": "application/json" };
    if (prefiere) h.prefer = prefiere;
    const r = await pedir(base + ruta, { method: metodo, headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
    if (!r.ok && r.status !== 409) throw new Error("almacen " + r.status);
    const t = await r.text();
    return { estado: r.status, datos: t ? JSON.parse(t) : null };
  };
  const de = (k) => "entrada_datos?k=eq." + encodeURIComponent(k);
  const fila = (k, v, ttl) => ({ k, v, caduca: ttl ? new Date(Date.now() + ttl * 1000).toISOString() : null });
  const viva = (f) => f && (!f.caduca || Date.parse(f.caduca) > Date.now());
  const rpc = async (nombre, cuerpo) => (await llamar("rpc/" + nombre, { metodo: "POST", cuerpo })).datos;
  return {
    async leer(k) { const f = (await llamar(de(k) + "&select=v,caduca")).datos?.[0]; return viva(f) ? f.v : null; },
    async poner(k, v, ttl) { await llamar("entrada_datos", { metodo: "POST", cuerpo: fila(k, v, ttl), prefiere: "resolution=merge-duplicates" }); },
    async crear(k, v, ttl) { return (await llamar("entrada_datos", { metodo: "POST", cuerpo: fila(k, v, ttl) })).estado !== 409; },
    async sacar(k) { const f = (await llamar(de(k), { metodo: "DELETE", prefiere: "return=representation" })).datos?.[0]; return viva(f) ? f.v : null; },
    async cambiar(k, antes, despues) { return (await rpc("entrada_cambiar", { p_k: k, p_antes: antes, p_despues: despues })) === true; },
    async borrar(k) { await llamar(de(k), { metodo: "DELETE" }); },
    async sumar(k, ttl, tope) { const n = await rpc("entrada_sumar", { p_k: k, p_ttl: ttl, p_tope: tope }); if (typeof n !== "number") throw new Error("almacen sumar"); return n; },
  };
}
