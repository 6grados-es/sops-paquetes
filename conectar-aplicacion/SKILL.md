---
name: conectar-aplicacion
description: Conecta a Claude cualquier aplicación (correo, calendario, WhatsApp, una web, una API) por la vía que toque, comprueba que lee de verdad y apunta dónde queda la llave. Úsala siempre que digan «conéctame X», «quiero que entres en X», «enlaza mi WhatsApp», «¿puedes ver mi Gmail?», «ha dejado de funcionar el conector», «monta mi pestaña Conectores», «dónde está la llave de X» o «/conectar-aplicacion».
---

# Conectar una aplicación

El encargo está en `referencias/encargo.md`: síguelo. Su punto 0 (instalar esta skill) ya está hecho si estás leyendo esto: sáltalo. Lo haces tú todo, seguido, manejando el ordenador y el navegador de la persona. Los guiones se lanzan desde la carpeta de trabajo de la persona, con su ruta completa dentro de esta skill. Si falta Node, instálalo tú (Mac: con brew o el instalador de nodejs.org; Windows: `winget install OpenJS.NodeJS.LTS -e --source winget`).

A la persona le pides solo lo que no puedas hacer: aprobar, entrar, permitir, poner su contraseña o su huella, escanear un QR, instalar la extensión de Chrome, crear y pegar una clave. Antes de enviar, publicar, borrar, cambiar algo de la aplicación o pagar, para y pide el «sí».

Dos guiones ayudan:

- Para una clave (C): `node scripts/archivo-claves.mjs NOMBRE_API_KEY` crea el archivo fuera de cualquier repositorio con la línea vacía; ábreselo y que la pegue ahí. No imprimas el archivo después: para saber qué hay, mira solo los nombres de las líneas; para usar la clave, `node --env-file=<ruta del archivo> …` sin escribir nunca el valor. Si la clave sale en el chat, que la cambie.
- Para apuntar la conexión (E): `node scripts/apunta-conexion.mjs "App" "cuenta" "ordenador"`. Los tres sitios: `cuenta de Claude`, `ordenador`, `nube`. «nube» solo si has visto el nombre de la clave en las variables de una web ya publicada.

Si piden montar la pestaña «Conectores» de su plataforma, sigue `referencias/plataforma.md`. Instalar la plataforma baja código de internet: dilo y espera su «sí». En Windows no vale su orden `curl … | bash`: baja `https://github.com/6grados-es/plataforma/archive/refs/heads/main.zip` con `curl.exe -fL -o`, descomprímelo con `Expand-Archive` y copia la carpeta `plataforma-main` como «Plataforma» sin pisar una que ya exista.

Acaba con cuatro líneas: vía, cuenta, qué has leído y dónde vive. Lo que no hayas podido comprobar, dilo.
