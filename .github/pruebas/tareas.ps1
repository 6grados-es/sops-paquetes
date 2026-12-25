. "$PSScriptRoot\comun.ps1"
Cabecera
$zip = 'https://github.com/6grados-es/plataforma/archive/refs/heads/main.zip'
# Node donde lo deja su instalador en un ordenador normal (la ruta cuenta: schtasks admite 261 letras)
$env:Path = 'C:\Program Files\nodejs;' + $env:Path
$hoy = (Get-Date).ToString('yyyy-MM-dd'); $man = (Get-Date).AddDays(1).ToString('yyyy-MM-dd')

function Apagar { Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object CommandLine -like '*servidor.mjs*' | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Start-Sleep 1 }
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
  Orden 'node servidor.mjs arranque' -En $pla -Contiene 'rranca sola'
  Orden 'schtasks /Query /TN "Plataforma 6 Grados" /V /FO LIST' -Titulo "$etiqueta · la tarea creada apunta a la carpeta" -En $pla -Contiene 'servidor.mjs'
  Comprueba "$etiqueta · la tarea de Windows lleva la ruta con sus tildes bien" { $x = (Get-ScheduledTask -TaskName 'Plataforma 6 Grados').Actions[0]; "$($x.Execute) $($x.Arguments)"; "$($x.Arguments)".Contains($pla) }
  # La tarea es «solo con sesión abierta» y GitHub no tiene ninguna: se lanza a mano su misma acción, letra por letra
  & schtasks.exe /End /TN 'Plataforma 6 Grados' 2>$null | Out-Null; Apagar
  $tarea = Get-ScheduledTask -TaskName 'Plataforma 6 Grados' -ErrorAction SilentlyContinue
  if ($tarea) {
    $a = $tarea.Actions[0]
    $p = Fondo $a.Execute $a.Arguments $pla
    Web "$u/api/estado" @('carpeta') -Titulo "$etiqueta · la acción exacta de la tarea de arranque deja la web en marcha" -Espera 20
    Write-Host "lo que dice:"; Write-Host (Leer $p.errores); Comprueba "$etiqueta · la acción de la tarea no escupe errores" { $e = (Leer $p.errores) + (Leer $p.salida); $e; $e -notmatch 'Start-Process|Exception|CategoryInfo' }
    Parar $p; Apagar
  }
  # La salida del encargo (paso 4): tras «✔», pedir /api/estado; si no contesta, quitar-arranque y arrancarla en segundo plano
  Orden 'node servidor.mjs arranque' -Titulo "$etiqueta · arranque (otra vez, para seguir el paso 4 tal cual)" -En $pla -Contiene 'rranca sola'
  Start-Sleep 6
  $contesta = $false; try { $contesta = (Invoke-WebRequest "$u/api/estado" -UseBasicParsing -TimeoutSec 5).Content.Contains('carpeta') } catch {}
  Write-Host "(encargo, paso 4) tras el ✔ del arranque, /api/estado contesta solo: $contesta"
  # La salida de repuesto se prueba siempre, conteste o no el arranque: es una orden del encargo
  Orden 'node servidor.mjs quitar-arranque' -Titulo "$etiqueta · paso 4, salida de repuesto: quitar-arranque" -En $pla
  Orden "Start-Process -WindowStyle Hidden -FilePath node -ArgumentList 'servidor.mjs' -WorkingDirectory '$pla'" -Titulo "$etiqueta · paso 4: arrancarla en segundo plano (Start-Process oculto)" -En $pla
  Web "$u/api/estado" @('carpeta') -Titulo "$etiqueta · paso 4: sigue viva al cerrarse la terminal que la lanzó y contesta" -Espera 20
  Apagar

  $p = Fondo 'node' 'servidor.mjs' $pla
  Web "$u/" @('Tareas') -Titulo "$etiqueta · la página"
  Web "$u/api/estado" @('carpeta') -Titulo "$etiqueta · /api/estado"
  $cfg = Join-Path $env:USERPROFILE '.config\plataforma'
  $sk = Join-Path $env:USERPROFILE '.claude\skills\mis-tareas'; New-Item -ItemType Directory -Force $sk | Out-Null
  $md = (Leer "$PSScriptRoot\tareas-SKILL.md").Replace('RUTA_SKILL', $sk).Replace('WEB', $u)
  [IO.File]::WriteAllText("$sk\SKILL.md", $md); [IO.File]::WriteAllText("$sk\plataforma.txt", $pla)
  Copy-Item -LiteralPath "$PSScriptRoot\tareas-tarea.mjs" -Destination "$sk\tarea.mjs" -Force
  $tar = "node `"$sk/tarea.mjs`""
  Orden "$tar ver" -En $dir -Contiene 'HOY ES'
  Orden "$tar nueva 'Yo · Llamar a la gestoría por el «IVA» de Begoña · 5 min' $man" -En $dir -Contiene 'gestoría'
  $id = [regex]::Match($script:ultima, '[0-9a-f]{8}-[0-9a-f-]{27}').Value
  Orden "$tar nueva 'Prueba · 5 min'" -En $dir -Contiene 'Apuntada'
  $id2 = [regex]::Match($script:ultima, '[0-9a-f]{8}-[0-9a-f-]{27}').Value
  Web "$u/api/tareas" @('Prueba · 5 min') -Titulo "$etiqueta · la web ve la tarea de hoy"
  Web "$u/api/tareas/proximos" @('gestoría por el «IVA» de Begoña') -Titulo "$etiqueta · la web ve la de mañana, con tildes"
  Orden "$tar fecha $id sin" -En $dir
  Orden "$tar nombre $id 'Espero de Iñaki · respuesta · 5 min'" -En $dir
  Orden "$tar fecha $id $hoy" -En $dir
  Orden "$tar hecha $id" -En $dir
  Orden "$tar reabrir $id" -En $dir
  Web "$u/api/tareas" @('Espero de Iñaki') -Titulo "$etiqueta · tras renombrar y reabrir"
  Orden "$tar quitar $id2" -En $dir
  Orden "$tar recuperar $id2" -En $dir
  Orden "$tar quitar $id2" -En $dir
  Orden "$tar ver" -En $dir -Contiene 'QUITADAS'
  Parar $p
  Orden "$tar nueva 'Con la web apagada · 5 min' $man" -Titulo "$etiqueta · apuntar con la web apagada" -En $dir -Contiene 'Apuntada'
  # El doble clic de «Abrir plataforma»
  $p = Fondo 'cmd.exe' "/c `"`"$pla\Abrir plataforma.bat`"`"" $pla
  Web "$u/api/estado" @('carpeta') -Titulo "$etiqueta · doble clic en «Abrir plataforma.bat»"
  Write-Host (Leer $p.salida)
  Parar $p
  Orden 'node servidor.mjs pantallas tareas on' -Titulo "$etiqueta · repetir (lanzar encima)" -En $pla
  Orden 'node servidor.mjs arranque' -Titulo "$etiqueta · arranque repetido" -En $pla -Contiene 'rranca sola'
  Orden 'node servidor.mjs quitar-arranque' -En $pla -Contiene 'Ya no arranca'
  Comprueba "$etiqueta · la tarea de Windows ha desaparecido" { -not (Get-ScheduledTask -TaskName 'Plataforma 6 Grados' -ErrorAction SilentlyContinue) }
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object CommandLine -like '*servidor.mjs*' | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  Start-Sleep 2
}
$casa = $env:USERPROFILE
Vuelta $Des 'vuelta 1' 'Plataforma'
# Vuelta 2: descarga en la carpeta rara y un usuario corto con espacio y tildes, como «C:\Users\María José»
Usuario 'C:\Users\María José'; Vuelta $Raro 'vuelta 2 (espacios y tildes)' 'Plataforma'
$larga = 'C:\Users\María José\Plataforma-tareas'; Copy-Item -LiteralPath 'C:\Users\María José\Plataforma' -Destination $larga -Recurse -Force
Orden 'node servidor.mjs arranque' -Titulo 'arranque desde «Plataforma-tareas» (el otro nombre que usa el encargo), usuario de 10 letras' -En $larga -Contiene 'rranca sola'
& schtasks.exe /End /TN 'Plataforma 6 Grados' 2>$null | Out-Null; & schtasks.exe /Delete /F /TN 'Plataforma 6 Grados' 2>$null | Out-Null; Apagar
Usuario $casa
# Nombre de usuario largo, con espacios y tildes: la tarea se crea y la web contesta de verdad
$lu = Join-Path $T 'María José de la Concepción Fernández Ibáñez\Plataforma'
New-Item -ItemType Directory -Force (Split-Path $lu) | Out-Null
Copy-Item -Recurse -LiteralPath $larga -Destination $lu
Orden 'node servidor.mjs arranque' -Titulo 'arranque con la carpeta bajo un nombre de usuario de 45 letras, con espacios y tildes' -En $lu -Contiene 'rranca sola'
Web "http://localhost:4700/api/estado" @('carpeta') -Titulo 'nombre largo: la web contesta' -Espera 20
Orden 'node servidor.mjs quitar-arranque' -Titulo 'nombre largo: quitar-arranque' -En $lu -Contiene 'Ya no arranca'
& schtasks.exe /End /TN 'Plataforma 6 Grados' 2>$null | Out-Null; Apagar
Prueba-Winget 'winget install OpenJS.NodeJS.LTS --source winget --accept-source-agreements --accept-package-agreements'
Fin
