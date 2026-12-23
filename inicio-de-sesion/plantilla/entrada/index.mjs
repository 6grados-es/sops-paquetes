// Junta tu configuración, tus claves (del panel, nunca del código) y el sitio donde se apunta todo.
import config from "./entrada.config.mjs";
import { crearEntrada } from "./nucleo.mjs";
import { almacenSupabase } from "./almacen.mjs";

let una;
export function entrada() {
  const env = process.env;
  const almacen = env.SUPABASE_URL && env.CLAVE_SECRETA ? almacenSupabase(env.SUPABASE_URL, env.CLAVE_SECRETA) : null;
  return (una ||= crearEntrada({ config, env, almacen }));
}
