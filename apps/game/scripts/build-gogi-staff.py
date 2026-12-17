"""Build the GoGi uniform on the existing game rig. Input: a decoded NPC GLB.
blender -b -P apps/game/scripts/build-gogi-staff.py -- source.glb out.glb host|runner|server
Use decode-gogi-bases.mjs to make the input from the existing NPCs: Yoshida
for runner, Arthur for host, and Alice for server. Save as
gogi-host-full.glb / gogi-runner-full.glb / gogi-server-full.glb,
then run bake-gogi-staff.mjs on their directory. The public runtime assets
retain the input rig and pose; no new face scan is used.
"""
import bpy, sys, math
from mathutils import Vector
from pathlib import Path

src,dest,role=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
bpy.context.view_layer.update()
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
host=role=='host'
male=role!='server'
def joint(n):
    return rig.matrix_world @ rig.pose.bones[n].head
hips,neck,sternum,head=map(joint,['pelvis','neck_01','spine_03','head'])
def mat(name,color,rough=.76):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1.)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Specular IOR Level'].default_value=.24
    m.diffuse_color=(*color,1.)
    return m
red=mat('GoGi woven oxblood',(.252,.028,.026))
cloth=mat('GoGi cotton twill',(.029,.025,.024))
seam=mat('GoGi folded hems',(.046,.039,.034))
logo=mat('GoGi embroidered ivory',(.78,.708,.607))
dark=mat('GoGi badge dark ink',(.04,.031,.025))
eye=mat('GoGi natural eye',(.62,.561,.508),.36)
for o in list(bpy.context.scene.objects):
    if o.type=='MESH' and (o.name=='Icosphere' or not any(m.type=='ARMATURE' for m in o.modifiers)):
        # Blender creates this helper for bone visualization; it is not apparel.
        bpy.data.objects.remove(o,do_unlink=True)
