# Conectar la cuenta de Google

Acompaña paso a paso. **Aceptar permisos, publicar y copiar la clave lo hace la persona**: son llaves de su correo. La clave no se pega en el chat.

1. `node "$HOME/mi-carta/app/carta.mjs" google` deja tres archivos en `~/mi-carta/para-google`. Para pasarlos sin romper las tildes, cópialos al portapapeles uno a uno: en Mac `LANG=es_ES.UTF-8 pbcopy < archivo`; en Windows `Get-Content -Raw -Encoding UTF8 archivo | Set-Clipboard`. Si manejas su navegador puedes crear el proyecto y pegarlos tú.
2. En https://script.google.com, con su cuenta: proyecto nuevo, nombre «Mi carta».
3. En «Configuración del proyecto», marcar «Mostrar el archivo de manifiesto appsscript.json».
4. En el editor: `appsscript.json` y `Codigo.gs` con el contenido de los suyos; archivo de secuencia de comandos nuevo «Nucleo» con el de `Nucleo.gs`. Ajusta `timeZone` si no está en España peninsular. Guardar.
5. Elegir la función `preparar` y ejecutar. Google pide permiso (enviar correo en su nombre, sus hojas de cálculo y ejecutarse cada cierto tiempo; no pide leer su correo) y puede avisar de que la app no está verificada: es su propio proyecto. Acepta ella.
6. En «Registro de ejecución» sale la clave.
7. «Implementar» → «Nueva implementación»: ya viene puesta como «Aplicación web», «Ejecutar como: Yo», «Quién tiene acceso: Cualquier usuario» (sin iniciar sesión). Ella lo comprueba, pulsa «Implementar» y copia la dirección que acaba en `/exec`.
8. En el panel, Inicio → «Tu parte en internet»: pega ella la dirección y la clave.
9. Comprobar: la dirección abre en una ventana privada, sin iniciar sesión. Si no, revisar el acceso del paso 7.
10. En «Tus datos»: nombre, servicios, correo de prueba y su texto de privacidad (quién es, para qué usa el correo, cuánto lo guarda, cómo pedir el borrado). Después, un alta de prueba con su correo, una prueba de envío y darse de baja con el enlace. Si el panel no la marca «De baja», no se envía a nadie. Para reutilizar esa dirección (por ejemplo, al probar la bienvenida): Personas → «Pidió volver», y apuntarse otra vez.

La lista de práctica no pasa a Google: la suya se importa después.

**Cambios en el programa:** tras actualizar, repetir el paso 1 y 4, y en «Implementar» → «Gestionar implementaciones» editar la que hay con «Nueva versión». Así la dirección no cambia y los enlaces de baja ya enviados siguen valiendo. No borrar esa implementación.

**La hoja** no se edita a mano: la primera columna es el dato que lee el programa.

## Firmar el dominio

Solo si envía desde un dominio propio (con una dirección gratuita de Gmail no aplica). Mira qué hay: `dig TXT dominio` y `dig TXT _dmarc.dominio` (Windows: `nslookup -type=TXT dominio`). Pon SPF, DKIM (se genera en la administración de Google Workspace) y DMARC con `p=none`. Enseña cada línea antes de que ella la guarde y conserva los registros que ya hubiera: un SPF mal puesto corta su correo. Comprobar con un correo a otra dirección suya y mirar la cabecera; si aún no pasa, esperar hasta 48 horas.
