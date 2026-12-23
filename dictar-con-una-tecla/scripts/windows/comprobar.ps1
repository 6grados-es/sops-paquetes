# Mira si todo esta en su sitio. No cambia nada.
# Lanzalo desde una PowerShell abierta desde el menu Inicio.
function Ver([bool]$bien, [string]$que) { if ($bien) { "OK   $que" } else { "MAL  $que" } }
$dir = Join-Path $env:USERPROFILE 'dictado-una-tecla'
$aj = Join-Path $env:APPDATA 'com.pais.handy\settings_store.json'
Ver ([bool](Get-Process handy -ErrorAction SilentlyContinue)) 'Handy abierto'
Ver ([bool](Get-Process AutoHotkey64 -ErrorAction SilentlyContinue)) 'Guion de la tecla abierto'
Ver (Test-Path (Join-Path $dir 'dictado.ahk')) 'Guion de la tecla en su carpeta'
Ver ((Test-Path $aj) -and ((Get-Content -Raw $aj) -match '"f23"')) 'Handy escucha F23'
$m = Get-ChildItem -Recurse -Filter 'parakeet-ultra-Q8_0.gguf' (Join-Path $env:APPDATA 'com.pais.handy'), (Join-Path $env:USERPROFILE '.cache\huggingface') -ErrorAction SilentlyContinue | Where-Object Length -gt 700MB
Ver ([bool]$m) 'Modelo Parakeet Ultra entero'
Ver ([bool](Get-PnpDevice -Class AudioEndpoint -Status OK -ErrorAction SilentlyContinue)) 'Windows ve un dispositivo de audio'
if (Test-Path (Join-Path $dir 'tecla.log')) { 'Ultimas pulsaciones:'; Get-Content (Join-Path $dir 'tecla.log') -Tail 4 }
