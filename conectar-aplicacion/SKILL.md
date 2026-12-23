---
name: conectar-aplicacion
description: Conecta a Claude cualquier aplicación (correo, calendario, WhatsApp, una web, una API) por la vía que toque, comprueba que lee de verdad y apunta dónde queda la llave. Úsala siempre que digan «conéctame X», «quiero que entres en X», «enlaza mi WhatsApp», «¿puedes ver mi Gmail?», «ha dejado de funcionar el conector», «monta mi pestaña Conectores», «dónde está la llave de X» o «/conectar-aplicacion».
---

# Conectar una aplicación

El encargo está en `referencias/encargo.md`: síguelo letra por letra. Pide antes: aplicación, para qué y cuenta (personal o negocio). Ve paso a paso y no sigas sin el «ok» de la persona. Los guiones se lanzan desde la carpeta de trabajo de la persona, con su ruta completa dentro de esta skill.

1. **Averigua por dónde se entra** (A). Conector oficial, clave de API, inicio de sesión o extensión de Chrome, en ese orden, y di cómo lo has comprobado.
2. **Dale a Claude permiso** (B y C). La primera vía que exista. Antes de usar Chrome confirma que es el suyo. WhatsApp: avisa de que la skill no es oficial y pueden bloquear el número, y espera su «sí».
   Para una clave: `node scripts/archivo-claves.mjs NOMBRE_API_KEY` crea el archivo fuera de cualquier repositorio con la línea vacía; ábreselo y que la pegue ahí. No imprimas el archivo después: para saber qué hay, mira solo los nombres de las líneas; para usar la clave, `node --env-file=<ruta del archivo> …` sin escribir nunca el valor. Si la clave sale en el chat, que la cambie.
3. **Comprueba que lee de verdad** (D). En este chat (abre uno nuevo solo si el conector no aparece, y repite allí los datos): con qué cuenta has entrado y un dato real, sin enviar, borrar ni cambiar nada.
4. **Apunta dónde queda la llave** (E). `node scripts/apunta-conexion.mjs "App" "cuenta" "ordenador"`. Los tres sitios: `cuenta de Claude`, `ordenador`, `nube`. «nube» solo si has visto el nombre de la clave en las variables de una web ya publicada.
5. **Junta tus conexiones** y 6. **Lee tu pestaña Conectores.** El segundo bloque del encargo monta la pestaña en la plataforma. Instalar la plataforma baja y ejecuta un guion de internet: dilo y espera su «sí».

Acaba con cuatro líneas: vía, cuenta, qué has leído y dónde vive. Lo que no hayas podido comprobar, dilo.

La guía se escribió para Mac. Los guiones valen en Windows; la orden `curl … | bash` de la plataforma no.
