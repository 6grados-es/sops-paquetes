# Manuales y lead magnets

Cuentas algo que ya haces bien y Claude lo convierte en un manual. De un solo trabajo salen:

- la **página web** y, al final, el **PDF** para tus clientes (y el texto plano),
- el **lead magnet** (lo mismo, con 1 página tuya delante y 3 detrás),
- y un **panel** con todos tus manuales, su estado y el enlace de cada cosa.

Lo hacen dos skills: `manual-crear` lo escribe y lo dibuja, y `manual-juez` revisa la web con agentes que no lo han escrito (como mucho 3 veces) y saca el PDF. Aprenden en tu copia: cada fallo del juez y cada corrección tuya cambian una regla o una casilla.

## Qué necesitas
La app de Claude (pestaña Code), [Node](https://nodejs.org) 18 o más nuevo y Google Chrome o Microsoft Edge. Python, poppler y Tesseract (lee lo que hay dentro de las capturas) los pone el instalador (en Mac usa Homebrew si lo tienes; en Windows, winget). Si te falta todo, en Mac (con [Homebrew](https://brew.sh)): `brew install node python poppler tesseract tesseract-lang && brew install --cask google-chrome`. En Windows ya viene Edge: `winget install -e --id OpenJS.NodeJS.LTS --source winget`.

## Instalar
Pega esto en Claude, con la carpeta descomprimida:

> Instala esta carpeta: lee su LEEME.md y lanza `node instalar.mjs`. Si me falta algo, dime la orden para ponerlo.

O a mano: en Mac, `sh instalar.command`; en Windows, `powershell -ExecutionPolicy Bypass -File instalar.ps1`.

Las skills quedan en `~/.claude/skills` y el sistema en la carpeta `Manuales` de tu usuario. Volver a instalar no pisa tu marca, tus manuales ni lo que tú o el juez hayáis cambiado en las skills; lo demás se actualiza, y si un fichero ha cambiado por los dos lados se queda el tuyo y te avisa.

## Usar (en un chat nuevo)
Primero la web, y el PDF al final.

1. «Pon mi marca»: cambia `Manuales/marca.json` y `logo.svg` (viene una inventada, «Estudio Faro»).
2. «Hazme un manual de …»: Claude lo escribe y saca su **página web**. Todavía no hay PDF.
3. «Pásale el juez» (va solo al acabar). Mira la web en ordenador y en móvil y, si algo falla, se corrige y vuelve a mirarla (como mucho 3 veces).
4. Ábrela y corrige: di qué no te gusta. Se cambia en la web y queda apuntado para los siguientes. Si cambias el texto, el juez vuelve a mirar esa parte.
5. «Vale: saca el PDF». Claude lo saca de la misma web y antes comprueba que todo cabe y que no sale ningún dato de tu lista de privados. Si el texto ha cambiado desde que el juez lo vio, primero lo mira.
6. «Genera y abre el panel»: tus manuales con su estado, la web, el PDF, el texto y el lead magnet. Si a uno le falta el PDF, el panel lo dice.

Si ya van las 3 veces y quieres cambiar algo más, dilo: empieza otra tanda. Si el juez para sin aprobar, te dice cuál de las versiones dejar.

## Lo que cambias tú
| Archivo (en `Manuales`) | Qué es |
|---|---|
| `marca.json` y `logo.svg` | nombre, logo, colores, letras, web y botón (el nombre que se ve en la cabecera va dibujado en el logo) |
| `lead-magnet.json` | las 4 páginas de regalo, iguales en todos |
| `manuales/<nombre>/` | cada manual; el encargo que se copia está en su `encargo.txt` |
| `expedientes/` | lo que miró el juez en cada vuelta |

## El ejemplo
`manuales/encargos-de-tartas`: una pastelería inventada, 10 páginas. Sale en el panel como **«Sin aprobar»**: el juez paró a las 3 vueltas con 3 pegas sin cerrar (entre ellas, no está probado en la app ni en Windows). Ábrelo como muestra de cómo queda, no como un manual listo para vender.

## Publicarlo (opcional, con tu cuenta de Vercel)
1. `node motor/manual.mjs publicar`. La primera vez te pide entrar en Vercel y crear el proyecto.
2. Pon la contraseña del panel: en `Manuales/salida`, `npx vercel env add PANEL_CLAVE production`, y la escribes tú.
3. Vuelve a lanzar `publicar`.

El panel pide esa contraseña (usuario: cualquiera). Los enlaces `/m/…` y `/lm/…` están abiertos a quien los tenga y se adivinan por el nombre: no metas en un manual nada que no pueda ver cualquiera. El plan gratuito de Vercel es para uso personal, no comercial.
