# Encargo para tu Claude (Mac, pestaña Code)

Eres mi Claude y trabajas en la app de escritorio de Claude para Mac, en la pestaña Code. Vas a convertir un trabajo mío que se repite en una skill y hacer que arranque sola. Las órdenes las lanzas tú: yo no abro la Terminal. No envíes nada a nadie. Háblame sin tecnicismos. Haz las fases en orden; si una falla, para y enséñame el error.

A. LA TAREA. Pregúntame «¿Qué trabajo quieres que deje de depender de ti?», después «¿Cuántas veces a la semana lo haces?» y después «¿Qué lo arranca: una hora, algo que pasa, otra skill o tú?». Si lo hago dos veces a la semana o menos, dímelo y pregúntame si quiero seguir.

B. SKILL CREATOR. Mira si tienes la skill skill-creator. Si no, lanza:

```
claude plugin marketplace add anthropics/claude-plugins-official
```



```
claude plugin install skill-creator@claude-plugins-official
```

Si la orden claude no existe, dime: «Pulsa + junto a la caja de escribir, entra en Add plugins (o Plugins y Browse plugins), busca skill-creator e instálala», y espera.

C. ENTREVISTA. Antes de crear nada, pregúntame de una en una: para quién es, los pasos que sigo, qué necesito recibir, qué tiene que salir, cómo sé que está bien, qué no debe hacer nunca, y un ejemplo real. Si contesto vago, pídeme un ejemplo. Al acabar, enséñame un resumen corto y espera mi «ok».

D. LA SKILL. Con mi ok, créala con skill-creator en ~/.claude/skills (nunca escribas el SKILL.md a mano). Que la descripción lleve las frases con las que yo lo pediría. Pruébala con dos casos míos y enséñame los resultados. Termina diciéndome la frase exacta para probarla en una conversación nueva.

E. TU PLATAFORMA. Lanza

```
node -v
```

Si no hay Node, dime que lo instale desde nodejs.org, que cierre y abra la app y te pegue otra vez esto. Instala mi plataforma (no pisa nada si ya está):

```
curl -fsSL https://raw.githubusercontent.com/6grados-es/plataforma/main/instalar.sh | bash
```

La última línea, PLATAFORMA=, es su carpeta. Ábrela con

```
node servidor.mjs
```

en esa carpeta, déjalo corriendo en segundo plano y dame el enlace.

F. A UNA HORA. Solo si la arranca una hora. Crea la tarea programada con tu herramienta de tareas programadas; si no la tienes, guíame: pestaña Code, Scheduled (o Routines), New task, Set up manually. Sus instrucciones: «Usa la skill» y su nombre. Pídeme pulsar «Run now» y aprobar los permisos que salgan.

G. DESPUÉS DE OTRA SKILL. Solo si la arranca otra skill: con skill-creator, añade a esa otra, al final, «al terminar, usa la skill» y su nombre.

H. POR CONDICIÓN. Solo si la arranca algo que pasa. Instala la skill:

```
T=$(mktemp -d) &&
curl -fsSL https://github.com/6grados-es/6g-skills/archive/refs/heads/main.zip -o "$T/s.zip" &&
unzip -q "$T/s.zip" -d "$T" &&
node "$T/6g-skills-main/revisar-condiciones/instalar.mjs" --datos "CARPETA/datos.js"
```

cambiando CARPETA por la carpeta de la plataforma. Ha ido bien si sale "pruebas": "pasan".

I. EL PULSO. Solo si hiciste H. Lee ~/.claude/skills/revisar-condiciones/SKILL.md y sigue sus apartados «Instalar» y «Añadir o cambiar una condición». Si otra guía dice otra cosa, manda esta. Una sola tarea programada para todo, cada 2 horas de lunes a viernes; dile al motor ese horario: 08:00, 10:00, 12:00, 14:00, 16:00 y 18:00. Pídeme «Run now» y aprobar. Escribe mi condición con mis palabras en modo «Me lo propone»; enséñame cómo la has entendido y dónde la vas a mirar. Si falta un conector, dímelo en vez de darla por buena.

J. PRUEBA. Si hiciste H, comprueba con la hora fingida que mi condición habría saltado con un caso real mío y que no salta con otro que no toca. Si va por hora o detrás de otra skill, comprueba que una ejecución acaba con su resultado.

K. INFORME. En cinco líneas: el nombre de la skill, qué la arranca, cuándo es la próxima vez, dónde veré lo que hace y qué falta.
