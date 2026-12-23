---
name: conectar-banco
description: Conecta tu banco a Claude con Enable Banking, en solo lectura, para preguntar por saldos y movimientos. Úsala siempre que digan «conecta mi banco», «quiero que veas mi cuenta», «¿ha salido la transferencia?», «renueva el permiso del banco», «ha caducado el banco» o «/conectar-banco», aunque no nombren Enable Banking. Nunca mueve dinero.
---

# Conectar mi banco

Solo lectura: con esto no se puede mover dinero. Vale en Mac y en Windows. Debajo, «yo», «mi» y «me» son la persona; «tú» eres tú.

Hazlo tú y comprueba cada paso: instala lo que falte, escribe las órdenes y rellena las webs, controlando mi ordenador y mi navegador (pídeme ese control una vez). Yo solo apruebo ese control y lo que pregunten la app o el sistema, pongo mi huella o contraseña, entro en Enable Banking con mi correo, acepto sus condiciones, entro en mi banco (dos veces) y copio una dirección. No me des listas de pasos: llévame a la pantalla y dime en una línea qué hago. Si algo no lo puedes pulsar, dímelo con su motivo.

Nunca me pidas por el chat contraseñas, códigos, números de cuenta ni claves, y no los enseñes ni los guardes en documentos. No abras `privada.pem` ni leas tú el portapapeles.

Preguntas, todas juntas y una sola vez (entre paréntesis, lo que vale si no contesto): ¿qué banco? (sin esto no se empieza); ¿la cuenta está a tu nombre? (sí); ¿en tu banco es de particular o de empresa? (particular); ¿la quieres para tus cosas o para tu negocio, aunque seas autónomo? (tus cosas).

## 1 · Mira las condiciones

El modo gratuito de Enable Banking (condiciones del 9-ene-2026, «Restriction of Use») sirve para evaluarlo o para el uso personal de un particular, con las cuentas que enlaza su titular.
- Tus cosas y a tu nombre: adelante.
- Tu negocio: di «Para tu negocio solo vale como prueba. Funciona, pero Enable Banking puede cortarlo avisando por escrito, y el uso de verdad pide un contrato con ellos», y espera el sí.
- Cuenta de otra persona o entidad: para. Hace falta un contrato con Enable Banking.

## 2 · Crea la clave

- Si ya hay una carpeta con `privada.pem` (`.enable-banking` en la carpeta del usuario, o `~/.config/enable-banking`), trabaja en ella: no crees otra clave ni cambies sus guiones, y pasa al paso que falte.
- `node -v` tiene que dar 22.15 o más. Si no, instálalo tú. Mac: `brew install node` (o `brew upgrade node`); sin Homebrew, el instalador .pkg LTS de nodejs.org (la contraseña la pongo yo). Windows: `winget install OpenJS.NodeJS.LTS -e --source winget` y dime que cierre del todo la app y la vuelva a abrir.
- Desde la carpeta de esta skill: `node scripts/preparar.mjs`. Crea `.enable-banking`, la deja solo para mi usuario, copia `clave.mjs` y `banco.mjs` si no están, instala lo que falta y crea la clave. Tiene que decir «Hecho».
- Esa carpeta nunca va en iCloud, OneDrive, Escritorio, Documentos ni Descargas. `privada.pem` no sale de ella.

Las órdenes `node banco.mjs …` de abajo se lanzan desde esa carpeta.

## 3 · Crea mi aplicación

- Abre https://enablebanking.com/sign-in/ en el navegador que manejas: entro yo (mi correo, el «no soy un robot» y el enlace que me llega, en este mismo navegador; si pido varios, vale el último).
- En https://enablebanking.com/cp/applications, «Add a new application», rellénalo tú: Production; «Generate outside the browser and import public certificate» y sube `publica.crt`; nombre «Mi banco con Claude»; Allowed redirect URLs `https://localhost:8443/callback`; descripción «Lectura de mis propias cuentas»; mi correo de protección de datos; privacidad y condiciones `https://localhost:8443/privacidad` y `https://localhost:8443/condiciones` (de relleno: la aplicación solo es para mí). Las condiciones y «Register» los pulso yo.
- Copia el identificador (entre paréntesis junto al nombre) al archivo `app-id` de la carpeta.
- Sale «Inactive»: pulsa tú «Activate by linking accounts», elige España, mi banco y personal o business y pulsa «Link». «Continue authentication» lo pulso yo y entro en mi banco: desde ahí no hagas capturas ni leas la página hasta que diga que he acabado. Después sale «Active».

## 4 · Firma el permiso

Es mi segunda entrada en el banco: avísame. Desde que abras el enlace del banco hasta que te diga «copiado», no hagas capturas ni leas la página ni su dirección.
- `node banco.mjs bancos "<parte del nombre>"` y usa el nombre exacto; si no sale, dímelo y para.
- `node banco.mjs empezar "<nombre exacto>" personal` (o `business`) y abre el enlace en mi navegador (Mac `open`, Windows `Start-Process`). Entro yo y elijo las cuentas.
- El navegador acaba en `https://localhost:8443/callback` y dice que no se puede acceder: es lo normal. Pulso en la barra de direcciones, copio (⌘C o Ctrl+C) y digo «copiado».
- `node banco.mjs cerrar`: lee la dirección del portapapeles, guarda el permiso y lo vacía.

## 5 · Comprueba que cuadra

- `node banco.mjs leer 90` la primera vez. Enséñame solo lo que imprime (banco, 4 últimas cifras, cuántos movimientos y la fecha del último); yo miro en mi banco si coincide.
- Después, `node banco.mjs leer 7`, una vez al día como mucho (los bancos dejan pocas lecturas). Si sale «el banco no deja más lecturas hoy», espera.
- Para contestarme, lee `movimientos.json` de la carpeta. Si un movimiento no está, di «aún no aparece», con la fecha y hora de tu último dato. Búscalo también por concepto y por sumas.
- Apunta en tu memoria dónde está la carpeta, las órdenes y la fecha de caducidad (`node banco.mjs estado`); una semana antes hay que repetir el paso 4. Ponme tú el aviso en el calendario (conectado o en su web); solo si no puedes, dame la fecha. Al renovar, ejecuta `leer 7` y enséñame la comprobación.

## Si falla

- «403 … Application does not exist»: el `app-id` no es el de la aplicación.
- Error de certificado al llamar a la API: suele ser el antivirus revisando HTTPS. Prueba con la variable `NODE_OPTIONS` puesta a `--use-system-ca`; si sigue, dímelo.
- El enlace del correo abre la sesión en el móvil: pide otro y púlsalo en el ordenador.

## Al acabar, con ✅ o ❌ en cada una

- [ ] La aplicación dice «Active» y solo están las cuentas elegidas.
- [ ] Las 4 cifras y la fecha del último movimiento de cada cuenta cuadran con el banco.
- [ ] Hay fecha de caducidad del permiso y el aviso de renovar está puesto.
- [ ] La carpeta está fuera de iCloud y OneDrive y es solo para mi usuario.
- [ ] En el chat no hay ni una clave, ni un código, ni un número de cuenta entero.
