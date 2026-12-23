#!/bin/bash
# Quita la tecla y devuelve los ajustes de Handy a como estaban. No desinstala ningún programa.
set -eu
HS="$HOME/.hammerspoon"
AJUSTES="$HOME/Library/Application Support/com.pais.handy/settings_store.json"
if [ -f "$AJUSTES.antes-del-dictado" ]; then
  if pgrep -x handy >/dev/null 2>&1 || pgrep -x Handy >/dev/null 2>&1; then echo "Cierra Handy y repite."; exit 1; fi
  cp "$AJUSTES.antes-del-dictado" "$AJUSTES"; rm "$AJUSTES.antes-del-dictado"; echo "Ajustes de Handy como antes."
fi
if [ -f "$HS/init.lua" ]; then
  sed -i.tmp '/-- dictado-una-tecla (inicio)/,/-- dictado-una-tecla (fin)/d' "$HS/init.lua"; rm "$HS/init.lua.tmp"
fi
for f in tecla.lua tecla_config.lua; do
  rm -f "$HS/$f"
  if [ -f "$HS/$f.antes-del-dictado" ]; then mv "$HS/$f.antes-del-dictado" "$HS/$f"; fi
done
echo "Tecla quitada. Menú de Hammerspoon > Reload Config."
