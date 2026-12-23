MIS RESPUESTAS
Aplicación: [NOMBRE DE LA APP]   (ejemplo: Groq)
Para qué la quiero: [PARA QUÉ]   (ejemplo: transcribir audios)
Cuenta: [PERSONAL O NEGOCIO]   (ejemplo: Negocio)
Si queda algo entre corchetes, para y pídemelo.

Quiero que entres en esa aplicación. Ve paso a paso y no sigas al siguiente sin mi ok.

A. Dime qué admite la aplicación: conector oficial, clave de API, inicio de sesión o solo la extensión de Chrome. Di cómo lo has comprobado.
B. Conéctala por la primera vía de esa lista que exista. Antes de usar Chrome, confirma que es el mío. Si hace falta que yo haga algo (entrar, permitir, escanear), dime qué pulso.
Si es WhatsApp: mira si tengo Node.js (si no, dime cómo instalarlo desde nodejs.org), avísame de que la skill (una receta que aprende Claude) no es oficial y WhatsApp puede bloquear mi número, y espera mi «sí». Luego instala la skill whatsapp de github.com/6grados-es/6g-skills y pídeme que reinicie la app y que después te escriba «Enlaza mi WhatsApp con la skill whatsapp».
C. Las contraseñas y las claves no me las pidas en el chat. Si hace falta una clave, crea un archivo fuera de cualquier repositorio (la carpeta que se sube a GitHub) con una línea vacía para ella, ábremelo y yo la pego ahí. Si la clave sale en el chat, dime que la cambie.
D. Pruébala: dime con qué cuenta has entrado y lee un dato real sin enviar, borrar ni cambiar nada. Si el permiso ha caducado, dime cómo renovarlo.
E. Dime dónde vive la llave: en mi cuenta de Claude, en mi ordenador o en la nube. En la nube solo si has visto el nombre de la clave en las variables de una web que ya está en internet. Apúntalo en un archivo conexiones.md de esta carpeta: app, cuenta y sitio, sin claves.

Al acabar, dime en cuatro líneas: vía, cuenta, qué has leído y dónde vive. Lo que no hayas podido comprobar, dilo.
Si tengo la carpeta «Plataforma» de 6 Grados, apunta el servicio en su datos.js siguiendo su INSTRUCCIONES.md, sin tocar lo demás.

Monta la pestaña «Conectores» de mi plataforma de 6 Grados.

1. Mira si ya tengo la carpeta «Plataforma» (al lado de mi carpeta «Cerebro», o en Documentos). Si no existe, instálala con:
curl -fsSL https://raw.githubusercontent.com/6grados-es/plataforma/main/instalar.sh | bash
Si existe, no la pises.
2. Lee INSTRUCCIONES.md de esa carpeta y síguelo.
3. Revisa uno a uno TODOS los servicios a los que Claude entra por mí, de cualquier tipo (conectores oficiales, logins, tokens, el navegador y las APIs con clave: de mis ficheros de claves y .env mira solo los NOMBRES de las variables, nunca los valores, y no me preguntes si mirarlos) y pruébalos con una llamada real de solo lectura, que no abra el navegador ni pida iniciar sesión: en los programas de terminal (Vercel, GitHub, Supabase…) mira antes si hay sesión guardada y, si no la hay, no lances ninguna orden suya; el que no puedas probar va igualmente, como pendiente. Una tarjeta por servicio, con sus cuentas dentro (si tengo dos Gmail, una tarjeta de Gmail con dos cuentas), cada una con su tipo, si funciona y dónde vive cada cuenta: ordenador, cuenta de Claude o nube. Ponle a cada servicio su logo.
4. Escríbelo en datos.js (solo «conectores», cambiando solo esa parte y sin borrar los comentarios que tiene el archivo), pon mi nombre en «cliente», desbloquea la pestaña y pon la fecha de hoy. No toques las demás.
5. Nunca escribas contraseñas, claves ni tokens. Si algo falla, márcalo y dime qué hacer.
6. Ábremela con el puente (http://localhost:4700) y dime en dos líneas qué has puesto.
