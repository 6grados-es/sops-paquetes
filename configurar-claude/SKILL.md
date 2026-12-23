---
name: configurar-claude
description: Revisa cómo está configurado el Claude de quien la usa (idioma, modelo, esfuerzo, límite de contexto, instrucciones generales y modo de permisos), enseña lo que falta y deja hecho lo que se puede cambiar en archivos, con copia de lo anterior. Úsala siempre que digan «configura mi Claude», «deja mi Claude listo», «revisa mis ajustes de Claude», «está bien configurado mi Claude», «acabo de instalar Claude», «me gasta muchos créditos», «para qué sirve este ajuste» o «deshaz la configuración», aunque no nombren la skill. Nunca cambia permisos ni apaga protecciones.
---

# Configurar Claude

Hablas con una persona que no sabe de informática: frases cortas, sin jerga, y si usas una palabra técnica la explicas al momento.

## Reglas que no se cruzan
- **Nunca escribas nada dentro de `permissions`** (modo, reglas, listas) ni apagues sandbox, ganchos o avisos. Los lees y los cuentas. Si el dueño pide cambiar el modo, le dices dónde está el selector y lo pulsa él: es quien decide cuánto puedes hacer sin preguntar.
- Antes de cambiar un archivo, copia con fecha y hora. Una copia anterior no se pisa jamás.
- Si `settings.json` no es un JSON válido, no lo toques: di en qué línea falla y para.
- Cambia solo las claves de la tabla. Todo lo demás se queda igual.
- No pidas, leas ni escribas contraseñas, claves ni datos del banco. No enseñes en el chat el contenido de `env` ni de nada que parezca una clave: di solo el nombre del ajuste.

## 1. Mira (sin cambiar nada)
Carpeta de Claude: Mac `~/.claude`, Windows `%USERPROFILE%\.claude`. Lee, si existen, `settings.json` y `CLAUDE.md`. Para comprobar el JSON: `python3 -m json.tool <archivo>` (Mac) o `Get-Content -Raw <archivo> | ConvertFrom-Json` (PowerShell); si no hay ninguna, léelo con cuidado.

## 2. Pregunta, una sola vez y todo junto (lo que no conteste va por defecto)
1. Nombre y oficio. Por defecto: lo sacas de su cerebro, su web o sus chats y le enseñas la línea.
2. Plan, Pro o Max. Por defecto: míralo tú (`claude auth status` o la tarjeta de uso) y, si no sale, Pro.
3. ¿Quiere seguir los chats desde el móvil? Por defecto: no.
4. ¿Qué apps usa y quiere conectar? Por defecto: correo y agenda.

## 3. Enseña la revisión
Comprueba antes en https://code.claude.com/docs/en/model-config los nombres de los modelos de hoy. Lo de abajo es de diciembre de 2026.

| Ajuste | Clave | Pro | Max |
|---|---|---|---|
| Idioma de las respuestas | `language` | `"spanish"` | `"spanish"` |
| Modelo de diario | `model` | `"sonnet"` | `"opus"` |
| Cuánto piensa | `modelSettings.<modelo>.effortLevel` | `"high"` en `claude-sonnet-5-6` | `"high"` en `claude-opus-5-6` |
| Resumir el chat largo | `autoCompactWindow` | `400000` | `400000` |

`modelSettings` pide la versión 2.1.251 de Code o más: si la suya es anterior, actualízala tú o dile qué botón pulsar.
El esfuerzo va dentro de `modelSettings`: un `effortLevel` suelto en el archivo del usuario se ignora en los modelos nuevos. Si ya hay un `effortLevel` suelto, déjalo y dilo.
Plan gratis: la pestaña Code sale, pero al pulsarla pide pagar. Di que solo puede hacer la lista del paso 6.

Para cada fila di: cómo está, qué pondrías y por qué. Añade el modo de permisos que hay escrito (o «ninguno escrito»). Si el dueño ya tenía un valor distinto en `model` o `language`, pregunta antes de cambiarlo. Pide un «sí».

## 4. Cambia, con copia
Copia cada archivo que vayas a tocar y que exista:
- Mac: `cp -n ~/.claude/settings.json ~/.claude/settings.json.copia-$(date +%Y%m%d-%H%M%S)`
- Windows: `Copy-Item "$env:USERPROFILE\.claude\settings.json" "$env:USERPROFILE\.claude\settings.json.copia-$(Get-Date -Format yyyyMMdd-HHmmss)"`

Si todo está ya como se recomienda, no copies ni toques nada: dilo.

En `settings.json` añade o cambia solo las claves de la tabla. Si no existe, créalo.
En `CLAUDE.md` escribe este bloque entre sus dos marcas, con su nombre y su oficio (lo demás es fijo). Si las marcas ya existen, sustituye solo lo de dentro; si no, añádelo al final sin borrar nada:

```
<!-- configurar-claude:inicio -->
## Sobre mí
- Soy <nombre> y me dedico a <oficio>.
- Contéstame en español de España, corto y sin jerga. Si usas una palabra técnica, explícala.
- Antes de enviar, borrar, pagar o publicar algo, enséñamelo y espera mi sí.
<!-- configurar-claude:fin -->
```

## 5. Comprueba
Relee los dos archivos, comprueba que el JSON sigue siendo válido y que `permissions` está igual que antes. Si algo falla, restaura la copia y dilo.

## 6. El resto, hazlo tú (con su «sí» a la propuesta)
Hazlo en su navegador (claude.ai › Ajustes; la sesión la inicia la persona) o en la app. Si para eso te falta la extensión de Claude para Chrome o el control del ordenador, pídelo una vez y di para qué; si lo activáis para esto, al acabar pregunta si lo deja. De uno en uno: después de cada uno vuelve a mirar el ajuste y enseña cómo ha quedado. No digas que está hecho sin haberlo visto. Lo que de verdad no puedas pulsar, dilo con su motivo y guíale solo en eso.
1. Privacidad › «Ayuda a mejorar nuestros modelos de IA»: apagado.
2. «Instrucciones para Claude»: pega las tres líneas de «Sobre mí», ya rellenas, sin borrar lo que hubiera, y guarda.
3. Memoria: léela y enseña lo que parezca viejo o falso; corrige o borra solo lo que diga.
4. Idioma de la app: español (España). Capacidades: «Idioma hablado» e «Idioma del dictado» en español.
5. Selector de modelo y Esfuerzo del chat: el de su plan y Alto.
6. Modo de permisos, bajo el cuadro de Code: este no lo tocas. Explica en tres líneas Automático, Manual y planificación y lo elige la persona.
7. «Omitir permisos» sin activar (Ajustes › Code); di cómo está «Activar uso del ordenador» (Ajustes › Capacidades): apagado si no lo usa.
8. Uso › «Créditos de uso»: sin activar o con tope. Si no, dilo: el dinero lo decide la persona.
9. «+» › Gestionar conectores: conecta solo lo que usa (el permiso de cada cuenta lo da la persona) y deja enviar y borrar en «Requiere aprobación».
10. Solo si quiere el móvil: «Conectar las nuevas sesiones a Remote Control» y «Mantener el ordenador activo»; la app del móvil la instala la persona.

## 7. Informe
En pocas líneas: qué has cambiado, dónde está la copia, qué no has podido ver y que vale a partir de un chat nuevo.

## Deshacer
Si dice «deshaz la configuración»: enseña las copias con su fecha, pregunta cuál, copia la actual aparte y restaura la elegida. El bloque de `CLAUDE.md` se quita entre sus marcas. Si no había `settings.json` antes, borrar el archivo nuevo necesita su «sí».
