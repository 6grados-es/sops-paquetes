# WhatsApp con Zernio

Claude lee los chats de tu WhatsApp Business que están sin contestar y te deja cada respuesta preparada en una página de tu ordenador. Cuando dices que sí a una, la envía él. Sin tu sí no sale nada.

## Para instalarlo, pega esto en Claude

> Quiero la skill whatsapp-zernio: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/whatsapp-zernio.zip en una carpeta temporal, descomprímelo y, desde dentro, lanza «node whatsapp-zernio/instalar.mjs».

Después abre un chat nuevo y di: «Conecta mi llave de Zernio».

## Qué necesitas

- Tu número en WhatsApp Business, conectado en zernio.com. Las dos primeras cuentas de Zernio son gratis.
- El conector de Zernio en Claude, para enviar. Sin él, cada respuesta lleva un botón que abre tu WhatsApp con el texto puesto.
- Una llave de Zernio de solo lectura, para leer los chats. La pegas en el archivo que se abre, nunca en el chat.
- Claude con la pestaña Code y Node 18 o más.

## Cómo se comprueba que funciona

Di «conecta mi llave de Zernio» y luego «qué WhatsApp tengo sin contestar». Tiene que salir «conectado» con las cuatro últimas cifras de tu número, y una página `respuestas.html` en la carpeta `whatsapp-borradores`.

## Lo que conviene saber

Claude lee el texto de esos chats. Se guardan en tu ordenador, en `whatsapp-borradores`, hasta que los borres.

Pasadas 24 horas del último mensaje de un cliente, WhatsApp no deja que un programa le escriba texto libre. Esa la envías tú con el botón.

Si ya la tenías, la anterior se guarda en `skills-anteriores`.

---
6 Grados
