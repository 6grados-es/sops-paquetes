# Instala cada paquete con Node 22 en una carpeta de usuario con tilde y eñe, como la de muchos ordenadores en España.
$ErrorActionPreference = 'Continue'
$mal = @(); $bien = 0
foreach ($p in Get-ChildItem -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'instalar.mjs') }) {
  if ($p.Name -eq 'comun-web') { continue }   # no se instala suelto
  $casa = Join-Path $env:RUNNER_TEMP ("Jos" + [char]0xE9 + " Mu" + [char]0xF1 + "oz " + $p.Name)
  New-Item -ItemType Directory -Force $casa | Out-Null
  $sitio = Join-Path $casa $p.Name; Copy-Item $p.FullName $sitio -Recurse
  $env:USERPROFILE = $casa; $env:HOME = $casa
  Push-Location $sitio
  $sale = & node instalar.mjs 2>&1 | Out-String; $c = $LASTEXITCODE
  Pop-Location
  $n = @(Get-ChildItem $casa -Recurse -File -Filter 'SKILL.md' -Force | Where-Object { $_.FullName -like '*\.claude\skills\*' }).Count
  if ($c -eq 0 -and $n -ge 1) { $bien++; Write-Output "BIEN $($p.Name)" } else { $mal += $p.Name; Write-Output "MAL $($p.Name) codigo $c skills $n`n$sale" }
}
Write-Output "bien $bien, mal $($mal.Count): $($mal -join ', ')"
if ($mal.Count) { exit 1 }
