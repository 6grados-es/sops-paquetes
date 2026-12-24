---
name: ia-preparar
description: Prepara el material de «mi asistente» (la carpeta MiIA) para que conteste citando la página. Úsala siempre que la persona diga «prepara mi asistente», «prepara mi IA», «he metido guías nuevas», «añade este documento al asistente», «cambia el nombre del asistente», «publícalo para mis clientes» o quiera montar un chat que conteste con sus documentos, aunque no diga la palabra skill.
---

# Preparar el asistente

La persona no programa: las órdenes las lanzas tú, desde la carpeta `MiIA` de su usuario (`cd ~/MiIA` en Mac, `cd $HOME\MiIA` en PowerShell, una orden por línea).

## 1. El material
En `material/` van sus guías en PDF y las transcripciones de sus clases (`.txt` con el minuto delante de cada línea: `[4:10] …`). El nombre del archivo es lo que se lee en cada cita: propón nombres claros. Word y diapositivas: que los guarde como PDF. Si aún está el ejemplo del vivero, pregunta si lo quitas antes de meter lo suyo (también `preguntas.md`, que es del ejemplo): mezclado, contestaría con datos inventados.

## 2. Qué no puede leer un cliente
Pregúntale nombres de clientes, proveedores o empleados y direcciones que no deban salir, y apúntalos en `privados.txt`, uno por línea. El programa solo reconoce por su cuenta los correos, teléfonos, DNI, IBAN y claves: un nombre que no esté en la lista no lo ve.

## 3. Ajustes
En `ajustes.json`: `nombre` del asistente, `de` (de quién son los documentos) y tres `ejemplos` de preguntas reales.

## 4. Preparar
`node ia.mjs preparar`
Si para con avisos, enséñaselos y pregunta por cada uno: se quita (se edita el original) o puede salir. No cambies sus archivos ni uses `--vistos` sin su sí, porque lo que se dé por bueno lo podrá leer un cliente. Los dibujos los mira Claude y gasta de su plan; con muchos documentos, avísale antes.
Cuando pida mirar dibujos con datos (una captura con un nombre), recuerda que el programa solo revisa texto: pregúntale.

## 5. Probar
`node ia.mjs` abre la pantalla (déjalo en segundo plano y dale la dirección). Que haga una pregunta que sepa responder, pulse la cita y compare, y otra que no esté: debe decir «No lo sé». Sin pantalla: `node ia.mjs preguntar "…"`.
Después toca examinarlo (skill `ia-examinar`) antes de enseñárselo a nadie.

## Publicar para clientes
Solo si lo pide, y con `PUBLICAR.md` delante. Cuesta dinero y sus documentos los podrán leer sus clientes: dilo antes y espera su sí. La clave la pega la persona en Vercel o en su terminal; no se la pidas ni la escribas en el chat, porque el chat se guarda.
