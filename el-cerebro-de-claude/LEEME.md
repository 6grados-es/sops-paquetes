# El cerebro de tu Claude: conectarlo a todos tus chats

Le cuentas algo a Claude en un chat, él lo apunta en una ficha de tu carpeta **Cerebro** y lo sabe en el chat siguiente. Este paquete hace que eso pase también cuando el chat está abierto en otra carpeta.

## Qué necesitas
- La app de Claude para Mac o Windows, pestaña **Code**, con plan de pago.
- Tu carpeta **Cerebro** ya creada (el encargo del SOP la crea en su paso B). Este paquete no la crea.

## Instalar
Descomprime el ZIP y pega esto en Claude (pestaña Code):

> Copia la carpeta el-cerebro-de-claude que he descargado dentro de .claude/skills de mi usuario, abre su SKILL.md y conecta mi cerebro a todos mis chats.

A mano, desde la carpeta descomprimida:

| | Mac (Terminal) | Windows (PowerShell) |
|---|---|---|
| Dejar la skill | `sh instalar-mac.sh` | `powershell -ExecutionPolicy Bypass -File instalar-windows.ps1` |
| Conectar | `sh instalar-mac.sh --conectar` | `powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Conectar` |

Si tu Cerebro no está en tu nube ni en Documentos, añade al conectar `--carpeta "<ruta>"` (Mac) o `-Carpeta "<ruta>"` (Windows).

## Comprobar
En un chat **nuevo** y en otra carpeta escribe `/context all`: en «Memory files» sale el `CLAUDE.md` de tu Cerebro.

## Deshacer
Di «desconecta mi cerebro» (a mano: `--desconectar` en Mac, `-Desconectar` en Windows). Antes de cada cambio queda una copia junto a tu archivo general (`CLAUDE.md.copia-fecha`).

## Límites
Vale para la pestaña Code de este ordenador. No para el chat de claude.ai ni para Cowork.
