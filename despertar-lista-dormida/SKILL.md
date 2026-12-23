---
name: despertar-lista-dormida
description: Las palabras justas para que vuelva a comprarte un cliente antiguo - separa la lista por tipo de teléfono y escribe el audio, los dos WhatsApp, el correo y el guion de llamada. Úsala siempre que digan «despertar a mis clientes antiguos», «mi lista dormida», «hace mucho que no escribo a mis clientes», «campaña para antiguos clientes», «textos para recuperar clientes» o «/despertar-lista-dormida». Nunca envía nada.
---

# Despertar mi lista dormida

El encargo entero está en `referencias/encargo.md`: síguelo, con sus apartados y en ese orden. El guion se lanza desde la carpeta de trabajo de la persona, con su ruta completa dentro de esta skill (abajo va corta). El encargo dice que no hacen falta archivos ni programas: los guiones solo ahorran trabajo; sin Node, rellena las plantillas tú. No envíes nada a nadie: ni WhatsApp, ni correo, ni llamada. Enseña siempre el borrador.

**A · Pregúntame.** Las ocho preguntas, de una en una, esperando cada respuesta. No pidas nombres, teléfonos ni datos de clientes.

Si la oferta no lleva euros, pregunta qué se pone detrás de «tu vale de» y úsalo como `importe` (no lo dejes vacío).

**B · Escribe los cinco textos.** Guarda las respuestas en `respuestas.json` y lanza el guion, que usa las plantillas del encargo tal cual:

```json
{"nombre":"","negocio":"","vendes":"","campana":"","oferta":"","importe":"","plazo":"","despedida":"","crm":false}
```

`node scripts/textos.mjs respuestas.json textos`. Sin plazo de envío deja `plazo` vacío. Con `crm` en `true` saca también el correo en HTML.

**C · Comprueba antes de enseñármelos.** El guion cuenta huecos, llaves, líneas de baja y nombres. Repasa además las cinco casillas de «COMPROBACIONES FINALES» leyendo los textos. Enséñalos los cinco en el chat, di qué casillas has comprobado y cuáles dependen de la persona al enviar, y espera su «ok».

**D · Dame el informe.** Con su «ok», el informe del encargo con las cifras que ha dado el guion.

## Los cinco pasos de la persona

Cuando quiera seguir: 1 «Separa tu lista por tipo de teléfono», 2 «Mira a quién puedes llamar», 3 «Escribe tu audio», 4 «Manda el audio y contesta», 5 «Llama a los fijos». Los pasos 1, 2, 4 y 5 son suyos.

Para el paso 1 hay un guion que no saca ningún dato de su ordenador: `node scripts/separar.mjs lista.csv`. No abras tú el archivo ni los que genera; enseña solo las tres cifras que imprime. Si tiene un Excel, que lo guarde como CSV.

Para el paso 2: sin compra ni contacto en el último año, consulta a la gestoría antes de llamar. No es asesoramiento legal.
