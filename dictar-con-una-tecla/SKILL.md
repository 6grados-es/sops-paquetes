---
name: dictar-con-una-tecla
description: Deja una sola tecla para dictar por voz en Mac o Windows - con Claude o ChatGPT delante usa su micrófono y en cualquier otro programa usa Handy (gratis, el audio no sale del ordenador). Instala, elige la tecla, comprueba y deshace. Úsala siempre que digan «quiero dictar con una tecla», «el micrófono en un botón», «instálame Handy», «que escriba lo que digo», «la tecla del micro no va», «Handy no escribe», «cambia la tecla de dictar» o «quita el dictado», aunque no nombren la skill ni Handy.
---

# Dictar con una tecla

Objetivo: la persona pulsa una tecla, habla, la vuelve a pulsar y el texto aparece donde está el cursor.
Habla en palabras sencillas: quien lo lee puede no saber nada de ordenadores. Un paso cada vez.

## Qué hace la tecla
| Delante está… | Se usa |
|---|---|
| La app de Claude o la de ChatGPT | el micrófono de esa app (cuenta con que el audio sale del ordenador) |
| Cualquier otro programa | Handy (el audio se convierte en texto dentro del ordenador) |
| Hay un micro grabando | la tecla para ese, esté delante lo que esté |

Con Claude o ChatGPT delante, si no aparece su micrófono, avisa y **no** abre Handy. La tecla usada en un atajo (Command+C, Control+C) no cuenta.

Si la persona quiere que su voz **nunca salga del ordenador**, usa el modo `handy`: todo se dicta con Handy, también dentro de Claude y ChatGPT.

## Antes de empezar, pregunta
1. ¿Mac o Windows? (míralo tú).
2. ¿Modo `app` (lo de la tabla) o `handy` (todo dentro del ordenador)?
3. ¿Qué tecla? Mac: Command derecha (`command`) u Option derecha (`option`). Windows: Ctrl derecho (`RCtrl`) o la tecla Copilot (`copilot`).
   Avisa: la tecla elegida deja de servir para otra cosa (en Windows, copiar y pegar se hacen con el Ctrl izquierdo).
4. Idioma en que va a dictar (`es` por defecto).

## Una cosa que hay que mirar: el dictado rápido de Claude
La app de Claude tiene un dictado propio («quick write», en pruebas desde diciembre de 2026) que usa **por defecto la misma tecla**: Command derecha en Mac y Ctrl derecho en Windows.
En Claude: Settings > Desktop app > «Dictate anywhere». Si está encendido, pide a la persona que lo apague o que le ponga otra tecla. Ayuda oficial: https://support.claude.com/en/articles/18981055-use-quick-write-in-claude-desktop

## Instalar en Mac
Pide permiso antes de instalar y antes de descargar (el modelo ocupa 740 MB).
1. Handy: `brew install --cask handy`. Sin Homebrew: el `.dmg` de https://github.com/cjpais/Handy/releases/latest (`uname -m`: arm64 → aarch64; x86_64 → x64).
2. Hammerspoon: `brew install --cask hammerspoon`, o desde https://www.hammerspoon.org
3. Abre Handy unos 10 segundos para que cree sus ajustes y ciérralo (menú de Handy > Salir).
4. Modelo:
   ```bash
   M="$HOME/Library/Application Support/com.pais.handy/models"; mkdir -p "$M"
   curl -L -C - -o "$M/parakeet-ultra-Q8_0.gguf" https://huggingface.co/handy-computer/parakeet-ultra-gguf/resolve/39eeb55181f0d354fd934f06e92fd8d5037fed8e/parakeet-ultra-Q8_0.gguf
   shasum -a 256 "$M/parakeet-ultra-Q8_0.gguf"   # 007a59761e9258779f189df396b50d12b83bb5b79e66df4b955c230d2f2a0a59
   ```
5. `bash scripts/mac/instalar.sh command app es`
6. Permisos, dalos tú controlando el ordenador (la persona aprueba el control y pone su huella o contraseña; si algo no lo puedes pulsar, abre la pantalla y di el nombre exacto): en Ajustes del Sistema > Privacidad y seguridad, **Micrófono** (Handy) y **Accesibilidad** (Handy y Hammerspoon). En macOS recientes la lista puede llamarse «Anulación de las protecciones del sistema y las apps».
7. Si Hammerspoon está abierto: su menú > Reload Config. Abre Handy.

