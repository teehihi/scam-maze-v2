"""Original S06 tabletop props, authored in Blender in metres.
Run: blender -b -t 2 --python scripts/asset-build/rice_table_assets.py -- /tmp/rice-table-authored.glb
"""
import bpy, math, sys, random
from math import sin, cos, pi
from array import array
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(36)

def mat(name, color, rough=.42, metal=0, alpha=1):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    for key,value in [('Base Color',(*color,1)),('Metallic',metal),('Roughness',rough),('Alpha',alpha)]:
        p.inputs[key].default_value=value
    if alpha<1: m.surface_render_method='BLENDED'
    return m

def img(name,w,h,fn,space='sRGB'):
    i=bpy.data.images.new(name,width=w,height=h,alpha=True)
    i.colorspace_settings.name=space
    i.pixels.foreach_set(array('f',(v for y in range(h) for x in range(w) for v in fn(x,y,w,h))))
    i.pack()
    return i

def tex(m,i,key):
    nt=m.node_tree;t=nt.nodes.new('ShaderNodeTexImage');t.image=i
    nt.links.new(t.outputs['Color'],nt.nodes.get('Principled BSDF').inputs[key])

def micro(m,name,flavor):
    def heights(x,y,w,h):
        x=2*pi*x/w;y=2*pi*y/h
        if flavor=='paper':return sin(26*x+8*y)+.5*sin(19*y-18*x)+.3*cos(33*y+8*x)
        return .6*cos(47*y+2*sin(3*x))+.4*sin(29*x+12*y)+.3*sin(11*y-13*x)
    def normal(x,y,w,h):
        dx=(heights(x+1,y,w,h)-heights(x-1,y,w,h))*.065
        dy=(heights(x,y+1,w,h)-heights(x,y-1,w,h))*.065
        return .5+dx,.5+dy,.97,1
    i=img(name+'-normal',96,96,normal,'Non-Color')
    nt=m.node_tree;t=nt.nodes.new('ShaderNodeTexImage');t.image=i
    nm=nt.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.45
    nt.links.new(t.outputs['Color'],nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'],nt.nodes.get('Principled BSDF').inputs['Normal'])
    base=.78 if flavor=='paper' else .31
    tex(m,img(name+'-roughness',96,96,lambda x,y,w,h:((s:=base+heights(x,y,w,h)*.045),s,s,1),'Non-Color'),'Roughness')

def mesh(name, verts, faces, uv, material, smooth=False):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    obj=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(obj)
    me.materials.append(material)
    data=me.uv_layers.new().data
    for p in me.polygons:
        p.use_smooth=smooth
        for li in p.loop_indices:
            data[li].uv=uv[me.loops[li].vertex_index]
    return obj

def grid(name,n,m,fn,material,smooth=True,cyclic=False):
    v=[];uv=[]
    for j in range(m+1):
        for i in range(n+1):
            v.append(fn(i/n,j/m));uv.append((i/n,j/m))
    faces=[]
    for j in range(m):
        for i in range(n):
            a=j*(n+1)+i;b=a+n+1;faces.append((a,a+1,b+1,b))
    return mesh(name,v,faces,uv,material,smooth)

def lathe(name,at,profile,m,segments=64,style=0,ribs=None):
    cx,cy=at
    def ring(u,v):
        a=2*pi*u;rad,z=profile[round(v*(len(profile)-1))]
        # Small mould contours differentiating PET forms, not scaled clones.
        r=rad*(1+.013*style*sin(5*a)**2*(1 if z<.025 else .15))
        if ribs and ribs[0] < z < ribs[1]:r+=.00028*cos(30*a)
        return cx+r*cos(a),cy+r*sin(a),z
    obj=grid(name,segments,len(profile)-1,ring,m)
    # Grid duplicates only the UV seam. Weld geometry at the seam but keep
    # per-loop UVs, making its smooth normals continuous.
    bpy.context.view_layer.objects.active=obj;obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=.000001)
    bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False)
    return obj

