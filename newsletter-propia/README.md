# Mi carta semanal

Una carta cada semana desde tu propio Gmail, solo a quien te dio permiso, con un panel en tu ordenador, la baja por enlace y Claude escribiéndola con tu voz.

## Para instalarlo, pega esto en Claude

> Instala el paquete newsletter-propia: baja tú https://github.com/6grados-es/sops-paquetes/raw/main/zip/newsletter-propia.zip a una carpeta temporal (en Mac con `curl -fL -o`; en Windows con `curl.exe -fL -o`), descomprímelo y ejecuta `node newsletter-propia/instalar.mjs`. Si falta Node, dime cómo ponerlo. Después abre el panel.

Después abre un chat nuevo y di: «Abre mi panel de la carta».

## Qué necesitas

Un Mac o un Windows, Claude con la pestaña Code (plan de pago) y [Node](https://nodejs.org) 18 o más. Para practicar, nada más. Para enviar de verdad, una cuenta de Google (gratis: 100 destinatarios al día).

## Cómo se comprueba que funciona

El panel arranca en práctica con 24 personas inventadas: abre la carta de ejemplo y pulsa «Mandármela a mí». Aparece en `mi-carta/datos/buzon-de-pruebas` y no sale ningún correo.

La conexión con Google, el envío, el enlace de baja y la bienvenida todavía no se han probado con una cuenta de verdad. Haz las pruebas con tu propia dirección antes de escribir a nadie.

Si ya tenías la skill, la anterior se guarda en `skills-anteriores`; tus datos no se tocan.

---
No es asesoría legal.
