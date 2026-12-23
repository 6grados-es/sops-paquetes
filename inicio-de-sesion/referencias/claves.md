# Las claves: quién hace qué

Las variables se pegan en el panel donde está publicada la web (en Vercel: Settings → Environment Variables; marca Production y «Sensitive»). Después hay que volver a publicar. Todo lo que es secreto lo teclea la persona.

## Siempre: ENTRADA_SECRETO
La persona ejecuta en SU terminal, dentro de la carpeta de la web: `node entrada/secretos.mjs`. Sale un archivo `entrada.secretos.env` con `ENTRADA_SECRETO` (firma las sesiones) y `ENTRADA_CODIGO_DUENO`. Copia las líneas a su panel y borra el archivo. Cambiar `ENTRADA_SECRETO` echa a todos.

## Formas 1, 2 y 4: la tabla
1. La persona crea (o abre) su proyecto de Supabase.
2. Se pega `entrada/base.sql` en SQL Editor y se ejecuta (Claude puede hacerlo si ella lo pide).
3. Ella copia a su panel `SUPABASE_URL` (la dirección del proyecto) y `CLAVE_SECRETA` (la clave «secret» o «service_role»; no la pública).

## Forma 1
`node entrada/secretos.mjs equipo`: pide la contraseña (12 o más, no se ve) y guarda `CLAVE_EQUIPO_HASH`, que no es la contraseña sino su huella matemática. Para cambiarla, lo mismo y publicar; las sesiones con la vieja se cierran.

## Forma 3: tu acceso de Google
En console.cloud.google.com, con la cuenta de la persona. Ella inicia sesión, acepta las condiciones y copia la clave; el resto se le puede guiar o hacer en su navegador con su permiso. Los nombres de los botones cambian: si no coinciden, mira la ayuda de Google.
1. Crea un proyecto.
2. Google Auth Platform: nombre de la app, su correo, público «External».
3. «Publish app» para que quede «In production». (Los correos que entran los decide tu lista, no Google.)
4. Clients → Create client → Web application.
   - Authorized JavaScript origins: la dirección de la app, sin barra al final.
   - Authorized redirect URIs: esa dirección + `/entrar/google/vuelta`.
5. Copia `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` a su panel. La clave secreta solo se ve al crearla.

Para probar en el ordenador, añade también `http://localhost:3000` y `http://localhost:3000/entrar/google/vuelta` y pon esa dirección en `url`.

## Probar en el ordenador
Con las variables puestas en la terminal: `node servidor.mjs public` (la carpeta que se enseña). Cambia `url` en `entrada/entrada.config.mjs` a `http://localhost:3000` mientras pruebas (si no, los envíos se rechazan y la huella no va) y vuelve a poner la de verdad antes de publicar. Sin Supabase apunta en `entrada/.datos-locales.json`: vale para probar o para un servidor tuyo de un solo programa; en Vercel hace falta Supabase.
