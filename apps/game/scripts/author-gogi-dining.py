"""Edit/rebuild the GoGi close-up furniture in Blender 4.3 or newer.

From repository root:
  blender -b --factory-startup --python apps/game/scripts/author-gogi-dining.py
Optional GOGI_BLEND to also save the editable Blender source scene outside src.
The production export is renderer-neutral indexed geometry + three linear atlases.
Refs (material/construction analogues only, not GoGi suppliers):
  https://www.caesarstone.com/design-and-specification/ (honed + eased edge)
  https://www.ton.eu/en/split-chair-perfection-of-a-split (bentwood, seat scale)
  https://www.kvadrat.dk/en/products/upholstery/1000-hallingdal-65?id=1000%3A%3A%3A0687%3A (woven upholstery)
"""
import json, math, os
from pathlib import Path

import bpy, bmesh
import numpy as np

root=Path(__file__).resolve().parents[1]/"src/features/citymap/saigonCentre/art"
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
parts={k:[] for k in ('slab','oak','cushion','welt','glides')}
tau=2*math.pi
to_bl=lambda pt:(pt[0],-pt[2],pt[1])
to_game=lambda pt:(pt[0],pt[2],-pt[1])

def obj(name,game_pts,quads,group,uvfn,bevel=0,smooth=True):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([to_bl(p) for p in game_pts],[],quads)
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
    for p in mesh.polygons:p.use_smooth=smooth
    if bevel:
        m=o.modifiers.new('Router radius','BEVEL');m.width=bevel;m.segments=3;m.limit_method='ANGLE'
    m=o.modifiers.new('Weighted edge response','WEIGHTED_NORMAL');m.keep_sharp=True;m.weight=42
    parts[group].append((o,uvfn))

def connect(rings,count,caps=True,closed=False):
    faces=[]
    pairs=len(rings) if closed else len(rings)-1
    for k in range(pairs):
        i=k*count; j=((k+1)%len(rings))*count
        faces += [(i+h,i+(h+1)%count,j+(h+1)%count,j+h) for h in range(count)]
    if caps:
        faces.extend([tuple(range(count-1,-1,-1)),tuple(range((len(rings)-1)*count,len(rings)*count))])
    return [p for ring in rings for p in ring],faces

def box(name,xyz,dim,k,uv,bevel=.003):
    x,y,z=xyz; dx,dy,dz=[a*.5 for a in dim]
    pts=[(x+sx*dx,y+sy*dy,z+sz*dz) for sx,sy,sz in
         [(-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1),(-1,1,-1),(1,1,-1),(1,1,1),(-1,1,1)]]
    obj(name,pts,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],k,uv,bevel)

def radial(theta, wx, dz, bevel):
    c,s=math.cos(theta),math.sin(theta)
    lo,hi=0,math.hypot(wx,dz)
    for _ in range(20):
        r=(lo+hi)*.5
        x=abs(c*r)-wx+bevel; z=abs(s*r)-dz+bevel
        sdf=math.hypot(max(x,0),max(z,0))+min(max(x,z),0)-bevel
        if sdf<=0:lo=r
        else:hi=r
    return lo

sweep=[
    ('o',.749,.422,.756), ('o',.746,.419,.759),
    ('i',.2175,0,.759), ('i',.2145,0,.755),
    ('i',.2145,0,.724), ('i',.2177,0,.721),
    ('o',.748,.421,.721),('o',.752,.425,.724),
    ('o',.754,.427,.728),('o',.754,.427,.752),
    ('o',.7525,.4255,.7545)]
rings=[]
for typ,w,d,y in sweep:
    ring=[]
    for i in range(144):
        q=i*tau/144
        r=radial(q,w,d,.012) if typ=='o' else w
        ring.append((math.cos(q)*r,y,math.sin(q)*r))
    rings.append(ring)
uvslab=lambda p,n:(p[0]/.76,p[2]/.76) if abs(n[1])>.22 else ((p[0] if abs(n[2])>.54 else p[2])/.76,p[1]/.76)
obj('38 mm honed quartz, eased exterior and grill bore',*connect(rings,144,False,True),'slab',uvslab)

