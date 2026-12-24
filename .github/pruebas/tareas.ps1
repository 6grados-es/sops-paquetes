. "$PSScriptRoot\comun.ps1"
Cabecera
$zip = 'https://github.com/6grados-es/plataforma/archive/refs/heads/main.zip'
$hoy = (Get-Date).ToString('yyyy-MM-dd'); $man = (Get-Date).AddDays(1).ToString('yyyy-MM-dd')

function Vuelta([string]$dir, [string]$etiqueta, [string]$nombre) {
  Write-Host "######## $etiqueta · descarga en $dir · usuario $env:USERPROFILE"
  $pla = Join-Path $env:USERPROFILE $nombre
  $u = 'http://localhost:4700'
  Orden 'node -v' -En $dir
  Orden "curl.exe -fL -o main.zip $zip" -En $dir
  Orden 'tar -xf main.zip' -En $dir
  New-Item -ItemType Directory -Force $pla | Out-Null
  Copy-Item -Path (Join-Path $dir 'plataforma-main\*') -Destination $pla -Recurse -Force
  Orden 'node servidor.mjs pantallas tareas on' -En $pla
  Orden 'node servidor.mjs pantallas' -En $pla -Contiene 'tareas'
  Orden 'schtasks /Query | Select-String -SimpleMatch plataforma; exit 0' -Titulo "$etiqueta · schtasks /Query (¿ya hay un arranque?)" -En $pla
  Orden 'node servidor.mjs arranque' -En $pla -Contiene 'Arranca sola'
  Orden 'schtasks /Query /TN "Plataforma 6 Grados" /V /FO LIST' -Titulo "$etiqueta · la tarea creada apunta a la carpeta" -En $pla -Contiene 'servidor.mjs'
  Comprueba "$etiqueta · la tarea de Windows lleva la ruta con sus tildes bien" { $x = (Get-ScheduledTask -TaskName 'Plataforma 6 Grados').Actions[0]; "$($x.Execute) $($x.Arguments)"; "$($x.Arguments)".Contains($pla) }
  Web "$u/api/estado" @('carpeta') -Titulo "$etiqueta · tras «arranque», la web contesta sola" -Espera 25
  # Si el arranque no la deja en marcha, segundo plano como dice el encargo
  $p = $null
  try { $null = Invoke-WebRequest "$u/api/estado" -UseBasicParsing -TimeoutSec 5 } catch { $p = Fondo 'node' 'servidor.mjs' $pla }
  if (-not $p) { & schtasks.exe /End /TN 'Plataforma 6 Grados' 2>$null | Out-Null; Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object CommandLine -like '*servidor.mjs*' | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Start-Sleep 1; $p = Fondo 'node' 'servidor.mjs' $pla }
  Web "$u/" @('Tareas') -Titulo "$etiqueta · la página"
  Web "$u/api/estado" @('carpeta') -Titulo "$etiqueta · /api/estado"
  $cfg = Join-Path $env:USERPROFILE '.config\plataforma'
  $sk = Join-Path $env:USERPROFILE '.claude\skills\mis-tareas'; New-Item -ItemType Directory -Force $sk | Out-Null
  $md = (Leer "$PSScriptRoot\tareas-SKILL.md").Replace('RUTA_SKILL', $sk).Replace('WEB', $u)
  [IO.File]::WriteAllText("$sk\SKILL.md", $md); [IO.File]::WriteAllText("$sk\plataforma.txt", $pla)
  Copy-Item -LiteralPath "$PSScriptRoot\tareas-tarea.mjs" -Destination "$sk\tarea.mjs" -Force
  $t = "node `"$sk/tarea.mjs`""
  Orden "$t ver" -En $dir -Contiene 'HOY ES'
  Orden "$t nueva 'Yo · Llamar a la gestoría por el «IVA» de Begoña · 5 min' $man" -En $dir -Contiene 'gestoría'
  $id = [regex]::Match($script:ultima, '[0-9a-f]{8}-[0-9a-f-]{27}').Value
  Orden "$t nueva 'Prueba · 5 min'" -En $dir -Contiene 'Apuntada'
  $id2 = [regex]::Match($script:ultima, '[0-9a-f]{8}-[0-9a-f-]{27}').Value
  Web "$u/api/tareas" @('Prueba · 5 min') -Titulo "$etiqueta · la web ve la tarea de hoy"
  Web "$u/api/tareas/proximos" @('gestoría por el «IVA» de Begoña') -Titulo "$etiqueta · la web ve la de mañana, con tildes"
  Orden "$t fecha $id sin" -En $dir
  Orden "$t nombre $id 'Espero de Iñaki · respuesta · 5 min'" -En $dir
  Orden "$t fecha $id $hoy" -En $dir
  Orden "$t hecha $id" -En $dir
  Orden "$t reabrir $id" -En $dir
  Web "$u/api/tareas" @('Espero de Iñaki') -Titulo "$etiqueta · tras renombrar y reabrir"
  Orden "$t quitar $id2" -En $dir
  Orden "$t recuperar $id2" -En $dir
  Orden "$t quitar $id2" -En $dir
  Orden "$t ver" -En $dir -Contiene 'QUITADAS'
  Parar $p
  Orden "$t nueva 'Con la web apagada · 5 min' $man" -Titulo "$etiqueta · apuntar con la web apagada" -En $dir -Contiene 'Apuntada'
  # El doble clic de «Abrir plataforma»
  $p = Fondo 'cmd.exe' "/c `"`"$pla\Abrir plataforma.bat`"`"" $pla
  Web "$u/api/estado" @('carpeta') -Titulo "$etiqueta · doble clic en «Abrir plataforma.bat»"
  Write-Host (Leer $p.salida)
  Parar $p
  Orden 'node servidor.mjs pantallas tareas on' -Titulo "$etiqueta · repetir (lanzar encima)" -En $pla
  Orden 'node servidor.mjs arranque' -Titulo "$etiqueta · arranque repetido" -En $pla -Contiene 'Arranca sola'
  Orden 'node servidor.mjs quitar-arranque' -En $pla -Contiene 'Ya no arranca'
  Comprueba "$etiqueta · la tarea de Windows ha desaparecido" { -not (Get-ScheduledTask -TaskName 'Plataforma 6 Grados' -ErrorAction SilentlyContinue) }
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object CommandLine -like '*servidor.mjs*' | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  Start-Sleep 2
}
$casa = $env:USERPROFILE
Vuelta $Des 'vuelta 1' 'Plataforma'
Usuario (Join-Path $Raro 'usuario María Ibáñez'); Vuelta $Raro 'vuelta 2 (espacios y tildes)' 'Plataforma-tareas'
Usuario $casa
Prueba-Winget 'winget install OpenJS.NodeJS.LTS --source winget --accept-source-agreements --accept-package-agreements'
Fin
