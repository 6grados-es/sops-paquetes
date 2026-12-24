#!/bin/sh
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Falta Node: instalalo desde https://nodejs.org y vuelve a lanzar esto."; exit 1; }
node instalar.mjs
