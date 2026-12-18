"""Metric carry-on and backpack patterns for the L1 travel boutiques.

blender -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 --python apps/game/scripts/saigon-l1/travel.py
"""
from math import cos, sin, tau, pi, copysign, exp
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pattern_mesh import save, skin


def arc_section(w, h, r, n=6, straight=6):
    # Start at the centre of the right-hand tangent and travel anticlockwise.
    corners = [(w-r, h-r), (r-w, h-r), (r-w, r-h), (w-r, r-h)]
    for k, (x, y) in enumerate(corners):
        for j in range(n):
            angle = (k+j/n)*pi*.5
            yield x+r*cos(angle), y+r*sin(angle)
        u, v = corners[(k+1)%4]
        angle = (k+1)*pi*.5
        for j in range(straight):
            yield x+(u-x)*j/straight+r*cos(angle), y+(v-y)*j/straight+r*sin(angle)


def path3(points):
    return [[round(t*10000) for t in p] for p in points]


def case():
    centre = .345
    def ring(z, inset):
        return [(x, centre-y, z) for x,y in arc_section(.178-inset, .265-inset, .043-inset*.79)]
    front=[(-.121,.032),(-.120,.025),(-.117,.018),(-.111,.011),(-.103,.006),
           (-.09,.002),(-.07,.0005),(-.056,0),(-.02,0),(-.011,0)]
    shell=skin('rolled shell',[ring(z,s) for z,s in front+[(-z,s) for z,s in reversed(front)]])
    return dict(body=shell,join=path3(ring(0,-.0007)))


def signed(v, power):
    return copysign(abs(v)**power,v)


def backpack():
    def cut(f,t,inset=0.):
        x,z=signed(cos(f),.583),signed(sin(f),.764)
        fold=sin(t*pi)**2
        foot=1.-.106*exp(-t*48.)
        top=max(0.,(t-.73)/.27)
        w=(.155+.013*fold-.009*t-.081*top**2.8)*foot
        d=(.093+.016*fold-.025*t-.019*top)*foot
        ripple=.0042*sin(t*29.+x*5.)*exp(-((abs(x)-.78)*8.)**2)
        y=.003+.461*t-.016*top**3*x*x
        return x*(w+inset+fold*.002*cos(t*10.)),y,z*(d+inset+ripple*fold)+t*.019
    rows = [0.,.007,.022,.043,.081,.145,.224,.319,.407,.509,.626,.73,.787,.848,.90,.937,.968,.99,1.]
    shell = [[cut(k*tau/40,t) for k in range(40)] for t in rows]
    main=skin('travel bag',shell)
    side=[]
    for q in [-1,1]:
        side.append(path3(cut(-pi/2+q*(.925-.301*t),t,.0021) for t in rows))
    def pocket(z,inset):
        return [(x,.193-y,z+.031*(.157-y)) for x,y in arc_section(.136-inset,.137-inset,.047-inset*.69)]
    pocket_rows=[(-.154,.036),(-.153,.021),(-.148,.012),(-.138,.007),
                 (-.124,.003),(-.111,.0007),(-.096,0),(-.057,.001)]
    return dict(body=main,front=skin('pocket',[pocket(z,d) for z,d in pocket_rows]),
                piping=path3(pocket(-.13,.003)),sides=side)


save('carryon',case())
save('backpack',backpack())
