MIS RESPUESTAS
Aplicación: [NOMBRE DE LA APP]   (ejemplo: Groq. Si lo dejas así, te la pregunto)
Para qué la quiero: leer lo que hay en ella   (cámbialo si quieres otra cosa)
Cuenta: la de mi negocio   (si solo tengo una, esa)
Pregúntame al principio, todo junto, lo que te falte.

Quiero que conectes esa aplicación a Claude. Hazlo todo tú, seguido, controlando mi ordenador y mi navegador: abre, instala, configura y comprueba. Mira si mi ordenador es Mac o Windows. A mí pídeme solo lo que no puedas hacer tú (aprobar, entrar, permitir, poner mi contraseña o mi huella, escanear un QR, instalar la extensión de Chrome, crear y pegar una clave) y dime qué pulso. Antes de enviar, publicar, borrar, cambiar algo de la aplicación o pagar, para y pídeme el «sí».

0. Deja instalada la skill conectar-aplicacion para la próxima vez. Si no tengo Node.js, instálalo tú (Mac: con brew o con el instalador de nodejs.org; Windows: `winget install OpenJS.NodeJS.LTS -e --source winget`). Baja https://github.com/6grados-es/sops-paquetes/raw/main/zip/conectar-aplicacion.zip a una carpeta temporal (Mac: `curl -fL -o`; Windows: `curl.exe -fL -o`), descomprímelo y ejecuta dentro `node conectar-aplicacion/instalar.mjs`. Hoy sigue este texto, no la skill. Si algo de este punto falla, dímelo y sigue.

A. Dime qué admite la aplicación: conector oficial, clave de API, inicio de sesión o solo la extensión de Chrome. Di cómo lo has comprobado.
B. Conéctala por la primera vía de esa lista que exista.
- Conector oficial: abre tú los conectores (el «+» junto a la caja de escribir, o Plugins en la barra lateral) y añádelo. Si ahí no puedes pulsar, dime los clics.
- Extensión de Chrome: antes de usar Chrome, confirma que es el mío. Si no tengo Chrome, instálalo tú (Mac: https://www.google.com/chrome/ o `brew install --cask google-chrome`; Windows: `winget install --id Google.Chrome -e`). La extensión está en https://claude.com/chrome.
- Si es WhatsApp: avísame de que la skill (una receta que aprende Claude) no es oficial y WhatsApp puede bloquear mi número, y espera mi «sí». Luego baja https://github.com/6grados-es/6g-skills/archive/refs/heads/main.zip, ejecuta `node instalar.mjs` dentro de su carpeta whatsapp y sigue en este mismo chat: enlaza mi WhatsApp siguiendo su SKILL.md y abre el código QR para que lo escanee. No me pidas reiniciar la app ni escribirte otra frase.
C. No me pidas contraseñas ni claves en el chat. Si hace falta una clave, abre tú la página donde se crea y crea un archivo fuera de cualquier repositorio (la carpeta que se sube a GitHub) con una línea vacía para ella; ábremelo y yo la pego ahí. Si la clave sale en el chat, dime que la cambie.
D. Pruébala: dime con qué cuenta has entrado y lee un dato real sin enviar, borrar ni cambiar nada. Si el permiso ha caducado, renuévalo conmigo.
E. Dime dónde vive la llave: en mi cuenta de Claude, en mi ordenador o en la nube. En la nube solo si has visto el nombre de la clave en las variables de una web que ya está en internet. Apúntalo en un archivo conexiones.md de mi carpeta: app, cuenta y sitio, sin claves.

Al acabar, dime en cuatro líneas: vía, cuenta, qué has leído y dónde vive. Lo que no hayas podido comprobar, dilo.
Si tengo la carpeta «Plataforma» de 6 Grados, apunta el servicio en su datos.js siguiendo su INSTRUCCIONES.md, sin tocar lo demás.