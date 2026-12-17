"""GoGi original food art. Blender 4.3: blender -b -t 2 --factory-startup --python author-gogi-food.py."""
import bpy, bmesh, numpy as np, math as m, random, json, pathlib
from math import sin, cos, pi, exp
import os
ROOT=pathlib.Path(os.environ.get('GOGI_ART_OUTPUT',pathlib.Path(__file__).resolve().parent))
ROOT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
S=512; N=S-14
u,v=np.meshgrid(np.linspace(0,1,N,dtype=np.float32),np.linspace(0,1,N,dtype=np.float32))
def field(seed,fx,fy):
    rng=np.random.default_rng(seed)
    x=np.fft.rfftfreq(N)[None,:]*N; y=np.fft.fftfreq(N)[:,None]*N
    f=np.fft.rfft2(rng.normal(size=(N,N)))*np.exp(-.5*((x/fx)**2+(y/fy)**2));f[0,0]=0
    a=np.fft.irfft2(f,s=(N,N)).astype('f');return np.clip(a/max(.001,a.std())*.29,-1,1)
def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def mix(a,b,f):return np.array(a,dtype='f')*(1-f[...,None])+np.array(b,dtype='f')*f[...,None]
def edge(a,b):return smooth((a-np.abs(b))/max(a*.55,.001))
def recipe(tile):
    no=field(29+tile,5,6); patches=field(77+tile,24,25); cells=field(283+tile,45,55)
    fiber=field(480+tile,155,15); grain=field(88+tile,170,155)
    if tile==0:
        # Tare-marinated ribs: wet mahogany muscle, patchy amber glaze and
        # interrupted cream seams. Do not leave an identical fat rim on every cut.
        broad=field(157,3,4)
        glaze=smooth(.47+.83*broad+.24*no+.17*patches)
        g=smooth(.52+.61*no+.20*patches+.095*fiber)
        c=mix((.235,.068,.040),(.525,.216,.100),g)
        c=c*(1-.17*glaze[...,None])+glaze[...,None]*np.array((.055,.024,.003))
        warp=v+.070*no+.065*np.sin(u*5.3+1.3)+.029*patches
        fat=np.zeros_like(u)
        for i,(y,r) in enumerate(((.21,.027),(.42,.011),(.78,.041))):
            b=y+(i-1)*.29*(u-.53)+.10*np.sin(5*u+1.8*i)
            width=r*(.28+.95*smooth(.35+no+patches))
            taper=smooth(.22+1.5*field(21+i,4,5))
            fat=np.maximum(fat,smooth((width-np.abs(warp-b))/.022)*taper)
        f=mix((.49,.29,.14),(.76,.53,.29),smooth(.51+.64*no+.23*cells))
        c=c*(1-fat[...,None])+f*fat[...,None]
        pepper=smooth((grain+.33*cells-.40)/.24)*smooth(.31+patches)
        c*=1-.34*pepper[...,None]
        r=.31+.075*no+.055*fat-.10*glaze+.033*grain
        h=.04*fiber+.106*cells+.09*fat+.09*pepper
    elif tile==1:
        warp=u+.045*no+.038*np.sin(v*8)+.021*patches
        fat=np.zeros_like(u)
        for q,w in [(.12,.080),(.37,.046),(.61,.072),(.88,.082)]:
            fat=np.maximum(fat,smooth((w+.022*no-np.abs(warp-q))/.026))
        c=mix((.31,.091,.087),(.56,.226,.198),smooth(.56+.57*no+.39*fiber+.23*patches))
        f=mix((.61,.42,.33),(.87,.73,.61),smooth(.61+.45*patches+.44*no))
        c=c*(1-fat[...,None])+f*fat[...,None]
        r=.43+.085*fat+.063*no+.020*grain;h=.11*fiber+.15*fat+.07*cells
    else:
        t=np.abs(u-.50-.035*np.sin(v*9))
        rib=smooth((.064*(1-v)+.012-t)/.045)
        branch=np.abs(((v-.46*t-.8*t*t+.12*t*patches)*10+.12*no)%1-.5)
        fine=smooth((.045+.024*(1-t)-branch)/.046)*smooth((.45-t)/.3)
        branch2=np.abs(((v+.40*t+.10*patches)*27)%1-.5)
        fine2=smooth((.036-branch2)/.04)*smooth((.46-t)/.3)
        ret=np.abs(np.sin((u*72+8*no)*pi)*np.sin((v*46+6*cells)*pi))
        if tile==2:
            col=smooth(.34+.55*no+.34*patches+.23*ret-.22*t)
            c=mix((.042,.120,.040),(.256,.420,.122),col)
            f=mix((.20,.32,.10),(.46,.58,.26),smooth(.49+.6*no+.24*cells))
            l=np.clip(.70*rib+.33*fine+.11*fine2,0,1)
            c=c*(1-l[...,None])+f*l[...,None]
            r=.52+.071*no-.092*rib+.035*grain
            h=.34*rib+.17*fine+.067*fine2+.059*ret+.105*cells
        else:
            chili=smooth((grain+.45*cells-.28)/.26)
            paste=np.clip(.60+.75*no+.27*cells-.57*rib,0,1)
            c=mix((.65,.40,.23),(.49,.157,.079),paste)
            f=mix((.32,.086,.049),(.65,.238,.109),smooth(.55+.77*patches))
            l=np.clip(.52*chili+.20*fine,0,.68)
            c=c*(1-l[...,None])+f*l[...,None]
            r=.42+.075*no-.075*paste+.044*chili
            h=.28*rib+.15*fine+.084*ret+.135*chili
    c=np.clip(c+(.013*grain)[...,None],.01,.98)
    dy,dx=np.gradient(h)
    norm=np.stack([-4.1*dx,-4.1*dy,np.ones_like(dx)],axis=2); norm*=1/np.linalg.norm(norm,axis=2)[...,None]
    return np.dstack([c,np.clip(r,.18,.78)]),np.dstack([norm*.5+.5,np.ones_like(r)])
