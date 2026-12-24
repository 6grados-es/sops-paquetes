# Uso: python3 incrustar.py <carpeta>/manual.html  -> <carpeta>/manual.final.html
# Mete en línea los SVG de dibujos/ (<!--SVG:nombre-->), para que hereden las fuentes de la página.
import sys, re, pathlib
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252
src = pathlib.Path(sys.argv[1]); base = src.parent / 'dibujos'
s = src.read_text(encoding="utf-8")
def svg(m):
    t = (base / f'{m.group(1)}.svg').read_text(encoding="utf-8")
    t = re.sub(r'<\?xml[^>]*\?>', '', t)
    return t.replace('<svg', '<svg class="dibujo"', 1)
s, n = re.subn(r'<!--SVG:([\w-]+)-->', svg, s)
out = src.with_name(src.stem + '.final.html'); out.write_text(s, encoding="utf-8")
print(f'{n} dibujos incrustados -> {out}')
