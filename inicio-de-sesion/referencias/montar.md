# Casos que no salen solos

## Ya hay un middleware.js o proxy.js
No lo pises. Llama a la puerta lo primero y sigue con lo tuyo solo si devuelve nada:
```js
import { entrada } from "./entrada/index.mjs";
const r = await entrada().puerta(request, request.headers.get("x-real-ip") || "?");
if (r) return r;
```
El «matcher» tiene que cubrir todas las rutas (`/(.*)`), también `/entrar` y las de datos.

## Next.js
`montar.mjs` lo hace solo: desde la versión 16 escribe `proxy.js` (antes, `middleware.js`) y quita la línea `runtime`. Con carpeta `src/` se monta a mano: copia `entrada/` a la raíz, pon el archivo dentro de `src/` e importa `../entrada/index.mjs`. Las páginas de entrada no necesitan nada de Next.

## La app ya usa el inicio de sesión de Supabase
Si el navegador pide los datos a Supabase con la sesión de Supabase (reglas con `auth.uid()`), esta puerta cierra las páginas pero no crea esa sesión: las reglas seguirían sin saber quién es. Hay dos caminos y decide la persona: (a) los datos pasan a pedirse a funciones del servidor que usan la clave secreta y comprueban `entrada().usuario(request)`; (b) no montar esta skill y usar las formas de entrar del propio Supabase. No mezcles las dos a medias.

## Otra cosa delante (nginx, un proxy)
`servidor.mjs` cuenta los fallos por la dirección que le conecta. Detrás de un proxy todos parecen la misma: pásale la buena solo si la pone tu proxy.

## Cambiar de dirección
Cambia `url`, publica, actualiza las direcciones en Google y dad de alta las huellas otra vez.
