"""Shaped shoe lasts for the ground-floor shoe salon. Dimensions are metres.

blender -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 --python apps/game/scripts/saigon-l1/footwear.py
"""
from math import sin, cos, pi, tau, exp, asin
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pattern_mesh import save, skin


def smooth(l, h, x):
    t = max(0., min(1., (x-l)/(h-l)))
    return t*t*(3.-2.*t)


def path(points):
    return [[round(v*10000) for v in p] for p in points]


def last(kind):
    dress, loafer = kind == 'pump', kind == 'loafer'
    length = .245 if dress else .279 if loafer else .298
    rise = .087 if dress else .014 if loafer else .012
    sole = .0058 if dress else .013 if loafer else .026
    width = .043 if dress else .049 if loafer else .054
    count = 72

    def centre(t):
        return (.0075 if dress else .006)*sin(t*pi*2.)*(1-t)

    def floor(t):
        toe = (.021 if dress else .013)*(1-smooth(.0,.27,t))
        arch = (.006 if dress else .005)*exp(-((t-.691)*10.)**2)
        return toe+rise*smooth(.337,.836,t)+arch

    def plan(f):
        t = .5+.5*sin(f)
        a = cos(f)
        # Ball of the foot, waist and heel seat vary independently.
        roundness = 1.36 if dress else .672 if loafer else .756
        taper = roundness+(.51-roundness)*smooth(.24,.827,t)
        side = -1 if a<0 else 1
        radial = side*abs(a)**taper
        waisted = 1.-(.267 if dress else .165)*exp(-((t-.623)/.137)**2)
        heel = 1.-.133*smooth(.58,.85,t)
        front = 1.+(.331 if dress else .107)*exp(-((t-.226)/.157)**2)
        return width*front*waisted*heel*radial,t

    def body(f,m,inside=0.):
        x,t = plan(f)
        opening = .264 if dress else .566 if loafer else .593
        v = t*(.955-opening)+opening
        u = t+(v-t)*smooth(.194,.94,m)
        high = (.024 if dress else .044 if loafer else .063)
        heel = (.062 if dress else .054 if loafer else .079)
        throat = high+(.022 if not dress else 0.)*exp(-((u-.555)/.127)**2)
        edge_h = throat+(heel-high)*smooth(.674,.977,u)
        if dress:
            edge_h += .014*(1-smooth(.23,.415,u))
        roll = (.086 if dress else .112)*sin(m*pi)
        collar = (.79 if dress else .684)
        factor = .945+roll-(.945-collar)*smooth(.38,.93,m)-inside*.113
        if t<.58 and not dress:
            factor -= .102*m
        return centre(u)+x*factor, floor(u)+sole*.904+m*edge_h-inside*.002, (u-.5)*length

    def strip(fn):
        return [fn(k*tau/count) for k in range(count)]
    # Follow the arch along its length. A single triangulated cap across the
    # entire outline would bridge the curved waist and poke through the lining.
    cross = [(1.,.58),(1.,.26),(.99,.13),(.964,.039),(.921,0.),
             (.48,0.),(-.48,0.),(-.921,0.),(-.964,.039),(-.99,.13),(-1.,.26),
             (-1.,.58),(-.997,.78),(-.985,.927),(-.96,1.),(-.46,1.),
             (.46,1.),(.96,1.),(.985,.927),(.997,.78)]
    inner_cross = [(.907,.0016),(.889,.0003),(-.889,.0003),(-.907,.0016),
                   (-.886,.0027),(-.802,.0031),(-.59,.0027),(-.249,.0025),
                   (.249,.0025),(.59,.0027),(.802,.0031),(.886,.0027)]
    base, footbed = [], []
    for k in range(1,72):
        t = .5 - .5*cos(k*pi/72)
        x,_ = plan(asin(2*t-1))
        z, mid, h = (t-.5)*length, centre(t), floor(t)
        base.append([(mid+u*x,h+v*sole,z) for u,v in cross])
        footbed.append([(mid+u*x,h+sole+v,z) for u,v in inner_cross])
        assert min(v[1] for v in footbed[-1]) > max(v[1] for v in base[-1])

    sections=[0.,.078,.163,.265,.364,.486,.594,.748,.849,.938,.983,1.]
    upper=[strip(lambda f:body(f,m)) for m in sections]
    lining=[strip(lambda f:body(f,m,1.)) for m in (1.,.936,.819,.661,.493,.321,.194)]
    def bottom(f):
        x,t=plan(f)
        return centre(t)+x*.846,floor(t)+sole+.0018,(t-.5)*length
    lining.append(strip(bottom))
    main=skin(kind+' upper',upper,closed=False)
    inner=skin(kind+' lining', [upper[-1]]+lining,closed=False)
    pad=skin(kind+' insole',footbed)
    collar=path(upper[-1])
    def welt(f):
        x,t=plan(f)
        return centre(t)+x*.995,floor(t)+sole*.827,(t-.5)*length
    seam=path(strip(welt))
    lace=[]
    for j in range(5):
        t=.339+j*.051
        height=floor(t)+sole+.035+.033*smooth(.35,.6,t)
        lace.append(path([(centre(t)+s*(.027-.009*j/4),height,(t-.5)*length) for s in [-1,1]]))
    return dict(upper=main,lining=inner,pad=pad,base=skin(kind+' sole',base),collar=collar,seam=seam,lace=lace)


for kind in ('pump','loafer','runner'):
    save(kind,last(kind))
