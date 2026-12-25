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
