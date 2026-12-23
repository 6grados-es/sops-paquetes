# contacto-frio

Qué consigues: de una lista de negocios que no te conocen a conversaciones, sin saltarte la ley. Tu Claude mira la web de cada uno, escribe lo que vas a decir, apunta lo que pasó y te dice a quién le toca hoy. **No envía ni llama**: eso lo haces tú.

## Instalar

Abre en Claude Code tu carpeta «Mi lista» y pega esta frase:

> Instala la skill contacto-frio: descarga https://github.com/6grados-es/sops-paquetes/raw/main/zip/contacto-frio.zip en una carpeta temporal, descomprímelo y deja su carpeta `contacto-frio` dentro de la carpeta abierta. Después copia `contacto-frio/contacto-frio` en mi carpeta de skills (~/.claude/skills) y dime cómo empezar.

## Qué necesitas
- Claude Code (de pago). Si falta Python 3, lo instala Claude.
- Nada de cuentas nuevas. La Lista Robinson se consulta en listarobinson.es (su web da tarifa sin coste a micro y pequeñas empresas).

## Cómo compruebas que funciona
Escribe: «monta mi lista de contacto en frío». Te hará sus preguntas todas juntas y creará `lista.csv`. Para saber si la ley ha cambiado: `python3 comprobar-ley.py`.

Hecho por 6 Grados.
