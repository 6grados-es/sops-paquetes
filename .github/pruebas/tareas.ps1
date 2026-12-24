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
  Orden 'node servidor.mjs arranque' -En $pla -Contiene 'Arranca sola'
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
    # Arreglo propuesto: la misma orden de PowerShell, apuntada con Register-ScheduledTask (no cambia las comillas ni corta en 261)
    $arg = "-NoProfile -WindowStyle Hidden -Command `"Start-Process -WindowStyle Hidden -FilePath 'C:\Program Files\nodejs\node.exe' -ArgumentList '\`"$pla\servidor.mjs\`"' -WorkingDirectory '$pla'`""
    [IO.File]::WriteAllText((Join-Path $T 'arg.txt'), $arg)
    Orden "Register-ScheduledTask -Force -TaskName 'Prueba arreglo' -Action (New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ([IO.File]::ReadAllText('$T\arg.txt'))) -Trigger (New-ScheduledTaskTrigger -AtLogOn -User `$env:USERNAME) | Out-Null" -Titulo "$etiqueta · (comprobar arreglo) crear la tarea con Register-ScheduledTask" -En $pla
    $b = (Get-ScheduledTask -TaskName 'Prueba arreglo' -ErrorAction SilentlyContinue).Actions[0]
    if ($b) { $p = Fondo $b.Execute $b.Arguments $pla; Web "$u/api/estado" @('carpeta') -Titulo "$etiqueta · (comprobar arreglo) su acción sí deja la web en marcha" -Espera 20; Parar $p; Apagar }
    Unregister-ScheduledTask -TaskName 'Prueba arreglo' -Confirm:$false -ErrorAction SilentlyContinue
  }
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
  Orden 'node servidor.mjs arranque' -Titulo "$etiqueta · arranque repetido" -En $pla -Contiene 'Arranca sola'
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
Orden 'node servidor.mjs arranque' -Titulo 'arranque desde «Plataforma-tareas» (el otro nombre que usa el encargo), usuario de 10 letras' -En $larga -Contiene 'Arranca sola'
& schtasks.exe /End /TN 'Plataforma 6 Grados' 2>$null | Out-Null; & schtasks.exe /Delete /F /TN 'Plataforma 6 Grados' 2>$null | Out-Null; Apagar
Usuario $casa
# Hasta qué largo de nombre de usuario cabe el arranque en el /TR de schtasks, con la orden tal como la escribe servidor.mjs
Comprueba 'arranque: nombre de usuario más largo que cabe en schtasks (261 letras) con Plataforma en su carpeta' {
  $node = 'C:\Program Files\nodejs\node.exe'
  $caben = 0
  foreach ($n in 1..30) { $dir = 'C:\Users\' + ('a' * $n) + '\Plataforma'; $o = "powershell -NoProfile -WindowStyle Hidden -Command `"Start-Process -WindowStyle Hidden -FilePath '$node' -ArgumentList '\`"$dir\servidor.mjs\`"' -WorkingDirectory '$dir'`""; if ($o.Length -le 261) { $caben = $n } }
  "caben hasta $caben letras de nombre de usuario"
  $caben -ge 20
}
Prueba-Winget 'winget install OpenJS.NodeJS.LTS --source winget --accept-source-agreements --accept-package-agreements'
Fin
