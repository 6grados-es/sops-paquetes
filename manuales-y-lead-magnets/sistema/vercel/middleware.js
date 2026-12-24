import { next } from "@vercel/functions";
import { decidir } from "./acceso.mjs";

export default function middleware(request) {
  const r = decidir(new URL(request.url).pathname, request.headers.get("authorization"), process.env.PANEL_CLAVE);
  if (r === "pasa") return next();
  if (r === "cerrado") return new Response("Panel cerrado: falta configurar PANEL_CLAVE en Vercel.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  return new Response("Hace falta la contraseña", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Panel", charset="UTF-8"', "content-type": "text/plain; charset=utf-8" } });
}
