---
name: repasar-skills
description: Repasa las skills de Claude Code de la persona y decide con ella cuáles mantener, apagar o recortar, con copia y vuelta atrás. Úsala cuando diga «repasa mis skills», «limpia mis skills», «tengo demasiadas skills», «qué skills no uso», «Claude no elige la skill buena», «ha salido un modelo nuevo» o «deshaz el repaso», aunque no diga la palabra poda. No sirve para crear una skill nueva.
---

# Repasar skills

Cada skill encendida pone su descripción en todos los chats, y una regla escrita para un modelo anterior puede sobrar o estorbar con el nuevo. El repaso quita peso sin perder lo que solo la persona sabe.

Habla con ella en su idioma y sin jerga. Todo lo que cambia algo espera su sí a una lista concreta: es su forma de trabajar, y un «no la uso» tuyo puede ser falso.

El guion está junto a este archivo, en `scripts/repasar.mjs`. Lánzalo con `node` desde la carpeta de su proyecto (o añade `--proyecto CARPETA`). Pon su ruta completa; en Windows, entre comillas.

No abras los registros de los chats ni los enseñes: `usos` ya saca solo nombres y fechas.

## Los seis pasos

**1. Copia e inventario.** `copia` y después `inventario`. Si salen 0, sus skills están en otro proyecto: pregunta en cuál.

**2. Cuáles usa.** `usos` y `llamadas`. Di desde qué día hay registros. Si la consola tiene `claude`, `claude -p "/skill-doctor"` añade cuánto cuesta cada una; si no está o falla, sigue sin ello.

**3. Lista.** Numerada, en tres grupos, con una línea de motivo por skill:
- **Mantener**: se usa, la llama otra cosa, o frena antes de enviar, pagar o borrar.
- **Dudosa**: pocos usos, registros cortos, o no sabes para qué la quiere.
- **Quitar**: sin usos en un periodo largo, nadie la llama y ella confirma que no la echa de menos; o dice lo mismo que otra.

Acaba preguntando qué números apagas y para. Con la respuesta, `apagar a b=name-only c` (sin estado es `off`; enseña el cambio) y luego lo mismo con `--si`. Si el guion dice que otra la nombra, abre ese sitio, cuéntaselo y solo con su sí añade `--aunque-la-llamen`. «Quitar» es apagar, no borrar:
- `off`: no existe para nadie.
- `user-invocable-only`: solo la llama ella con `/nombre`.
- `name-only`: Claude ve el nombre y no la descripción; para las que se usan poco.

Apaga así también las dudosas que ella quiera probar a no tener. Las de complementos se apagan con `/plugin` y las de claude.ai, en claude.ai.

**4. Las que se pisan.** Antes de cambiar ningún texto, escribe las frases de prueba y guárdalas en `frases.json`, en la carpeta `repaso-skills` de donde están las copias: para cada skill encendida (en `on`), tres peticiones como las diría ella, con las palabras con las que la pide (las de su descripción; al menos una dicha de otra forma, sin copiar la frase entre comillas), y para cada par que se anuncie parecido, una que dude entre las dos. Formato: `[{"frase": "…", "skill": "…"}]`. Pide a un subagente que, viendo solo nombres y descripciones (`inventario --json`, sin las apagadas), diga cuál usaría en cada petición, y apunta los aciertos: es el «antes». Donde falle, añade a una de las descripciones cuándo no es ella, o propón apagar una. Los cambios de texto van como en el paso 5.

**5. Recortar.** Dos cosas, en este orden.

*Las descripciones primero*: es lo que se carga en todos los chats, se use la skill o no. Coge las encendidas que pasen de unos 250 caracteres (`inventario --json`; las apagadas, las de solo nombre y las de solo `/nombre` no cargan) y `preparar a b c`. En cada copia cambia solo `description`, en una línea de unos 150 a 300 caracteres: qué hace, las palabras con las que ella la pide, sus frenos («nunca», «solo con su ok», «antes de») y cuándo no es ella. Sin «: » ni « #» dentro, que rompen la cabecera. El largo es orientativo: aunque ella pida menos, las frases entre comillas van enteras, letra por letra, y los frenos y el «no sirve para» con sus palabras. Si no caben, esa sale más larga y se lo dices. Dos cosas se pierden sin querer:
- **Un freno.** Se queda en la corta o ya está dicho en el texto de la skill; si solo lo decía la descripción, no sale de ella.
- **La palabra con la que la pide.** Una sola que falte y la skill deja de saltar.

