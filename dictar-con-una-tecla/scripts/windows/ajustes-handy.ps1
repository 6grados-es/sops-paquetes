# Deja los ajustes de Handy como hacen falta, cambiando solo estas claves. Antes, copia.
# Lanzalo desde una PowerShell abierta desde el menu Inicio, no desde la app de Claude, con Handy cerrado.
param(
  [string]$Ruta = (Join-Path $env:APPDATA 'com.pais.handy\settings_store.json'),
  [string]$Idioma = 'es'
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path $Ruta)) { throw "No existe $Ruta. Abre Handy unos 10 segundos, cierralo y repite." }
if (Get-Process handy -ErrorAction SilentlyContinue) { throw 'Handy esta abierto: cierralo del todo y repite.' }
$utf8 = New-Object System.Text.UTF8Encoding $false
$t = [System.IO.File]::ReadAllText($Ruta)
$null = $t | ConvertFrom-Json
if (-not (Test-Path "$Ruta.antes-del-dictado")) { [System.IO.File]::WriteAllText("$Ruta.antes-del-dictado", $t, $utf8) }
function Poner([string]$texto, [string]$clave, [string]$valor) {
  $re = [regex]('"' + $clave + '"\s*:\s*("(?:[^"\\]|\\.)*"|true|false|null|-?[0-9.]+|\[[^\]]*\])')
  $n = $re.Matches($texto).Count
  if ($n -ne 1) { throw "La clave $clave sale $n veces y tiene que salir 1. No cambio nada." }
  return $re.Replace($texto, ('"' + $clave + '": ' + $valor.Replace('$', '$$')), 1)
}
$t = Poner $t 'onboarding_completed' 'true'
$t = Poner $t 'selected_model' '"handy-computer/parakeet-ultra-gguf/parakeet-ultra-Q8_0.gguf"'
$t = Poner $t 'spoken_languages' ('["' + $Idioma + '"]')
$t = Poner $t 'reliable_paste' 'true'
$t = Poner $t 'clipboard_handling' '"copy_to_clipboard"'
$t = Poner $t 'autostart_enabled' 'true'
$t = Poner $t 'paste_method' '"ctrl_v"'
$t = Poner $t 'shortcut_activation' '"toggle"'
# El atajo de grabar va dentro de bindings.transcribe: se cambia solo ese
$re = [regex]'("transcribe"\s*:\s*\{[^{}]*?"current_binding"\s*:\s*)"[^"]*"'
if ($re.Matches($t).Count -ne 1) { throw 'No encuentro el atajo de grabar. No cambio nada.' }
$t = $re.Replace($t, '${1}"f23"', 1)
$null = $t | ConvertFrom-Json
[System.IO.File]::WriteAllText($Ruta, $t, $utf8)
Write-Output "Ajustes de Handy puestos (copia en $Ruta.antes-del-dictado)"
