---
name: despertar-lista-dormida
description: Las palabras justas para que vuelva a comprarte un cliente antiguo - separa la lista por tipo de teléfono y escribe el audio, los dos WhatsApp, el correo y el guion de llamada. Úsala siempre que digan «despertar a mis clientes antiguos», «mi lista dormida», «hace mucho que no escribo a mis clientes», «campaña para antiguos clientes», «textos para recuperar clientes» o «/despertar-lista-dormida». Nunca envía nada.
---

# Despertar mi lista dormida

El encargo entero está en `referencias/encargo.md`: síguelo, con sus apartados y en ese orden. Su apartado B (instalar el paquete) ya está hecho si estás leyendo esto: sáltalo. Los guiones se lanzan desde la carpeta de trabajo de la persona, con su ruta completa dentro de esta skill (abajo va corta). Sin Node y sin poder instalarlo, rellena las plantillas tú. No envíes nada a nadie: ni WhatsApp, ni correo, ni llamada. Enseña siempre el borrador.

**A · Pregúntame.** Las nueve preguntas, todas juntas, numeradas, cada una con su respuesta por defecto. No pidas nombres, teléfonos ni datos de clientes.

Si la oferta no lleva euros, pregunta qué se pone detrás de «tu vale de» y úsalo como `importe` (no lo dejes vacío).

**C · Escribe los cinco textos y las tres respuestas.** Guarda las respuestas de la persona en `respuestas.json` y lanza el guion, que usa las plantillas del encargo tal cual:

```json
{"nombre":"","negocio":"","vendes":"","campana":"","oferta":"","importe":"","plazo":"","despedida":"","crm":false}
```

`node scripts/textos.mjs respuestas.json textos`. Sin plazo de envío deja `plazo` vacío. Con `crm` en `true` saca también el correo en HTML.

**D · Comprueba antes de enseñarlos.** El guion cuenta textos, respuestas, huecos, llaves, líneas de baja y nombres. Repasa además las casillas de «COMPROBACIONES FINALES» leyendo los textos. Enséñalos en el chat, di qué casillas has comprobado y cuáles dependen de la persona al enviar, y espera su «ok».

**E · Separa y guarda**, con su «ok»: `node scripts/separar.mjs "MI-LISTA.csv" "CARPETA"`, y guarda los textos en su CRM o deja el correo como borrador, como dice el encargo. No abras la lista ni los archivos que salen; enseña solo las cifras. Si es un Excel, pásalo tú a CSV sin mostrar sus datos.

**F · Dame el informe** del encargo, con cada línea rellena.

## Lo que hace la persona

Aprueba, pone su contraseña o su huella, contesta, decide, manda los audios y llama. Lo demás lo haces tú.

Sin compra ni contacto en el último año, consulta a la gestoría antes de llamar. No es asesoramiento legal.
