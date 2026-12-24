#!/usr/bin/env python3
"""piezas.py lista | piezas.py iguales <html>. Dice qué piezas hay y cuáles de un manual siguen como la original (salvo huecos)."""
import json, pathlib, re, sys
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252

PIEZAS = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'piezas'
BLOQUE = re.compile(r'<!-- pieza:([\w-]+) -->(.*?)<!-- /pieza:\1 -->', re.S)
PAGINA = re.compile(r'<(?:div|section|article)\b[^>]*?\sclass="(?:[^"]*\s)?pag(?:\s[^"]*)?"')
# un hueco admite texto y etiquetas de línea, nunca cajas nuevas
HUECO = r'(?:[^<]|</?(?:b|i|em|strong|span|code|a|br|kbd)\b[^<>]*>)*?'


def limpio(s):
    s = re.sub(r'<!--.*?-->', '', s, flags=re.S)
    return re.sub(r'>\s+<', '><', re.sub(r'\s+', ' ', s)).strip()


def igual(nombre, cuerpo):
    original = PIEZAS / f'{nombre}.html'
    if not original.is_file():
        return False
    trozos = re.split(r'\{\{\w+\}\}', limpio(BLOQUE.search(original.read_text(encoding='utf-8')).group(2)))
    return re.fullmatch(HUECO.join(map(re.escape, trozos)), limpio(cuerpo)) is not None


def main(args):
    if args == ['lista']:
        for f in sorted(PIEZAS.glob('*.html')):
            para = re.search(r'<!-- para: (.*?) -->', f.read_text(encoding='utf-8'))
            print(f'{f.stem}: {para.group(1) if para else ""}')
    elif len(args) == 2 and args[0] == 'iguales':
        s = pathlib.Path(args[1]).read_text(encoding='utf-8')
        print(json.dumps([{'pieza': m[1], 'pagina': len(PAGINA.findall(s[:m.start()])), 'igual': igual(m[1], m[2])}
                          for m in BLOQUE.finditer(s)], ensure_ascii=False))
    else:
        sys.exit(__doc__)


main(sys.argv[1:])
