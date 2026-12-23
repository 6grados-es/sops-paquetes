# Pone la tecla en Windows. Handy y AutoHotkey v2 tienen que estar ya instalados.
# Lanzalo desde una PowerShell abierta desde el menu Inicio, no desde la app de Claude.
# Uso: .\instalar.ps1 -Tecla RCtrl -Modo app -Idioma es
param(
  [ValidateSet('RCtrl','copilot')][string]$Tecla = 'RCtrl',
  [ValidateSet('app','handy')][string]$Modo = 'app',
  [string]$Idioma = 'es'
)
$ErrorActionPreference = 'Stop'
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$dir = Join-Path $env:USERPROFILE 'dictado-una-tecla'
$ahk = Join-Path $env:LOCALAPPDATA 'Programs\AutoHotkey\v2\AutoHotkey64.exe'
if (-not (Test-Path $ahk)) { $ahk = Join-Path $env:ProgramFiles 'AutoHotkey\v2\AutoHotkey64.exe' }
if (-not (Test-Path $ahk)) { throw 'No encuentro AutoHotkey v2. Instalalo: winget install -e --id AutoHotkey.AutoHotkey' }
$handy = Join-Path $env:LOCALAPPDATA 'Handy\handy.exe'
if (-not (Test-Path $handy)) { $handy = Join-Path $env:ProgramFiles 'Handy\handy.exe' }
if (-not (Test-Path $handy)) { throw 'No encuentro Handy. Instalalo: winget install -e --id cjpais.Handy' }
Stop-Process -Name handy -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1
& (Join-Path $aqui 'ajustes-handy.ps1') -Idioma $Idioma
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Copy-Item (Join-Path $aqui 'dictado.ahk') (Join-Path $dir 'dictado.ahk') -Force
Set-Content -Path (Join-Path $dir 'config.ini') -Encoding ASCII -Value "[dictado]`r`ntecla=$Tecla`r`nmodo=$Modo"
& $ahk /ErrorStdOut /validate (Join-Path $dir 'dictado.ahk')
# Una tarea por programa: una sola esperaria a que acabe el primero
$cuando = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$cuando.Delay = 'PT20S'
$a1 = New-ScheduledTaskAction -Execute $handy
$a2 = New-ScheduledTaskAction -Execute $ahk -Argument ('"' + (Join-Path $dir 'dictado.ahk') + '"')
$s = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero)
Register-ScheduledTask -TaskName 'Dictado Handy' -Action $a1 -Trigger $cuando -Settings $s -Force | Out-Null
Register-ScheduledTask -TaskName 'Dictado Tecla' -Action $a2 -Trigger $cuando -Settings $s -Force | Out-Null
Start-ScheduledTask -TaskName 'Dictado Handy'
Start-ScheduledTask -TaskName 'Dictado Tecla'
Write-Output "Puesto: tecla $Tecla, modo $Modo, idioma $Idioma."
