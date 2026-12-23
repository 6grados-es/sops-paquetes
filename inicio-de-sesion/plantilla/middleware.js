// Puerta de la web en Vercel: todo pasa por aquí antes de enseñarse. Si no devuelve nada, la petición sigue.
import { entrada } from "./entrada/index.mjs";

export const config = { matcher: "/(.*)", runtime: "nodejs" };

export default async function middleware(peticion) {
  // x-real-ip lo pone Vercel; quien llama no puede inventárselo.
  const r = await entrada().puerta(peticion, peticion.headers.get("x-real-ip") || "?");
  if (r) return r;
}
