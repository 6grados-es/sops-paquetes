# Mi carta semanal

Una carta cada semana desde tu propio Gmail, solo a quien te dio permiso. Trae un panel (Inicio, Cartas, Personas, Flujos), la baja por enlace y una skill con la que Claude escribe la carta con tu voz.

## Qué necesitas
Un Mac o un Windows, Claude Code (la app, en la pestaña Code, o la terminal) y [Node](https://nodejs.org) 18 o más nuevo. Para practicar, nada más: ni cuentas ni claves. Para enviar de verdad, una cuenta de Google.

## Instalar
Pega esto en Claude, con la carpeta descomprimida:

> Instala esta carpeta: lee su LEEME.md y lanza `node instalar.mjs`. Si me falta Node, dime cómo ponerlo. Después abre el panel.

O a mano. En Mac:

    sh instalar.command

En Windows (PowerShell):

    powershell -ExecutionPolicy Bypass -File instalar.ps1

Queda en la carpeta `mi-carta` de tu usuario. Abre un chat nuevo y di: **«Abre mi panel de la carta»**.

## Primero, práctica
El panel arranca con 24 personas inventadas. **No sale ningún correo**: lo que «envías» aparece en `mi-carta/datos/buzon-de-pruebas`. El formulario de alta y la baja funcionan en tu ordenador.

Antes de pisar una carta, la bienvenida o tus datos, la versión anterior se guarda en `mi-carta/datos/anteriores`.

Para probar la importación: `mi-carta/app/ejemplo/contactos.csv`.

## Enviar de verdad
Di **«Conecta mi cuenta de Google»**. Pegas tres archivos en un proyecto tuyo de Google Apps Script, aceptas los permisos tú y lo publicas. La lista pasa a una hoja tuya. Google pide tres permisos: enviar correo en tu nombre, tus hojas de cálculo y ejecutarse solo cada cierto tiempo. No pide leer tu correo.

## Reglas que ya vienen puestas
- Nadie está «Suscrito» sin prueba de que dijo que sí.
- Cada correo lleva quién escribe y cómo darse de baja.
- A la lista solo sale cuando dices que sí a un número de personas. De 10 en 10, con un tope de 100 al día, sin repetir.
- Sin seguimiento de aperturas ni de clics.

## Quitarlo
Cierra el panel y borra dos carpetas de tu usuario: `.claude/skills/carta-semanal` y `mi-carta`. En `mi-carta/datos` está tu práctica: cópiala antes si la quieres. Si conectaste Google, el proyecto «Mi carta» y su hoja siguen en tu cuenta hasta que los borres allí.

## Lo que no hace
No hay varias secuencias ni lienzo de flujos, ni «baja de un clic» dentro de Gmail. Las respuestas «baja» las das tú de baja en el panel. No es asesoramiento legal: tu texto de privacidad y a quién puedes escribir son cosa tuya.
