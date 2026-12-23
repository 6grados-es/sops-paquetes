#!/bin/bash
# Mira si todo está en su sitio. No cambia nada.
MAL=0
ok() { echo "✔ $1"; }
no() { echo "✘ $1"; MAL=1; }
HS="$HOME/.hammerspoon"
AJUSTES="$HOME/Library/Application Support/com.pais.handy/settings_store.json"
MODELO="parakeet-ultra-Q8_0.gguf"
if [ -d /Applications/Handy.app ] || [ -d "$HOME/Applications/Handy.app" ]; then ok "Handy instalado"; else no "Handy no está en Aplicaciones"; fi
if [ -d /Applications/Hammerspoon.app ] || [ -d "$HOME/Applications/Hammerspoon.app" ]; then ok "Hammerspoon instalado"; else no "Hammerspoon no está en Aplicaciones"; fi
if find "$HOME/Library/Application Support/com.pais.handy/models" "$HOME/.cache/huggingface/hub" -name "$MODELO" -size +700000k 2>/dev/null | grep -q .; then ok "Modelo Parakeet Ultra entero"; else no "Falta el modelo Parakeet Ultra (o está a medias)"; fi
if [ -f "$AJUSTES" ] && grep -q '"f18"' "$AJUSTES"; then ok "Handy escucha F18"; else no "Handy no está en F18"; fi
if [ -f "$HS/tecla.lua" ] && grep -q "dictado-una-tecla" "$HS/init.lua" 2>/dev/null; then ok "La tecla está puesta en Hammerspoon"; else no "La tecla no está puesta"; fi
if pgrep -x handy >/dev/null 2>&1 || pgrep -x Handy >/dev/null 2>&1; then ok "Handy abierto"; else no "Handy cerrado: ábrelo"; fi
if pgrep -x Hammerspoon >/dev/null 2>&1; then ok "Hammerspoon abierto"; else no "Hammerspoon cerrado: ábrelo"; fi
echo "Los permisos (Micrófono y Accesibilidad) se prueban pulsando la tecla y hablando."
exit $MAL
