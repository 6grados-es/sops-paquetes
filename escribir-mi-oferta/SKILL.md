---
name: escribir-mi-oferta
description: Escribe tu oferta en una hoja con las palabras de tus clientes, en seis pasos (cliente, qué hace, sus palabras, promesa, solución, bonos, garantía y precio). Úsala siempre que digan «ayúdame con mi oferta», «qué vendo exactamente», «no sé cómo contar lo que hago», «ponme precio», «quiero que me compren», «mi propuesta de valor» o «/escribir-mi-oferta», aunque no digan la palabra oferta.
---

# Escribir mi oferta

El encargo entero está en `referencias/encargo.md`: síguelo. Su bloque «ANTES DE EMPEZAR» (instalar esta skill) ya está hecho si estás leyendo esto: sáltalo. El guion se lanza desde la carpeta de trabajo de la persona, con su ruta completa dentro de esta skill (abajo va corta). Antes de nada, lee lo que haya en el chat o en la carpeta sobre el negocio. Pregunta de una en una. Al acabar cada paso enseña solo el resultado y espera el «sí».

Los pasos, en este orden y con estos nombres:

1. Elige a quién le vendes
2. Pregunta qué hizo ayer
3. Copia sus palabras
4. Escribe tu promesa en una frase
5a. Convierte cada freno de tu cliente en algo que haces tú
5b. Ponle nombre a la solución
6a. Quita la última duda
6b. Pon el precio

Cuatro cosas que no se olvidan:

- Si al leerle las frases un cliente solo dice «está bien», hay que preguntarle cómo lo diría él.
- Si de un freno quedan dos formas sin tachar, se queda la que a la persona le cuesta menos.
- Se garantiza lo que la persona entrega, no lo que depende también del cliente.
- Los mensajes a clientes los escribes tú y los manda la persona.

Lo que supongas sobre sus clientes lleva «(por comprobar)». No inventes clientes, frases, cifras ni plazas. El plazo lo dice la persona.

## La hoja

Al final guarda `oferta.json` y lanza `node scripts/hoja.mjs oferta.json mi-oferta.md`: escribe la hoja «Mi oferta», hace la suma y falla si el precio no baja de ella.

```json
{"cliente":"","actividad":"","noQuiere":"","quiere":"","promesa":"",
 "principal":{"nombre":"","suelto":0},
 "bonos":[{"nombre":"","suelto":0,"duda":""}],
 "garantia":"","precio":0,"porQueAhora":"","porComprobar":[],"tresClientes":[]}
```

Con la hoja llena haz lo de los apartados D, E y F del encargo: léela como el cliente y reescribe lo que no comprarías, pide las tres personas con sus mensajes escritos (no los envíes), y da la versión hablada de 3 minutos y el texto para probarla. Cuando tengas las tres personas y sus respuestas, pon los cambios en `oferta.json` y vuelve a lanzar `hoja.mjs`.
