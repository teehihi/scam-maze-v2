"""Rig Something's supplied 1.72 m GoGi A-pose. Usage:
blender -b -t 4 -P rig-gogi-apose.py -- GoGi-Nam-Apose.glb output-dir
"""
import bpy, bmesh, sys, math
from mathutils import Vector
from pathlib import Path

infile, out = map(Path, sys.argv[sys.argv.index('--') + 1:])
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(infile.resolve()), merge_vertices=True)
mesh = next(obj for obj in bpy.context.scene.objects if obj.type == 'MESH')
bpy.context.view_layer.objects.active = mesh
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Coordinates measured on the source mesh (X across, -Y forward, Z up).
# Same humanoid bone names/hierarchy as the game; bind landmarks are
# fitted to this exact sculpt, not inherited at the donor's joint positions.
arm = bpy.data.armatures.new('GoGi humanoid bind')
rig = bpy.data.objects.new('Armature', arm)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
spec = {}
def bone(name, a, b, parent=None):
    spec[name] = (Vector(a),Vector(b))
    eb = arm.edit_bones.new(name)
    eb.head, eb.tail = a, b
    if parent: eb.parent = arm.edit_bones[parent]
def chain(points, parent=None):
    for (name,a), (_,b) in zip(points,points[1:]):
        bone(name,a,b,parent)
        parent = name

chain([('pelvis',(0,.048,.864)),('spine_01',(0,.046,.978)),
       ('spine_02',(0,.043,1.122)),('spine_03',(0,.044,1.275)),
       ('neck_01',(0,.034,1.415)),('head',(0,.018,1.485)),
       ('crown',(0,.012,1.692))])
for sign,s in [(1,'l'),(-1,'r')]:
    def flank(points,parent):
        chain([(f'{name}_{s}',(sign*x,y,z)) for name,(x,y,z) in points],parent)
    flank([('thigh',(.092,.033,.868)),('calf',(.098,.045,.462)),
           ('foot',(.106,.066,.111)),('ball',(.112,-.052,.04)),
           ('toe',(.115,-.109,.036))],'pelvis')
    flank([('clavicle',(.032,.042,1.344)),('upperarm',(.161,.055,1.343)),
           ('lowerarm',(.235,.036,1.135)),('hand',(.298,-.009,.940)),
           ('end',(.315,-.040,.817))],'spine_03')
    # The source fingers are sculpted together in places. Keep the shape
    # on the hand joint; named child bones permit clean later retopology.
    for i,name in enumerate(['thumb','index','middle','ring','pinky']):
        x=.279+.012*i
        flank([(name+'_01',(x,-.031,.869)),(name+'_02',(x+.005,-.045,.823)),
               (name+'_03',(x+.009,-.050,.801)),('tip',(x+.01,-.051,.788))],f'hand_{s}')
bpy.ops.object.mode_set(mode='OBJECT')

def smooth(x,a,b):
    t = max(0.,min(1.,(x-a)/(b-a)))
    return t*t*(3.-2.*t)
def mix(a,b,t):
    keys = set(a)|set(b)
    return {k:a.get(k,0.)*(1-t)+b.get(k,0.)*t for k in keys}
def band(a,b,z,lo,hi):
    return mix({a:1.},{b:1.},smooth(z,lo,hi))

# Remove spiky shading/geometry at distal fingers and the low apron hem
# without pulling UV islands apart. Use coincident-position adjacency
# so a texture split cannot double the edge during skinning.
verts = mesh.data.vertices
neighbors = {}
key = lambda v: tuple(round(i,5) for i in v)
for edge in mesh.data.edges:
    i,j=edge.vertices
    a,b=key(verts[i].co),key(verts[j].co)
    neighbors.setdefault(a,set()).add(b);neighbors.setdefault(b,set()).add(a)
for _ in range(2):
    coords={key(v.co):v.co.copy() for v in verts}
    # Adjacency keys are from the bind sculpt; retain them across passes.
    if _ == 0:
        original=[key(v.co) for v in verts]
    coords=dict(zip(original,(v.co.copy() for v in verts)))
    for v,k in zip(verts,original):
        x,y,z=k
        strength = .25 if abs(x)>.268 and z<.916 else .11 if y<-.064 and .554<z<.629 and abs(x)<.186 else 0
        ns=neighbors.get(k,set())-{k}
        if strength and ns:
            target=sum((coords[n] for n in sorted(ns)),Vector((0,0,0)))/len(ns)
            v.co = coords[k].lerp(target,strength)