def rr(u,w,h,r):
    side=int((u%1)*4);t=(u*4)%1
    a=pi*(side+t)/2
    return (w*.5-r)*(1 if side in (0,3) else -1)+r*cos(a),(h*.5-r)*(1 if side<2 else -1)+r*sin(a)

def case():
    x,y=.008,.300
    body=mat('Pulled mould red polypropylene',(.30,.027,.031),.33)
    top=mat('Lid – textured muted vermilion',(.43,.047,.038),.36)
    seam=mat('Recess and shadow in lid seam',(.074,.011,.012),.62)
    feet=mat('Nonslip foot ABS',(.028,.022,.022),.63)
    paper=mat('Soft embossed white tissue',(.90,.866,.805),.78)
    for m,n,f in [(body,'Mould-red','plastic'),(paper,'Paper-fibres','paper')]:micro(m,n,f)
    def loft(name,rings,material):
        def sample(u,v):
            w,h,r,z=rings[round(v*(len(rings)-1))]
            xx,yy=rr(u,w,h,r)
            return x+xx,y+yy,z
        return grid(name,64,len(rings)-1,sample,material)
    loft('Tissue case · tapered moulded shell',[
        (.115,.072,.012,.002),(.141,.098,.017,.002),(.147,.104,.018,.005),
        (.149,.106,.018,.010),(.150,.107,.018,.032),(.154,.111,.019,.054),
        (.154,.111,.019,.057),(.150,.107,.018,.059)],body)
    loft('Tissue case · recessed seam',[(.151,.108,.018,.057),(.151,.108,.018,.0604)],seam)
    loft('Tissue case · lid with rounded shoulders',[
        (.151,.108,.017,.0604),(.154,.111,.018,.062),(.154,.111,.018,.065),
        (.153,.110,.018,.069),(.149,.106,.017,.072),(.140,.097,.015,.0735),
        (.116,.070,.012,.0737),(.090,.024,.011,.074),(.087,.021,.010,.0730),
        (.085,.019,.009,.0713),(.085,.019,.009,.068)],top)
    loft('Tissue case · inner lip shadow',[(.085,.019,.009,.069),(.084,.018,.009,.067)],seam)
    for dx in [-.051,.051]:
        for dy in [-.033,.033]:
            lathe('Small recessed rubber foot',(x+dx,y+dy),[(0,0),(.006,0),(.007,.001),(.007,.004),(0,.004)],feet,16)
    for j in (0,1):
        def drape(u,v):
            a=(u-.5)*2
            flick=v*v*(3-2*v)
            edge1=sin(u*8.1+v*2+.8*j);edge2=sin(16*u-v*5+.33*j)
            xx=x+.040*a*(.78+.20*v)+.005*flick*edge1
            yy=y-.003+j*.006+(1 if j else -1)*(.007*v+.044*v**1.55)+.007*flick*edge2
            zz=.067+.038*sin(min(1,v)*pi*.72)+.008*v*edge1+.0035*flick*edge2
            if j:zz+=.004*v
            return xx,yy,zz
        obj=grid('Tissue sheet · draped ply '+str(j+1),32,28,drape,paper)
        mod=obj.modifiers.new('Physical tissue thickness','SOLIDIFY');mod.thickness=.00009
        bpy.context.view_layer.objects.active=obj;bpy.ops.object.modifier_apply(modifier=mod.name)

def sauce_art(out):
    # Artwork is hand-lettered by a raster font outside Blender; no photos from suppliers.
    return [bpy.data.images.load(str(out.parent/f'rice_label_{i}.png'),check_existing=False) for i in range(3)]

