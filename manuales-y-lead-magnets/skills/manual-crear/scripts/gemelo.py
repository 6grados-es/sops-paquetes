#!/usr/bin/env python3
"""Saca el gemelo en texto de un manual desde su HTML final: es lo que copia el botón «Para Claude» de la web.

  python3 gemelo.py <manual.final.html> <id>.md --titulo "Mi presupuesto"

El texto de los dibujos sale como [Dibujo: …]; el pie de página no sale; los bloques de código van enteros.
"""
import argparse, re, sys
from html.parser import HTMLParser
from pathlib import Path
[s.reconfigure(encoding="utf-8") for s in (sys.stdout, sys.stderr)]  # Windows: cp1252

import marca


class AMd(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.pie = False; s.out = []; s.buf = ''; s.pre = False; s.skip = 0; s.svg = 0; s.svgtxt = []; s.intxt = False; s.cap = ''; s.li = False; s.liusado = False; s.npag = 0
    def flush(s, pref=''):
        t = re.sub(r'[ \t]*\n[ \t]*', ' ', s.buf).strip()
        if t:
            if s.li and not pref: pref = '  ' if s.liusado else '- '; s.liusado = True
            s.out.append(pref + t)
        s.buf = ''
    def handle_starttag(s, tag, at):
        a = dict(at); cl = (a.get('class', '') or '').split()
        if tag in ('style', 'script', 'title'): s.skip += 1
        elif tag == 'div' and 'pie' in cl: s.skip += 1; s.flush(); s.pie = True
        elif tag == 'div' and 'pag' in cl: s.flush(); s.npag += 1; s.out.append(f'## Página {s.npag}')
        elif tag == 'svg': s.flush(); s.svg += 1; s.svgtxt = []
        elif tag == 'text' and s.svg: s.intxt = True; s.cap = ''
        elif tag == 'pre': s.flush(); s.pre = True
        elif tag == 'li': s.flush(); s.li = True; s.liusado = False
        elif tag == 'span' and ('tag' in cl or 'vis' in cl): s.flush()
        elif tag == 'span' and 'caja' in cl: s.buf += '[ ] '
        elif tag in ('small', 'cite'): s.buf += ' — '
        elif tag == 'div' and s.buf.strip() == '[ ]': pass
        elif tag in ('h1', 'h2', 'h3', 'p', 'figcaption', 'blockquote', 'div', 'section', 'ul', 'ol'): s.flush()
        elif tag == 'br': s.buf += ' '
    def handle_endtag(s, tag):
        if tag in ('style', 'script', 'title'): s.skip -= 1
        elif tag == 'div' and s.pie: s.pie = False; s.skip -= 1
        elif tag == 'svg' and s.svg:
            s.svg -= 1; s.out.append('[Dibujo: ' + ' · '.join(t for t in s.svgtxt if t) + ']')
        elif tag == 'text' and s.svg: s.intxt = False; s.svgtxt.append(s.cap.strip())
        elif tag == 'pre': s.out.append('```\n' + s.buf.strip('\n') + '\n```'); s.buf = ''; s.pre = False
        elif tag in ('h1', 'h2', 'h3'): s.flush({'h1': '# ', 'h2': '### ', 'h3': '#### '}[tag])
        elif tag == 'li': s.flush(); s.li = False
        elif tag == 'blockquote': s.flush('> ')
        elif tag in ('p', 'figcaption', 'div', 'section'): s.flush()
    def handle_data(s, d):
        if s.skip: return
        if s.intxt: s.cap += d
        elif s.svg: return
        else: s.buf += d
    def handle_startendtag(s, tag, at): s.handle_starttag(tag, at)


p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument("html"); p.add_argument("md"); p.add_argument("--titulo", required=True)
a = p.parse_args()
m = AMd(); m.feed(Path(a.html).read_text(encoding="utf-8")); m.flush()
if not m.npag: raise SystemExit("No encuentro páginas: cada una es un <div class=\"pag\">.")
Path(a.md).write_text(f"# {a.titulo} · {marca.leer().get('nombre', 'manual')}\n\n" + "\n\n".join(m.out) + "\n", encoding="utf-8")
print(f"{a.md}: {m.npag} páginas")
