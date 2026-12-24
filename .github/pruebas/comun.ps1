# Arnés común. Cada orden se lanza en un Windows PowerShell 5.1 hijo; un fallo no corta las siguientes.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$script:n = 0
$script:filas = New-Object System.Collections.Generic.List[string]
$script:fallos = New-Object System.Collections.Generic.List[string]
$T = Join-Path $env:RUNNER_TEMP 'prueba'
Set-Variable -Name T -Option ReadOnly
$Raro = Join-Path $T 'Carpeta de José Muñoz'
$Des = Join-Path $T 'descargas'
foreach ($d in $T, $Raro, $Des) { New-Item -ItemType Directory -Force -Path $d | Out-Null }
$vacio = Join-Path $T 'vacio.txt'; [IO.File]::WriteAllText($vacio, '')

function Leer([string]$f) { if (Test-Path -LiteralPath $f) { [IO.File]::ReadAllText($f, [Text.Encoding]::UTF8) } else { '' } }
function Anotar([string]$titulo, [string]$salida, [bool]$bien, [string]$codigo) {
  $script:n++
  $estado = if ($bien) { 'bien' } else { 'MAL' }
  Write-Host ""
  Write-Host "==== ORDEN $($script:n) · $titulo"
  $l = @($salida -split "`r?`n" | Where-Object { $_.Trim() })
  if ($l.Count -gt 45) { ($l[0..24] + '  [...]' + $l[($l.Count - 18)..($l.Count - 1)]) | ForEach-Object { Write-Host "  | $_" } } else { $l | ForEach-Object { Write-Host "  | $_" } }
  Write-Host "  codigo: $codigo -> $estado"
  $dos = (@($l | Select-Object -First 2) -join ' / ')
  if ($dos.Length -gt 220) { $dos = $dos.Substring(0, 220) }
  $script:filas.Add("| $($script:n) | $($titulo.Replace('|','¦')) | $($dos.Replace('|','¦')) (cod. $codigo) | $estado |")
  if (-not $bien) { $script:fallos.Add("$($script:n) · $titulo (cod. $codigo)") }
}
# Lanza una orden tal cual. -Espera: códigos que cuentan como bien. -Contiene: trozos que deben salir.
function Orden {
  param([string]$Cmd, [string]$Titulo, [string]$En = $Des, [int[]]$Espera = @(0), [string[]]$Contiene = @(), [int]$Segundos = 240, [switch]$Restringida)
  if (-not $Titulo) { $Titulo = $Cmd }
  Write-Host ""; Write-Host ">>> $Cmd   [en $En]"
  $cuerpo = "`$ProgressPreference='SilentlyContinue'; try{[Console]::OutputEncoding=[Text.Encoding]::UTF8}catch{}; Set-Location -LiteralPath '$($En.Replace("'","''"))'; `$global:LASTEXITCODE=`$null`n$Cmd`n`$__ok=`$?; if (`$LASTEXITCODE -ne `$null) { exit `$LASTEXITCODE }; if (-not `$__ok) { exit 1 }; exit 0"
  $enc = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($cuerpo))
  $pol = if ($Restringida) { 'Restricted' } else { 'Bypass' }
  $o = Join-Path $T "o$($script:n).txt"; $e = Join-Path $T "e$($script:n).txt"
  $p = Start-Process powershell.exe -ArgumentList "-NoProfile -NonInteractive -ExecutionPolicy $pol -OutputFormat Text -EncodedCommand $enc" -RedirectStandardOutput $o -RedirectStandardError $e -RedirectStandardInput $vacio -NoNewWindow -PassThru
  $null = $p.Handle
  if ($p.WaitForExit($Segundos * 1000)) { $cod = $p.ExitCode } else { & taskkill.exe /T /F /PID $p.Id | Out-Null; $cod = 999 }
  $sal = (Leer $o) + "`n" + ((Leer $e) -replace '(?m)^#< CLIXML.*$', '' -replace '(?s)<Objs .*?</Objs>', '')
  $script:ultima = $sal
  $bien = ($Espera -contains $cod)
  foreach ($c in $Contiene) { if (-not $sal.Contains($c)) { $bien = $false; $sal = "[falta en la salida: $c]`n" + $sal } }
  Anotar $Titulo $sal $bien "$cod"
}
function Comprueba([string]$titulo, [scriptblock]$que) {
  try { $r = & $que; $vals = @($r); $bien = [bool]$vals[-1]; $det = (@($vals | Select-Object -SkipLast 1) -join "`n"); if (-not $det) { $det = "$($vals[-1])" }; Anotar $titulo $det $bien '-' }
  catch { Anotar $titulo "$_" $false 'error' }
}
# Deja un servidor corriendo y devuelve el proceso.
function Fondo([string]$exe, [string]$argumentos, [string]$en = $Des) {
  Write-Host ""; Write-Host ">>> (en segundo plano) $exe $argumentos   [en $en]"
  $k = [guid]::NewGuid().ToString('N').Substring(0, 6)
  $p = Start-Process $exe -ArgumentList $argumentos -WorkingDirectory $en -RedirectStandardOutput (Join-Path $T "f$k.txt") -RedirectStandardError (Join-Path $T "g$k.txt") -RedirectStandardInput $vacio -NoNewWindow -PassThru
  $p | Add-Member -NotePropertyName salida -NotePropertyValue (Join-Path $T "f$k.txt")
  $p | Add-Member -NotePropertyName errores -NotePropertyValue (Join-Path $T "g$k.txt")
  return $p
}
function Parar($p) { if ($p) { & taskkill.exe /T /F /PID $p.Id 2>$null | Out-Null; Start-Sleep -Milliseconds 700 } }
# Pide una página local: responde, declara utf-8, contiene los textos y no trae letras rotas.
function Web {
  param([string]$Url, [string[]]$Contiene = @(), [string]$Titulo, [string]$Metodo = 'GET', [string]$Cuerpo, [hashtable]$Cabeceras, [int]$Espera = 25, [switch]$SinCharset, [switch]$Binario)
  if (-not $Titulo) { $Titulo = "$Metodo $Url" }
  $limite = (Get-Date).AddSeconds($Espera); $r = $null; $err = ''
  do {
    try {
      $a = @{ Uri = $Url; UseBasicParsing = $true; Method = $Metodo; TimeoutSec = 15 }
      if ($Cuerpo) { $a.Body = [Text.Encoding]::UTF8.GetBytes($Cuerpo); $a.ContentType = 'application/json' }
      if ($Cabeceras) { $a.Headers = $Cabeceras }
      $r = Invoke-WebRequest @a
    } catch { $err = "$_"; if ($_.Exception.Response) { $err = "HTTP $([int]$_.Exception.Response.StatusCode) $err"; break }; Start-Sleep -Milliseconds 800 }
  } while (-not $r -and (Get-Date) -lt $limite)
  if (-not $r) { $script:ultima = ''; Anotar $Titulo "no responde: $err" $false 'error'; return }
  $txt = [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())
  $script:ultima = $txt
  $tipo = "$($r.Headers['Content-Type'])"
  $mal = @()
  if (-not $SinCharset -and $tipo -notmatch 'utf-8') { $mal += 'no declara utf-8' }
  if (-not $Binario -and ($txt.Contains([string][char]0xFFFD) -or $txt -cmatch 'Ã[¡©­³º±]')) { $mal += 'letras rotas' }
  foreach ($c in $Contiene) { if (-not $txt.Contains($c)) { $mal += "falta «$c»" } }
  $muestra = if ($Binario) { $txt.Substring(0, [Math]::Min(8, $txt.Length)) } else { @([regex]::Matches($txt, '[^<>"''\r\n]{0,30}[áéíóúñÁÉÍÓÚÑ¿][^<>"''\r\n]{0,30}') | Select-Object -First 2 | ForEach-Object { $_.Value.Trim() }) -join ' · ' }
  Anotar $Titulo "$($r.StatusCode) $tipo · $($txt.Length) letras · $muestra $(if ($mal) { '· ' + ($mal -join '; ') })" ($mal.Count -eq 0) "$($r.StatusCode)"
}
function Cabecera {
  $os = Get-CimInstance Win32_OperatingSystem
  Write-Host "Windows: $($os.Caption) $($os.Version)"
  Write-Host "PowerShell: $($PSVersionTable.PSVersion) ($($PSVersionTable.PSEdition))"
  foreach ($c in 'node', 'npm.cmd', 'git', 'python', 'python3', 'py', 'winget.exe', 'curl.exe', 'tar.exe', 'claude') {
    $g = Get-Command $c -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($g) { $v = try { (& $c --version 2>&1 | Select-Object -First 1) } catch { "$_" }; Write-Host "$c : $v  [$($g.Source)]" } else { Write-Host "$c : no está" }
  }
  Write-Host "Política de ejecución:"; Get-ExecutionPolicy -List | Out-String | Write-Host
}
function Prueba-Winget([string]$cmd) {
  if (Get-Command winget.exe -ErrorAction SilentlyContinue) { Orden $cmd -Espera 0, -1978335189, -1978335135 -Segundos 300 }
  else { Write-Host ">>> $cmd  -> NO PROBADO: este Windows de GitHub no trae winget" }
}
function Usuario([string]$dir) {
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $env:USERPROFILE = $dir; $env:HOMEDRIVE = $dir.Substring(0, 2); $env:HOMEPATH = $dir.Substring(2)
}
function Bajar([string]$url, [string]$archivo, [string]$dir) {
  Orden "curl.exe -fL -o $archivo $url" -En $dir
  Orden "Expand-Archive -LiteralPath $archivo -DestinationPath . -Force" -En $dir
}
# El instalador desde carpeta y usuario con y sin tildes, con el Node que se pone hoy y con el 22.
function Instalar-Combinaciones([string]$paquete, [string[]]$nodos) {
  $u = $env:USERPROFILE; $hd = $env:HOMEDRIVE; $hp = $env:HOMEPATH
  foreach ($node in $nodos) {
    $v = & $node --version
    Comprueba "node $paquete/instalar.mjs con Node $v, carpeta y usuario con y sin tildes" {
      $todo = $true; $i = 0
      foreach ($o in @(@('origen llano', 'c\o'), @('origen con tildes', 'c\Descargas de Íñigo'))) {
        foreach ($d in @(@('usuario llano', 'c\u'), @('usuario con tildes', 'c\María'))) {
          $i++
          $org = Join-Path $T "$($o[1])\$i-$($v)"; New-Item -ItemType Directory -Force $org | Out-Null
          Copy-Item -LiteralPath (Join-Path $Des $paquete) -Destination $org -Recurse -Force
          Usuario (Join-Path $T "$($d[1])\$i-$v")
          Push-Location -LiteralPath $org
          $s = & $node "$paquete/instalar.mjs" 2>&1 | Out-String
          $c = $LASTEXITCODE; Pop-Location
          "$($o[0]) + $($d[0]): codigo $c"
          if ($c -ne 0) { $todo = $false }
        }
      }
      $todo
    }
  }
  $env:USERPROFILE = $u; $env:HOMEDRIVE = $hd; $env:HOMEPATH = $hp
}
# Comprueba aparte el arreglo propuesto (copiar archivo a archivo) sobre una COPIA del instalador. El paquete no se toca.
function Probar-Arreglo([string]$paquete) {
  $u = $env:USERPROFILE; $hd = $env:HOMEDRIVE; $hp = $env:HOMEPATH
  $org = Join-Path $T 'Arreglo de Íñigo'; New-Item -ItemType Directory -Force $org | Out-Null
  Copy-Item -LiteralPath (Join-Path $Des $paquete) -Destination $org -Recurse -Force
  & node "$PSScriptRoot\arreglo.mjs" (Join-Path $org "$paquete\instalar.mjs")
  Usuario (Join-Path $T 'arreglo\María')
  Orden "& `"$env:NODE_PREVIO`" $paquete/instalar.mjs" -Titulo "(comprobar arreglo con Node 22, copia del instalador sin cpSync) carpeta y usuario con tildes" -En $org
  $env:USERPROFILE = $u; $env:HOMEDRIVE = $hd; $env:HOMEPATH = $hp
}
# Si el instalador se cae con tildes, se copia a mano para poder probar lo demás en esa carpeta.
function Si-No-Instalo([string]$origen, [string]$destino) {
  if (-not (Test-Path -LiteralPath (Join-Path $destino 'SKILL.md'))) {
    Write-Host "(prueba) el instalador no dejó la skill; se copia a mano para seguir probando"
    New-Item -ItemType Directory -Force $destino | Out-Null
    Copy-Item -Path (Join-Path $origen '*') -Destination $destino -Recurse -Force
  }
}
function Fin {
  Write-Host ""; Write-Host "=====TABLA====="
  Write-Host "| n | orden | qué salió | resultado |"; Write-Host "|---|---|---|---|"
  $script:filas | ForEach-Object { Write-Host $_ }
  Write-Host "=====FIN TABLA====="
  Write-Host "BIEN: $($script:n - $script:fallos.Count)  MAL: $($script:fallos.Count)"
  $script:fallos | ForEach-Object { Write-Host "FALLO $_" }
  if ($script:fallos.Count) { exit 1 } else { exit 0 }
}
