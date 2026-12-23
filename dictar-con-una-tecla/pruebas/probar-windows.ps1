# Prueba el cambio de ajustes de Handy y que los guiones se leen. No toca tu equipo.
$aqui = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '../scripts/windows'
$mal = 0
function Ok([bool]$bien, [string]$que) { if ($bien) { "OK   $que" } else { "MAL  $que"; $script:mal = 1 } }
foreach ($g in Get-ChildItem $aqui -Filter *.ps1) {
  $errores = $null; $null = [System.Management.Automation.Language.Parser]::ParseFile($g.FullName, [ref]$null, [ref]$errores)
  Ok ($errores.Count -eq 0) "se lee $($g.Name)"
}
if (-not $env:APPDATA) { $env:APPDATA = [System.IO.Path]::GetTempPath() }
$f = Join-Path ([System.IO.Path]::GetTempPath()) ('ajustes-' + [guid]::NewGuid() + '.json')
$original = '{"settings":{"onboarding_completed":false,"selected_model":"","spoken_languages":[],"reliable_paste":false,"clipboard_handling":"dont_modify","autostart_enabled":false,"paste_method":"ctrl_v","shortcut_activation":"hold_or_toggle","bindings":{"transcribe":{"id":"transcribe","current_binding":"ctrl+space"},"cancel":{"current_binding":"escape"}},"otra_cosa":7}}'
[System.IO.File]::WriteAllText($f, $original)
function Get-Process { }   # para la prueba, como si Handy estuviera cerrado
& (Join-Path $aqui 'ajustes-handy.ps1') -Ruta $f | Out-Null
$j = Get-Content -Raw $f | ConvertFrom-Json
Ok ($j.settings.bindings.transcribe.current_binding -eq 'f23') 'Handy queda en F23'
Ok ($j.settings.bindings.cancel.current_binding -eq 'escape') 'el resto de atajos sigue'
Ok ($j.settings.shortcut_activation -eq 'toggle' -and $j.settings.otra_cosa -eq 7) 'pulsar para empezar y parar, y lo demas sigue'
Ok ([System.IO.File]::ReadAllText("$f.antes-del-dictado") -eq $original) 'hay copia de antes'
Remove-Item $f, "$f.antes-del-dictado"
exit $mal
