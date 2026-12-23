---
name: inicio-de-sesion
description: Pone una pantalla de entrada en una web o app, con las formas que elija quien manda - una contraseña para el equipo, correo y contraseña, Google o huella (passkey) - y la cierra también en el servidor. Úsala SIEMPRE que digan «ponle contraseña a mi web», «que no entre cualquiera», «quiero un inicio de sesión», «pon un login», «entrar con Google», «entrar con huella», «protege mi app», «cierra el panel», «quita / añade una forma de entrar», aunque no digan «sesión». NO crea la app, ni gestiona los pagos, ni sirve para webs donde cualquiera puede registrarse solo (tiendas con cuentas de cliente).
---

# Inicio de sesión

Pones una puerta delante de la web de la persona. La puerta vive en el servidor: sin entrar no sale ninguna página, y una forma apagada se rechaza aunque alguien la llame a mano. El código ya está hecho y probado en `plantilla/`: **cópialo, no lo reescribas**. Una puerta escrita de memoria es donde salen los agujeros.

Habla en español, con frases de 11 años. Explica cada palabra rara la primera vez.

## 1. Pregunta antes de montar

No toques nada hasta saber esto. Si todavía no ha elegido las formas, lee [referencias/formas.md](referencias/formas.md) y **explica las cuatro con su tabla** (qué necesita cada una y a quién le conviene) antes de preguntar.

1. ¿Qué formas quieres? Una, varias o las cuatro.
2. ¿La app guarda datos de clientes (nombres, teléfonos, correos, pedidos)? Si sí, **no montes la contraseña del equipo**: se pasa de mano en mano y no sabes quién entró. Propón la 2 o la 3.
3. ¿Con qué dirección abres tu app? ¿Es la definitiva? Las huellas y los enlaces dependen de ella.
4. Con las formas 2, 3 o 4: tu correo (eres quien manda) y los correos de quien más entra.
5. ¿Dónde está publicada: en Vercel o en un ordenador o servidor tuyo?

Si ya te ha dicho alguna, no la vuelvas a preguntar. Si no contesta a la 1, no elijas tú.

## 2. Mira la web

Necesita un servidor delante: Vercel (web suelta o Next.js) o un ordenador con Node 20 o más. En un alojamiento que solo sirve archivos no se puede cerrar de verdad: dilo y para. Mira también cómo lee sus datos (paso 6): si el navegador los pide directo a Supabase con su propio inicio de sesión, lee antes [referencias/montar.md](referencias/montar.md), porque esta puerta no sustituye eso.

## 3. Monta solo lo elegido

```
node <skill>/scripts/montar.mjs <raíz del proyecto> --formas usuario,google --url https://su-app.example --nombre "Su app" --dueno el@correo --personas otro@correo,otra@correo
```

La raíz es la carpeta del proyecto, **no** la que se enseña (`public/`, `dist/`…). Deja `middleware.js`, `servidor.mjs` y `entrada/`. **Todo lo que se elige está en un solo archivo, `entrada/entrada.config.mjs`**: para añadir o quitar una forma o una persona se cambia ahí y se publica. Si la web ya tiene `middleware.js`, el guion se para: mira `referencias/montar.md`.

Prueba la plantilla con `node <skill>/pruebas/probar.mjs` (y, si hay Chrome, `node <skill>/pruebas/navegador.mjs`). Abren puertos en este ordenador: si no te dejan, pide permiso o di que no las has pasado. Usan claves inventadas suyas; las de la persona no hacen falta.

## 4. Las claves las pone la persona

Nunca pidas una clave por el chat, ni la leas, ni la escribas en el código. Si te pega una, dile que la cambie. No abras `entrada.secretos.env` ni leas la terminal donde la teclea.

Haz solo los apartados de las formas elegidas, siguiendo [referencias/claves.md](referencias/claves.md):

| Si eligió | Hace falta |
|---|---|
| cualquiera | `ENTRADA_SECRETO` |
| 1, 2 o 4 | la tabla (`entrada/base.sql` en Supabase), `SUPABASE_URL`, `CLAVE_SECRETA` |
| 1 | `CLAVE_EQUIPO_HASH` (la fabrica la persona con `node entrada/secretos.mjs equipo`) |
| 2 o 4 | `ENTRADA_CODIGO_DUENO` |
| 3 | un acceso de Google suyo: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |

Si a una forma le falta algo, sale apagada. Si le falta a todas, no entra nadie: es a propósito.

## 5. El primero que entra

- Con la 3: el dueño entra con Google. Para añadir huella, desde `/entrar/cuenta`.
- Con la 2 o la 4: el dueño va a `/entrar/alta`, pega su `ENTRADA_CODIGO_DUENO` (vale una vez) y elige contraseña o huella. Luego, en `/entrar/cuenta`, crea un enlace de invitación para cada persona (vale una vez y 48 horas) y se lo manda él.
- ¿Ha perdido la contraseña o el móvil? El dueño pulsa «Quitar» y le invita otra vez. ¿Lo ha perdido el dueño y no puede entrar? Cambia `ENTRADA_CODIGO_DUENO` en su panel, vuelve a publicar y usa el nuevo.

## 6. Cierra los datos

La pantalla sola no protege los datos si se pueden pedir por otro lado. Con Supabase: seguridad por filas (RLS) encendida en **todas** las tablas y sin reglas para la clave pública; los datos se piden a funciones del servidor, que usan la clave secreta. En cada función comprueba quién llama:

```js
import { entrada } from "../entrada/index.mjs";
const quien = await entrada().usuario(request);   // null si no ha entrado
```

## 7. Publica y comprueba

Publicar es cosa de la persona o con su permiso explícito. Antes, mira que `entrada.secretos.env` no se sube. Después, en la web publicada y **sin haber entrado**: la portada y cada ruta mandan a `/entrar`; las rutas de datos dan 401; `/entrada/entrada.config.mjs` da 404; con la clave pública los datos vuelven vacíos. Luego entra con cada forma elegida. Enseña la lista con lo que contestó cada cosa y di lo que no hayas podido probar. Lo que no funcione, apágalo en el archivo y vuelve a publicar.
