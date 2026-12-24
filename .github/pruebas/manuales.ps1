# El paquete manuales-y-lead-magnets, entero. ESCENARIO: node22-limpio (sin Python, git ni pwsh; usuario con tilde y eñe) o solo-edge (Node 24, sin Chrome).
. "$PSScriptRoot\comun.ps1"
$esc = $env:ESCENARIO
$paq = 'manuales-y-lead-magnets'
Cabecera
Write-Host "Escenario: $esc"
$herr = 'python', 'python3', 'py', 'node', 'npm', 'npx', 'pdftotext', 'pdfinfo', 'pdfseparate', 'pdfunite', 'pdftoppm', 'tesseract', 'bash', 'pwsh', 'cwebp', 'pyftsubset', 'git'
function Inventario {
  foreach ($c in $herr) { $g = @(Get-Command $c -All -ErrorAction SilentlyContinue | ForEach-Object { $_.Source }); Write-Host ("  {0,-12} {1}" -f $c, $(if ($g) { $g -join ' · ' } else { 'no está' })) }
}
Write-Host "Lo que trae GitHub:"; Inventario
foreach ($f in "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Tesseract-OCR\tesseract.exe") { Write-Host "  $(Test-Path $f)  $f" }

$casa = Join-Path $T 'Users\José Muñoz'
$baja = Join-Path $T 'Descargas de Íñigo Peña'
$tmp = Join-Path $casa 'AppData\Local\Temp'
foreach ($d in $casa, $baja, $tmp) { New-Item -ItemType Directory -Force $d | Out-Null }
$M = Join-Path $casa 'Manuales'
$SK = Join-Path $casa '.claude\skills'

# --- el ZIP, hecho aquí con empaquetar.mjs (en main todavía no está)
Orden 'node empaquetar.mjs' -Titulo 'node empaquetar.mjs (ZIP del paquete, hecho en el propio Windows)' -En $env:GITHUB_WORKSPACE
Write-Host "curl literal del encargo (todavía sin publicar, no cuenta):"
& curl.exe -sIL -o NUL -w '%{http_code}' https://github.com/6grados-es/sops-paquetes/raw/main/zip/manuales-y-lead-magnets.zip; Write-Host ""
Orden "Expand-Archive -LiteralPath '$env:GITHUB_WORKSPACE\zip\$paq.zip' -DestinationPath . -Force" -Titulo 'Expand-Archive del ZIP en una carpeta con tildes, eñe y espacios' -En $baja

