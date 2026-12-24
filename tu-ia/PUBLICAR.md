# Dárselo a tus clientes

**Antes de empezar:** tu plan de Claude no vale para atender a clientes (sus condiciones no lo permiten): hace falta una clave de API, que se paga aparte. Y quien tenga un código puede ir leyendo tus documentos: no publiques nada que no le enseñarías.

## Qué se crea, con tus cuentas
| Qué | Para qué | Precio (míralo antes) |
|---|---|---|
| Clave en [platform.claude.com](https://platform.claude.com) | que conteste | por uso, con saldo comprado |
| [Vercel](https://vercel.com/pricing), plan Pro | alojar la web (el gratuito no permite uso comercial) | cuota mensual |
| [Upstash Redis](https://upstash.com/pricing/redis) | contar las preguntas de cada cliente | tiene plan gratis |

## Pasos
1. En la consola de Claude, pon un **límite de gasto al mes** y después crea la clave.
2. En `MiIA`: `node ia.mjs cliente "Ana"` (uno por cliente; su código queda en la carpeta `codigos`: ábrelo y pásaselo tú) y `node ia.mjs publicar`.
3. `cd web` y `npx vercel` (la primera vez entras y creas el proyecto). En Windows, si PowerShell no deja ejecutar scripts, escribe `npx.cmd vercel`.
4. En la pantalla del proyecto en Vercel: en *Storage* (o *Marketplace*) añade Upstash Redis, y en *Settings → Environment Variables* pon `ANTHROPIC_API_KEY`. Pégala ahí, nunca en un chat.
5. `npx vercel --prod`. Abre la dirección, entra con un código y pregunta.

| Variable (opcional) | Por defecto |
|---|---|
| `TOPE_CLIENTE` preguntas por cliente y mes | 30 |
| `TOPE_MES` preguntas entre todos y mes | 1000 |
| `MODELO` | `claude-haiku-5-5` |
| `APAGADA=si` | la cierra |

Dar de baja: `node ia.mjs baja "Ana"`, `node ia.mjs publicar` y `npx vercel --prod`. Cambiar documentos: `preparar`, `examen`, `publicar` y desplegar.

## Qué hace y qué no
- La carpeta `web/` lleva tus documentos dentro: no la subas a un repositorio público.
- Pasado el tope, no contesta. Si falla la respuesta, esa pregunta no cuenta.
- No guarda lo que preguntan ni lo que contesta. Vercel y Anthropic tienen sus propios registros y condiciones.
- Avisa en pantalla de que es un asistente de inteligencia artificial: no quites ese aviso.
- Los topes frenan el número de preguntas, no el dinero exacto: el freno del dinero es el límite de gasto de la consola.
