# instalar-windows.ps1 (solo ASCII: PowerShell 5.1 lee mal las tildes de un .ps1)
#   powershell -ExecutionPolicy Bypass -File instalar-windows.ps1                                 deja la skill en tu Claude
#   powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Conectar [-Carpeta <ruta>]     conecta tu carpeta Cerebro
#   powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Desconectar                    quita el bloque (con copia)
# No necesita Node ni Python. No borra nada: antes de cambiar tu CLAUDE.md guarda una copia al lado.
param([switch]$Conectar, [switch]$Desconectar, [string]$Carpeta)
$ErrorActionPreference = 'Stop'

$casa = if ($env:USERPROFILE) { $env:USERPROFILE } else { $HOME }
$base = Join-Path $casa '.claude'
$destino = Join-Path (Join-Path $base 'skills') 'el-cerebro-de-claude'
$utf8 = New-Object System.Text.UTF8Encoding($false, $true)

$general = Join-Path $base 'CLAUDE.md'

# Lee tu archivo general; si no esta en UTF-8, para sin tocarlo.
function Leer-General {
  if (-not (Test-Path -LiteralPath $general)) { return $null }
  try {
    $bytes = [IO.File]::ReadAllBytes($general)
    $lector = New-Object IO.StreamReader((New-Object IO.MemoryStream(, $bytes)), $utf8, $true)
    return $lector.ReadToEnd()
  } catch {
    Write-Host "Tu archivo $general no esta guardado en UTF-8. No lo toco: pide a Claude que lo pase a UTF-8 (con copia) y repite."
    exit 4
  }
}
# El texto sin la seccion '## Mi cerebro' (solo ese titulo exacto, o seguido de un parentesis).
# Lo que va entre ``` no cuenta como titulo.
function Sin-Bloque($t) {
  $resto = New-Object System.Collections.Generic.List[string]
  $dentro = $false; $valla = $false
  if ($t) {
    foreach ($linea in ($t -split "`r?`n")) {
      if ($linea -match '^\s*(```|~~~)') { $valla = -not $valla }
      if (-not $valla -and $linea -cmatch '^## Mi cerebro[ \t]*(\(.*)?$') { $dentro = $true; continue }
      if ($dentro -and -not $valla -and $linea -match '^(#|##) ') { $dentro = $false }
      if (-not $dentro) { $resto.Add($linea) }
    }
  }
  return ($resto -join "`n").TrimEnd()
}
function Copiar-General {
  $sello = Get-Date -Format 'yyyyMMdd-HHmmss'
  $copia = "$general.copia-$sello"
  $i = 1
  while (Test-Path -LiteralPath $copia) { $i++; $copia = "$general.copia-$sello-$i" }
  Copy-Item -LiteralPath $general -Destination $copia
  Write-Host "Copia de como estaba: $copia"
}

if ($Desconectar) {
  $antes = Leer-General
  if (-not $antes -or $antes -cnotmatch '(?m)^## Mi cerebro[ \t]*(\(.*)?\r?$') { Write-Host 'No estabas conectado. No he cambiado nada.'; exit 0 }
  $fin = if ($antes.Contains("`r`n")) { "`r`n" } else { "`n" }
  $texto = Sin-Bloque $antes
  Copiar-General
  $nuevo = if ($texto) { "$texto`n".Replace("`n", $fin) } else { '' }
  [IO.File]::WriteAllText($general, $nuevo, $utf8)
  Write-Host 'Desconectado. Tu carpeta Cerebro no se toca.'
  exit 0
}

# 1. La skill.
if ($PSScriptRoot -ne $destino) {
  New-Item -ItemType Directory -Force -Path $destino | Out-Null
  foreach ($f in 'SKILL.md', 'bloque-mi-cerebro.md', 'instalar-mac.sh', 'instalar-windows.ps1') {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $f) -Destination (Join-Path $destino $f) -Force
  }
  Write-Host "Skill instalada en: $destino"
}
if (-not $Conectar) { exit 0 }

