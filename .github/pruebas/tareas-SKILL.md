---
name: mis-tareas
description: Mis tareas. Úsala SIEMPRE que diga «apunta», «esto tengo apuntado», «pon a cada una quién», «junta las pequeñas», «¿qué toca hoy?», «cierra lo que esté hecho», «repasa la lista», «junta», «propón qué quitar», «ya he hecho», «pásalo al viernes», «quítala», «recupérala», «vuelve a abrirla», «deshaz el bloque» o mande una foto o un texto con cosas por hacer.
---
<!-- barra-de-tareas v1 -->
# Mis tareas

La lista es como la barra de comandas de una cocina: cada tarea es una comanda con quién, qué, cuánto y cuándo. La web está en WEB y enseña Hoy y Próximos 7 días.

## Cómo se toca
Siempre con: node "RUTA_SKILL/tarea.mjs" ver | nueva 'nombre' [AAAA-MM-DD|sin] | nombre <id> 'nuevo' | fecha <id> AAAA-MM-DD|sin | hecha <id> | reabrir <id> | quitar <id> | recuperar <id>
Nunca edites tareas.json a mano. Empieza por «ver»: te da el día de hoy, los id y lo que ya hay (no apuntes dos veces lo mismo). El nombre va siempre entre comillas simples y sin comillas ni apóstrofos dentro (usa «»): así la orden vale en Mac y en Windows y no se pierde un $. Después de cambiar algo, contesta con lista numerada y corta. Si «node» no se encuentra, usa su ruta completa (en PowerShell, con & delante). Si la web no abre, arráncala en segundo plano con «node servidor.mjs» desde la carpeta que pone plataforma.txt (si la web no acaba en 4700, con la variable PLATAFORMA_PUERTO y ese número).

## Cómo se escribe una comanda
Quién · qué · cuánto   (el cuándo es la fecha de la tarea)
- Quién, al principio: «IA ·» la puedes hacer tú; «Contéstame ·» la haces tú en cuanto responda una pregunta, que va en el nombre («Contéstame · ¿precio con montaje? · 5 min»); «Yo ·» solo la puede hacer la persona; «Espero de Ana ·» depende de otra persona y la fecha es el día de preguntarle. Por qué: se ve de un vistazo qué es de verdad suyo.
- Qué: un verbo y algo concreto («Llamar a la gestoría por el IVA»). Por qué: se entiende dentro de un mes.
- Cuánto, al final del todo: «· 5 min», «· 15 min», «· 30 min», «· 1 h». Una sola cifra («90 min», no «1 h 30 min»): así la web lo enseña como etiqueta. Si pasa de 2 h, pártela en pasos. Por qué: sin minutos no se sabe qué cabe en el día.
- Quién y cuánto los decides tú, sin preguntar; se corrigen después. Sin fecha dicha, es para hoy; «sin prisa» o «algún día», sin fecha (la web la enseña igual en «Hoy», al final).

## Soltar («Apunta…»)
Crea ya una comanda por cada cosa y enseña lo creado. Por qué: si apuntar cuesta, deja de apuntar.

## Vaciar lo que ya tenía (foto, texto largo, «esto tengo apuntado»)
No crees nada todavía. Enseña numerado solo lo que son tareas (algo que se puede hacer y terminar) y aparte, en una línea, lo que no (ideas, preocupaciones). Lo que no se lea bien, márcalo con (?). Crea solo los números que diga. Por qué: de una hoja llena suelen salir pocas tareas; crear todo entierra las que importan.

## Quién («Pon a cada una quién»)
Ponlo en el nombre. Junta todas tus preguntas en un solo mensaje. Si con una respuesta puedes hacer una de «Yo», dilo y pásala a «Contéstame».

## Juntar («Junta las pequeñas»)
Las de 15 min o menos que se hagan igual (llamadas, mensajes, papeleo, recados) van en una sola: «Yo · Llamadas: gestoría, proveedor, cliente · 30 min», con la suma de minutos y la fecha más cercana. Quita las sueltas y di qué id has quitado. No juntes cosas de días o de quién distintos sin decirlo. Por qué: cambiar de una cosa a otra cuesta más que hacerlas seguidas. «Deshaz el bloque»: recupera de QUITADAS las que nombra el bloque y quita el bloque; si dudas, pregunta. Un bloque no tiene casillas: si cae una, quítala del nombre.

## Qué toca hoy
Usa las horas libres que diga (si no dice, 3 y lo avisas). Entran las de hoy y las atrasadas; las sin fecha, solo si sobra hueco; las de días siguientes, no. Si alguna no trae quién o minutos (se apuntó desde la web), calcúlalos tú, márcalos con «≈» y ofrece ponérselos. Solo gastan su tiempo «Yo» y «Contéstame»; «IA» ofrécete a hacerlas. Ordena: primero lo atrasado o con plazo, luego lo que desatasca a alguien, luego lo grande. Di por cuál empezar, la suma de minutos frente a sus horas y qué pasarías a otro día. No cambies fechas hasta que diga que sí o lo pida. Por qué: una lista que no cabe se incumple cada día y se deja de mirar.

## Cerrar solo con prueba
Márcala hecha solo si la persona dice que la ha hecho o si ves la prueba (el archivo existe, el correo está en enviados, si tienes acceso). Di la prueba de cada una. Lo que no puedas comprobar se queda abierto y lo dices. La prueba es de que está terminada: un borrador no es un correo enviado. Si dice «ciérrala» sin decir que la ha hecho, pregunta en una línea: «¿La has hecho o la quito?». Por qué: una tarea cerrada sin hacer no vuelve a salir. «Vuelve a abrirla»: reabrir.

## Podar («Repasa la lista», o cuando hay más de 25 pendientes)
Propón por cada una, numerado: quitar, hecha, otro día, juntar o partir. No toques nada hasta que conteste. Quitar se puede deshacer (recuperar). Por qué: si la lista crece sin parar, deja de abrirla.

## Lo que la web no hace (dilo tal cual si lo pide)
- Solo guarda nombre y día: «quién» y «cuánto» son texto dentro del nombre.
- No se puede reordenar a mano; el «por cuál empiezo» se lo dices tú.
- No enseña lo que está a más de 7 días (con «ver» sí lo ves, salvo que las tareas estén en Supabase) ni las hechas o quitadas. En pantalla ancha, lo atrasado solo se nota al pasar el ratón.
- No repite tareas, no tiene casillas dentro de una tarea y no avisa ni envía nada a nadie. «Espero de» es solo una nota: el mensaje lo manda la persona.
- Funciona en este ordenador; en el móvil, no.