## Instalar en Windows
La app de Claude de Windows puede guardar lo que instala o cambia en una copia privada que Handy no ve. Por eso en Windows lanza estas órdenes tú, pero **en la pestaña Terminal del panel de la app**, que está fuera de esa copia (no desde tu propia herramienta de órdenes ni con `Start-Process`). Si no puedes usar esa pestaña, da las órdenes a la persona para que las pegue en una PowerShell abierta desde el menú Inicio y te copie lo que salga. Cada una en su línea; no uses `&&`.
Si no tiene tecla Ctrl derecho, para y díselo antes de instalar nada.

1. `winget install -e --id cjpais.Handy --source winget`
   Si da `0x800704c7`, Windows pide permiso de administrador para un componente gráfico: si ya existen `vulkan-1.dll` y `vcruntime140.dll` en `C:\Windows\System32`, repite con `--skip-dependencies`.
2. `winget install -e --id AutoHotkey.AutoHotkey --source winget`
3. Abre Handy unos 10 segundos y ciérralo del todo.
4. El modelo (740 MB), tres órdenes:
   ```powershell
   New-Item -ItemType Directory -Force "$env:APPDATA\com.pais.handy\models" | Out-Null
   curl.exe -L -C - -o "$env:APPDATA\com.pais.handy\models\parakeet-ultra-Q8_0.gguf" https://huggingface.co/handy-computer/parakeet-ultra-gguf/resolve/39eeb55181f0d354fd934f06e92fd8d5037fed8e/parakeet-ultra-Q8_0.gguf
   (Get-FileHash "$env:APPDATA\com.pais.handy\models\parakeet-ultra-Q8_0.gguf").Hash
   ```
   La huella tiene que ser la misma que en Mac (da igual en mayúsculas).
5. `powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\.claude\skills\dictar-con-una-tecla\scripts\windows\instalar.ps1" -Tecla RCtrl -Modo app -Idioma es`
6. Configuración > Privacidad y seguridad > Micrófono: activado, también «Permitir que las aplicaciones de escritorio accedan».

## Comprobar (siempre, antes de decir que está)
1. Mac: `bash scripts/mac/comprobar.sh`. Windows, en esa misma terminal: `powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\.claude\skills\dictar-con-una-tecla\scripts\windows\comprobar.ps1"`.
2. La persona abre un bloc de notas, pulsa la tecla, dice «esto es una prueba», vuelve a pulsar. Tiene que salir escrito.
3. En modo `app`, lo mismo dentro de Claude (y de ChatGPT si lo usa): se enciende el micro de la app y el segundo toque lo apaga.
No digas que funciona hasta ver el texto escrito.

## Si no escribe
| Síntoma | Qué mirar |
|---|---|
| La tecla no hace nada | ¿Handy y Hammerspoon (Windows: el guion) están abiertos? |
| Graba pero no aparece el texto | Permiso de Accesibilidad (Mac). En Handy, prueba otro «Paste Method». El texto queda también en el portapapeles: pégalo. |
| No oye | Ajustes del sistema > Sonido: el micrófono elegido. En Handy > Settings > General, refresca. |
| Permisos dados y sigue igual (Mac, tras actualizar) | Quita Handy de la lista de Accesibilidad y vuelve a añadirlo. |
| Mac: Handy se queda en el paso de Accesibilidad | Fallo conocido y abierto: https://github.com/cjpais/Handy/issues/2546 |
| Windows: no escribe en un programa abierto como administrador | Handy tiene que abrirse también como administrador. |
| Claude o ChatGPT delante y avisa de que no encuentra el micro | Abre un chat. Si han cambiado el nombre del botón, añádelo a la lista del guion. |

## Deshacer
Cierra Handy. Mac: `bash scripts/mac/deshacer.sh` y Reload Config. Windows, en esa misma terminal: `powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\.claude\skills\dictar-con-una-tecla\scripts\windows\deshacer.ps1"`.
Los programas y el modelo se quedan; si la persona quiere quitarlos, se desinstalan aparte.
