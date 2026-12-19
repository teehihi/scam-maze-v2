"""Blender 4.3.2
blender -b --factory-startup --disable-autoexec -t 2 --python-exit-code 1 --python apps/game/scripts/saigon-l1/leather.py
"""
from math import sin, cos, exp, pi, tau, copysign
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pattern_mesh import save, skin


def signed(t, e):
    return copysign(abs(t)**e, t)


def bag(kind, w, depth, height, radius, mouth, waist, slope, pinch, count=40):
    """Loft a stitched leather shell between the base and turned mouth.
    A traveller closes along a central zip. The tote widens and folds into its gussets.
    """
    def sample(t, u, size=1., inset=0., lining=False):
        cx, cz = signed(cos(t), radius), signed(sin(t), radius)
        a, b = abs(cx), abs(cz)
        # Supple folds ease out before the reinforced bottom and upper rim.
        bow = sin(pi*u)**2
        gather = exp(-((a-.78)*7.)**2)
        seam = exp(-((a-.86)*12.)**2)
        crease = .0011*sin(15.*u+cx*6.+cz)*gather + .00094*cos(11.*cx+u*2.)
        crease -= .0037*exp(-((u-.16-.114*a)**2)*92.) * gather
        taper = 1.+slope*u+waist*bow
        soft = 1.-mouth*u**2.13
        ridge = pinch*exp(-(cz*4.6)**2)*u**1.8
        x = cx*((w*taper-ridge)*size-inset)
        z = cz*((depth*soft+crease*bow)*size-inset)
        z += .0011*u*cx+.00092*bow*sin(cx*8.+cz)
        y = .005+u*height
        y += (.0017*seam-.006*bow*gather+.003*cx)*u
        if kind == 'shopper':
            y -= .016*(1.-a**2)*u**3
        elif kind == 'traveller':
            y -= u**3*(.025*b*b+.021*a**6)
        else:
            y -= .012*a**4*u**2
        if lining:
            y -= .0016
        return x, y, z

    steps = [(0.,.867),(.007,.951),(.021,.982),(.051,.999),(.13,1.),(.19,1.),
             (.25,1.),(.35,1.),(.51,1.),(.68,1.),(.845,1.),(.942,1.),(.988,1.),(1.,1.)]
    outer = [[sample(i*tau/count, t, bevel) for i in range(count)] for t, bevel in steps]
    outer.append([sample(i*tau/count,1.,inset=.003) for i in range(count)])
    inside = [[sample(i*tau/count,t,inset=.004,lining=True) for i in range(count)]
              for t in [1.,.97,.83,.54,.25,.19]]
    path = lambda pts: [[round(x*10000) for x in p] for p in pts]
    seam = lambda side, face, u: sample(side*pi/2+face*.756, u, 1.011)
    hems = []
    for side in [-1,1]:
        for face in [-1,1]:
            hems.append(path(seam(side,face,i/22) for i in range(1,23)))
    outline = []
    for u in [.045,.913,.986]:
        outline.append(path(sample(i*tau/100,u,1.009) for i in range(101)))
    return dict(body=skin(kind, outer+inside, 0), hems=hems, outline=outline,
                height=height, halfWidth=w, halfDepth=depth,
                shoulders=path(sample(t,.947,1.009) for t in [-pi/2-.36,-pi/2+.36,pi/2+.36,pi/2-.36]))


save('satchel',bag('satchel',.166,.069,.218,.384,.37,.029,-.101,.024))
save('shopper',bag('shopper',.166,.069,.255,.432,.327,.001,.166,.033))
save('traveller',bag('traveller',.202,.091,.202,.573,.853,.069,-.101,.007))