def section(t,e=.49):
    return math.copysign(abs(math.cos(t))**e,math.cos(t)),math.copysign(abs(math.sin(t))**e,math.sin(t))

# Explicit per-part grain charts. V follows the long fibers on both the
# continuous rear posts and the horizontally curved splat/aprons.
def post_uv(p,n):
    return ((p[0]+.73*p[2])/.135,p[1]/.665+.13)
def xgrain(p,n):
    return ((p[1]+.77*p[2])/.116,p[0]/.51+.11)
def zgrain(p,n):
    return ((p[1]+.77*p[0])/.116,p[2]/.49+.31)
def cloth_uv(p,n):
    if abs(n[1])>.46:return p[0]/.096,p[2]/.096
    return (p[0] if abs(n[2])>.51 else p[2])/.096,p[1]/.096

for side in (-1,1):
    for back in (False,True):
        z=.165 if back else -.165
        profile=(
            [(0,.211,.014,.014,.211),(.005,.210,.016,.016,.208),(.026,.207,.017,.017,.203),
             (.306,.189,.022,.021,.17),(.399,.187,.022,.022,.165),(.447,.187,.021,.02,.166),
             (.57,.195,.02,.021,.185),(.684,.206,.018,.02,.2),(.79,.211,.017,.018,.208),
             (.81,.211,.015,.016,.209),(.817,.211,.012,.012,.209)]
            if back else
            [(0,.211,.014,.014,-.211),(.005,.21,.016,.016,-.208),(.026,.208,.017,.017,-.202),
             (.286,.19,.022,.02,-.167),(.396,.187,.022,.022,-.165),(.41,.187,.02,.021,-.165)])
        rings=[[(side*x+w*section(j*tau/16)[0],y,zz+d*section(j*tau/16)[1]) for j in range(16)]
               for y,x,w,d,zz in profile]
        obj(('Bent rear stile' if back else 'Tapered foreleg')+f' {side:+}',*connect(rings,16),'oak',post_uv)
        box(f'Inlaid glide {side:+} {back}',(side*.211,.003,.211 if back else -.211),(.029,.006,.029),'glides',post_uv,.0017)
    box(f'Side apron {side:+}',(side*.189,.381,0),(.037,.052,.333),'oak',zgrain,.0042)
    box(f'Cross apron {side:+}',(0,.38,side*.166),(.355,.049,.031),'oak',xgrain,.0038)

rings=[]
for i in range(29):
    a=i/28*2-1
    x=.214*a
    z=.25-.040*a*a
    y=.744+.018*a*a
    rad=.067*(.98-.07*a*a)*min(1,.37+13*(1-abs(a)))
    rings.append([(x,y+rad*section(j*tau/20,.37)[0],z+.0135*section(j*tau/20,.51)[1]) for j in range(20)])
obj('Steam-curved timber back with eased shoulders',*connect(rings,20),'oak',xgrain)

# Shaped cushion has a softened front, lower sewn boxing and a low crown.
rows=[(.392,.198,.178),(.405,.211,.186),(.424,.218,.196),(.445,.217,.195),
      (.462,.211,.191),(.473,.196,.182),(.477,.155,.144),(.477,.087,.076),(.474,.008,.008)]
rings=[[(w*section(j*tau/48,.28)[0],y,-.015+d*section(j*tau/48,.31)[1]) for j in range(48)] for y,w,d in rows]
obj('Crowned upholstery and sewn boxing',*connect(rings,48),'cushion',cloth_uv)
rings=[]
for i in range(96):
    f=i*tau/96;x,z=section(f,.29);r=.00165
    rings.append([(.215*x+r*math.cos(j*tau/10)*x,.444+r*math.sin(j*tau/10),
                   -.015+.194*z+r*math.cos(j*tau/10)*z) for j in range(10)])
obj('Upholstery welt',*connect(rings,10,False,True),'welt',cloth_uv)