# --- el PC de partida
$pathInicial = $env:Path
$quitar = @()
if ($esc -eq 'node22-limpio') {
  $patron = '\\Python|\\Git\\|Strawberry|PowerShell\\7|msys|mingw|hostedtoolcache\\windows\\node|poppler|Tesseract'
  $todas = ($env:Path + ';' + [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')) -split ';'
  $quitar = @($todas | Where-Object { $_ -match $patron } | ForEach-Object { $_.TrimEnd('\') } | Select-Object -Unique)
}
# PATH como lo vería una aplicación recién abierta: máquina + usuario, sin lo que GitHub traía y un PC limpio no.
# El PATH de usuario guarda %USERPROFILE%: se lee sin expandir y se resuelve con el perfil de verdad y con el de la prueba.
$perfil = $env:USERPROFILE
function Nuevo-Path {
  $k = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment')
  $u = "$($k.GetValue('Path', '', 'DoNotExpandEnvironmentNames'))"; $k.Close()
  $usuario = @($u -replace '(?i)%USERPROFILE%', $perfil) + @([Environment]::ExpandEnvironmentVariables($u)) -join ';'
  $p = @((Split-Path $script:nodo)) + ([Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + $usuario -split ';')
  ($p | Where-Object { $_ -and ($quitar -notcontains $_.TrimEnd('\')) } | Select-Object -Unique) -join ';'
}
if ($esc -eq 'node22-limpio') {
  $script:nodo = $env:NODE_PREVIO
  $env:Path = Nuevo-Path
} else {
  $script:nodo = (Get-Command node).Source
  foreach ($f in "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") {
    if (Test-Path $f) { Rename-Item $f 'chrome.exe.escondido'; Write-Host "escondido: $f" }
  }
}
Usuario $casa
$env:TEMP = $tmp; $env:TMP = $tmp
Write-Host "PC de partida para la prueba:"; Inventario
Comprueba 'la primera orden node del PATH es la versión del escenario' { $v = "$(node --version)"; $v; if ($esc -eq 'node22-limpio') { $v.StartsWith('v22') } else { $v.StartsWith('v24') } }

# --- instalar (tal como lo dice el encargo: node instalar.mjs)
Orden "node $paq/instalar.mjs" -Titulo "node instalar.mjs, primera pasada (usuario con tilde y eñe, $esc)" -En $baja -Espera 0, 1 -Segundos 480
$primera = $script:ultima
$env:Path = Nuevo-Path
Write-Host "PATH releído del registro (como al cerrar y abrir la app):"; Inventario
Comprueba 'tras la primera pasada están python, pdftotext, pdfinfo, pdfseparate, pdfunite y pdftoppm' {
  $falta = @('python', 'pdftotext', 'pdfinfo', 'pdfseparate', 'pdfunite', 'pdftoppm' | Where-Object { -not (Get-Command $_ -ErrorAction SilentlyContinue) })
  "faltan: $($falta -join ', ')"; $falta.Count -eq 0
}
$donde = @(Get-ChildItem "$env:ProgramFiles", "${env:ProgramFiles(x86)}", "$casa\AppData\Local", "C:\Users\runneradmin\AppData\Local\Programs" -Recurse -Filter tesseract.exe -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
Write-Host "tesseract.exe está en: $($donde -join ' · ')"
$tess = if ($donde) { $donde[0] } else { "$env:ProgramFiles\Tesseract-OCR\tesseract.exe" }
if ($donde) { Write-Host "idiomas: $((& $tess --list-langs 2>&1 | Out-String) -replace '\s+', ' ')"; Get-ChildItem (Join-Path (Split-Path $tess) 'tessdata') -Filter *.traineddata | ForEach-Object { Write-Host "  $($_.Name)" } }
function Idiomas {
  if (-not (Test-Path $tess)) { "no está $tess"; return $false }
  if (Test-Path -LiteralPath "$M\tessdata\spa.traineddata") { Push-Location -LiteralPath $M; $l = (& $tess --tessdata-dir tessdata --list-langs 2>&1 | Out-String); Pop-Location } else { $l = (& $tess --list-langs 2>&1 | Out-String) }
  ($l -replace '\s+', ' '); ($l -match '(?m)^spa\r?$') -and ($l -match '(?m)^eng\r?$')
}
Orden "node $paq/instalar.mjs" -Titulo 'node instalar.mjs, segunda pasada (app cerrada y abierta)' -En $baja -Segundos 480
$segunda = $script:ultima
Comprueba 'el instalador no avisa de que falte nada en la segunda pasada' { ($segunda -split "`n" | Where-Object { $_ -match 'AVISO|Falta|NO SE HA' }) -join ' / '; $segunda -notmatch 'AVISO|Falta |NO SE HA' }

Comprueba 'Tesseract lee español e inglés (spa y eng) tras el instalador' { Idiomas }
# si el paquete no llegó a ponerlo, lo pone la prueba para poder seguir (queda dicho)
if (@('python', 'pdfinfo', 'pdftoppm' | Where-Object { -not (Get-Command $_ -ErrorAction SilentlyContinue) }).Count) {
  Write-Host "(prueba) se instalan a mano Python y poppler para seguir"
  winget install -e --id Python.Python.3.13 --source winget --accept-source-agreements
  winget install -e --id oschwartz10612.Poppler --source winget --accept-source-agreements
  $env:Path = Nuevo-Path
}
if (-not (Test-Path $tess)) { Write-Host "(prueba) Tesseract a mano"; winget install -e --id UB-Mannheim.TesseractOCR --source winget --accept-source-agreements }
if (-not (Test-Path (Join-Path $M 'salida\public\index.html'))) { Orden "node $paq/instalar.mjs" -Titulo '(prueba) tercera pasada del instalador, con lo que faltaba puesto a mano' -En $baja -Segundos 480 }

Comprueba 'quedan las dos skills, el agente, el sistema y playwright-core' {
  $f = @("$SK\manual-crear\SKILL.md", "$SK\manual-juez\SKILL.md", "$casa\.claude\agents\manual-mirar.md", "$M\motor\manual.mjs", "$M\marca.json", "$M\node_modules\playwright-core\package.json")
  $no = @($f | Where-Object { -not (Test-Path -LiteralPath $_) }); "faltan: $($no -join ', ')"; $no.Count -eq 0
}
$pub = Join-Path $M 'salida\public'
function Paginas([string]$pdf) { $i = (& pdfinfo $pdf 2>&1 | Out-String); if ($i -match 'Pages:\s+(\d+)') { [int]$Matches[1] } else { 0 } }
Orden 'node motor/manual.mjs generar' -En $M -Contiene 'encargos-de-tartas'
Comprueba 'el ejemplo sale en web y PDF (no «sin PDF todavía» ni «de antes»)' { $script:ultima -notmatch 'sin PDF todav|PDF de antes|MAL ' }
Comprueba 'PDF del manual y del lead magnet: el segundo con 4 páginas más' {
  $a = Join-Path $pub 'm\encargos-de-tartas\manual.pdf'; $b = Join-Path $pub 'lm\encargos-de-tartas\manual.pdf'
  if (-not (Test-Path $a) -or -not (Test-Path $b)) { "m: $(Test-Path $a) lm: $(Test-Path $b)"; return $false }
  $x = Paginas $a; $y = Paginas $b; "manual $x páginas, lead magnet $y"; ($x -gt 0) -and ($y -eq $x + 4)
}
if ($esc -eq 'solo-edge') {
  Comprueba 'Chrome de verdad no está: playwright no puede abrir el canal chrome y sí msedge' {
    $js = "const{chromium}=require(process.argv[1]);(async()=>{for(const c of['chrome','msedge']){try{const b=await chromium.launch({channel:c});console.log(c+' abre');await b.close()}catch(e){console.log(c+' no abre')}}})()"
    [IO.File]::WriteAllText("$tmp\canal.js", $js.Replace('process.argv[1]', 'process.argv[2]'))
    $r = (& node "$tmp\canal.js" "$M\node_modules\playwright-core" 2>&1 | Out-String); ($r -replace '\s+', ' '); ($r -match 'chrome no abre') -and ($r -match 'msedge abre')
  }
}

# --- el panel
$p = Fondo 'node' 'motor/manual.mjs panel' $M
Web 'http://127.0.0.1:4800/' -Contiene 'La hoja que hace que no se te pase un encargo', 'Sin aprobar' -Titulo 'node motor/manual.mjs panel: la portada responde en utf-8, con tildes y eñes'
Web 'http://127.0.0.1:4800/m/encargos-de-tartas/' -Contiene 'encargo' -Titulo 'panel: la web del manual'
Web 'http://127.0.0.1:4800/m/encargos-de-tartas/manual.pdf' -Contiene '%PDF' -Binario -SinCharset -Titulo 'panel: el PDF del manual'
Web 'http://127.0.0.1:4800/m/encargos-de-tartas/manual.txt' -Contiene '## P' -Titulo 'panel: el texto del manual'
Web 'http://127.0.0.1:4800/lm/encargos-de-tartas/' -Contiene 'encargo' -Titulo 'panel: la web del lead magnet'
Web 'http://127.0.0.1:4800/lm/encargos-de-tartas/manual.pdf' -Contiene '%PDF' -Binario -SinCharset -Titulo 'panel: el PDF del lead magnet'
Orden 'node motor/manual.mjs panel' -Titulo 'segundo panel con el puerto ocupado: avisa y propone el siguiente' -En $M -Espera 1 -Contiene 'panel 4801'
$p2 = Fondo 'node' 'motor/manual.mjs panel 4801' $M
Web 'http://127.0.0.1:4801/' -Contiene 'encargo' -Titulo 'node motor/manual.mjs panel 4801'
Parar $p2

# --- ordenes.py con un manual que sí trae órdenes (el del ejemplo no trae ninguna)
$ow = Join-Path $tmp 'ordenes-win'; New-Item -ItemType Directory -Force $ow | Out-Null
$sin = New-Object Text.UTF8Encoding($false)
[IO.File]::WriteAllText("$ow\web.json", '{"id":"ordenes-win","pdf":"ordenes-win.pdf"}', $sin)
[IO.File]::WriteAllText("$ow\afirmaciones.json", '[]', $sin)
[IO.File]::WriteAllText("$ow\ordenes-win.md", "## Página 1`nEn Windows abre PowerShell desde el menú Inicio. Instala Node:`n``````powershell`nwinget install -e --id OpenJS.NodeJS.LTS --source winget`n```````n## Página 2`nComprueba:`n``````powershell`nnode --version`nmkdir mi-carpeta`ncd mi-carpeta`n```````n", $sin)
Orden "python `"$SK\manual-juez\scripts\ordenes.py`" `"$ow`"" -Titulo 'python ordenes.py sobre un manual con winget, node --version, mkdir y cd' -En $M -Espera 0, 1
Comprueba 'ordenes.py no inventa fallos en órdenes buenas de Windows' { $o = $script:ultima; (($o -split "`n") | Where-Object { $_.Trim() } | Select-Object -First 4) -join ' / '; ($o -match '\d+ órdenes revisadas: 0') }

# --- los guiones de manual-crear, sobre un manual nuevo con tildes
$C = "$SK\manual-crear"; $J = "$SK\manual-juez"
Orden "python `"$C\scripts\nuevo.py`" mi-presupuesto --titulo `"Cómo preparo un presupuesto en una mañana`" --frase `"Señal y precio a la vista, año tras año`"" -Titulo 'python nuevo.py mi-presupuesto --titulo (con tildes y eñe)' -En $M -Contiene 'Cómo preparo un presupuesto en una mañana'
Comprueba 'web.json del manual nuevo guarda las tildes' { (Leer "$M\manuales\mi-presupuesto\web.json").Contains('Señal y precio a la vista, año tras año') }
$e = "$M\manuales\encargos-de-tartas"
$q = "$M\manuales\prueba-juez"
Orden "python `"$PSScriptRoot\manuales-datos.py`" copia `"$e`" `"$q`"" -Titulo '(prueba) copia del ejemplo como manual nuevo, sin vueltas del juez' -En $M
Orden "python `"$C\scripts\diagramas.py`"" -Titulo 'python diagramas.py (lista)' -En $q
Orden "python `"$C\scripts\diagramas.py`" muestra `"$tmp\muestra`"" -Titulo 'python diagramas.py muestra' -En $q
Orden "python `"$C\scripts\piezas.py`" lista" -Titulo 'python piezas.py lista' -En $q
Orden "python `"$C\scripts\marca.py`" `"$q`"" -Titulo 'python marca.py <carpeta>' -En $q
Orden "python `"$C\scripts\rellenar.py`" `"$q\manual.html`"" -Titulo 'python rellenar.py manual.html' -En $q
Orden "python `"$C\scripts\incrustar.py`" `"$q\manual.html`"" -Titulo 'python incrustar.py manual.html' -En $q
Orden "node `"$C\scripts\imprimir.js`" manual.final.html `"$tmp\prueba.pdf`"" -Titulo 'node imprimir.js manual.final.html' -En $q
Orden "python `"$C\scripts\fondo.py`" `"$tmp\prueba.pdf`"" -Titulo 'python fondo.py <pdf>' -En $q
Orden "python `"$C\scripts\web.py`" `"$q`" --sin-pdf" -Titulo 'python web.py <carpeta> --sin-pdf' -En $q
Orden "python `"$C\scripts\gemelo.py`" manual.final.html prueba-juez.md --titulo `"Señales y pedidos`"" -Titulo 'python gemelo.py' -En $q
Orden "node `"$J\scripts\medir.js`" manual.final.html `"$tmp\prueba.pdf`" `"$tmp\guion.json`"" -Titulo 'node medir.js (guion del juez, con OCR)' -En $q -Espera 0, 1
Comprueba 'medir.js llega al final y no dice que falte Tesseract' { $o = $script:ultima; (($o -split "`n") | Where-Object { $_ -match 'Tesseract|PASA|ARREGLAR|Error' }) -join ' / '; ($o -match 'PASA EL GUION|ARREGLAR') -and ($o -notmatch 'capturas sin comprobar') }

# --- la cadena del juez, con partes inventadas en lugar de los jueces
Orden "python `"$J\scripts\vuelta.py`" `"$q`" --vara" -Titulo 'python vuelta.py <carpeta> --vara' -En $M
Orden "python `"$PSScriptRoot\manuales-datos.py`" ficha `"$q`"" -Titulo '(prueba) ficha.md con el tamaño y las casillas, como la deja manual-crear' -En $M
Orden "python `"$J\scripts\ordenes.py`" `"$q`"" -Titulo 'python ordenes.py <carpeta> (sin pwsh ni git-bash en el escenario limpio)' -En $M -Espera 0, 1
Comprueba 'ordenes.py no da por rotas las órdenes del ejemplo' { $o = $script:ultima; (($o -split "`n") | Select-Object -Last 4) -join ' / '; ($o -match 'órdenes') -and ($o -notmatch 'Traceback|sintaxis rota') }
Orden "python `"$J\scripts\ordenes.py`" `"$q`" --probar" -Titulo 'python ordenes.py <carpeta> --probar' -En $M -Espera 0, 1
Orden "python `"$J\scripts\vuelta.py`" `"$q`"" -Titulo 'python vuelta.py <carpeta> (prepara expediente y encargos)' -En $M -Segundos 420
$prep = Test-Path -LiteralPath "$q\encargo-juez-final1.md"
if ($prep) {
  Comprueba 'el expediente lleva una captura por lámina en ordenador y en móvil' { $d = "$M\expedientes\prueba-juez\v1"; $a = @(Get-ChildItem "$d\paginas" -Filter *.png).Count; $b = @(Get-ChildItem "$d\movil" -Filter *.png).Count; "ordenador $a, móvil $b"; ($a -gt 0) -and ($b -gt 0) }
  Orden "python `"$PSScriptRoot\manuales-datos.py`" partes `"$q`" 1" -Titulo '(prueba) partes de los jueces, inventadas: todo PASA' -En $M
  Orden "python `"$J\scripts\vuelta.py`" `"$q`" --terminado" -Titulo 'python vuelta.py <carpeta> --terminado' -En $M -Contiene 'ENTREGAR'
  Orden "python `"$J\scripts\vuelta.py`" `"$q`" --decidir" -Titulo 'python vuelta.py <carpeta> --decidir' -En $M -Contiene 'ENTREGAR'
  Orden "python `"$J\scripts\vuelta.py`" `"$q`" --exportar" -Titulo 'python vuelta.py <carpeta> --exportar (sacar el PDF)' -En $M -Segundos 420 -Contiene 'Exportado'
  Orden 'node motor/manual.mjs generar' -Titulo 'node motor/manual.mjs generar (el manual nuevo sale aprobado y con PDF)' -En $M -Contiene 'Aprobado por el juez'
  Web 'http://127.0.0.1:4800/' -Contiene 'Señales y pedidos de Iñaki, año a año', 'Aprobado por el juez' -Titulo 'el panel abierto enseña el manual nuevo aprobado'
  Orden "python `"$C\scripts\reparar.py`" `"$q`"" -Titulo 'python reparar.py <carpeta>' -En $M -Espera 0, 1
}
Orden "python `"$J\scripts\aprender.py`" peso" -Titulo 'python aprender.py peso' -En $M -Espera 0, 1
Orden "python `"$J\scripts\aprender.py`" pendiente `"$q`"" -Titulo 'python aprender.py pendiente <carpeta>' -En $M
Orden "python `"$J\scripts\aprender.py`" dueno `"Aquí hay demasiadas cosas`" --manual `"$q`"" -Titulo 'python aprender.py dueno (corrección del dueño, con tilde)' -En $M
Parar $p

# --- reinstalar sin pisar
$u8 = New-Object Text.UTF8Encoding($true)
$marca = (Leer "$M\marca.json"); [IO.File]::WriteAllText("$M\marca.json", $marca.Replace('Estudio Faro', 'Pastelería Iñaki'), $u8)
$lm = (Leer "$M\lead-magnet.json"); [IO.File]::WriteAllText("$M\lead-magnet.json", "$lm`n", $u8)
[IO.File]::AppendAllText("$C\references\formas.md", "`nRegla del dueño: siempre con ñ.`n")
[IO.File]::AppendAllText("$C\references\reglas.md", "`nOtra cosa mía.`n")
$v2 = Join-Path $T 'versión dos'; New-Item -ItemType Directory -Force $v2 | Out-Null
Copy-Item -LiteralPath (Join-Path $baja $paq) -Destination $v2 -Recurse
[IO.File]::AppendAllText("$v2\$paq\skills\manual-crear\references\reglas.md", "`nNovedad del paquete en reglas.`n")
[IO.File]::AppendAllText("$v2\$paq\skills\manual-crear\references\construir.md", "`nNovedad del paquete en construir.`n")
New-Item -ItemType Directory -Force "$casa\.codex" | Out-Null
$antes = @{ marca = (Get-FileHash "$M\marca.json").Hash; lm = (Get-FileHash "$M\lead-magnet.json").Hash; web = (Get-FileHash "$q\web.json").Hash }
$p = Fondo 'node' 'motor/manual.mjs panel' $M
Start-Sleep 3
Orden "node $paq/instalar.mjs" -Titulo 'reinstalar una versión nueva encima, con el panel abierto, marca cambiada (con BOM) y .codex' -En $v2 -Segundos 480
Comprueba 'no pisa marca, páginas de regalo ni los manuales del dueño' {
  $ok = ((Get-FileHash "$M\marca.json").Hash -eq $antes.marca) -and ((Get-FileHash "$M\lead-magnet.json").Hash -eq $antes.lm) -and ((Get-FileHash "$q\web.json").Hash -eq $antes.web) -and (Test-Path "$M\manuales\mi-presupuesto\web.json")
  "intactos: $ok"; $ok
}
Comprueba 'en las skills: lo mío se queda, lo nuevo del paquete entra y lo que choca se deja aparte' {
  $a = (Leer "$C\references\formas.md").Contains('siempre con ñ'); $b = (Leer "$C\references\reglas.md").Contains('Otra cosa mía'); $c2 = (Leer "$C\references\construir.md").Contains('Novedad del paquete en construir')
  $d = (Leer "$casa\.claude\skills-nuevo\manual-crear\references\reglas.md").Contains('Novedad del paquete en reglas'); $x = Test-Path "$casa\.codex\skills\manual-juez\SKILL.md"
  "mío $a $b · nuevo $c2 · aparte $d · codex $x"; $a -and $b -and $c2 -and $d -and $x
}
Web 'http://127.0.0.1:4800/' -Contiene 'Pastelería Iñaki' -Titulo 'tras reinstalar, el panel abierto enseña mi marca con tildes'
Parar $p
if ($esc -eq 'node22-limpio') {
  Orden "Set-ExecutionPolicy -Scope Process Restricted -Force; powershell -NoProfile -ExecutionPolicy Bypass -File .\instalar.ps1" -Titulo '.\instalar.ps1 (con -ExecutionPolicy Bypass)' -En "$baja\$paq" -Segundos 480
}

# --- desinstalar, como lo dice la skill: borrar manual-* de skills, agents, skills-base y skills-nuevo en .claude (y .codex); Manuales, no
$borra = 'foreach ($b in ".claude", ".codex") { foreach ($d in "skills", "agents", "skills-base", "skills-nuevo") { $p = Join-Path $env:USERPROFILE "$b\$d"; if (Test-Path -LiteralPath $p) { Get-ChildItem -LiteralPath $p -Filter "manual-*" | Remove-Item -Recurse -Force } } }'
Orden $borra -Titulo 'desinstalar (orden escrita por la prueba a partir de la frase de la skill)' -En $casa
Comprueba 'no queda ninguna skill ni agente manual-*, y Manuales sigue' {
  $q2 = @(Get-ChildItem "$casa\.claude\skills", "$casa\.claude\agents", "$casa\.claude\skills-base" -Filter 'manual-*' -ErrorAction SilentlyContinue)
  "quedan $($q2.Count) · Manuales: $(Test-Path "$M\manuales\prueba-juez") · skills-anteriores: $(@(Get-ChildItem "$casa\.claude\skills-anteriores" -ErrorAction SilentlyContinue).Count)"
  ($q2.Count -eq 0) -and (Test-Path "$M\manuales\prueba-juez")
}
# --- las órdenes winget del encargo, tal cual (al final: en este Windows ya están y podrían actualizarlos)
if ($esc -eq 'solo-edge') {
  Prueba-Winget 'winget install -e --id OpenJS.NodeJS.LTS --source winget'
  Prueba-Winget 'winget install -e --id Google.Chrome --source winget'
}
Fin
