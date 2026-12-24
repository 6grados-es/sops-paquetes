---
name: ia-examinar
description: Pasa el examen a «mi asistente» (carpeta MiIA) con preguntas de respuesta sabida y arregla los fallos en su origen. Úsala siempre que la persona diga «examina mi asistente», «ponle un examen», «¿contesta bien?», «se ha inventado algo», «dice que no lo sabe y sí está», o antes de enseñárselo o publicarlo para sus clientes.
---

# Examinar el asistente

Sin examen solo se sabe que contesta, no que acierta. Se trabaja en la carpeta `MiIA` del usuario.

## 1. Las preguntas
Pídele las que le hacen de verdad sus clientes, sin nombres. Complétalas hasta 30 en `preguntas.md`, con el formato que explica su cabecera: unas 12 de `texto`, 8 de `dibujo` (solo se responden mirando un esquema), 7 de `no está` y 3 de `trampa` (dan por hecho algo falso). Cada respuesta la buscas en `corpus/` y apuntas su página. Si las que hay son del vivero de ejemplo y el material ya es suyo, sustitúyelas.
Que la persona repase preguntas y respuestas antes de pasarlo: una clave mal puesta da un fallo que no existe.

## 2. Pasarlo
Primero tres: `node ia.mjs examen --solo 3`. Si van bien, entero: `node ia.mjs examen`. Contesta su asistente y corrige otro Claude que no ha contestado. Gasta de su plan; si llega al límite, se relanza otro día y sigue donde iba.

## 3. Arreglar cada fallo donde nace
Sus documentos son suyos: antes de cambiar uno, enséñale el cambio, espera su sí y guarda una copia del original en `material-anterior/` (fuera de `material/`, para que no se lea).
Abre `examen/resultado.md` y enséñale `examen/resultado.html`. Para cada uno:
- La respuesta está en el material y dijo «No lo sé»: mira si esa página tiene las palabras con las que se pregunta; añádelas en el documento.
- Dos documentos se contradicen: que la persona diga cuál vale y se corrige el otro.
- Falló un dibujo: compara lo que hay en `corpus/*.md` («Lo que se ve en esta página») con la página.
- Se inventó algo: comprueba la cita. Que la página exista no prueba que diga eso.
- La clave estaba mal: corrige `preguntas.md`.
No edites `corpus/` (se rehace) ni escribas la respuesta del examen dentro de los documentos solo para aprobar.
Vuelve a preparar y a pasar el examen.

## Cuándo vale
Como consejo, no menos de 27 de 30 bien y ninguna cita a una página que no existe. Los fallos que queden, que los lea la persona: uno sobre un precio o una dosis pesa más que tres de estilo.
