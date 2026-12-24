. "$PSScriptRoot\comun.ps1"
Cabecera
$zip = 'https://github.com/6grados-es/sops-paquetes/raw/main/zip/calendario-en-tu-app.zip'

function Vuelta([string]$dir, [string]$etiqueta, [int]$puerto) {
  Write-Host "######## $etiqueta · descarga en $dir · usuario $env:USERPROFILE"
  $skill = Join-Path $env:USERPROFILE '.claude\skills\calendario-en-tu-app'
  Orden 'node --version' -En $dir
  Bajar $zip 'calendario-en-tu-app.zip' $dir
  Orden 'node calendario-en-tu-app/instalar.mjs' -En $dir -Contiene 'Instalada:'
  Si-No-Instalo (Join-Path $dir 'calendario-en-tu-app') $skill
  Orden 'node scripts/pruebas/probar.mjs' -En (Join-Path $dir 'calendario-en-tu-app') -Titulo "$etiqueta · node scripts/pruebas/probar.mjs (Google de mentira)" -Segundos 200
  $app = Join-Path $env:USERPROFILE 'mi panel de Begoña'
  New-Item -ItemType Directory -Force $app | Out-Null
  [IO.File]::WriteAllText("$app\index.html", '<!doctype html><html lang="es"><meta charset="utf-8"><title>Panel</title><h1>Panel de Begoña, año nuevo</h1><div data-calendario></div><script src="/api/calendario/pantalla.js"></script></html>')
  $s = "$skill\scripts"
  Orden "node `"$s\poner.mjs`" `"$app`"" -En $dir -Contiene 'Puesto en'
  Orden "node `"$s\preparar.mjs`" direccion" -En $dir -Contiene 'Direcciones pegadas: 0'
  Orden "node `"$s\preparar.mjs`" estado" -En $dir -Contiene 'no hay'
  $desc = Join-Path $env:USERPROFILE 'Downloads'; New-Item -ItemType Directory -Force $desc | Out-Null
  [IO.File]::WriteAllText("$desc\client_secret_inventado.json", '{"web":{"client_id":"inventado.apps.example","client_secret":"inventado","redirect_uris":["http://localhost:4710/api/calendario/vuelta"]}}')
  Orden "node `"$s\preparar.mjs`" llave" -En $dir -Contiene 'Llave guardada'
  Orden "node `"$s\preparar.mjs`" estado" -En $dir -Contiene 'guardada'
  # abrir.cmd tal como lo deja poner.mjs
  $p = Fondo 'cmd.exe' "/c `"`"$app\calendario\abrir.cmd`"`"" $app
  Web "http://localhost:4710/" @('Panel de Begoña, año nuevo') -Titulo "$etiqueta · abrir.cmd: la página de mi aplicación"
  Web "http://localhost:4710/calendario" @('<title>Mi calendario</title>') -Titulo "$etiqueta · /calendario (la pantalla del módulo)" -Espera 5
  Web "http://localhost:4710/api/calendario/pantalla.js" @('Conectar') -Titulo "$etiqueta · pantalla.js"
  Web "http://localhost:4710/api/calendario" -Titulo "$etiqueta · /api/calendario con la llave sin conectar"
  Orden 'node calendario/servidor.mjs --web . ' -En $app -Titulo "$etiqueta · encenderlo dos veces avisa de puerto ocupado" -Espera 1 -Contiene 'ocupado' -Segundos 30
  Write-Host "salida de abrir.cmd:"; Write-Host (Leer $p.salida); Write-Host (Leer $p.errores)
  Parar $p
  $p = Fondo 'node' "calendario\servidor.mjs --puerto $puerto --abrir" $app
  Web "http://localhost:$puerto/" @('Mi calendario') -Titulo "$etiqueta · pantalla sola con --puerto $puerto --abrir"
  Parar $p
  Orden "node `"$s\poner.mjs`" `"$app`" --puerto 4721" -Titulo "$etiqueta · poner.mjs --puerto 4721 (puerto ocupado)" -En $dir -Contiene '--puerto 4721'
  Comprueba "$etiqueta · abrir.cmd recuerda el puerto" { $t = Leer "$app\calendario\abrir.cmd"; $t; $t.Contains('--puerto 4721') }
  $p = Fondo 'cmd.exe' "/c `"`"$app\calendario\abrir.cmd`"`"" $app
  Web "http://localhost:4721/" @('Panel de Begoña, año nuevo') -Titulo "$etiqueta · abrir.cmd responde en el 4721"
  Parar $p; Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object CommandLine -like '*4721*' | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  $pub = Join-Path $env:USERPROFILE 'web publicada'; New-Item -ItemType Directory -Force $pub | Out-Null; [IO.File]::WriteAllText("$pub\vercel.json", '{}')
  Orden "node `"$s\poner.mjs`" `"$pub`"" -En $dir -Espera 3 -Contiene 'PARA'
  Orden "node `"$s\poner.mjs`" `"$pub`" --aunque-este-publicada" -En $dir
  Orden 'node calendario-en-tu-app/instalar.mjs' -Titulo "$etiqueta · instalar encima" -En $dir -Contiene 'Ya la tenías'
  Orden "node `"$s\poner.mjs`" `"$app`"" -Titulo "$etiqueta · poner encima" -En $dir -Contiene 'copia anterior'
  Comprueba "$etiqueta · la llave sigue tras instalar encima" { Test-Path -LiteralPath (Join-Path $env:USERPROFILE '.config\calendario-en-tu-app\google-calendario.json') }
  Orden 'powershell -ExecutionPolicy Bypass -File .\instalar.ps1' -En (Join-Path $dir 'calendario-en-tu-app') -Contiene 'Instalada:'
  Orden "Remove-Item -Recurse -Force `"$app\calendario`", `"$env:USERPROFILE\.config\calendario-en-tu-app`"" -Titulo "$etiqueta · quitar (SKILL «Al acabar»: carpeta calendario y claves)" -En $dir
  Comprueba "$etiqueta · quitado: sin carpeta calendario ni claves" { "la skill en .claude\skills sigue: $(Test-Path -LiteralPath $skill)"; (-not (Test-Path -LiteralPath "$app\calendario")) -and (-not (Test-Path -LiteralPath (Join-Path $env:USERPROFILE '.config\calendario-en-tu-app'))) }
}
$casa = $env:USERPROFILE
Usuario (Join-Path $T 'u'); Vuelta $Des 'vuelta 1' 4715
Usuario (Join-Path $Raro 'usuario María Ibáñez'); Vuelta $Raro 'vuelta 2 (espacios y tildes)' 4716
Usuario $casa
Instalar-Combinaciones 'calendario-en-tu-app' @((Get-Command node).Source, $env:NODE_PREVIO)
Prueba-Winget 'winget install OpenJS.NodeJS.LTS -e --source winget'
Fin
