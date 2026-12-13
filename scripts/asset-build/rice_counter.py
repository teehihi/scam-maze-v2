"""SCAMMAZE V2 • Scene 06. Bake the rice counter in Blender; see rice_counter.md.
All original geometry and material maps. Coordinates here are millimetres in
plate space: x across, z towards the buyer, h above the service surface.
"""
import random
import sys
from math import sin, cos, pi, exp, sqrt, hypot, atan2, tau
from pathlib import Path

import bpy
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, zoom

OUT = Path(sys.argv[sys.argv.index("--")+1])
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(606)
random.seed(606)
rand = random.uniform
white = (255, 255, 255)
materials = {}
# Each image cell is a projection of the actual remaining food silhouettes,
# blurred at two radii for the diffuse contact the sun shadow map can't catch
# at millimetre scale. One atlas lookup; no per-pixel tracing in the game.
FOOTPRINT = 128
prints = {}
contact_rows = []
bpy.ops.wm.read_factory_settings(use_empty=True)


def clip(v):
    return np.clip(v, 0, 1)


def lerp(a, b, t):
    return np.asarray(a)+(np.asarray(b)-a)*clip(t)[..., None]


def noise(n, w, h=None):
    """Signed unit deviation, with independently selected fibre directions."""
    h = h or w
    values = rng.standard_normal((h, w)).astype(np.float32)
    return zoom(values, (n/h, n/w), order=1 if w > 210 else 3, mode="reflect")


def colour(rgb, k):
    return tuple(min(255, max(0, c*k)) for c in rgb)


def material(name, rough=.48, metal=0., opacity=1., albedo=None, bump=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    vc = nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Food"
    links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    if opacity < 1:
        m.surface_render_method = 'BLENDED'
        bsdf.inputs['Alpha'].default_value = opacity

    def texture(key, rgb):
        path = OUT / (name+"-"+key+".jpg")
        Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(path, quality=91, subsampling=0)
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(str(path))
        if key == 'normal':
            tex.image.colorspace_settings.name = "Non-Color"
        return tex.outputs["Color"]

    if albedo is not None:
        mix = nodes.new('ShaderNodeMixRGB')
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1
        links.new(vc.outputs["Color"], mix.inputs[1])
        links.new(texture("base", albedo), mix.inputs[2])
        links.new(mix.outputs[0], bsdf.inputs["Base Color"])
    if bump is not None:
        dy, dx = np.gradient(bump)
        normal = np.dstack((-dx, dy, np.ones_like(dx)))
        normal /= np.linalg.norm(normal, axis=2, keepdims=True)
        ns = nodes.new("ShaderNodeNormalMap")
        links.new(texture("normal", 127.5*(normal+1)), ns.inputs['Color'])
        links.new(ns.outputs['Normal'], bsdf.inputs['Normal'])
    materials[name] = m
    return m


def point(x, z, h, rgb=white, u=0., v=0.):
    return (x, z, h), rgb, (u, 1-v)


class Batch:
    """Keep many individual grains/garnishes but submit only one mesh per portion & material."""
    def __init__(self, name):
        self.name = name
        self.v, self.rgb, self.uv = [], [], []
        self.faces, self.ids, self.mats = [], [], []

    def grid(self, mat, n, m, sample, reverse=False, wrap=False):
        off = len(self.v)
        if mat not in self.mats:
            self.mats.append(mat)
        mid = self.mats.index(mat)
        stride = n if wrap else n+1
        for j in range(m+1):
            for i in range(stride):
                v, rgb, uv = sample(i/n, j/m)
                self.v.append(v)
                self.rgb.append(rgb)
                self.uv.append(uv)
        for j in range(m):
            for i in range(n):
                a = off + j*stride + i
                b = a+1 if i < stride-1 else a+1-stride
                f = (a, a+stride, b+stride, b)
                self.faces.append(f[::-1] if reverse else f)
                self.ids.append(mid)

    def lathe(self, mat, x, z, profile, n=72, tint=white, facets=0):
        # Profile follows the wall from the foot underneath to the centre inside.
        def sample(u, v):
            r, h, *c = profile[round(v*(len(profile)-1))]
            a = tau*u
            r += facets*(.5+.5*cos(18*a))**2*min(h/20,1)
            if mat == 'PlateContact':
                u, v = .5+r*cos(a)/252, .5+r*sin(a)/252
            return point(x+r*cos(a), z+r*sin(a), h, c[0] if c else tint, u, v)
        self.grid(mat, n, len(profile)-1, sample, False, True)

    def finish(self):
        verts = np.array(self.v)
        if self.name.startswith(('rice', 'main', 'greens')):
            mask=Image.new('L',(FOOTPRINT,FOOTPRINT))
            outline=ImageDraw.Draw(mask)
            points=((.5+verts[:,:2]/252)*FOOTPRINT).tolist()
            for f in self.faces:
                outline.polygon([tuple(points[i]) for i in f],fill=255)
            prints[self.name]=np.asarray(mask)/255.
        low, high = verts.min(axis=0), verts.max(axis=0)
        pivot = (low + high)*.5
        pivot[2] = low[2]
        # Convert to Blender right-handed Z-up. Exporter then produces glTF Y-up.
        scale = np.array([.001, -.001, .001])
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata((verts-pivot)*scale, [], self.faces)
        mesh.update()
        layer = mesh.color_attributes.new(name="Food", type="BYTE_COLOR", domain="POINT")
        rgb = np.clip(np.array(self.rgb),0,255)/255.
        rgba = np.column_stack((rgb, np.ones(len(rgb))))
        layer.data.foreach_set("color_srgb", rgba.astype('f').ravel())
        mesh.color_attributes.active_color = layer
        uv = mesh.uv_layers.new()
        ids = np.empty(len(mesh.loops), dtype=np.int32)
        mesh.loops.foreach_get('vertex_index',ids)
        uv.data.foreach_set("uv", np.array(self.uv,dtype='f')[ids].ravel())
        for m in self.mats:
            mesh.materials.append(materials[m])
        mesh.polygons.foreach_set("material_index", np.array(self.ids,dtype=np.int32))
        mesh.polygons.foreach_set("use_smooth", np.ones(len(self.faces),dtype=bool))
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.location = pivot*scale


def export(name):
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+".glb")),export_format="GLB",
        export_yup=True, export_cameras=False, export_lights=False, export_animations=False,
        export_materials='EXPORT', export_vertex_color="ACTIVE", export_all_vertex_colors=False)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def fleck(batch, mat, centre, length, width, height, a, rgb, tilt=0, n=5, steps=3):
    """Small split grains, sesame, fried garlic, flakes, etc., tapered at both ends."""
    x,z,h = centre
    ca,sa = cos(a),sin(a)
    def sample(u,v):
        r = max(.12,sin(v*pi)**.53)
        l = length*(v-.5)
        w = width*.5*r*cos(u*tau)
        y = height*.5*r*sin(u*tau)
        return point(x+ca*l-sa*w, z+sa*l+ca*w, h+y+l*tilt,colour(rgb,.84+.16*sin(u*tau)))
    batch.grid(mat,n,steps,sample,False,True)


