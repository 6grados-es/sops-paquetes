# Reglas para estimar (versión 1)

Si cambias estas reglas, sube `REGLAS` en `scripts/horas.mjs`: semanas contadas con reglas distintas no se comparan.

## Una cifra por tarea
- Cuánto habría tardado sin IA alguien que ya sabe hacerlo, por el **resultado**: abre lo que salió, cuenta unidades, multiplica por su tiempo (entender, hacer y revisar).
- Nunca «su rato × algo»: entonces la cifra mide el rato y no el trabajo.
- Si la persona dijo cuánto le llevaba (`antes`), usa eso.
- Ante la duda, la cifra baja. Una tarea es un resultado («12 correos a clientes»), no un chat.

## Tipo (`tipo`)
1. ¿Es algo que ya hacía? `ya`. Correos, presupuestos, cuentas, papeleo. Lo personal (compras, viajes) lleva además `"personal": true`.
2. ¿Antes no lo hacía o no llegaba? `nuevo`. Una investigación, un documento que no existía.
3. ¿Queda algo funcionando que se reutiliza? `construir`. Una automatización, una plantilla, una web.
4. ¿Algo suyo trabajó sin la persona? Va en `usos`: (antes − después) × veces. Sin prueba con fecha de esa semana, no cuenta. Lo que ya está en una tarea no se repite aquí.
- Poner a punto Claude (conectar el correo, permisos, ajustes, aprender a usarlo, arreglar un fallo suyo): `puesta`, con `unidades` 0. No suma.

## Cada hora entra una sola vez
- Una versión más de lo mismo: en `repetidas`, cuenta un tercio.
- Abandonado o sin resultado: `unidades` 0.
- Rehecho por un fallo: una vez.
- Lo que hizo un subchat ya está en el chat que lo lanzó. De `trabajos_sin_ti`, cuenta solo lo que no esté en otra tarea.
- Lo que siguió de una semana anterior: solo lo que salió esta.
- `ya_fijadas` son filas que la persona corrigió o añadió: no las estimes otra vez (si las pones, con el mismo nombre). Otra tarea distinta del mismo chat lleva `"otra": true`.

## Tiempos de orientación por unidad
| Unidad | Sin IA |
|---|---|
| Correo de trabajo · correo delicado | 10 min · 30 min |
| Mensajes: leer · escribir | 1 min + 10 s por mensaje · 25 palabras por minuto |
| Evento de calendario, alta, dato cambiado | 5 min |
| Buscar un dato | 10 min |
| Ordenar archivos · lista a partir de varias fuentes | 40 min · 60 min |
| Documento de 1 página · revisarlo | 45 min · 30 min |
| Presupuesto · propuesta comercial | 45 min · 210 min |
| Diapositiva | 30 min |
| Imagen sencilla · vídeo corto con subtítulos | 45 min · 60 min |
| Hoja de cálculo con fórmulas · cierre contable de un mes | 120 min · 360 min |
| Investigación con fuentes y conclusiones | 240 min |
| Skill o plantilla de instrucciones probada | 240 min |
| Automatización probada | 480 min |
| Retoque · arreglo de un fallo · función o pantalla nueva | 45 min · 120 min · 480 min |
| Web sencilla · aplicación nueva con datos y acceso | 720 min · 4800 min |

## Frenos (los aplica el guion)
- Las diez mayores llevan segunda estimación a ciegas; si una es más de 1,5 veces la otra, vale la media.
- Sin ningún archivo ni commit a la vista, una tarea no pasa de 20 veces el rato de la persona.
- `ya` (sin lo personal) no pasa de 45 h a la semana: se recorta cada fila en proporción.
