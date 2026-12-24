. "$PSScriptRoot\comun.ps1"
Cabecera
$zip = 'https://github.com/6grados-es/sops-paquetes/raw/main/zip/limpiar-skills.zip'

function Vuelta([string]$dir, [string]$etiqueta) {
  Write-Host "######## $etiqueta · descarga en $dir · usuario $env:USERPROFILE"
  $skill = Join-Path $env:USERPROFILE '.claude\skills\repasar-skills'
  Orden 'node -v' -En $dir
  Bajar $zip 'limpiar-skills.zip' $dir
  Orden 'node limpiar-skills/instalar.mjs' -En $dir -Contiene 'Instalada:'
  Si-No-Instalo (Join-Path $dir 'limpiar-skills\skills\repasar-skills') $skill
  Orden "node `"$PSScriptRoot\datos.mjs`" `"$env:USERPROFILE`"" -Titulo "$etiqueta · (prueba) crear skills y un chat inventados" -En $dir
  $proy = Join-Path $env:USERPROFILE 'Trabajo de Iñaki'; New-Item -ItemType Directory -Force $proy | Out-Null
  $g = "`"$skill\scripts\repasar.mjs`""
  Orden "node $g copia" -En $proy
  Orden "node $g inventario" -En $proy -Contiene 'presupuestos'
  Orden "node $g usos" -En $proy -Contiene 'presupuestos'
  Orden "node $g llamadas" -En $proy
  Orden "node $g apagar ofertas-viejas=name-only" -En $proy
  Orden "node $g apagar ofertas-viejas=name-only --si" -En $proy
  Orden "node $g inventario" -Titulo "$etiqueta · el inventario marca «ya en» la apagada" -En $proy -Contiene 'ya en'
  Orden "node $g inventario --json" -En $proy -Contiene 'Úsala'
  Orden "node $g preparar presupuestos" -En $proy
  $cop = Get-ChildItem (Join-Path $env:USERPROFILE '.claude\repaso-skills') -Recurse -Filter SKILL.md | Where-Object { $_.FullName -notmatch '\\copias\\' -and $_.FullName -match 'presupuestos' } | Select-Object -First 1
  Comprueba "$etiqueta · preparar deja una copia de trabajo" { "$($cop.FullName)"; [bool]$cop }
  if ($cop) {
    $txt = Leer $cop.FullName
    $txt = $txt -replace '(?m)^description: .*$', 'description: Presupuestos de reforma. «hazme el presupuesto», «cuánto cuesta el baño», «prepara la oferta». Nunca lo envíes sin mi sí.'
    [IO.File]::WriteAllText($cop.FullName, $txt)
  }
  Orden "node $g frenos presupuestos" -En $proy
  Orden "node $g inventario --json --con-copias" -En $proy -Contiene 'Presupuestos de reforma'
  Orden "node $g aplicar presupuestos --si" -En $proy
  Comprueba "$etiqueta · la descripción nueva queda con tildes bien" { $txt = Leer (Join-Path $env:USERPROFILE '.claude\skills\presupuestos\SKILL.md'); ($txt -split "`n")[2]; $txt.Contains('cuánto cuesta el baño') -and $txt.Contains('Nunca lo envíes') }
  Orden "node $g tope fijar" -En $proy
  Orden "node $g tope" -En $proy -Espera 0, 1
  Orden "node $g deshacer" -En $proy
  Comprueba "$etiqueta · deshacer devuelve la descripción original" { (Leer (Join-Path $env:USERPROFILE '.claude\skills\presupuestos\SKILL.md')).Contains('Prepara presupuestos de reforma') }
  Orden "node $g deshacer" -Titulo "$etiqueta · segundo deshacer (vuelve a encender la apagada)" -En $proy
  Comprueba "$etiqueta · la apagada vuelve a estar encendida" { $a = Leer (Join-Path $env:USERPROFILE '.claude\settings.json'); "settings.json: $a"; $a -notmatch 'name-only' }
  Comprueba "$etiqueta · cambios.json queda en repaso-skills (para «deshaz el repaso»)" { $f = "$env:USERPROFILE\.claude\repaso-skills\cambios.json"; $f; Test-Path -LiteralPath $f }
  Orden "node $g inventario --proyecto `"$proy`"" -En $dir
  Orden 'node limpiar-skills/instalar.mjs' -Titulo "$etiqueta · instalar encima" -En $dir -Contiene 'Ya la tenías'
  Orden 'powershell -ExecutionPolicy Bypass -File instalar.ps1' -En (Join-Path $dir 'limpiar-skills') -Contiene 'Instalada:'
}
$casa = $env:USERPROFILE
Usuario (Join-Path $T 'u'); Vuelta $Des 'vuelta 1'
Usuario (Join-Path $Raro 'usuario María Ibáñez'); Vuelta $Raro 'vuelta 2 (espacios y tildes)'
Usuario $casa
Instalar-Combinaciones 'limpiar-skills' @((Get-Command node).Source, $env:NODE_PREVIO)
Fin
