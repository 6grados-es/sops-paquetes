. "$PSScriptRoot\comun.ps1"
Cabecera
$zip = 'https://github.com/6grados-es/sops-paquetes/raw/main/zip/newsletter-propia.zip'

function Vuelta([string]$dir, [string]$etiqueta, [int]$puerto) {
  Write-Host "######## $etiqueta · descarga en $dir · usuario $env:USERPROFILE"
  $skill = Join-Path $env:USERPROFILE '.claude\skills\carta-semanal'
  $casa = Join-Path $env:USERPROFILE 'mi-carta'
  Orden 'node --version' -En $dir
  Bajar $zip 'newsletter-propia.zip' $dir
  Orden 'node newsletter-propia/instalar.mjs' -En $dir -Contiene 'Listo.'
  if (-not (Test-Path -LiteralPath "$casa\app\carta.mjs")) {
    Write-Host '(prueba) el instalador no dejó el panel; se copia a mano para seguir probando'
    New-Item -ItemType Directory -Force "$casa\app" | Out-Null
    Copy-Item -Path (Join-Path $dir 'newsletter-propia\app\*') -Destination "$casa\app" -Recurse -Force
  }
  Si-No-Instalo (Join-Path $dir 'newsletter-propia\skills\carta-semanal') $skill
  $c = 'node "$HOME/mi-carta/app/carta.mjs"'
  Orden "$c estado" -Contiene 'PRÁCTICA', '24 personas'
  $env:CARTA_PUERTO = "$puerto"
  $p = Fondo 'node' "`"$casa\app\carta.mjs`" panel --abrir" $casa
  $u = "http://127.0.0.1:$puerto"
  Web "$u/" -Titulo "$etiqueta · panel en el puerto $puerto (CARTA_PUERTO)"
  Web "$u/panel.js" @('Personas') -Titulo "$etiqueta · panel.js"
  Web "$u/panel.css" -Titulo "$etiqueta · panel.css"
  [IO.File]::WriteAllText("$casa\ajustes.json", '{"remite":"Iñaki Peña","servicios":"reformas de baños","prueba":"prueba@ejemplo.com","privacidad":"Soy Iñaki Peña. Uso tu correo para la carta. Lo guardo hasta que pidas la baja."}')
  Orden "$c ajustes `"$casa\ajustes.json`"" -Contiene 'Guardado'
  Web "$u/?p=alta" @('La carta semanal de Iñaki Peña', 'type="checkbox"') -Titulo "$etiqueta · formulario de alta, casilla sin marcar"
  Comprueba "$etiqueta · la casilla sale sin marcar y sin ser obligatoria" { $h = $script:ultima; $m = [regex]::Match($h, '<input type="checkbox"[^>]*>').Value; $m; $m -and $m -notmatch 'checked|required' }
  Orden "$c importar `"$casa\app\ejemplo\contactos.csv`"" -Contiene 'Nuevas'
  # Como guarda Excel o PowerShell 5.1 por defecto (ANSI)
  "email;nombre;permiso;fecha;prueba;cliente`r`nbegona@ejemplo.com;Begoña Muñoz;sí;2026-03-14;Marcó la casilla en la feria;" | Set-Content "$casa\lista-excel.csv"
  Orden "$c importar `"$casa\lista-excel.csv`"" -Titulo "$etiqueta · importar un CSV en ANSI con ñ (como Excel)" -Contiene 'Nuevas 1'
  [IO.File]::WriteAllText("$casa\carta1.txt", "El año que empecé`r`n`r`nHola {nombre},`r`n`r`nEsta semana cambié una bañera en Cádiz y aprendí algo sobre la señal. Si quieres que mire la tuya, contéstame.`r`n")
  Orden "$c borrador-carta `"$casa\carta1.txt`"" -Contiene 'guardada'
  $id = [regex]::Match($script:ultima, 'Carta (\d+)').Groups[1].Value
  Orden "$c probar $id" -Contiene 'Prueba enviada'
  Comprueba "$etiqueta · la prueba queda en buzon-de-pruebas con tildes bien" { $f = Get-ChildItem "$casa\datos\buzon-de-pruebas" -File | Sort-Object LastWriteTime -Descending | Select-Object -First 1; $t = Leer $f.FullName; $f.Name; $t.Contains('El año que empecé') -or $t.Contains('Cádiz') }
  [IO.File]::WriteAllText("$casa\bienvenida.txt", "Bienvenida a la carta`r`n`r`nHola {nombre}, soy Iñaki. Los martes te escribo.`r`n")
  Orden "$c bienvenida `"$casa\bienvenida.txt`"" -Contiene 'Guardada'
  Orden "$c probar bienvenida" -Contiene 'Prueba enviada'
  Orden "$c bienvenida --encender" -Contiene 'encendida'
  Web "$u/publico" -Metodo POST -Cuerpo '{"f":"publicoAlta","d":{"email":"nueva@ejemplo.com","nombre":"Núria","acepta":true}}' -Titulo "$etiqueta · alta desde el formulario"
  Orden "$c enviar $id" -Contiene 'NO he enviado nada'
  $num = [regex]::Match($script:ultima, 'Iría a (\d+)').Groups[1].Value
  $sello = [regex]::Match($script:ultima, '--sello\s+(\S+)').Groups[1].Value
  Orden "$c enviar $id --si $num --sello $sello" -Contiene 'Práctica'
  Orden "$c baja nueva@ejemplo.com" -Contiene 'De baja'
  Orden "$c volver nueva@ejemplo.com `"lo pidió por teléfono`"" -Contiene 'Sin permiso'
  Orden "$c parar $id" -Titulo "$c parar (una que ya salió: lo dice y sale con 1)" -Espera 1 -Contiene 'no está saliendo'
  Web "$u/api/hacer" -Metodo POST -Cuerpo '{"accion":"panel","datos":{}}' -Contiene 'Begoña Muñoz', 'Núria' -Titulo "$etiqueta · el panel enseña Begoña Muñoz y Núria bien escritas"
  Orden "$c estado" -Contiene 'Carta'
  Orden "$c google" -Contiene 'Nucleo.gs'
  Orden "Get-Content -Raw -Encoding UTF8 `"$casa\para-google\Codigo.gs`" | Set-Clipboard" -Titulo "$etiqueta · Get-Content -Raw -Encoding UTF8 archivo | Set-Clipboard"
  Comprueba "$etiqueta · lo copiado al portapapeles es igual que el archivo" { $a = (Leer "$casa\para-google\Codigo.gs").TrimEnd(); $b = "$(Get-Clipboard -Raw)".TrimEnd(); "$($a.Length) letras / $($b.Length) en el portapapeles"; ($a -replace "`r`n", "`n") -ceq ($b -replace "`r`n", "`n") }
  Orden 'node newsletter-propia/instalar.mjs' -Titulo "$etiqueta · instalar encima con el panel abierto" -En $dir -Contiene 'Listo.'
  Orden "$c estado" -Titulo "$etiqueta · los datos siguen tras instalar encima" -Contiene 'Carta'
  Parar $p
  Orden 'powershell -ExecutionPolicy Bypass -File instalar.ps1' -En (Join-Path $dir 'newsletter-propia') -Contiene 'Listo.'
  Orden "$c desconectar" -Contiene 'práctica'
  Orden "$c ejemplo --si" -Contiene 'rehechos'
  $env:CARTA_PUERTO = $null
}
$casaReal = $env:USERPROFILE
Usuario (Join-Path $T 'u'); Vuelta $Des 'vuelta 1' 4747
Orden 'node "$HOME/mi-carta/app/carta.mjs" google' -Titulo 'conectar.md paso 1, tal como está: node "$HOME/mi-carta/app/carta.mjs" google' -Contiene 'Nucleo.gs'
Orden '& "C:\Program Files\nodejs\node.exe" --version' -Titulo 'encargo: & "C:\Program Files\nodejs\node.exe"'
$env:CARTA_PUERTO = '4750'
Orden 'node "$HOME/mi-carta/app/carta.mjs" estado' -Titulo 'práctica: al abrirla en otro puerto (4750), la dirección del formulario le sigue' -Contiene '4750'
$env:CARTA_PUERTO = $null
Orden 'Remove-Item -Recurse -Force "$env:USERPROFILE\.claude\skills\carta-semanal", "$env:USERPROFILE\mi-carta"' -Titulo 'quitar (LEEME «Quitarlo»: las dos carpetas)'
Comprueba 'quitado: no quedan la skill ni mi-carta' { -not (Test-Path "$env:USERPROFILE\.claude\skills\carta-semanal") -and -not (Test-Path "$env:USERPROFILE\mi-carta") }
Usuario (Join-Path $Raro 'usuario María Ibáñez'); Vuelta $Raro 'vuelta 2 (espacios y tildes)' 4750
Usuario $casaReal
Orden 'nslookup -type=TXT example.com' -Titulo 'conectar.md: nslookup -type=TXT dominio'
Orden 'Expand-Archive -LiteralPath newsletter-propia.zip -DestinationPath con-restricted -Force' -Titulo 'Expand-Archive con la política de un Windows recién puesto (Restricted)' -Restringida
Instalar-Combinaciones 'newsletter-propia' @((Get-Command node).Source, $env:NODE_PREVIO)
Prueba-Winget 'winget install OpenJS.NodeJS.LTS -e --source winget'
Fin