def scallion(batch,x,z,h,r,angle,green=True):
    """An oily ring of chopped green onion with a split, pale cut edge."""
    dark = random.choice([(42,93,11),(33,87,13),(69,111,16),(86,129,27)]) if green else (185,102,20)
    light = colour(dark,rand(1.45,1.86))
    def sample(u,v):
        a = u*5.94 + angle
        k,y,c = [(.75,-.7,dark),(1,-.55,dark),(.93,.65,light),(.68,.67,light),(.72,-.55,dark)][round(4*v)]
        k *= r*(1+.08*sin(3*a))
        return point(x+k*cos(a),z+k*.8*sin(a),h+y+.42*sin(a*2+angle),c)
    batch.grid('Glaze',9,4,sample)


def bake_prints():
    sides=['main1','greens1','main2','greens2','main3','main4']
    masks = [np.maximum(prints[f'rice{i+1}'], prints[name]) for i,name in enumerate(sides)]
    states=[]
    for i in range(6):
        mask=np.maximum.reduce(masks[i:])
        shade=clip(.37*gaussian_filter(mask,1.25)+.33*gaussian_filter(mask,4.67))
        states.append(lerp(white,(75,62,45),shade))
    states.extend([np.full((FOOTPRINT, FOOTPRINT, 3),255)]*2)
    contact_rows.append(np.hstack(states))


def ceramic_plate():
    material('PlateContact',.26,albedo=np.vstack(contact_rows))
    ivory = (241,244,240)
    blue = (37,76,122)
    # Nested cobalt blue brush rings on translucent white ceramic.
    plate = Batch('porcelain')
    plate.lathe('PlateContact',0,0,[(.01,3.5),(56,3.5),(58,2),(58,1.25),(62,1.25),(63,3.5),(80,5),
        (96,9),(118,15),(120,16.4),(119.8,17.7),(118.4,18.1),(116,17.9),
        (115.4,17.8,blue),(114.3,17.6,blue),(113.9,17.55),(111,17.1),(110.1,16.83,blue),
        (109.1,16.5,blue),(108.3,16.22),(103,14.4),(91,9.3),(84,7.35),(78,6.5),(.01,6.5)],104,ivory)
    plate.finish()

