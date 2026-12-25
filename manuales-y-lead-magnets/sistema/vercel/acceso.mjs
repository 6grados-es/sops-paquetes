// Qué se ve sin contraseña: solo los enlaces de compartir. Todo lo demás (el panel) la pide.
const ABIERTO = /^\/(m|lm)\/[a-z0-9-]+(\/(index\.html|manual\.pdf|manual\.txt)?)?$/;

export function decidir(ruta, autorizacion, clave) {
  if (ABIERTO.test(ruta)) return "pasa";
  if (!clave) return "cerrado"; // sin contraseña configurada no se enseña nada
  const [tipo, dato] = String(autorizacion || "").split(" ");
  if (tipo !== "Basic" || !dato) return "pide";
  let texto;
  try { texto = new TextDecoder().decode(Uint8Array.from(atob(dato), (x) => x.charCodeAt(0))); } catch { return "pide"; }
  return texto.slice(texto.indexOf(":") + 1) === clave ? "pasa" : "pide";
}