def export(group):
    result={'p':[],'n':[],'uv':[],'i':[]}; seen={}
    graph=bpy.context.evaluated_depsgraph_get()
    for o,uvfn in parts[group]:
        ev=o.evaluated_get(graph)
        m=ev.to_mesh()
        m.calc_loop_triangles()
        for tri in m.loop_triangles:
            f=to_game(m.polygons[tri.polygon_index].normal)
            for l in tri.loops:
                loop=m.loops[l]; p=to_game(m.vertices[loop.vertex_index].co)
                n=to_game(m.corner_normals[l].vector)
                uv=uvfn(p,f)
                key=tuple(round(float(v),5) for v in (*p,*n,*uv))
                if key not in seen:
                    seen[key]=len(result['p'])//3
                    result['p'].extend(key[:3]);result['n'].extend(key[3:6]);result['uv'].extend(key[6:])
                result['i'].append(seen[key])
        ev.to_mesh_clear()
    return result

(root/'gogi-dining-mesh.json').write_text(json.dumps({k:export(k) for k in parts},separators=(',',':'))+'\n')
print('Exported authored GoGi mesh from Blender:',{k:len(v) for k,v in parts.items()})

# Periodic, original PBR atlases. 2x2: honed quartz / oak on the bottom row;
# woven wool / pebbled charcoal upholstery above. Texture sampling is in
# authored metric UVs, not camera/world axes.
N=512
rng=np.random.default_rng(190257)
xx,yy=np.meshgrid(np.arange(N),np.arange(N))
u=np.fft.rfftfreq(N)[None,:]*N; v=np.fft.fftfreq(N)[:,None]*N

def noise(sx,sy):
    m=np.exp(-.5*((u/sx)**2+(v/sy)**2))
    d=np.fft.irfft2(np.fft.rfft2(rng.standard_normal((N,N)))*m,s=(N,N),axes=(0,1))
    return (np.clip(d/max(d.std(),1e-4),-2.5,2.5)/2.5).astype(np.float32)

def map3(c,m,tint=(1,1,1)):
    return np.clip(np.asarray(c)[None,None,:]/255+m[...,None]*np.asarray(tint)[None,None,:],0,1)
def bake(color,h,rough,strength,ao):
    nx=(np.roll(h,1,1)-np.roll(h,-1,1))*strength
    ny=(np.roll(h,1,0)-np.roll(h,-1,0))*strength
    l=np.sqrt(nx**2+ny**2+1)
    n=np.dstack((.5+.5*nx/l,.5+.5*ny/l,.5+.5/l))
    return [color,n,np.dstack((np.clip(rough,.14,.99),np.clip(ao,.58,1.),np.full((N,N),.52)))]

minerals=noise(123,125); fines=noise(190,187); body=noise(8,9)
flakes=np.maximum(minerals-.39,0)**1.65
scat=np.maximum(fines-.45,0)**2
stone=bake(map3((204,194,172),.043*body+.017*minerals-.151*flakes+.08*scat),
           .285*minerals+.175*fines,.59+.045*body+.09*flakes,1.15,.982-.094*flakes)

grain=noise(31,3); curl=noise(8,3); pores=noise(140,17)
shift=np.rint(7*np.sin(yy/60)+4*curl).astype(np.int32)
grain=grain[yy,(xx+shift)%N]
deep=np.maximum(pores+.41*grain-.495,0)
oak=bake(map3((145,104,76),.048*curl+.062*grain-.097*deep,(1,.88,.74)),
         .419*grain+.24*pores-.178*deep,.59+.103*grain+.064*deep,1.13,.972-.16*deep)