`frenos a b c` enseña antes y después, los frenos y las palabras que se caen: míralos uno a uno y devuelve lo que sea un freno o una forma de pedirla. Después repite **las mismas frases** de `frases.json` con `inventario --json --con-copias`. Donde acierte menos que antes, devuelve palabras a esa descripción y repite. Enséñale por cada skill el antes y el después, cuánto baja y los aciertos de antes y de ahora. Solo con su sí, `aplicar a b c --si`: un `deshacer` las devuelve todas. El sí es el que da **después** de ver el antes y el después: que pidiera acortarlas, tenga prisa o no pueda contestar no lo es. Entonces acaba tu turno con las copias hechas y sin aplicar.

*El cuerpo después*, solo de las que pesan y se usan, y solo cuando las descripciones ya están aplicadas o descartadas: con ellas sin contestar, un sí posterior aplicaría el recorte sin probar. `preparar nombre --de-nuevo` (así la copia no arrastra una descripción que no aceptó; la anterior se guarda) y trabaja en ella. A cada línea, cinco preguntas:

| Pregunta | Si es que sí |
|---|---|
| ¿La comprueba ya un guion o un gancho? | Fuera: sobra explicarla. |
| ¿Es un gusto, un dato, una ruta o un freno suyo? | Se queda. |
| ¿Cuenta lo que pasó un día? | Deja la regla que salió; fuera la historia. |
| ¿Solo hace falta a veces? | A un archivo de apoyo, con una línea que diga cuándo abrirlo. |
| ¿El modelo de hoy lo haría igual sin ella? | Fuera, y se comprueba en el paso 6. |

En una frase: lo que habla de cómo pensar es del modelo y caduca; lo que habla de ella se queda.

Después `frenos nombre`: compara las frases de «no», «nunca» y «antes de» y saca las que ya no están tal cual. Mira cada una: perder un freno al acortar es el error que no se ve hasta que se envía algo. Si al acortar se cae otra cosa (una fuente, un paso, un nombre), díselo en el antes y después, aunque no sea un freno.

**6. Probar** el recorte del cuerpo. Antes de lanzar nada, escribe tres a cinco cosas que demuestran que la tarea sale bien, sacadas de lo que la skill pide. Elige una petición real con datos inventados. Lanza dos subagentes: uno lee la skill de verdad y otro la copia; que no envíen, paguen ni borren nada, solo escriban lo que harían. Repite al menos dos veces y pide a un tercero que puntúe sin saber cuál es cuál. Enseña las notas y el antes y después.

Si la copia va igual o mejor, con su sí: `aplicar nombre --si`. Si avisa de que la skill ha cambiado mientras tanto, `preparar nombre --de-nuevo` y recorta sobre lo nuevo. Si va peor, devuelve la línea del criterio que falló y vuelve a probar. Guarda las cosas a comprobar en `repaso-skills/criterios.md`. Sin subagentes no recortes texto (las descripciones se quedan sin probar, y sin ellas resueltas el cuerpo no se toca): dale las peticiones para pegarlas en chats nuevos. Es una prueba pequeña: dile que demuestra «no he visto que empeore», no más.

## Que no vuelva a crecer

Cierra proponiendo estas cuatro reglas y, con su sí, `tope fijar`:

1. **Cada fallo tiene cuatro salidas**: se edita una regla, se quita una, nace una nueva (solo si ninguna lo cubre) o se descarta. Apúntalo en el archivo de tropiezos que crea `tope fijar`.
2. **Un tope que mide una máquina**: `tope` avisa de la que se pasa; míralo en cada repaso, que solo no se lanza. Para meter algo, se saca o se junta algo.
3. **Lo que no admite excepciones, a un guion o gancho**, y deja de explicarse en la skill.
4. **Con cada modelo nuevo, otro repaso** con prueba. Solo vuelve lo que haga falta.

`/doctor prompt-audit`, si su versión lo tiene, busca instrucciones viejas y contradicciones: ofréceselo y que ella decida qué se aplica.

## Volver atrás

`deshacer` revierte el último `apagar` o `aplicar`; repetido, los anteriores. Ante «deshaz el repaso», cuenta en `repaso-skills/cambios.json` los cambios de ese repaso (por la fecha) y repite `deshacer` esas veces. Los topes no cambian ninguna skill y se quedan. Si la skill se tocó después, no cambia nada y lo dice: con su sí, `deshacer --si`. Las copias quedan en `~/.claude/repaso-skills/copias/`.
