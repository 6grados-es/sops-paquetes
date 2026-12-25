Guarda una copia antes de empezar

No escribes ninguna orden: se lo pides a tu Claude.
«Antes de tocar nada, guarda una copia de esta carpeta con git, sin subirla a ningún sitio. Si es mi carpeta personal, no estás en una rama o hay una unión de cambios a medias, para y dímelo. Antes de añadir nada, pon en .gitignore las líneas .env*, *.env, !.env.example, node_modules/ y .DS_Store, y saca del seguimiento, sin borrarlos, los que git ya siguiera. Si git no tiene mi nombre o mi correo, pregúntamelos. Guárdala como «Copia antes de empezar» y enséñame su código.»

Lo que lanza tu Claude en Mac:
```sh
git --version >/dev/null 2>&1 || { echo "PARA: falta git; instálalo."; exit 1; }
top=$(git rev-parse --show-toplevel 2>/dev/null) && cd "$top"
yo=$(cd "$HOME" && pwd -P)
[ "$(pwd -P)" != "$yo" ] || { echo "PARA: es tu carpeta personal; abre la del proyecto."; exit 1; }
[ -d .git ] || [ -n "$top" ] || git init -q -b main
git symbolic-ref -q HEAD >/dev/null || { echo "PARA: no estás en ninguna rama."; exit 1; }
[ -z "$(git ls-files -u)" ] || { echo "PARA: hay una unión de cambios a medias."; exit 1; }
git config user.name >/dev/null || git config user.name "${NOMBRE:?pregunta su nombre}" || exit 1
git config user.email >/dev/null || git config user.email "${CORREO:?pregunta su correo}" || exit 1
for l in '.env*' '*.env' '!.env.example' 'node_modules/' '.DS_Store'; do
  grep -qxF -e "$l" .gitignore 2>/dev/null || printf '\n%s' "$l" >> .gitignore
done
git rm -r -q -f --cached --ignore-unmatch -- \
  '.env*' '*/.env*' '*.env' '*node_modules/*' ':(exclude)*.env.example' || exit 1
git add -A || exit 1
if ! git rev-parse -q --verify HEAD >/dev/null || ! git diff --cached --quiet; then
  git commit -q --allow-empty -m "Copia antes de empezar" || exit 1
fi
echo "COPIA GUARDADA"
git --no-pager log --oneline -n 1
```

Lo que lanza tu Claude en Windows (PowerShell):
```powershell
& {
  if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'PARA: falta git; instálalo.' }
  $top = git rev-parse --show-toplevel 2>$null
  if ($top) { Set-Location -LiteralPath $top }
  if ((Get-Location).Path -eq $HOME) { throw 'PARA: es tu carpeta personal; abre la del proyecto.' }
  if (-not $top) { git init -q -b main }
  if (-not (git symbolic-ref -q HEAD)) { throw 'PARA: no estás en ninguna rama.' }
  if (git ls-files -u) { throw 'PARA: hay una unión de cambios a medias.' }
  if (-not (git config user.name)) {
    if (-not $env:NOMBRE) { throw 'Pregunta su nombre' }
    git config user.name "$env:NOMBRE"
  }
  if (-not (git config user.email)) {
    if (-not $env:CORREO) { throw 'Pregunta su correo' }
    git config user.email "$env:CORREO"
  }
  $lineas = '.env*', '*.env', '!.env.example', 'node_modules/', '.DS_Store'
  $faltan = $lineas | Where-Object { -not (Test-Path .gitignore) -or (Get-Content .gitignore) -cnotcontains $_ }
  if ($faltan) { Add-Content .gitignore (@('') + $faltan) -Encoding ascii }
  git rm -r -q -f --cached --ignore-unmatch -- `
    '.env*' '*/.env*' '*.env' '*node_modules/*' ':(exclude)*.env.example'
  if ($LASTEXITCODE) { throw 'PARA: no se han podido apartar las claves.' }
  git add -A
  if ($LASTEXITCODE) { throw 'PARA: no se ha podido preparar la copia.' }
  git rev-parse -q --verify HEAD > $null
  $primera = [bool]$LASTEXITCODE
  git diff --cached --quiet
  if ($primera -or $LASTEXITCODE) {
    git commit -q --allow-empty -m 'Copia antes de empezar'
    if ($LASTEXITCODE) { throw 'PARA: la copia no se ha guardado.' }
  }
  'COPIA GUARDADA'
  git --no-pager log --oneline -n 1
}
```

Si sale una ventana para instalar las herramientas de Apple, acéptala y repite. La copia deja fuera tus claves (los archivos .env). Si una clave ya se había subido antes, sigue en el historial: cámbiala.
Hecho cuando tu Claude te enseña el código de «Copia antes de empezar».