def save_png(name, a):
    img=bpy.data.images.new(name,1024,1024,alpha=True,float_buffer=False)
    img.colorspace_settings.name='Non-Color';img.alpha_mode='STRAIGHT'
    img.pixels.foreach_set(a.astype('f').ravel())
    img.filepath_raw=str(ROOT/name);img.file_format='PNG';img.save();img.pack()
    return img
ca=np.zeros((1024,1024,4),'f');na=ca.copy()
for tile in range(4):
    c,n=recipe(tile); x=(tile%2)*S;y=(tile//2)*S
    ca[y:y+S,x:x+S]=np.pad(c,((7,7),(7,7),(0,0)),mode='edge')
    na[y:y+S,x:x+S]=np.pad(n,((7,7),(7,7),(0,0)),mode='edge')
colimg=save_png('gogi-food-color-rough.png',ca);norimg=save_png('gogi-food-normal.png',na)
TILES={'meat':0,'pork':1,'leaf':2,'kimchi':3}
COLORS={'garlic':(.8,.66,.42,1),'chili':(.56,.064,.04,1),'sauce':(.19,.055,.016,1),'cap':(.53,.36,.23,1),'gill':(.76,.63,.43,1)}
def mat_for(key):
    ma=bpy.data.materials.new(key);ma.use_nodes=True
    nd=ma.node_tree.nodes;L=ma.node_tree.links;bs=nd.get('Principled BSDF')
    if key in TILES:
        tx=nd.new('ShaderNodeTexImage');tx.image=colimg
        no=nd.new('ShaderNodeTexImage');no.image=norimg
        uv=nd.new('ShaderNodeTexCoord');sep=nd.new('ShaderNodeSeparateXYZ');L.new(uv.outputs['UV'],sep.inputs[0]);combine=nd.new('ShaderNodeCombineXYZ')
        for i,axis in enumerate('XY'):
            node=nd.new('ShaderNodeMath');node.operation='MULTIPLY_ADD';node.inputs[1].default_value=.486328125
            node.inputs[2].default_value=.0068359375+.5*((TILES[key]//(2**i))%2)
            L.new(sep.outputs[axis],node.inputs[0]);L.new(node.outputs[0],combine.inputs[i])
        L.new(combine.outputs[0],tx.inputs['Vector']);L.new(combine.outputs[0],no.inputs['Vector'])
        gamma=nd.new('ShaderNodeGamma');gamma.inputs['Gamma'].default_value=2.2
        L.new(tx.outputs['Color'],gamma.inputs['Color']);L.new(gamma.outputs[0],bs.inputs['Base Color']);L.new(tx.outputs['Alpha'],bs.inputs['Roughness'])
        normal=nd.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.42
        L.new(no.outputs['Color'],normal.inputs['Color']);L.new(normal.outputs[0],bs.inputs['Normal'])
        bs.inputs['Subsurface Weight'].default_value=.08 if key=='leaf' else .042
        bs.inputs['Subsurface Scale'].default_value=.0018
    else:
        bs.inputs['Base Color'].default_value=COLORS[key];bs.inputs['Roughness'].default_value=.31 if key=='sauce' else .57
    return ma
mats={k:mat_for(k) for k in (*TILES,*COLORS)}
class Mesh:
    def __init__(s):s.p=[];s.uv=[];s.f=[]
    def vert(s,p,uv):s.p.append(p);s.uv.append(uv);return len(s.p)-1
    def qs(s,rings):
        for a,b in zip(rings,rings[1:]):
            for j in range(len(a)):
                j1=(j+1)%len(a);s.f.append((a[j],a[j1],b[j1],b[j]))
    def transform(s,start,x,y,z,t):
        ct=cos(t);st=sin(t)
        for i in range(start,len(s.p)):
            a,b,c=s.p[i];s.p[i]=(x+ct*a-st*c,y+b,z+st*a+ct*c)
    def out(s,name,key):
        me=bpy.data.meshes.new(name);me.from_pydata([(x,-z,y) for x,y,z in s.p],[],s.f);me.update()
        bm=bmesh.new();bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free();me.update()
        uv=me.uv_layers.new(name='UVMap')
        for a in me.polygons: a.use_smooth=True
        for loop in me.loops:uv.data[loop.index].uv=s.uv[loop.vertex_index]
        me.materials.append(mats[key]);me.calc_loop_triangles()
        out={'p':[],'n':[],'uv':[],'i':[]};lookup={}
        for t in me.loop_triangles:
            for lidx in t.loops:
                li=me.loops[lidx]; vtx=me.vertices[li.vertex_index]; x,z,y=vtx.co; nx,nz,ny=me.corner_normals[lidx].vector
                p=tuple(round(float(q),6) for q in (x,y,-z))
                n=tuple(round(float(q),4) for q in (nx,ny,-nz))
                st=tuple(round(float(q),4) for q in uv.data[lidx].uv)
                tup=p+n+st
                if tup not in lookup:
                    lookup[tup]=len(out['p'])//3;out['p'].extend(p);out['n'].extend(n);out['uv'].extend(st)
                out['i'].append(lookup[tup])
        pp=np.array(out['p']).reshape(-1,3); tt=np.array(out['i']).reshape(-1,3)
        a,b,c=(pp[tt[:,i]] for i in range(3))
        area=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2
        out['i']=tt[area>1e-12].ravel().tolist()
        return me,out
def rhocap(r):return min(1.,r/.55)
def steak(g,r,x,y,z,w,d,h,t,flat=False,marinade=False):
    start=len(g.p); seed=r.uniform(0,6); seg=30;rings=[]
    for j,(rho,hh) in enumerate([(.012,.17),(.62,.09),(.92,.14),(1,.44),(.973,.74),(.88,.97),(.45,.94),(.012,1)]):
        ring=[]
        for i in range(seg):
            a=i/seg*2*pi
            var=1+.085*sin(3*a+seed)+.065*sin(5*a+seed)+.026*sin(12*a+2*seed)
            px=cos(a)*rho*var;pz=sin(a)*rho*var
            if marinade:
                pz*=.85+.25*cos(a+seed);pz+=.22*px**2-.13*px
                px=m.copysign(abs(px)**.82,px)
            if flat: px=m.copysign(abs(px)**.7,px);pz=m.copysign(abs(pz)**.76,pz)
            py=h*hh*(.79+.16*px+.08*sin(a*3+seed)*rho+.05*cos(5*a+seed)*rho)
            if marinade:
                py+=h*.26*sin(7.1*px+seed)*sin(5.2*pz+seed)*rhocap(rho)
            shift=.055*sin(seed) if marinade else 0
            ring.append(g.vert((px*w,py,pz*d),(.50+px*.369+shift,.50+pz*.385-shift)))
        rings.append(ring)
    g.qs(rings);g.f.extend([tuple(reversed(rings[0])),tuple(rings[-1])]);g.transform(start,x,y,z,t)
def curl(g,r,x,y,z,w,d,t):
    start=len(g.p);phase=r.uniform(-.7,.7);rad=r.uniform(.0093,.0153)
    rows=31;cols=9;th=.00074
    layer=[]
    for side in (-1,1):
        lay=[]
        for i in range(rows):
            a=i/(rows-1); ph=a*2*pi*(.82+.22*cos(phase))+phase;rr=rad*(.58+.53*a)
            row=[]
            for j in range(cols):
                b=j/(cols-1)*2-1; ripple=sin(3.2*ph+2*b)
                row.append(g.vert(((rr+side*th)*cos(ph)*(1+.12*b),rad*1.14+(rr+side*th)*sin(ph)*.80+.0016*ripple,b*d*(.92+.06*sin(ph*2+phase))+.002*sin(ph*1.5)*b*b),(b*.455+.5,a*.93+.033)))
            lay.append(row)
        layer.append(lay)
    grid_shell(g,layer);g.transform(start,x,y,z,t)
def grid_shell(g,layer):
    for k,lay in enumerate(layer):
        for a,b in zip(lay,lay[1:]):
            for i in range(len(a)-1):
                f=(a[i],b[i],b[i+1],a[i+1]);g.f.append(f if k==0 else f[::-1])
    a,b=layer
    edges=[[(i,0) for i in range(len(a))],[(i,len(a[0])-1) for i in range(len(a))],[(0,j) for j in range(len(a[0]))],[(len(a)-1,j) for j in range(len(a[0]))]]
    for e in edges:
        for (i,j),(p,q) in zip(e,e[1:]):g.f.append((a[i][j],a[p][q],b[p][q],b[i][j]))
def leaf(g,r,x,y,z,w,l,t,fold=False):
    start=len(g.p);phase=r.uniform(0,6.29);cup=r.uniform(.018,.030)*(1.05 if fold else 1)
    layers=[];rows=19 if not fold else 15;cols=11
    for side in (-1,1):
        lay=[]
        for j in range(rows):
            a=j/(rows-1); bnd=(.073+.94*sin(pi*a)**(.58 if fold else .77))* (.75+.24*a)
            row=[]
            for i in range(cols):
                b=i/(cols-1)*2-1; e=abs(b)
                ruffle=(.125*sin(42*a+phase)+.065*sin(63*a+4*b+phase))*e**2
                px=(b*(bnd+ruffle)+.094*sin(a*6+phase)*a)*w
                pz=l*a*(.96+.035*cos(a*2+1.4*b))+.00025*sin(31*a+2*b)*e**2
                py=.0021+cup*(.68*e**2*sin(pi*a)+.27*sin(a*3.3+phase)*a+.15*sin(21*a+3*b+phase)*e**1.5)
                py+=.0031*exp(-34*b*b)*(1-a)*sin(pi*a)+(.0054*sin(a*17+phase)*(1-.54*e) if fold else .005*sin(a*pi))
                if fold:py*=.59
                py=max(-.0061,py)+side*(.00064 if fold else .00037)
                row.append(g.vert((px,py,pz),(.042+.916*i/(cols-1),.043+a*.91)))
            lay.append(row)
        layers.append(lay)
    grid_shell(g,layers);g.transform(start,x,y,z,t)
def sauce(g,r,x,y,z,w,d):
    rings=[]
    for rho,h in [(.002,0),(.86,0),(.99,.0008),(1,.0017),(.98,.00255),(.91,.00185),(.76,.00148),(.002,.00140)]:
        ring=[]
        for i in range(36):
            a=i/36*2*pi;ra=rho*(.994+.004*sin(3*a))
            ring.append(g.vert((x+w*ra*cos(a),y+h,z+d*ra*sin(a)),(.5+.47*ra*cos(a),.5+.47*ra*sin(a))))
        rings.append(ring)
    g.qs(rings);g.f.extend([tuple(reversed(rings[0])),tuple(rings[-1])])
def mushroom(g,r,underside):
    x=-.103;z=-.028 if r.random()>.54 else -.039
    rings=[]
    profile=[(.04,.012),(.47,.014),(.92,.018),(.98,.021)] if underside else [(.04,.014),(.89,.018),(.97,.020),(1,.026),(.91,.031),(.69,.035),(.37,.037),(.025,.0374)]
    for radius,h in profile:
        ring=[]
        for i in range(32):
            a=i/32*2*pi
            rr=radius*(1+.075*sin(3*a+1)+.03*sin(a*9))
            dr=.0014*cos(a*13)*radius if underside else .0009*sin(a*11)*radius
            ring.append(g.vert((x+.020*rr*cos(a),h+dr+.021*rr*sin(a)*.24,z+.017*rr*sin(a)),(.5+.45*rr*cos(a),.5+.45*rr*sin(a))))
        rings.append(ring)
    g.qs(rings);g.f.extend([tuple(reversed(rings[0])),tuple(rings[-1])])
out={}
for variant,seed in [('A',4368),('B',81162)]:
    for dish,key in [('beef','meat'),('pork','pork'),('roll','pork'),('greens','leaf'),('kimchi','kimchi'),('garlic','garlic'),('chili','chili'),('sauce','sauce')]:
        r=random.Random(seed+len(dish)*461);g=Mesh()
        if dish=='beef':
            # Central irregular heap, resting on lower cuts rather than spaced
            # individually like medallions. Both services share a platter size.
            cuts=[(-.048,-.025,.011,.047,.034,.018,-.25),(.023,-.023,.011,.049,.028,.019,.90),
                  (.058,.011,.011,.040,.029,.021,.24),(-.046,.035,.012,.045,.027,.022,-.60),
                  (.002,.019,.022,.049,.026,.022,-.70),(.041,.027,.024,.042,.028,.019,.62),
                  (-.026,-.006,.029,.046,.028,.021,1.08),(.012,-.032,.028,.038,.027,.019,-.32)]
            for x,z,y,w,d,h,t in cuts:
                steak(g,r,x+r.uniform(-.006,.006),y,z+r.uniform(-.006,.006),w,d,h,t+r.uniform(-.31,.31),marinade=True)
        if dish=='pork':
            for i in range(5):
                steak(g,r,(i-2.1)*.032,.0108+i*.0023,(i%2)*.004-.003,r.uniform(.025,.034),r.uniform(.071,.079),r.uniform(.004,.006),r.uniform(-.13,.08),True)
        if dish=='roll':
            for i,(x,z) in enumerate([(-.073,-.025),(-.025,-.024),(.027,-.029),(.074,-.022),(-.030,.026),(.020,.027)]):
                curl(g,r,x,.012+i%2*.001,z,r.uniform(.012,.015),r.uniform(.023,.031),r.uniform(-.54,.67))
        if dish=='greens':
            # Longer lettuce leaves radiating outward, with a lifted rib and
            # a short interior heart; avoid a dense plate of green shards.
            for i in range(8):
                a=i*2.39996+r.uniform(-.24,.24); rad=r.uniform(.002,.022)
                leaf(g,r,rad*cos(a),.011+i*.0020,rad*sin(a),r.uniform(.032,.048),r.uniform(.081,.115),a)
            for i in range(4):
                leaf(g,r,r.uniform(-.014,.014),.024+i*.0024,r.uniform(-.016,.016),r.uniform(.019,.027),r.uniform(.05,.074),r.uniform(-pi,pi))
        if dish=='kimchi':
            for i in range(6):
                a=(.47 if i%2 else -.48)+r.uniform(-.45,.45)
                leaf(g,r,r.uniform(-.017,.017),.011+i*.0022,-.019+(i%3)*.002,r.uniform(.012,.019),r.uniform(.021,.031),a,True)
        if dish=='garlic':
            for i,(x,z) in enumerate([(-.016,-.008),(.001,.008),(.019,-.005),(-.006,-.016)]):
                steak(g,r,x,.012+.0012*(i%2),z,r.uniform(.008,.010),r.uniform(.0045,.006),r.uniform(.004,.007),r.uniform(-pi,pi))
        if dish=='chili':
            for i,(x,z) in enumerate([(-.012,-.004),(.002,.007),(.014,-.004)]):
                curl(g,r,x,.013,z,.005,.0038,r.uniform(-.5,.5))
            # scale each ring profile to edible garnish size while preserving the center and plate clearance.
            n=len(g.p)//3
            for j,(x,z) in enumerate([(-.012,-.004),(.002,.007),(.014,-.004)]):
                for i in range(j*n,(j+1)*n):
                    a,b,c=g.p[i];g.p[i]=(x+(a-x)*.50,.012+(b-.013)*.37,z+(c-z)*.9)
        if dish=='sauce':sauce(g,r,0,.012,0,.037,.028)
        name=dish+variant;groups={}; parts=[(key,g)]
        if dish=='beef':
            for underside,k in [(False,'cap'),(True,'gill')]:
                shape=Mesh();mushroom(shape,random.Random(seed+77),underside);parts.append((k,shape))
        for k,part in parts:
            me,data=part.out(name+('' if k==key else '-'+k),k)
            ob=bpy.data.objects.new(me.name,me);bpy.context.collection.objects.link(ob)
            ob.location=((list(('beef','pork','roll','greens','kimchi','garlic','chili','sauce')).index(dish)-3.5)*.42,0 if variant=='A' else .40,0)
            groups[k]=data
        out[name]=groups
(ROOT/'gogi-food-mesh.json').write_text(json.dumps(out,separators=(',',':')))
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'GoGi-editable-food.blend'))
for k,vv in out.items():
    q=next(iter(vv.values()));a=np.array(q['p']).reshape(-1,3)
    print(k,len(a),len(q['i'])//3,a.min(0).round(3),a.max(0).round(3))