# 2. Donde esta la carpeta Cerebro.
function Es-Cerebro($d) {
  (Test-Path -LiteralPath (Join-Path $d 'CLAUDE.md')) -and (Test-Path -LiteralPath (Join-Path $d 'INDICE.md')) -and (Test-Path -LiteralPath (Join-Path $d 'fichas'))
}
if (-not $Carpeta) {
  $sitios = @($env:OneDrive, $env:OneDriveConsumer, $env:OneDriveCommercial)
  foreach ($letra in 'G', 'H', 'I', 'J', 'K') { foreach ($u in 'Mi unidad', 'My Drive') { $sitios += "${letra}:\$u" } }
  foreach ($u in 'iCloudDrive', 'iCloud Drive', 'Mi unidad', 'My Drive', 'Google Drive', 'Documents', 'Desktop') { $sitios += (Join-Path $casa $u) }
  $sitios += [Environment]::GetFolderPath('MyDocuments')
  $sitios += [Environment]::GetFolderPath('Desktop')
  $sitios += $casa
  $hay = @()
  foreach ($s in $sitios) {
    if (-not $s -or -not (Test-Path -LiteralPath $s)) { continue }
    $d = Join-Path $s 'Cerebro'
    if ((Es-Cerebro $d) -and ($hay -notcontains $d)) { $hay += $d }
  }
  if ($hay.Count -eq 0) {
    Write-Host 'No encuentro tu carpeta Cerebro. Primero hay que crearla con su instalador (paso B del encargo).'
    Write-Host 'Si ya la tienes en otro sitio, repite con: -Conectar -Carpeta "<ruta>"'
    exit 2
  }
  if ($hay.Count -gt 1) {
    Write-Host 'Hay mas de una carpeta Cerebro:'
    $hay | ForEach-Object { Write-Host "  $_" }
    Write-Host 'Elige una y repite con: -Carpeta "<ruta>"'
    exit 3
  }
  $Carpeta = $hay[0]
}
if (-not (Es-Cerebro $Carpeta)) { Write-Host "En $Carpeta no hay un cerebro (CLAUDE.md, INDICE.md y fichas). No toco nada."; exit 2 }
$Carpeta = (Resolve-Path -LiteralPath $Carpeta).ProviderPath

if ($Carpeta.Contains('#')) { Write-Host 'La ruta lleva el signo # y con el Claude no la carga: cambia el nombre de esa carpeta. No toco nada.'; exit 2 }

# 3. El bloque en el archivo general. Barras hacia delante y, en la linea del @, una \ delante de cada espacio.
$ruta = $Carpeta.Replace('\', '/')
$bloque = [IO.File]::ReadAllText((Join-Path $destino 'bloque-mi-cerebro.md'), $utf8)
$bloque = $bloque.Replace('{{RUTA_AT}}', $ruta.Replace(' ', '\ ')).Replace('{{RUTA}}', $ruta).Replace("`r`n", "`n").TrimEnd()

$antes = Leer-General
$fin = if ($antes -and $antes.Contains("`r`n")) { "`r`n" } else { "`n" }
$texto = Sin-Bloque $antes
if (([regex]::Matches($texto, '(?m)^\s*(```|~~~)')).Count % 2) {
  Write-Host "Tu $general tiene un bloque de codigo (tres comillas) sin cerrar: el bloque nuevo quedaria dentro. No toco nada; cierralo y repite."
  exit 4
}
$nuevo = if ($texto) { "$texto`n`n$bloque`n" } else { "$bloque`n" }
$nuevo = $nuevo.Replace("`n", $fin)

if ($antes -ceq $nuevo) { Write-Host "Ya estaba conectado a: $Carpeta. No he cambiado nada."; exit 0 }
if ($null -ne $antes) {
  Copiar-General
  if ($antes -cmatch '(?m)^## Mi cerebro') { Write-Host 'He cambiado la seccion Mi cerebro que tenias; si llevaba lineas tuyas, estan en la copia.' }
}
[IO.File]::WriteAllText($general, $nuevo, $utf8)
Write-Host "Conectado. Todos los chats nuevos leeran: $Carpeta"
Write-Host 'Para comprobarlo: abre un chat nuevo en OTRA carpeta y escribe /context all'