def crockery():
    ivory = (241,244,240)
    blue = (37,76,122)
    Z,X=np.mgrid[-161:141:256j,-206:156:256j]
    shadow=np.zeros_like(X)
    for x,z,r in [(0,0,86),(-148,-84,28),(-153,26,20)]:
        shadow+=clip((r+21-np.hypot(X-x,Z-z))/32)*.62
    shadow+=clip((4-np.abs(np.abs(Z-122)-4))/3)*clip((110-abs(X+25))/8)*.59
    grain=noise(256,3,256)*.038
    material('Steel',.39,.54,albedo=lerp(white,(52,43,39),clip(shadow+grain+.04)))
    tray = Batch('tray')
    def mould(u,v):
        # Rolled lip and brushed recess. Use equal-radius corners not a squashed circle.
        k,h,brightness = [(-193,.2,.68),(-16,.2,.64),(-11,1,.42),(-9,3,.66),
            (-4,13.2,.87),(-2,15,.95),(0,15,.87),(.5,14,.92),(-2.5,13,.82),
            (-8.5,2.8,.58),(-12,1.25,.65),(-18,1.25,.95),(-193,1.25,.87)][round(v*12)]
        side = int(u*4)
        a = pi*.5*(side+(u*4-side)*16/15)
        sx = 1 if side in [0,3] else -1
        sz = 1 if side < 2 else -1
        rr = max(.001,23+k)
        xx,zz = max(.001,180+k-rr)*sx+rr*cos(a)-25, max(.001,150+k-rr)*sz+rr*sin(a)-10
        return point(xx,zz,h,colour((151,161,166),brightness),(xx+206)/362,(zz+161)/302)
    tray.grid('Steel',64,12,mould,False,True)
    tray.finish()
    for x,z,r,h,kind in [(-148,-84,49,45,'soup'),(-153,26,33,26,'nuocMam')]:
        dish = Batch(kind)
        dish.lathe('Porcelain',x,z,[(.01,3),(r*.4,3),(r*.41,1.26),(r*.47,1.26),(r*.5,4),
            (r*.7,9),(r*.89,h*.6),(r*.962,h*.83),(r,h-1.45),(r-.7,h),(r-1.8,h),
            (r-2.35,h-.65,blue),(r-2.55,h-1.4,blue),(r-2.7,h-1.8),(r*.84,h*.57),
            (r*.66,h*.32),(r*.45,6),(.01,6)],68,ivory)
        src = (126,93,26) if kind=='soup' else (139,48,5)
        soup = kind=='soup'
        y=h*.755
        def broth(u,v):
            a=tau*u
            d=.925*(1-v)
            level=y+max(0,d-.88)*17+.1*sin(16*a)*sin(v*pi*6)
            k=.83+.38*v+.042*sin(a*2+v*17)+.017*cos(9*a-v*13)
            return point(x+r*d*cos(a),z+r*d*sin(a),level,colour(src,k),
                         .5+.49*d*cos(a),.5+.49*d*sin(a))
        dish.grid('Broth',48,12,broth,False,True)
        for j in range(60):
            a = rand(0,tau)
            d = rand(.06,.78)*r
            px,pz=x+d*cos(a),z+d*sin(a)
            a=rand(0,tau)
            if soup and j%3==0:
                scallion(dish,px,pz,y+.32,rand(1.6,3.2),a)
            elif soup:
                fleck(dish,'Glaze',(px,pz,y+.36),rand(8,19),rand(6,9),rand(1,3.1),a,
                      random.choice([(115,132,17),(34,76,12),(104,147,26),(171,184,78)]),.04,8,4)
            else:
                fleck(dish,'Glaze',(px,pz,y+.24),rand(2,5),rand(1.3,3.8),1.4,a,
                      random.choice([(238,193,111),(242,210,137),(255,45,6),(203,22,4)]))
        dish.finish()
    # Pair of tapered bamboo chopsticks with black lacquer on the blunt end.
    sticks = Batch('chopsticks')
    for k in [0,1]:
        def chop(u,v):
            t,diameter,c = [(0,.01,(163,102,61)),(0,1.38,(183,123,66)),(.002,1.7,(188,127,65)),
                (.013,1.75,(193,137,68)),(.16,1.98,(216,163,91)),(.5,2.7,(232,192,131)),
                (.69,3,(209,163,105)),(.698,3,(51,35,28)),(.715,3,(53,34,21)),(.72,3,(199,145,85)),
                (.73,3,(209,165,98)),(.74,3,(51,32,20)),(.965,3,(69,38,24)),(.971,3,(195,155,91)),
                (.977,3,(195,155,91)),(.982,3,(60,36,21)),(.995,3,(64,37,23)),(.999,2.75,(81,48,34)),
                (1,.05,(50,34,25))][round(v*18)]
            return point(-133+t*211+3*k,119+7*k+diameter*cos(tau*u)+.9*k*t,1.33+diameter*(1+sin(tau*u)),
                         colour(c,.95+.045*sin(tau*5*u+k+t)))
        sticks.grid('Bamboo',12,18,chop,False,True)
    sticks.finish()


def tea():
    glass=Batch('traDa')
    x,z=107,-108
    glass.lathe('Glass',x,z,[(.1,2),(23,1.35),(25,1.35),(26,3),(27,10),(30,82),(31,92),(31.7,97),
          (31.5,98.5),(30,99),(29.4,97),(28.5,84),(24.5,11),(23.5,8),(.01,8)],90,(184,220,217),.68)
    glass.lathe('Tea',x,z,[(.1,8),(23.8,8),(25,17,(195,106,12)),(26.3,47,(138,65,3)),(27.8,78,(158,77,7)),
            (28.4,80,(194,130,36)),(27.5,79),(.02,79,(155,83,15))],60,(119,61,5))
    for i in range(7):
        a=tau*(i-.5)/6
        l=rand(7.7,10.2)
        r=16.35 if i else 1
        def ice(u,v):
            k,h,c=[(.72,-10,(117,77,22)),(.95,-8,(170,129,47)),(1,4,(197,189,150)),
                   (.88,5.3,(224,226,204)),(.01,6.3,(205,219,213))][round(4*v)]
            t=tau*u
            edge=lambda b:l*k*np.copysign(abs(b)**.43,b)
            dx,dz=edge(cos(t)),edge(sin(t))
            return point(x+r*cos(a)+dx*cos(a)-dz*sin(a),z+r*sin(a)+dz*cos(a)+dx*sin(a),
                         79+1.65*sin(17*i)+h+dx*.25*cos(i*8)+dz*.32*sin(i*13),colour(c,.91+.09*cos(i*16)))
        glass.grid('Ice',12,4,ice,False,True)
    # Dense rolled lip, base edge and small beads of condensation catch the
    # light without painting a solid grey shell over the tea.
    glass.lathe('Meniscus',x,z,[(30.4,98),(31.5,98.4),(30.4,99.4),(29.65,98.9)],90,(214,230,221),.58)
    glass.lathe('Meniscus',x,z,[(24,1.44),(25.5,3.2),(26,4.35)],90,(187,216,211),.39)
    for j in range(41):
        a=1.8+2.67*sin(4.76*j)
        h=17+56*(.5+.5*cos(7.1*j))
        rr=27+(h-10)*3/72+.68*(.5+.5*cos(18*a))**2
        fleck(glass,'Meniscus',(x+rr*cos(a),z+rr*sin(a),h),.89,.85,1.2+.37*cos(j),a,(207,225,215))
    glass.finish()