warp=(.5+.5*np.cos(tau*(xx+.23*np.sin(yy*.36))/8))**1.54
weft=(.5+.5*np.cos(tau*(yy+.22*np.sin(xx*.41))/9.8461538))**1.61
over=((xx//8+np.floor(yy/9.8461538).astype(int))%2).astype(np.float32)
vol=warp*(.53+.47*over)+weft*(1-.47*over)
lint=noise(174,176); tint=noise(12,11)
weave=bake(map3((137,130,126),.036*tint+.108*(vol-.654)+.023*lint),
           .476*vol+.121*lint,.86-.048*vol+.039*lint,1.56,.8+.18*np.minimum(1,vol))

pebbles=noise(97,95); low=noise(13,18); p=np.abs(pebbles)
hide=bake(map3((71,66,64),.033*low+.057*pebbles+.022*p),
          .39*p+.13*low,.71+.054*low+.12*p,1.18,.963-.13*p)

def put_img(name,tiles):
    # Periodic padding guards cross-tile mip bleed; shader samples 7 px inset.
    a=np.ones((N*2,N*2,4),np.float32); gutter=7
    for q, tile in enumerate(tiles):
        x=q%2*N;y=q//2*N
        inner=np.arange(N)-gutter
        k=np.rint(inner*N/(N-2*gutter)).astype(int)%N
        a[y:y+N,x:x+N,:3]=tile[k[:,None],k[None,:]]
    m=bpy.data.images.new(name,N*2,N*2,alpha=False)
    m.colorspace_settings.name='Non-Color'
    m.pixels.foreach_set(a.ravel())
    m.filepath_raw=str(root/(name+'.png'));m.file_format='PNG';m.save()
    print('Blender atlas saved',m.filepath_raw)
    return m
imgs=[put_img('gogi-dining-'+name,[v[i] for v in (stone,oak,weave,hide)]) for i,name in enumerate(('color','normal','surface'))]

if os.getenv('GOGI_BLEND'):
    # The optional source scene retains live Blender modifiers, real UVs
    # and linked PBR image nodes for direct Material Preview inspection.
    for p in imgs:p.pack()
    variants={'slab':(0,(.6,.54,.45,1)), 'oak':(1,(.36,.22,.15,1)),
              'cushion':(2,(.33,.30,.29,1)), 'welt':(2,(.24,.19,.17,1))}
    for key,(tile,base) in variants.items():
        mat=bpy.data.materials.new('GoGi '+key.title())
        mat.diffuse_color=base;mat.use_nodes=True
        nodes=mat.node_tree.nodes; links=mat.node_tree.links
        bs=nodes.get('Principled BSDF')
        uv=nodes.new('ShaderNodeUVMap'); uv.uv_map='Metric GoGi UV'
        frac=nodes.new('ShaderNodeVectorMath');frac.operation='FRACTION';links.new(uv.outputs['UV'],frac.inputs[0])
        scale=nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY'
        scale.inputs[1].default_value=(.48632,.48632,1)
        links.new(frac.outputs['Vector'],scale.inputs[0])
        offset=nodes.new('ShaderNodeVectorMath');offset.operation='ADD'
        offset.inputs[1].default_value=(tile%2*.5+.00684,tile//2*.5+.00684,0)
        links.new(scale.outputs['Vector'],offset.inputs[0])
        tex=[]
        for img in imgs:
            node=nodes.new('ShaderNodeTexImage'); node.image=img
            links.new(offset.outputs['Vector'],node.inputs['Vector']);tex.append(node)
        gamma=nodes.new('ShaderNodeGamma');gamma.inputs['Gamma'].default_value=2.2
        links.new(tex[0].outputs['Color'],gamma.inputs['Color']);links.new(gamma.outputs[0],bs.inputs['Base Color'])
        normal=nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.58
        links.new(tex[1].outputs['Color'],normal.inputs['Color']);links.new(normal.outputs['Normal'],bs.inputs['Normal'])
        split=nodes.new('ShaderNodeSeparateColor')
        links.new(tex[2].outputs['Color'],split.inputs['Color']);links.new(split.outputs['Red'],bs.inputs['Roughness'])
        for o,uvfn in parts[key]:
            o.data.materials.append(mat)
            layer=o.data.uv_layers.new(name='Metric GoGi UV')
            for poly in o.data.polygons:
                n=to_game(poly.normal)
                for l in poly.loop_indices:
                    co=to_game(o.data.vertices[o.data.loops[l].vertex_index].co)
                    layer.data[l].uv=uvfn(co,n)
            o.location.x=.89 if key=='slab' else -.54
    for o,_ in parts['glides']:o.location.x=-.54
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.shading.type='MATERIAL'
                area.spaces.active.region_3d.view_distance=3.22
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['GOGI_BLEND'])
