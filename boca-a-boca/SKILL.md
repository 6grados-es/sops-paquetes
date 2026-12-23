---
name: boca-a-boca
description: Rutina semanal para conseguir clientes con quien ya te conoce - monta la lista desde tus contactos o tu CRM, dice a quién toca hoy, escribe el mensaje de cada persona con lo que sabes de ella y lleva la cuenta. Úsala siempre que digan «boca a boca», «conseguir clientes con mis contactos», «a quién escribo hoy», «pide recomendaciones», «que mis clientes me traigan más», «referidos», «escribe a mi gente», «ha contestado fulano», «cuenta de la semana» o «/boca-a-boca», aunque no nombren la skill. No es para escribir a desconocidos ni para anuncios. Nunca envía nada.
---

# Boca a boca

Se trata de que la persona escriba cada semana a gente que ya la conoce y acabe hablando de trabajo sin venderles a la primera. Los textos y el porqué están en `referencias/guiones.md`: léelo antes de escribir ninguno.

**Nunca envíes nada** (ni WhatsApp, ni correo, ni pulses enviar en ninguna pantalla): un mensaje mandado por una máquina a gente que te conoce rompe justo la confianza que se quiere usar. Tú preparas; la persona lee, cambia y envía.

El guion es `scripts/boca.mjs` (Node). Se lanza desde la carpeta de trabajo de la persona con la ruta completa: `node <carpeta de esta skill>/scripts/boca.mjs <orden>`. Sin órdenes, enseña la ayuda. Todo se guarda en `./boca-a-boca/` de su ordenador. Habla con palabras sencillas: quien la usa puede no saber nada de ordenadores.

Si piden probarla, importa `ejemplos/contactos-inventados.csv` (son personas inventadas) en una carpeta nueva y sigue los pasos con ellas.

## La primera vez
1. Pregunta todo junto, en un solo mensaje, cada cosa con su respuesta por defecto (lo que ya sepas por sus archivos o su web, propónselo): cómo se llama y a qué se dedica; quién le compra y qué consigue; en cuánto tiempo y qué le da pereza hacer; si da algo cuando le presentan a alguien (por defecto, nada); de dónde sale la gente (por defecto, sus contactos de Google o del iPhone y su CRM o sus facturas); a qué hora quiere el aviso (por defecto, a las 10:00).
2. Saca la lista, en este orden de preferencia: el CSV de su CRM o su hoja de clientes (`importar ARCHIVO --tipo cliente`) y después los contactos del móvil. Con su «sí», expórtalos tú en su navegador (la sesión la inicia la persona):
   - Android o Google: en contacts.google.com, «Exportar», formato CSV de Google.
   - iPhone: en icloud.com/contacts, seleccionar los contactos y «Exportar vCard».
   Si no puede exportar, que te dicte veinte nombres y haz tú un CSV con las columnas `nombre,telefono,tipo,nota`.
3. Avísale: para escribir los mensajes vas a leer el nombre y la nota de las personas de cada día.
4. Ordena con ella: `resumen`, y con `buscar` y `marcar` quién es cliente, quién antiguo y a quién no se escribe (`--fuera`: familia cercana, su médico, gente con la que acabó mal).
5. Deja puesto el aviso, de lunes a jueves y el viernes a su hora, con una tarea programada o un evento en su calendario. Si no puedes, dilo.

## Cada día (lunes a jueves)
1. `hoy` (cinco nuevos más los avisos que toquen).
2. Si alguien sale «(sin nota)», pregunta qué sabe de esa persona y guárdalo con `marcar ID --nota "…"`.
3. Escribe un texto para cada uno con los guiones, con su nota, corto y hablado como habla la persona. Guárdalos en `borradores.json` (`{"1": "texto"}`) y lanza `borradores borradores.json`. No admite huecos.
4. Enséñalos en el chat y ábrele `boca-a-boca/hoy.html` (si no puedes, que la abra con dos clics): cada uno tiene «Copiar» y, si hay teléfono, «Abrir en WhatsApp», que abre el chat con el texto puesto y sin enviar.

## Cuando te cuentan qué ha pasado
Apúntalo con `apuntar ID que`: `enviado`, `contesta`, `pregunta` (ya le hizo la pregunta), `presenta`, `compra`, `no`, `baja`. Si pega lo que le han contestado, escribe la respuesta con A-C-A, o con la pregunta si ya van tres o cuatro idas y venidas. Si le presentan a alguien: `presentado "Nombre" --por ID`. Si alguien pide que no le escriban más: `baja`, sin discutir.

## Los viernes
`semana` (la cuenta) y `pedir` (clientes que aún no han presentado a nadie); para los que estén contentos, prepara el mensaje 7.
Como referencia, Hormozi calcula que de 100 mensajes contestan unos 20, 4 aceptan algo gratis y 1 compra. No son cifras de quien usa la skill: no las prometas.