def bottle(i,labels):
    at=[(-.222,.213),(-.210,.290),(-.232,.369)][i]
    body_h=[.131,.139,.119][i]
    r=[.022,.021,.020][i]
    cap_col=[(.21,.042,.021),(.52,.023,.015),(.65,.28,.026)][i]
    liq_col=[(.086,.027,.015),(.44,.041,.013),(.36,.122,.025)][i]
    neck=[.0103,.0093,.0088][i]
    shell=mat('PET wall · '+str(i),(.83,.78,.65),.22,alpha=[.32,.29,.31][i])
    cap=mat('Injected nozzle and seal · '+str(i),cap_col,.36)
    dark=mat('Under-cap gap · '+str(i),tuple(v*.35 for v in cap_col),.55)
    liquid=mat('Condiment volume and meniscus · '+str(i),liq_col,.25)
    curve=[
      (.0001,.003),(r*.49,.002),(r*.84,.001),(r*.93,.002),(r,.005),(r*1.03,.010),
      (r*1.01,.017),(r,.025),(r*.995,body_h*.69),(r*.99,body_h*.75),
      (r*.97,body_h*.79),(r*.86,body_h*.85),(r*.68,body_h*.91),
      (neck*1.06,body_h*.96),(neck,body_h*.98),(neck,body_h),
      (neck-.0011,body_h),(neck-.0011,body_h-.005)]
    lathe('Squeeze bottle · shaped PET shell '+str(i),at,curve,shell,64,style=i+1)
    fill=body_h*[.66,.57,.73][i]
    lathe('Condiment · actual fill level '+str(i),at,[(.0001,.005),(r*.82,.005),
        (r*.93,.008),(r*.94,.015),(r*.939,fill-.004),(r*.938,fill-.001),
        (r*.937,fill+.0008),(r*.89,fill),(r*.58,fill-.001),(.0001,fill-.001)],liquid,64)
    lathe('Cap · separate seal ring '+str(i),at,[(neck*.85,body_h-.009),
        (neck*1.36,body_h-.009),(neck*1.40,body_h-.008),(neck*1.40,body_h-.006),
        (neck*1.34,body_h-.005),(neck*.83,body_h-.005)],cap)
    lathe('Cap · screw seam '+str(i),at,[(neck*1.33,body_h-.005),
        (neck*1.34,body_h-.005),(neck*1.34,body_h-.0038)],dark)
    lathe('Cap · tapered twist nozzle '+str(i),at,[(neck*1.36,body_h-.0035),(neck*1.46,body_h-.002),
        (neck*1.46,body_h+.007),(neck*1.43,body_h+.009),(neck*1.25,body_h+.012),
        (neck*.87,body_h+.015),(neck*.62,body_h+.021),(neck*.46,body_h+.028),
        (neck*.39,body_h+.033),(neck*.37,body_h+.034),(neck*.26,body_h+.034),(neck*.24,body_h+.030)],cap,96,ribs=(body_h-.003,body_h+.008))

    # A short, visible retention thread in the gap where the closure starts.
    def thread(u,v):
        a=2*pi*1.22*u;rad=neck+.00028*cos(2*pi*v)
        return at[0]+rad*cos(a),at[1]+rad*sin(a),body_h-.0064+.004*u+.00028*sin(2*pi*v)
    grid('Moulded helical neck finish '+str(i),48,6,thread,cap)
    label=mat('Printed label – original Bếp Nhà art '+str(i),(1,1,1),.44)
    tex(label,labels[i],'Base Color')
    def wrap(u,v):
        a=.75+(i-1)*.18+(u-.5)*2*pi*.965
        rr=r*1.005
        return at[0]+rr*cos(a),at[1]+rr*sin(a),.031+.047*v
    grid('Printed peel-edge label '+str(i),72,4,wrap,label)

out=Path(sys.argv[sys.argv.index('--')+1]);labels=sauce_art(out)
case()
for i in range(3):bottle(i,labels)
# Consolidate opaque trim groups; one draw per material wherever possible.
for m in bpy.data.materials:
    objs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials[0]==m]
    if len(objs)<2:continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,export_image_format='AUTO')
