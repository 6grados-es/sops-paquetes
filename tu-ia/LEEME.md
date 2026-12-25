# Tu asistente: contesta con tus guías y sabe decir «no lo sé»

De tus PDF y tus clases sale un asistente que contesta, enseña la página y avisa cuando algo no está. Se prueba en tu ordenador con tu plan de Claude; dárselo a clientes es un paso aparte y de pago ([PUBLICAR.md](PUBLICAR.md)).

## Qué necesitas
[Claude Code](https://code.claude.com/docs/en/setup) con tu cuenta (Pro, Max, Ultra, Team, Enterprise o Console; el plan gratis no lo incluye), [Node](https://nodejs.org) 20 o más nuevo e internet.

## Instalar
Con la carpeta descomprimida, pega esto en Claude:

> Instala esta carpeta: lee su LEEME.md y lanza `node instalar.mjs`. Si me falta algo, dime cómo ponerlo.

A mano: en Mac `sh instalar.command`; en Windows `powershell -ExecutionPolicy Bypass -File instalar.ps1`.
Queda en la carpeta `MiIA` de tu usuario, con un ejemplo inventado (Vivero Las Jaras). Volver a instalar no toca tu material, tus preguntas ni tus ajustes.
Para quitarlo: borra la carpeta `MiIA` (guarda antes lo tuyo) y las carpetas `ia-preparar` e `ia-examinar` de `.claude/skills`, en tu usuario (y `.claude/skills-anteriores`, si instalaste dos veces).
La clase del ejemplo lleva un teléfono falso a propósito: la primera vez, `preparar` se para y lo señala. Ese es el revisor trabajando.

## Usarlo
En un chat nuevo: **«Prepara mi asistente»** y luego **«Examina mi asistente»**. O a mano, dentro de `MiIA`:

    node ia.mjs preparar          lee material/
    node ia.mjs                   abre http://localhost:4812
    node ia.mjs preguntar "¿Cada cuánto riego la lavanda?"
    node ia.mjs examen            pasa preguntas.md

| Tuyo | Qué es |
|---|---|
| `material/` | guías en PDF y clases en `.txt` (`[4:10] lo que se dice`) |
| `preguntas.md` | el examen |
| `ajustes.json` | nombre, de quién es y preguntas de ejemplo (`modelo`: `haiku`, o `sonnet` si falla mucho) |
| `privados.txt` | nombres y datos que no pueden salir |

## Lo que conviene saber
- Para contestar, las páginas y tu pregunta se envían a Claude, con tu cuenta. La pantalla solo se abre en tu ordenador.
- El revisor de datos mira texto: no ve lo que hay dentro de una foto hasta que Claude la describe, y no reconoce nombres que no le hayas dado.
- Que la cita exista no prueba que la página diga eso. Para eso está el examen, y el corrector también puede equivocarse.
