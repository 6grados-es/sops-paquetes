. "$PSScriptRoot\comun.ps1"
Orden 'node -e "process.exit(3)"'
Orden 'node -e "console.log(''año ñandú'')"' -Contiene 'año ñandú'
Orden 'Get-Item C:\no-existe'
Orden 'node -e "console.error(''a stderr'');"'
Fin