groups = {b.name:mesh.vertex_groups.new(name=b.name) for b in arm.bones}
for v in verts:
    x,y,z=v.co
    side='l' if x>=0 else 'r'
    def wb(a,b,lo,hi):return band(f'{a}_{side}',f'{b}_{side}',z,lo,hi)
    if z<.12: w=wb('ball','foot',.04,.105)
    elif z<.28: w=wb('foot','calf',.122,.193)
    elif z<.63: w=wb('calf','thigh',.40,.535)
    else: w=band(f'thigh_{side}','pelvis',.776,.907,z) if z<.94 else {'pelvis':1.}
    if z<.96:
        assign_hip=smooth(z,.68,.89)
        if abs(x)<.041 and z>.55:
            thigh_blend=mix({'thigh_r':1.},{'thigh_l':1.},smooth(x,-.043,.043))
            w=mix(w,thigh_blend,(1-smooth(abs(x),.014,.043))*(1-assign_hip))
        # The apron is part of the outer sculpt. Keep it mostly hip-led,
        # but let the hem follow the corresponding thigh during a stride.
        apron=(1-smooth(y,-.059,-.014))*smooth(z,.543,.61)*(1-smooth(z,.97,1.04))
        apron_w=mix({f'thigh_{side}':1.},{'pelvis':1.},smooth(z,.59,.90))
        if abs(x)<.075:
            thigh_blend=mix({'thigh_r':1.},{'thigh_l':1.},smooth(x,-.075,.075))
            apron_w=mix(thigh_blend,{'pelvis':1.},smooth(z,.59,.90))
        w=mix(w,apron_w,apron)
    elif z<1.10: w=band('pelvis','spine_01',.922,1.081,z)
    elif z<1.22: w=band('spine_01','spine_02',1.07,1.206,z)
    elif z<1.34: w=band('spine_02','spine_03',1.19,1.325,z)
    elif z<1.46: w=band('spine_03','neck_01',1.389,1.457,z)
    else: w=band('neck_01','head',1.437,1.493,z)

    # Lip, jaw and ears must move together. The sloped front mask
    # puts the blend under the jaw rather than across the mouth.
    if z>1.415 and abs(x)<.128:
        front=1-smooth(y,-.055,.012)
        facial=smooth(z,1.451-.023*front,1.49-.035*front)
        w=mix(w,{'head':1.},facial)

    # Armpit transition follows the actual inner sleeve edge, then falls
    # away from the torso. Below the sleeve there is open mesh clearance.
    if .72<z<1.416:
        armin=.174+max(0,min(.068,(1.16-z)*.21))-max(0,z-1.27)*.36
        armw=smooth(abs(x),armin-.019,armin+.029)*(1-smooth(z,1.365,1.413))
        if armw:
            elbow=1.133-(abs(x)-.237)*.24
            if z<.997: aw=wb('hand','lowerarm',.910,.984)
            else: aw=wb('lowerarm','upperarm',elbow-.071,elbow+.077)
            w=mix(w,aw,armw)
    top=sorted([(k,p) for k,p in w.items() if p>.0002],key=lambda pair:(-pair[1],pair[0]))[:4]
    total=sum(p for _,p in top)
    for k,p in top: groups[k].add([v.index],p/total,'REPLACE')

mesh.name='GoGi fitted uniform and skin'
mesh.parent=rig
md=mesh.modifiers.new('GoGi humanoid skin','ARMATURE')
md.object=rig
md.use_deform_preserve_volume=True
# The floor correction samples only this split geometry. Shared seam
# vertices retain identical weights; the character remains a single skin.
def part(name, keep):
    o=mesh.copy();o.data=mesh.data.copy();o.name=name
    bpy.context.collection.objects.link(o)
    bm=bmesh.new();bm.from_mesh(o.data)
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if not keep(f.calc_center_median().z)],context='FACES')
    bm.to_mesh(o.data);bm.free();o.data.update()
    return o
part('Asset_shoes_gogi_hy3d',lambda z:z<.116)
part('GoGi fitted uniform and skin',lambda z:z>=.116)
bpy.data.objects.remove(mesh,do_unlink=True)
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str((out/'GoGi-Nam-Humanoid.blend').resolve()))
bpy.ops.export_scene.gltf(filepath=str((out/'gogi-runner-full.glb').resolve()),
    export_format='GLB',export_animations=False,export_all_influences=False)