for o in bpy.context.scene.objects:
    if o.type!='MESH':continue
    name=o.name
    if name.startswith('Asset_top_'):
        # Retain the source's wrinkles and texture; the runtime reduction script
        # darkens its base color after Blender export without baking the lighting.
        m=o.data.materials[0].copy()
        m.name='GoGi base polo cotton'
        o.data.materials[0]=m
        o.data.materials.append(red)
        # Color the collar and a short cuff rather than the whole shoulder.
        for f in o.data.polygons:
            w=o.matrix_world@f.center; x=abs(w.x-neck.x)
            if male and w.z>neck.z-.059-x*.10 and x<.126 and w.y < .072:
                f.material_index=1
            if not male and w.z>neck.z-.083 and x<.085 and w.y < -.036:
                f.material_index=1
    if name.startswith('Asset_hair_') and role=='runner':o.data.materials[0].name='GoGi dark runner hair'
    if name.startswith('Asset_bottom_'):o.data.materials[0].name='GoGi trousers cotton'
    if name.startswith('Asset_shoes_'):o.data.materials[0].name='GoGi work shoes'
    if name.startswith('Asset_eyes_'):
        # Both eyes in the owner base use an iris-free material. Give each
        # its own forward-facing UV to avoid the blank mannequin gaze.
        uv=o.data.uv_layers.active or o.data.uv_layers.new()
        sides=[]
        pts=[o.matrix_world@v.co for v in o.data.vertices]
        c=(min(v.x for v in pts)+max(v.x for v in pts))/2
        for side in [-1,1]:
            xyz=[v for v in pts if (v.x-c)*side>=0]
            sides.append(((min(v.x for v in xyz)+max(v.x for v in xyz))/2,
                         (min(v.z for v in xyz)+max(v.z for v in xyz))/2))
        for l in o.data.loops:
            q=pts[l.vertex_index]; cx,cz=sides[int(q.x>=c)]
            uv.data[l.index].uv=(.5+(q.x-cx)/.041,.5+(q.z-cz)/.039)
        im=bpy.data.images.new('GoGi iris',width=96,height=96)
        pixels=[]
        for iy in range(96):
            for ix in range(96):
                x,y=(ix+.5)/96-.5,(iy+.5)/96-.5
                rr=math.hypot(x,y)
                if rr<.077:
                    col=(.021,.012,.009)
                elif rr<.176:
                    k=.87+.13*math.sin(math.atan2(y,x)*23+rr*40)
                    rim=.42 if rr>.157 else 1.
                    col=tuple(c*k*rim for c in (.205,.118,.071))
                else:
                    col=(.855,.803,.749)
                pixels.extend((*col,1.))
        im.pixels=pixels; im.pack()
        tex=eye.node_tree.nodes.new('ShaderNodeTexImage');tex.image=im;tex.extension='EXTEND'
        eye.node_tree.links.new(tex.outputs['Color'],eye.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
        o.data.materials.clear();o.data.materials.append(eye)

def parent(o,bone):
    # Object parts are molded around the imported pose, then attached without
    # changing their transform. The armature carries them through animation.
    bpy.context.view_layer.update()
    w=o.matrix_world.copy()
    o.parent=rig;o.parent_type='BONE';o.parent_bone=bone
    bpy.context.view_layer.update()
    o.matrix_world=w

def mesh(name,verts,faces,m,bone,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    me.materials.append(m)
    for f in me.polygons:f.use_smooth=smooth
    parent(o,bone)
    return o

def surface(name,cols,rows,at,m,bone):
    verts=[at(i/cols,j/rows) for j in range(rows+1) for i in range(cols+1)]
    return mesh(name,verts,[(j*(cols+1)+i,j*(cols+1)+i+1,(j+1)*(cols+1)+i+1,(j+1)*(cols+1)+i)
                       for j in range(rows) for i in range(cols)],m,bone)

# Front is -Y on these imported bodies. The short half apron has a soft,
# slightly trapezoid wrap and raised seams; it never covers the knees.
width=.172 if male else .153
depth=-.168 if male else -.168
top=hips.z+(.128 if male else .145)
length=.392 if male else .374
def apron(u,v):
    x=u*2-1
    return hips.x+x*(width+.018*v),depth+.10*x*x-.018*v+(.0035*math.cos(x*15+v*3)),top-v*length-.010*(x*x)*v
if role=='server':
    # Tuck the existing top into the uniform. A thin belt-line cloth
    # insert covers the open skin at her waist in both rest and stride.
    def tucked(u,v):
        t=u*math.tau
        return hips.x+math.cos(t)*(.141+.012*math.sin(math.pi*v)), -.032+.146*math.sin(t), hips.z+.010+.236*v
    surface('GoGi tucked uniform waist',36,7,tucked,cloth,'pelvis')
surface('GoGi half apron',24,13,apron,cloth,'pelvis')
surface('GoGi apron waistband',24,2,lambda u,v:(lambda x,y,z:(x,y-.002,z+.022*(1-v)))(*apron(u,0)),seam,'pelvis')
surface('GoGi red piped pocket',13,2,lambda u,v:(lambda x,y,z:(x,y-.003,z+.009*v))(*apron(.22+.29*u,.38)),red,'pelvis')
surface('GoGi apron pocket',13,6,lambda u,v:(lambda x,y,z:(x,y-.003,z))(*apron(.22+.29*u,.38+.24*v)),seam,'pelvis')

if role=='runner':
    # Loose short curls, based on the reference silhouette. Modelled in
    # clusters over the original scalp; no image of the person's face is
    # copied into the GLB.
    import random
    rand=random.Random(483)
    hair=next(o for o in bpy.context.scene.objects if o.name.startswith('Asset_hair'))
    pts=[hair.matrix_world@Vector(v) for v in hair.bound_box]
    topz=max(p.z for p in pts)
    curls_nm=[mat('GoGi runner curl dark',(.018,.013,.010),.66),
              mat('GoGi runner curl warm',(.026,.018,.012),.73)]
    vs=[[],[]];fs=[[],[]]
    for k in range(126):
        t=rand.uniform(0,math.tau); r=.92*math.sqrt(rand.random())
        x=math.sin(t)*.078*r
        y=-.037+math.cos(t)*.083*r
        z=topz-.052*r*r-.008*max(0.,math.cos(t))
        radius=rand.uniform(.0035,.0081)
        theta=rand.uniform(0,6.28);rise=rand.uniform(.008,.019)
        ci=0 if rand.random()<.82 else 1
        points=vs[ci];faces=fs[ci];index=len(points)
        for j in range(12):
            f=j/11; angle=theta+f*rand.uniform(6.1,6.26)
            xx=x+radius*math.cos(angle);yy=y+radius*math.sin(angle)*.83
            zz=z+rise*math.sin(math.pi*f)-.003*f
            thickness=rand.uniform(.00069,.00114)*(1-.50*f)
            for j2 in range(4):
                a=j2*math.pi/2
                points.append((xx+thickness*math.cos(a)*math.cos(angle),
                    yy+thickness*math.cos(a)*math.sin(angle),zz+thickness*math.sin(a)))
            if j:
                for j2 in range(4):
                    q=(j2+1)%4;ii=index+(j-1)*4
                    faces.append((ii+j2,ii+q,ii+4+q,ii+4+j2))
    for i in range(2): mesh('GoGi short curl clusters '+str(i),vs[i],fs[i],curls_nm[i],'head')

def plate(name,x,y,z,w,h,m,bone):
    return mesh(name,[(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2)],[(0,1,2,3)],m,bone,False)
def letters(name,body,size,x,y,z,m,bone):
    cu=bpy.data.curves.new(name,'FONT');cu.body=body;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.resolution_u=4
    o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o)
    o.location=(x,y,z);o.rotation_euler.x=math.pi/2
    cu.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.convert(target='MESH');parent(bpy.context.object,bone)
# Chest pin and brand embroidery. Each attaches to chest; apron emblem
# attaches to pelvis independently and stays attached while the hips turn.
brand_face=-.155 if male else -.148
patch_z=neck.z-.171
plate('GoGi nametag',-.063,brand_face-.005,patch_z,.049,.014,logo,'spine_03')
letters('GoGi badge lettering','HOST' if host else 'GOGI',.008,-.063,brand_face-.0057,patch_z,dark,'spine_03')
letters('GoGi chest embroidery','GoGi',.024,.075,brand_face-.005,patch_z+.004,logo,'spine_03')
letters('GoGi chest subtitle','HOUSE',.008,.075,brand_face-.005,patch_z-.013,logo,'spine_03')
x,y,z=apron(.625,.60)
letters('GoGi apron embroidery','GoGi',.029,x,y-.004,z,logo,'pelvis')
# Fold-over red collar on both bases; A double arc gives an actual cloth
# edge that does not intersect the head or hang as a solid neck tube.
for side in [-1,1]:
    mesh('GoGi red polo collar',[(neck.x+side*.033,-.088,neck.z-.012),
      (neck.x+side*.074,-.055,neck.z-.025),(neck.x+side*.091,-.088,neck.z-.063),
      (neck.x+side*.043,-.123,neck.z-.097),(neck.x+side*.015,-.129,neck.z-.075)],
      [(0,1,2,3),(0,3,4)],red,'spine_03')
# Preserve original pose, skeleton, clothing weights and texture maps.
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
    if o.type in {'MESH','ARMATURE'}:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=dest,export_format='GLB',use_selection=True,
    export_animations=False,export_yup=True,export_rest_position_armature=False)
