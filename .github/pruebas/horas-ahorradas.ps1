. "$PSScriptRoot\comun.ps1"
Cabecera
$zip = 'https://github.com/6grados-es/sops-paquetes/raw/main/zip/horas-ahorradas.zip'
$g = '"$env:USERPROFILE\.claude\skills\horas-ahorradas\scripts\horas.mjs"'

function Vuelta([string]$dir, [string]$etiqueta) {
  Write-Host "######## $etiqueta · descarga en $dir · usuario $env:USERPROFILE"
  Orden 'node --version' -En $dir
  Orden "curl.exe -fL -o horas-ahorradas.zip $zip" -En $dir
  Orden 'Expand-Archive -LiteralPath horas-ahorradas.zip -DestinationPath . -Force' -En $dir
  Orden 'node horas-ahorradas/instalar.mjs' -En $dir -Contiene 'Instalada:'
  Si-No-Instalo (Join-Path $dir 'horas-ahorradas\skills\horas-ahorradas') (Join-Path $env:USERPROFILE '.claude\skills\horas-ahorradas')
  Orden "node $g demo" -En $dir -Contiene '20 h 20'
  $ej = Join-Path $env:USERPROFILE 'mis-horas-ahorradas\ejemplo\mis-horas.html'
  Comprueba "$etiqueta · la página del ejemplo existe, declara utf-8 y se lee con tildes" { $t = Leer $ej; "$ej · $($t.Length) letras"; ($t -match '(?i)charset=.?utf-8') -and ($t -match '[áéíóúñ]') -and -not ($t -cmatch 'Ã[¡©³º±]') -and $t.Contains('20 h 20') }
  Orden "node `"$PSScriptRoot\datos.mjs`" `"$env:USERPROFILE`"" -Titulo "$etiqueta · (prueba) crear chats inventados de la semana pasada" -En $dir
  Orden "node $g medir" -En $dir -Contiene 'Semanas medidas'
  $med = Get-ChildItem (Join-Path $env:USERPROFILE 'mis-horas-ahorradas\trabajo') -Recurse -Filter medida.json -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $med) { Comprueba "$etiqueta · medir deja trabajo/<lunes>/medida.json" { $false }; return }
  $lunes = $med.Directory.Name; $w = $med.Directory.FullName
  Comprueba "$etiqueta · la medida tiene el chat con su título, con ñ, y minutos" { $t = Leer $med.FullName; $j = $t | ConvertFrom-Json; "$($j.chats[0].titulo) · $($j.chats[0].min) min · $($j.chats[0].mensajes) mensajes"; $t.Contains('señora Peña') -and $j.chats[0].min -gt 0 }
  [IO.File]::WriteAllText("$w\estimacion.json", '{"tareas":[{"tarea":"8 presupuestos de baño","tipo":"ya","dia":"' + $lunes + '","chats":["abcd1234"],"cuenta":"8 × 45 min","unidades":8,"min_unidad":45,"repetidas":0,"personal":false}],"usos":[]}')
  Orden "node $g revisar $lunes" -En $dir
  [IO.File]::WriteAllText("$w\segunda.json", '[{"tarea":"8 presupuestos de baño","min":300}]')
  Orden "node $g cerrar $lunes" -En $dir
  Orden "node $g corregir $lunes `"8 presupuestos de baño`" --horas 3" -En $dir
  Orden "node $g anadir $lunes `"Folleto de verano`" --minutos 60 --mi-rato 20" -En $dir
  Orden "node $g deshacer $lunes" -En $dir
  Orden "node $g pagina" -En $dir
  $pg = Join-Path $env:USERPROFILE 'mis-horas-ahorradas\mis-horas.html'
  Comprueba "$etiqueta · mi página tiene la tarea con ñ bien escrita" { $t = Leer $pg; "$pg"; $t.Contains('presupuestos de baño') -and ($t -match '(?i)charset=.?utf-8') }
  Orden 'node horas-ahorradas/instalar.mjs' -Titulo "$etiqueta · instalar encima" -En $dir -Contiene 'Ya la tenías'
  Comprueba "$etiqueta · tras instalar encima siguen las semanas" { Test-Path -LiteralPath (Join-Path $env:USERPROFILE "mis-horas-ahorradas\semanas") }
  Orden 'powershell -ExecutionPolicy Bypass -File instalar.ps1' -En (Join-Path $dir 'horas-ahorradas') -Contiene 'Instalada:'
  # Quitar, como dice el LEEME
  Orden 'Remove-Item -Recurse -Force "$env:USERPROFILE\.claude\skills\horas-ahorradas"' -Titulo "$etiqueta · quitar (LEEME: borrar la carpeta de la skill)" -En $dir
  Comprueba "$etiqueta · quitada la skill, las semanas siguen" { (-not (Test-Path -LiteralPath (Join-Path $env:USERPROFILE '.claude\skills\horas-ahorradas'))) -and (Test-Path -LiteralPath (Join-Path $env:USERPROFILE 'mis-horas-ahorradas')) }
}
$casa = $env:USERPROFILE
Usuario (Join-Path $T 'u') 
Vuelta $Des 'vuelta 1'
Usuario (Join-Path $Raro 'usuario María Ibáñez') 
Vuelta $Raro 'vuelta 2 (espacios y tildes)'
Usuario $casa
Instalar-Combinaciones 'horas-ahorradas' @((Get-Command node).Source, $env:NODE_PREVIO)
Probar-Arreglo 'horas-ahorradas'
Orden 'node -v' -Titulo 'powershell con la política de un Windows recién puesto (Restricted): node -v' -Restringida
Orden 'Expand-Archive -LiteralPath horas-ahorradas.zip -DestinationPath con-restricted -Force' -Titulo 'Expand-Archive con la política Restricted' -Restringida
Prueba-Winget 'winget install OpenJS.NodeJS.LTS'
Fin
