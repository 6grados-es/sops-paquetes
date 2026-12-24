# Instalador para Windows (PowerShell 5.1 o posterior).
Set-Location -LiteralPath $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "Falta Node: instalalo desde https://nodejs.org y vuelve a lanzar esto."
  exit 1
}
node instalar.mjs
exit $LASTEXITCODE