def rice_maps():
    # Height relief of overlapping short fractured rice grains in a 78mm patch.
    n = 512
    a=np.zeros((n,n))
    tide = rng.random((n,n))
    for _ in range(3000):
        px,pz = rng.integers(0,n,2)
        xx,zz = np.mgrid[-16:17,-16:17]
        angle=rand(0,tau)
        u=(xx*cos(angle)+zz*sin(angle))/rand(4.2,7.3)
        v=(zz*cos(angle)-xx*sin(angle))/rand(7,14)
        cap = np.sqrt(clip(1-u*u-v**4))*rand(.64,1.2)
        k=(px+xx)%n,(pz+zz)%n
        a[k]=a[k]*(1-clip(cap*7))+cap*clip(cap*7)
    a = gaussian_filter(a,.64,mode='wrap')
    rgb = lerp((149,113,69),(253,252,237),clip(.12+a*1.39+noise(n,29)*.07+tide*.055)**.56)
    material('Tam',.57,albedo=rgb,bump=2.35*a)


def rice():
    rice_maps()
    def shape(u,v):
        # Deform shared seams identically wherever adjacent spoonfuls meet.
        s = u + (1-u*u)*(.041*sin(21*v)+.027*cos(9*v))
        t = v + (1-v*v)*(.039*sin(15*u)+.022*cos(18*u))
        x = s*sqrt(1-.50*t*t)
        z = t*sqrt(1-.50*s*s)
        r = hypot(x,z)
        a = atan2(z,x)
        wiggle = 1+.026*sin(6*a)+.021*cos(11*a-.4)+.011*sin(23*a)
        X,Z = -45+x*45*wiggle, 4+z*55*wiggle
        ripple=.95*cos(31*x+z*2)+.7*sin(23*z+6*x)+.78*sin(12*x-12*z)+1.5*sin(5*x+2*z)
        h=7+32*max(0,1-r**3.6)**.58+ripple*(1-.66*r)
        return X,Z,h,r

    for i in range(6):
        b=Batch("rice"+str(i+1))
        def patch(u,v):
            x,z,h,r=shape(u+i%2-1, (2-i//2+v)*2/3-1)
            return point(x,z,h,colour(white,.96-.34*r**4),(x+(x+45)*r**5*.4)/78,(z+(z-4)*r**5*.4)/78)
        b.grid('Tam',18,16,patch)
        for edge in range(4):
            def wall(u,v):
                U,V=[(u,0),(1,u),(1-u,1),(0,1-u)][edge]
                (x,z,h),c,uv=patch(U,V)
                height=6.55+(h-6.55)*v
                t=x/78 if edge%2==0 else z/78
                return point(x,z,height,colour(c,.61+.39*v),t,height/78)
            b.grid('Tam',18 if not edge%2 else 16,2,wall)
        # Grains sit within the sculpted surface, never as six loose rice cubes.
        for j in range(119):
            u,v=rand(.001,.999),rand(.001,.999)
            (x,z,h),_,_=patch(u,v)
            a=rand(0,tau)
            (xx,zz,hh),_,_=patch(min(1,u+.03*cos(a)),min(1,v+.04*sin(a)))
            dh=(hh-h)/max(.6,hypot(xx-x,zz-z))
            fleck(b,'Glaze',(x,z,h+.28),rand(2.3,4.8),rand(1.55,2.35),rand(1.1,1.95),a,
                 colour((253,249,225),rand(.87,1.04)),min(.86,max(-.86,dh)))
        for j in range(40):
            u,v=rand(.03,.97),rand(.03,.97)
            (x,z,h),_,_=patch(u,v)
            if ((x+40)/21)**2+((z-1)/32)**2<rand(.5,1.7):
                scallion(b,x,z,h+.68,rand(1.7,3.56),rand(0,tau),j%4!=2)
                fleck(b,'Glaze',(x+1,z+1,h+.35),rand(3,7.4),rand(2,5.4),1.45,rand(0,tau),(157,120,30))
        b.finish()


def veg_maps():
    n=384
    z,x=np.mgrid[-1:1:n*1j,-1:1:n*1j]
    a=np.arctan2(z,x)
    d=np.hypot(x,z)
    speck=noise(n,157)
    seeds=(.40+.2*np.cos(3*a)+.03*np.cos(9*a))
    gel=clip((seeds-d+noise(n,22)*.016)*55)
    gradient=clip(.5+.25*np.cos(a*24)+.25*np.cos(a*17)+.1*speck)
    flesh=lerp((235,244,194),(175,214,103),d**3+.032*speck+.055*noise(n,42))
    flesh=lerp(flesh,(185,208,103),gel*(.7+.25*gradient))
    flesh=lerp(flesh,lerp((38,89,17),(114,155,43),gradient),clip((d-.915+.008*speck)*72))
    material('Cucumber',.39,albedo=flesh,bump=.18*speck+.67*gel)
    pulp=lerp((159,28,7),(247,77,31),.56+.16*noise(n,21)+speck*.065)
    fins=np.cos(4*a+noise(n,8)*.22)+.05*speck
    flesh_shape=clip(1.03-d**.54+.5*fins-.60*(d>.81)+.09*noise(n,23))
    pulp=lerp(pulp,(245,139,62),flesh_shape)
    pulp=lerp(pulp,(142,23,6),clip((.33-fins)*1.1)*clip((d-.41)*12)*clip((.84-d)*13)*.7)
    pulp=lerp(pulp,(204,34,12),clip((d-.89)*30))
    material('Tomato',.31,albedo=pulp,bump=.24*speck)


def greens():
    veg_maps()
    # Fresh fan of cucumber & tomato, then thin-cut do chua.
    for index in range(2):
        b=Batch('greens'+str(index+1))
        for j in range(3):
            tomato=index==1
            mat='Tomato' if tomato else 'Cucumber'
            x,z=(-46+j*17,-62-j*7) if not tomato else (8+j*15,-71+j*4)
            rx,rz=(22,18) if tomato else (21.5,17)
            y=11.25+j*3.38
            tilt=-.11 if not tomato else -.085
            def tilted(dx,dz):
                return y+dx*tilt-.04*dz
            def slice(u,v):
                a=tau*u
                k,h,c=[(.01,-1, .55),(.91,-1, .81),(1,0,.75),(1,3,.92),(.98,3.8,1),(.78,4.2,1),(.01,4,1)][round(v*6)]
                k*=1+.023*sin(5*a+j)+.015*sin(9*a)
                dx,dz=k*rx*cos(a),k*rz*sin(a)
                return point(x+dx,z+dz,tilted(dx,dz)+h,colour(white,c),
                             .5+.5*k*cos(a),.5+.5*k*sin(a))
            b.grid(mat,38,6,slice,False,True)
            for s in range(10 if tomato else 3):
                a=tau*s/(10 if tomato else 3)
                for r in ([-.06,.07] if tomato else [-.16,.16]):
                    dx,dz = (.63 if tomato else .37)*rx*cos(a+r),(.63 if tomato else .37)*rz*sin(a+r)
                    fleck(b,'Glaze',(x+dx,z+dz,tilted(dx,dz)+4.25),rand(2,3.5),1.65,.64,
                          a, (249,181,64) if tomato else (243,245,190),tilt*cos(a),6)
        if index==1:
            # Curved julienne strips, cut square with knife edges.
            for j in range(41):
                x,z=rand(50,66),rand(-64,-47)
                a=rand(-1.4,1.4)
                l=rand(22,39)
                y=10.8+j*.33
                bend=rand(-5,7)
                color=random.choice([(248,134,26),(249,104,12),(249,230,157),(250,237,187)])
                def strip(u,v):
                    w,h=[(-1,-1),(-1,1),(1,1),(1,-1)][round(u*4)]
                    w=w*1.2+sin(v*pi)*bend
                    t=(v-.5)*l
                    return point(x+t*cos(a)-w*sin(a),z+w*cos(a)+t*sin(a),
                              y+h+sin(v*5+j)*1.2-3*(2*v-1)**2,colour(color,.92+.08*h))
                b.grid('Glaze',4,6,strip,False,True)
        b.finish()


def roast_maps(kind):
    # Different fibres, char direction, fat strip, blister size and glaze by preparation.
    n=512
    v,u=np.mgrid[0:1:n*1j,0:1:n*1j].astype(np.float32)
    speck=noise(n,490)
    patch=noise(n,9)
    crust=noise(n,67)
    flakes=noise(n,139)
    fibre=noise(n,180,25)
    d=2*np.maximum(abs(u-.5),abs(v-.5))
    if kind=='pork':
        fat=clip((u-.882+.031*noise(n,10)+.012*crust)*59)
        a=7.9*u+3.28*v+.05*patch+.018*crust
        score=clip((np.cos(tau*a)-.61)*3.6)*clip(.68+.45*noise(n,16))
        edge=clip((d-.82+patch*.054+crust*.025)*6.4)
        honey=.43+.155*patch+.143*crust+.093*flakes+.091*fibre+.054*speck
        tex=lerp((108,31,6),(237,150,72),honey)
        tex=lerp(tex,(254,188,105),fat*clip(.49+.27*patch+.13*flakes))
        tex=lerp(tex,(45,12,3),clip(.46*edge+.86*score-.11*crust))
        tex=lerp(tex,(24,12,6),clip((score*.54+.5*edge-.13*flakes-.38)*2))
        relief=1.42*gaussian_filter(crust,1.3)+.37*flakes+.32*fibre+.067*speck-1.9*score
        material('pork',.36,albedo=tex,bump=relief)
    elif kind=='chicken':
        bubble=abs(gaussian_filter(noise(n,188),.53))
        crisp=clip(.56+.14*patch+.16*crust+.14*flakes+.1*bubble-.27*d**3.4)
        tex=lerp((116,28,6),(255,176,53),crisp)
        tex=lerp(tex,(71,14,2),clip(.46*d**4-.12*patch-.13*crust))
        material('chicken',.42,albedo=tex,bump=.47*bubble+.75*crust+.12*speck)
    elif kind=='egg':
        ring=clip((d-.67+.11*noise(n,12)+.06*crust)*8)
        tex=lerp((249,246,223),(221,142,43),ring*clip(.67+.21*crust+.16*flakes))
        tex=lerp(tex,(113,42,4),clip(2*(d-.77)+.135*crust+.12*flakes)*ring)
        material('egg',.39,albedo=tex,bump=.24*crust+ring*(.37*flakes+.51*crust))
    else:
        layer=clip(.44+.17*crust+.15*patch+.09*fibre+.07*speck)
        tex=lerp((105,29,5),(255,159,68),layer)
        material('braised',.37,albedo=tex,bump=.25*crust+.23*flakes+.22*fibre)


def roast(kind):
    roast_maps(kind)
    # The chop, leg or fried egg is one continuous silhouette. Cut edges follow four
    # slightly irregular seams across it, shared analytically by adjacent pieces.
    egg,chicken = kind=='egg',kind=='chicken'
    def point_at(u,v):
        V=v+(.017*sin(12*u+9*v)+.007*sin(37*u-v))*sin(pi*v)
        U=u*2-1
        wave=1+.044*sin(V*23+.1)+.028*sin(V*41)+.017*cos(74*V+.25)
        if chicken:
            spread=.21+.82*exp(-((V-.27)/.29)**2)+.20*exp(-((V-.91)/.065)**2)
        else:
            spread=1.0+.06*cos(V*9)
        size=(40 if egg else 45)*(.42+.58*max(0,sin(V*pi))**.51)
        width=size*spread*wave
        x=44+U*width+4*sin(6*V)+11*(V-.5)+(15*V-3 if chicken else 0)
        z=(64-109*V if egg else 76-116*V)+1.3*sin(7*U)+1.2*cos(5*U+3*V)
        z+=9*U**2*(2*V-1)**5
        falloff=max(.0,1-abs(U)**3.15)**.55*max(.0,sin(pi*min(1,max(0,V))))**.49
        f=.83*sin(11*U+V*24)+.63*cos(U*16-31*V)+.71*sin(U*21+V*27)+.4*cos(43*U-31*V)
        h=6.55+max(0,hypot(x,z)-78)*.31
        if egg:
            w=h+1.4+falloff*4.6+f*.93+.88*sin(68*U+V*42)**4
            w+=1.4*exp(-((x-40)**2+(z-11)**2)/320)
        elif chicken:
            w=h+3.15+(11+19*exp(-((V-.29)/.31)**2))*falloff**1.2+f*1.28
        else:
            w=h+3.15+falloff*(13+f+2*cos(V*9-U*3)+1.4*sin(U*3.7+6*V))+f*.72
            w+=.76*sin(12*U+7*V)+.69*cos(51*V-3*U)
            w-=1.45*max(0,cos(tau*(7.9*(x+7)/112+3.28*(80-z)/124+.06*sin(U*4+V*10))))**5
        return x,z,h,max(h+1.1,w),V
    for i in range(4):
        b=Batch('main'+str(i+1))
        def grid(u,v):
            x,z,h,w,V=point_at(u,(i+v)/4)
            edge=min(1., 6.6*min(1-u,u,V,1-V))
            tone=.58+.42*edge if not egg else 1.
            if chicken and V>.81:
                tone*=1.17+.24*sin(8*u)
            # Unfold the cutlet shoulders into the UVs rather than projecting
            # the top image down the sides (which streaks the sear).
            fu=(x+7+4.3*(u*2-1)**5)/112
            fv=(80-z+3.15*(V*2-1)**5)/124
            return point(x,z,w,colour(white,tone),u if egg else fu, V if egg else fv)
        b.grid(kind,52,17,grid,True)
        for edge in range(4):
            def wall(u,v):
                U,V=[(u,0),(1,u),(1-u,1),(0,1-u)][edge]
                x,z,h,w,mapped=point_at(U,(i+V)/4)
                edge_burnt=(edge%2==1 or (edge==0 and i==0) or (edge==2 and i==3))
                k=(.37*sin(pi*v)-(1-v)**2*1.45)*(.94+.2*cos(u*28))
                dx=1 if edge==1 else -1 if edge==3 else 0
                dz=1 if edge==0 and i==0 else -1 if edge==2 and i==3 else 0
                X,Z=x+k*dx,z+k*dz
                shade=.49+.46*v
                if not edge_burnt and not egg:
                    return point(X,z,h+(w-h)*v,colour(white,shade),U,.025+.94*v+.05*sin(U*47)*sin(v*pi))
                return point(X,Z,h+(w-h)*v,colour(white,shade*.78),
                             .08+.66*u,.09+.10*v+.025*sin(u*14))
            b.grid(kind if edge%2==1 or (edge==0 and i==0) or (edge==2 and i==3) or egg else 'Fibres',
                   17 if edge%2 else 52,4,wall,True)
        if egg:
            # Yolk is part of the plated egg and leaves in the same two bites.
            def yolk(u,v):
                x,z,_,w,_=point_at(u,(i+v)/4)
                d=hypot((x-44)/18.1,(z-11)/18.7)
                H=14.5+11.4*max(.0,1-d*d)**.54
                t=clip((1.08-d)*6.3)
                return point(x,z,w-1.45+(H-w+1.2)*t,colour((254,128,6),1-.19*d**2+.024*sin(u*34)))
            if i in (1,2):
                b.grid('Glaze',38,26,lambda u,v:yolk(.12+.72*u,v),True)
        for j in range(10 if egg else 34):
            u,v=rand(.04,.96),rand(.03,.97)
            x,z,h,w,V=point_at(u,(i+v)/4)
            if egg and hypot(x-44,z-11)<20:
                continue
            if egg:
                color=(85,54,22)
                fleck(b,'Glaze',(x,z,w+.12),1,.75,.53,rand(0,tau),color)
            elif j%6==0 and abs(x-33)<22 and (i==1 or i==2):
                scallion(b,x,z,w+.34,rand(1.8,2.9),rand(0,tau))
            else:
                color=random.choice([(224,144,50),(157,58,9),(195,74,8),(235,157,52),(84,27,3)])
                a=rand(0,tau)
                dh=point_at(u+.014*cos(a),(i+v)/4-.012*sin(a))[3]-w
                fleck(b,'Glaze',(x,z,w-.14),rand(1.3,2.9),rand(1.1,2.2),rand(1.4,2.4),a,color,
                      min(.7,max(-.7,dh*.62)))
        b.finish()
    bake_prints()
    export(kind)


def kho():
    # Marinated meat fibres on the knife-cut faces, caramel skin on top.
    # The two UV charts meet along a rim; spanning the seam with a triangle
    # would smear a complete texture down a strip one millimetre wide.
    roast_maps('braised')
    n=384
    v,u=np.mgrid[0:1:n*1j,0:1:n*1j]
    # Bake across an unfolded piece. Most of the cut is lean meat; a single
    # translucent layer of fat varies in width and is capped with dark skin.
    fibre=noise(n,81,38)*.080+noise(n,282)*.11+noise(n,37)*.066
    grain=noise(n,8)*.08+fibre
    uneven=noise(n,8,5)*.038+noise(n,23)*.009+noise(n,94)*.004
    level=.66+.074*np.sin(u*tau)+.045*np.cos(3*u*tau)+uneven
    fat=clip((v-level)*25)*clip((.958-.38*uneven-v)*25)
    rind=clip((v-.91+.21*uneven)*27)
    lean=lerp((79,23,7),(204,103,47),.41+grain*1.34)
    lard=lerp((180,85,21),(255,223,155),.68+.58*grain)
    skin=lerp((144,50,7),(230,132,38),.58+grain*.43)
    belly=lerp(lerp(lean,lard,fat),skin,rind)
    # Feather a narrow seam across the repeated cut. Vertical UVs stay inside the chart.
    for image in [belly,fibre]:
        image[:,:15]=lerp(image[:,-15:],image[:,:15],np.linspace(0,1,15)) if image.ndim==3 else (
            image[:,-15:]*np.linspace(1,0,15)+image[:,:15]*np.linspace(0,1,15))
    material('BraisedCut',.35,albedo=belly,bump=fibre*1.37+gaussian_filter(fat*1.28,2))
    yolk=noise(192,95)*.25+noise(192,7)*.15
    material('CutEgg',.57,albedo=lerp((211,129,31),(255,232,139),.61+yolk),bump=1.33*yolk)
    # Segments are carved along an irregular contour and leaned in different
    # directions. Keep the base grounded where it meets the dish.
    for i,(x,z,a) in enumerate([(29,48,.33),(70,30,-.19),(21,1,-.33),(60,-13,.24)]):
        b=Batch('main'+str(i+1))
        if i==1:
            def egg(u,v):
                r,h,c=[(.01,6.55,(150,67,16)),(.61,7.6,(196,107,37)),(.87,16,(206,130,60)),
                  (1,26,(202,119,45)),(.99,27,(251,228,169)),(.87,27,(249,237,205)),
                  (.67,26.8,(247,227,163)),(.63,26.1,(208,117,16)),(.55,27,(243,160,32)),(.01,28,(239,156,29))][round(v*9)]
                dx,dz=r*cos(tau*u),r*sin(tau*u)
                y=max(6.55,h+r*4.5*cos(tau*u)+r*1.65*sin(tau*u))
                if v>=7/9:
                    y+=.3*sin(dx*7+dz*16)+.17*cos(dx*21-dz*13)
                    c=colour(white,.8+.2*min(1,(.635-r)*8))
                return point(x+dx*19,z+dz*23,y,colour(c,1-.029*sin(tau*6*u)*r),.5+.75*dx,.5+.75*dz)
            b.grid('Glaze',40,7,lambda u,v: egg(u,v*7/9),False,True)
            b.grid('CutEgg',40,2,lambda u,v: egg(u,(7+2*v)/9),False,True)
        else:
            w,d,nh,ax,az=[(18,17,.80,5,-2),None,(15,22,1.09,-5,4),(21,15,1.,4,3)][i]
            # Uniform UV density along a non-circular cut, including the
            # middle of the large flat faces, not just around the corners.
            ring_steps=56
            contour=np.zeros((11,ring_steps+1))
            def cut(u,v,top=False):
                r,h,t=[(.04,0,.46),(.83,0,.79),(.98,2,.91),(.95,6,.92),(1.02,9,.94),
                  (.95,12,.93),(.93,14,.92),(1.04,18,.98),(1.015,21,.99),(.96,23,1),
                  (.91,24,1),(.79,26,.99),(.43,27,.97),(.01,27,.94)][round(13*v)]
                U=tau*u
                theta=U+.07*sin(U+3*v+i)
                radius=r*(1+.068*sin(U*3-i-v)+.045*cos(U*5-v*3)+.023*cos(9*U+v*2.4+i))
                def side(k):
                    return np.copysign(abs(k)**(.61+.12*cos(i*3)),k)
                dx=radius*side(cos(theta))*w
                dz=radius*side(sin(theta))*d
                X,Z=x+dx*cos(a)-dz*sin(a),z+dx*sin(a)+dz*cos(a)
                wrinkles=.94*sin(4*U+v*5+i)+.62*cos(7*U-v*2+i)+.4*sin(15*U+v+i)
                y=6.65+max(0,h*nh+min(1,h/9)*(r*wrinkles+dx*ax/w+dz*az/d))
                if top:
                    return point(X,Z,y,colour((251,227,193),t),(dx+23)/49+i*.21,(dz+23)/48)
                texU=contour[round(13*v),round(u*ring_steps)]+i*.27
                texV=.028+.94*h/24+.033*sin(U*3+i)*sin(h*pi/24)
                # Colour shift toward red at one edge of the marinated cut.
                return point(X,Z,y,colour((255,247,229),t*(.93+.06*cos(U+i))),texU,texV)
            for row in range(11):
                ring=np.array([cut(j/ring_steps,row/13)[0] for j in range(ring_steps+1)])
                lengths=np.linalg.norm(np.diff(ring,axis=0),axis=1)
                contour[row,1:]=4*np.cumsum(lengths)/np.sum(lengths)
            b.grid('BraisedCut',ring_steps,10,lambda u,v: cut(u,v*10/13))
            b.grid('braised',ring_steps,3,lambda u,v: cut(u,(10+v*3)/13,True),False,True)
            for j in range([5,0,3,1][i]):
                X,Z=rand(-9,9),rand(-9,9)
                y=6.7+27*nh+X*ax/w+Z*az/d
                scallion(b,x+X,z+Z,y,rand(2,3),rand(0,tau))
            # Shallow soy glaze under each piece, with scattered oil drops.
            def glaze(u,v):
                (px,pz,_),_,_=cut(u,2/13)
                s=(1.105+.092*cos(5*tau*u)+.053*sin(9*tau*u))*v
                xx,zz=x+(px-x)*s,z+(pz-z)*s
                return point(xx,zz,6.86+max(0,hypot(xx,zz)-78)*.2,colour((139,55,12),.68+.42*v+.115*sin(15*u)))
            b.grid('Glaze',50,3,glaze,True,True)
            for j in range(6):
                a0=tau*j/6
                (xx,zz,h),_,_=glaze(j/6,1.05)
                fleck(b,'Glaze',(xx,zz,h),rand(1,3),rand(1,2),.46,a0,(159,73,20))
        b.finish()
    bake_prints()
    export("braised")


if __name__ == "__main__":
    for name,rough,metal,opacity in [
        ('Porcelain',.26,0,1),('Bamboo',.53,0,1),
        ('Glaze',.32,0,1),('Glass',.084,.08,.055),('Ice',.13,.08,.45),('Tea',.21,.02,.81),('Meniscus',.11,.12,.32)]:
        material(name,rough,metal,opacity)
    water=noise(192,34)*.09+noise(192,8)*.33+noise(192,118)*.035
    material('Broth',.23,albedo=lerp((172,154,120),white,clip(.62+water*1.6)),bump=water)
    fibres=noise(256,117,14)*.19+noise(256,227,66)*.14+noise(256,28)*.11
    v=np.mgrid[0:1:256j,0:1:256j][0]
    layers=lerp((157,81,43),(254,222,167),.65+fibres)
    layers=lerp(layers,(75,23,4),clip((v-.79+fibres*.09)*6))
    material('Fibres',.51,albedo=layers,bump=1.75*fibres)
    crockery()
    tea()
    rice()
    greens()
    # Keep common geometry off the export list until all four rows exist.
    shared=list(bpy.context.collection.objects)
    for obj in shared:
        bpy.context.collection.objects.unlink(obj)
    for item in ['pork','egg','chicken']:
        roast(item)
    kho()
    for obj in shared:
        bpy.context.collection.objects.link(obj)
    ceramic_plate()
    export('setting')
