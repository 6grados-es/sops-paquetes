from pathlib import Path
D=Path(__file__).parent
def tk(x,y,r,h,n,q,ac=False):
    c='var(--acento)' if ac else 'var(--tinta)'
    z=f'M0,0 H176 V{h} '+''.join(f'L{176-22*i},{h-(12 if i%2 else 0)} ' for i in range(1,9))+'Z'
    return f'<g transform="translate({x} {y}) rotate({r})"><path d="{z}" style="fill:var(--papel);stroke:{c};stroke-width:2.5"/><text x="18" y="68" style="font:800 40px var(--f-tit);fill:{c}">{n}</text><text x="18" y="114" style="font:700 38px var(--f-mano);fill:var(--tinta)">{q}</text><path d="M18 140H150M18 166H120" style="stroke:var(--linea);stroke-width:3"/></g>'
(D/'pincho.svg').write_text('<svg viewBox="0 0 640 470" xmlns="http://www.w3.org/2000/svg"><path d="M20 60 C200 90 440 90 620 60" style="fill:none;stroke:var(--tinta);stroke-width:4"/>'
 +tk(30,74,-4,270,'10:00','Luis')+tk(232,88,2,320,'12:00','Marta',True)+tk(436,78,5,270,'17:30','Rosa')
 +''.join(f'<rect x="{x}" y="62" width="22" height="42" rx="6" style="fill:var(--acento)"/>' for x in (105,310,515))+'<text x="320" y="460" text-anchor="middle" style="font:700 34px var(--f-mano);fill:var(--acento)">lo de mañana, de un vistazo</text></svg>', encoding="utf-8")
def q(x,y,r,t,a=False):
    c='var(--acento)' if a else 'var(--gris)'
    return f'<g transform="translate({x} {y}) rotate({r})"><rect width="170" height="90" rx="10" style="fill:var(--papel);stroke:{c};stroke-width:2.5;stroke-dasharray:{"0" if a else "7 6"}"/><text x="85" y="58" text-anchor="middle" style="font:700 30px var(--f-mano);fill:{c}">{t}</text></g>'
(D/'rosa.svg').write_text('<svg viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg">'+q(30,40,-8,'¿qué hora?')+q(235,100,6,'¿qué día?')+q(440,30,9,'¿cuánto?')+'<text x="320" y="245" text-anchor="middle" style="font:800 34px var(--f-tit);fill:var(--acento)">¿Y lo de Rosa?</text></svg>', encoding="utf-8")
