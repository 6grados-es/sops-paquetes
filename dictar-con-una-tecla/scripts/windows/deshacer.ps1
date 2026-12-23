# Quita la tecla y devuelve los ajustes de Handy. No desinstala ningun programa.
# Lanzalo desde una PowerShell abierta desde el menu Inicio.
$dir = Join-Path $env:USERPROFILE 'dictado-una-tecla'
$aj = Join-Path $env:APPDATA 'com.pais.handy\settings_store.json'
Unregister-ScheduledTask -TaskName 'Dictado Handy' -Confirm:$false -ErrorAction SilentlyContinue
Unregister-ScheduledTask -TaskName 'Dictado Tecla' -Confirm:$false -ErrorAction SilentlyContinue
Get-CimInstance Win32_Process -Filter "Name='AutoHotkey64.exe'" -ErrorAction SilentlyContinue | Where-Object CommandLine -like '*dictado.ahk*' | ForEach-Object { Stop-Process -Id $_.ProcessId }
Stop-Process -Name handy -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1
if (Test-Path "$aj.antes-del-dictado") { Copy-Item "$aj.antes-del-dictado" $aj -Force; Remove-Item "$aj.antes-del-dictado" }
if (Test-Path $dir) { Remove-Item $dir -Recurse -Force }
'Tecla quitada y Handy como antes.'
