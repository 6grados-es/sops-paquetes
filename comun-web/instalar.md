# Instalar lo que falte

- Mac, en la Terminal: Homebrew (la orden de brew.sh; pide mi contraseña y que pulse Intro; al
  acabar enseña «Next steps»: dos órdenes que copio tal cual, y abro una Terminal nueva),
  `brew install gh`, `brew install node` y `npm install -g vercel`. git y python3 vienen con el
  Mac (si faltan, `xcode-select --install`).
- Windows, en PowerShell, en este orden. LO PRIMERO, antes de `npm` o `vercel`:
  `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` (contesto S o Y) y
  compruébalo con `Get-ExecutionPolicy`: tiene que decir RemoteSigned. Si no, o si
  `Get-ExecutionPolicy -List` muestra algo distinto de Undefined en MachinePolicy o UserPolicy,
  la política es de una empresa: para y dime que lo consulte con su persona de informática. No
  la rodees. Luego, una por una con `winget install`: Git.Git, GitHub.cli y Python.Python.3.12.
  Cierra y abre PowerShell. Node, en ZIP (el Control inteligente de aplicaciones puede bloquear
  su instalador): baja el de Node 22 o superior de nodejs.org/dist a `$env:TEMP\node.zip` y
  compara su huella con la de SHASUMS256.txt (si no, para):
    Get-FileHash "$env:TEMP\node.zip" -Algorithm SHA256
  Descomprímelo en `$env:USERPROFILE\node`, añade esa carpeta al PATH de mi usuario, reabre
  PowerShell y haz `npm install -g vercel`. No me pidas desactivar el Control inteligente de
  aplicaciones: usa el ZIP. Si git o gh «no existen» recién instalados, cierra y abre
  PowerShell; mientras, `$env:Path += ";C:\Program Files\Git\cmd"` o
  `$env:Path += ";C:\Program Files\GitHub CLI"`. Si python no funciona (acceso falso de la
  Microsoft Store), llama al instalado:
  `& "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"`.
