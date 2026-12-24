. "$PSScriptRoot\comun.ps1"
Cabecera
$zip = 'https://github.com/6grados-es/sops-paquetes/raw/main/zip/el-cerebro-de-claude.zip'
$ins = 'https://raw.githubusercontent.com/6grados-es/6g-skills/main/cerebro/instalar-windows.ps1'
$py = (Get-Command python).Source

function Vuelta([string]$dir, [string]$etiqueta) {
  Write-Host "######## $etiqueta · descarga en $dir · usuario $env:USERPROFILE"
  $docs = Join-Path $env:USERPROFILE 'Documents'; New-Item -ItemType Directory -Force $docs, "$env:USERPROFILE\.claude" | Out-Null
  $gen = "$env:USERPROFILE\.claude\CLAUDE.md"
  [IO.File]::WriteAllText($gen, "# Mis reglas`r`n`r`nHáblame de tú, soy Iñaki. La señal es del 30 %.`r`n")
  $orig = Leer $gen
  Orden "curl.exe -fL -o instalar-windows.ps1 $ins" -En $dir
  Orden "powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Destino `"$docs`"" -En $dir -Contiene 'Cerebro instalado en'
  $cer = Join-Path $docs 'Cerebro'
  Comprueba "$etiqueta · están CLAUDE.md, INDICE.md, fichas/yo.md y la skill instalar-cerebro" { $f = 'CLAUDE.md', 'INDICE.md', 'fichas\yo.md', '.claude\skills\instalar-cerebro\SKILL.md' | ForEach-Object { Test-Path -LiteralPath (Join-Path $cer $_) }; "$f"; $f -notcontains $false }
  Comprueba "$etiqueta · las fichas se leen con tildes" { $t = Leer "$cer\CLAUDE.md"; ($t -match '[áéíóúñ]') -and -not ($t -cmatch 'Ã[¡©³º±]') }
  Orden "powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Destino `"$docs`"" -Titulo "$etiqueta · lanzar el instalador encima no pisa" -En $dir -Contiene 'Ya tienes un cerebro'
  Bajar $zip 'el-cerebro-de-claude.zip' $dir
  $pk = Join-Path $dir 'el-cerebro-de-claude'
  Orden 'powershell -ExecutionPolicy Bypass -File instalar-windows.ps1' -En $pk -Contiene 'Skill instalada'
  $skill = "$env:USERPROFILE\.claude\skills\el-cerebro-de-claude"
  Orden "powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Conectar -Carpeta `"$cer`"" -En $skill -Contiene 'Conectado'
  Comprueba "$etiqueta · CLAUDE.md: mis líneas siguen, con tildes, y la línea @ apunta a un archivo que existe" {
    $t = Leer $gen; $at = [regex]::Match($t, '(?m)^@(.+?)\r?$').Groups[1].Value; "@$at"
    $t.Contains('Háblame de tú, soy Iñaki. La señal es del 30 %.') -and $t.Contains('## Mi cerebro') -and $at -and (Test-Path -LiteralPath $at.Replace('\ ', ' ')) }
  Orden 'powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Conectar' -Titulo "$etiqueta · -Conectar sin decir carpeta (la busca) y ya estaba" -En $pk -Contiene 'Ya estaba conectado'
  Orden 'powershell -ExecutionPolicy Bypass -File instalar-windows.ps1' -Titulo "$etiqueta · instalar la skill encima" -En $pk -Contiene 'Skill instalada'
  # Chats antiguos, con datos inventados
  Orden 'python --version' -En $cer
  Orden "node `"$PSScriptRoot\datos.mjs`" `"$env:USERPROFILE`" `"$cer\instalacion`"" -Titulo "$etiqueta · (prueba) exportación y chat de Code inventados" -En $dir
  $g = "& `"$py`" .claude/skills/instalar-cerebro"
  Orden "$g/trocear.py --listar-code" -En $cer -Contiene 'Trabajo'
  Orden "$g/trocear.py --code-todas" -En $cer
  Comprueba "$etiqueta · hay chats troceados, con ñ" { $f = @(Get-ChildItem "$cer\instalacion\chats" -Filter *.md -ErrorAction SilentlyContinue); "$($f.Count) chats: $($f.Name -join ', ')"; $t = ($f | ForEach-Object { Leer $_.FullName }) -join ''; $f.Count -gt 0 -and $t.Contains('señora Peña') }
  Orden "$g/comprobar.py copia" -En $cer
  New-Item -ItemType Directory -Force "$cer\instalacion\notas" | Out-Null
  $prog = ''
  Get-ChildItem "$cer\instalacion\chats" -Filter *.md -ErrorAction SilentlyContinue | ForEach-Object { [IO.File]::WriteAllText("$cer\instalacion\notas\$($_.Name)", 'nada'); $prog += "- $($_.Name)`n" }
  [IO.File]::AppendAllText("$cer\instalacion\progreso.md", $prog)
  foreach ($o in 'tanda', 'citas', 'reten', 'fichas') { Orden "$g/comprobar.py $o" -En $cer }
  Remove-Item -Recurse -Force "$cer\instalacion\chats", "$cer\instalacion\notas", "$cer\instalacion\fichas-antes" -ErrorAction SilentlyContinue
  Orden "$g/comprobar.py carga" -En $cer -Contiene 'CARGA COMPLETA'
  Orden 'powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Desconectar' -En $skill -Contiene 'Desconectado'
  Comprueba "$etiqueta · tras desconectar mi archivo queda como estaba y la carpeta sigue" { $t = Leer $gen; "antes $($orig.Length) letras, después $($t.Length)"; ($t.TrimEnd() -ceq $orig.TrimEnd()) -and (Test-Path -LiteralPath "$cer\CLAUDE.md") }
}
$casa = $env:USERPROFILE
Usuario (Join-Path $T 'u'); Vuelta $Des 'vuelta 1'
Usuario (Join-Path $Raro 'usuario María Ibáñez'); Vuelta $Raro 'vuelta 2 (espacios y tildes)'
Usuario (Join-Path $T 'sin-cerebro')
Orden 'powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Conectar' -Titulo '-Conectar sin ninguna carpeta Cerebro: avisa y no toca' -En (Join-Path $Des 'el-cerebro-de-claude') -Espera 2 -Contiene 'No encuentro'
Usuario (Join-Path $T 'icloud'); $ic = "$env:USERPROFILE\iCloud Drive"; New-Item -ItemType Directory -Force $ic, "$env:USERPROFILE\.claude" | Out-Null
Orden "powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Destino `"$ic`"" -Titulo 'cerebro dentro de «iCloud Drive» (instalador)' -En $Des -Contiene 'Cerebro instalado en'
Orden 'powershell -ExecutionPolicy Bypass -File instalar-windows.ps1 -Conectar' -Titulo '-Conectar sin carpeta lo encuentra en «iCloud Drive»' -En (Join-Path $Des 'el-cerebro-de-claude') -Contiene 'Conectado'
Usuario $casa
Orden 'python3 --version' -Titulo 'python3 (así lo escribe la skill instalar-cerebro)'
Prueba-Winget 'winget install --id Python.Python.3.12 -e --source winget --accept-package-agreements --accept-source-agreements'
Comprueba 'python.exe está donde dice el encargo (%LOCALAPPDATA%\Programs\Python\Python312)' { $f = "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"; $f; Test-Path $f }
Fin
