# Calendario en tu aplicación

Tu Google Calendar dentro de tu propia aplicación: la semana de un vistazo y, si quieres, crear, mover, renombrar y borrar citas sin salir de ella. Si no tienes aplicación, trae una pantalla propia.

## Para instalarlo, pega esto en Claude

> Instala la skill calendario-en-tu-app: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/calendario-en-tu-app.zip en una carpeta temporal, descomprímelo y ejecuta dentro `node calendario-en-tu-app/instalar.mjs`.

Después abre un chat nuevo en la carpeta de tu aplicación (o en una vacía si no tienes) y di: «Pon mi calendario». Las próximas veces basta con «Abre mi calendario».

## Qué necesitas

Un Mac o un Windows, Claude con la pestaña Code (plan de pago; si falta Node 18 o más, lo instala él) y una cuenta de Google. No instala nada más. Para apuntar citas, además, una llave tuya de Google Cloud (gratis; Claude te lleva).

## Cómo se comprueba que funciona

Solo mirar: ves las citas de esta semana, las mismas que en Google Calendar. Apuntar: creas «Prueba», la ves en Google Calendar, la borras y desaparece de los dos.

## Tus claves

La dirección secreta y la llave son como contraseñas. Se guardan en `.config/calendario-en-tu-app`, dentro de tu carpeta de usuario y fuera de tu aplicación. El calendario solo se enseña en tu ordenador: en una web publicada no sale.

Si ya la tenías, la anterior se guarda en `skills-anteriores`.

Lo probado es con datos inventados y un Google de mentira. «Conectar» con una cuenta de Google de verdad y un Windows de verdad todavía no se han probado.
