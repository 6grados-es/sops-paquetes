. "$PSScriptRoot\comun.ps1"
Cabecera
$zip = 'https://github.com/6grados-es/sops-paquetes/raw/main/zip/tu-ia.zip'
# Claude Code como lo instala quien no lo tiene (sin entrar en ninguna cuenta)
Orden 'irm https://claude.ai/install.ps1 | iex' -Titulo 'instalar Claude Code: irm https://claude.ai/install.ps1 | iex' -Segundos 300
Orden '$env:Path = [Environment]::GetEnvironmentVariable(''Path'',''Machine'') + '';'' + [Environment]::GetEnvironmentVariable(''Path'',''User'') + '';'' + $env:USERPROFILE + ''\.local\bin''; claude --version' -Titulo 'recargar el PATH con la orden del encargo y claude --version' -Contiene 'Claude Code'
Orden '$env:Path = [Environment]::GetEnvironmentVariable(''Path'',''Machine'') + '';'' + [Environment]::GetEnvironmentVariable(''Path'',''User'') + '';'' + $env:USERPROFILE + ''\.local\bin''; claude auth status' -Titulo 'claude auth status sin sesión: dice loggedIn false' -Espera 0, 1 -Contiene 'loggedIn'
$env:Path += ";$env:USERPROFILE\.local\bin"

function Vuelta([string]$dir, [string]$etiqueta, [int]$puerto) {
  Write-Host "######## $etiqueta · descarga en $dir · usuario $env:USERPROFILE"
  $ia = Join-Path $env:USERPROFILE 'MiIA'
  Orden 'node --version' -En $dir
  Bajar $zip 'tu-ia.zip' $dir
  Comprueba "$etiqueta · los nombres con tildes del ZIP salen bien" { $n = Get-ChildItem -LiteralPath (Join-Path $dir 'tu-ia\ejemplo\material') | ForEach-Object Name; $n; ($n -contains 'Guía de riego.pdf') -and ($n -contains 'Guía de pedidos, envíos y devoluciones.pdf') }
  Orden 'node instalar.mjs' -En (Join-Path $dir 'tu-ia') -Contiene 'Listo en' -Segundos 300
  if (-not (Test-Path -LiteralPath "$ia\node_modules")) {
    Write-Host '(prueba) el instalador no acabó; se copia a mano y se hace npm install para seguir probando'
    New-Item -ItemType Directory -Force $ia | Out-Null
    foreach ($x in 'ia.mjs', 'lib', 'publico', 'web-plantilla', 'package.json') { Copy-Item -LiteralPath (Join-Path $dir "tu-ia\$x") -Destination $ia -Recurse -Force }
    foreach ($x in 'material', 'preguntas.md', 'ajustes.json', 'privados.txt') { Copy-Item -LiteralPath (Join-Path $dir "tu-ia\ejemplo\$x") -Destination $ia -Recurse -Force }
    Orden 'npm.cmd install --omit=dev --omit=optional --no-audit --no-fund' -En $ia -Segundos 300
  }
  Orden 'node ia.mjs preparar' -Titulo "$etiqueta · node ia.mjs preparar (para en el teléfono falso)" -En $ia -Espera 2 -Contiene 'PARO'
  Orden 'node ia.mjs preparar --vistos' -Titulo "$etiqueta · preparar --vistos sin sesión de Claude: avisa y se entiende" -En $ia -Espera 1
  Orden 'node ia.mjs preparar --vistos --sin-dibujos' -Titulo "$etiqueta · (prueba) preparar sin mirar dibujos" -En $ia -Contiene 'Listo:'
  $env:PUERTO = "$puerto"
  $p = Fondo 'node' 'ia.mjs' $ia
  $u = "http://localhost:$puerto"
  Web "$u/" -Titulo "$etiqueta · node ia.mjs: la pantalla en el puerto $puerto"
  Web "$u/api/ia?r=inicio" @('nombre') -Titulo "$etiqueta · datos de inicio"
  $j = $null; try { $j = Get-Content -Raw -Encoding UTF8 "$ia\corpus\indice.json" | ConvertFrom-Json } catch {}
  $d = $j.docs | Where-Object { $_.titulo -like '*riego*' } | Select-Object -First 1
  Web "$u/api/ia?r=trozo&id=$([uri]::EscapeDataString($d.id))" @('riego') -Titulo "$etiqueta · la cita abre su página ($($d.id))"
  Web "$u/api/ia?r=trozo&id=$([uri]::EscapeDataString($d.id))&pdf=1" @('%PDF') -Titulo "$etiqueta · la página suelta en PDF" -SinCharset -Binario
  Web "$u/pdfjs/pdf.min.mjs" -Titulo "$etiqueta · pdfjs" -SinCharset
  Parar $p; $env:PUERTO = $null
  Orden 'node ia.mjs preguntar "¿Cada cuánto riego la lavanda?"' -Titulo "$etiqueta · preguntar sin sesión de Claude: avisa y se entiende" -En $ia -Espera 1
  Orden 'node ia.mjs examen --solo 3' -Titulo "$etiqueta · examen --solo 3 sin sesión de Claude" -En $ia -Espera 0, 1
  Orden 'node ia.mjs cliente "Prueba"' -En $ia -Contiene 'guardado en'
  Orden 'node ia.mjs cliente "José Muñoz"' -En $ia -Contiene 'josé-muñoz.txt'
  Orden 'node ia.mjs publicar' -En $ia -Contiene 'Web montada'
  Comprueba "$etiqueta · web/ lleva páginas, pdfjs y la api" { (Test-Path -LiteralPath "$ia\web\api\ia.js") -and (Test-Path -LiteralPath "$ia\web\public\pdfjs\pdf.min.mjs") -and @(Get-ChildItem "$ia\web\datos\paginas" -Recurse -Filter *.pdf).Count -gt 0 }
  Orden '& $env:NODE_PREVIO ia.mjs publicar' -Titulo "$etiqueta · node ia.mjs publicar con Node 22" -En $ia -Contiene 'Web montada'
  Orden 'node ia.mjs baja "José Muñoz"' -En $ia -Contiene 'dado de baja'
  Add-Content -LiteralPath "$ia\privados.txt" -Value 'Begona'
  Orden 'node instalar.mjs' -Titulo "$etiqueta · instalar encima" -En (Join-Path $dir 'tu-ia') -Contiene 'Ya la tenías' -Segundos 300
  Comprueba "$etiqueta · instalar encima no pisa privados, material ni códigos" { ((Leer "$ia\privados.txt") -match 'Begona') -and (Test-Path -LiteralPath "$ia\codigos\prueba.txt") }
  Orden 'powershell -ExecutionPolicy Bypass -File instalar.ps1' -En (Join-Path $dir 'tu-ia') -Segundos 300
  Orden 'npx.cmd --version' -En $ia
}
$casa = $env:USERPROFILE
Usuario (Join-Path $T 'u'); Vuelta $Des 'vuelta 1' 4812
Usuario (Join-Path $Raro 'usuario María Ibáñez'); Vuelta $Raro 'vuelta 2 (espacios y tildes)' 4813
Usuario $casa
Orden 'npx --version' -Titulo 'npx con la política de un Windows recién puesto (Restricted): falla, por eso el encargo dice npx.cmd' -Restringida -Espera 1
Orden 'npx.cmd --version' -Titulo 'npx.cmd con la política Restricted' -Restringida
Instalar-Combinaciones 'tu-ia' @((Get-Command node).Source, $env:NODE_PREVIO)
Prueba-Winget 'winget install --id OpenJS.NodeJS.LTS -e --source winget'
Fin
