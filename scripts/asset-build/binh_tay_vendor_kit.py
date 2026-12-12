"""Build original low-poly Bình Tây vendor props. Run with Blender --background --python."""
import math
from pathlib import Path
import random
import bpy

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
random.seed(408)
root = Path(__file__).resolve().parents[2]
out = root / 'apps/game/public/assets/saigon/binh-tay/fixtures/annex-vendor-kit.glb'

surface = bpy.data.materials.new('Vendor kit | painted and worn')
surface.use_nodes = True
nodes = surface.node_tree.nodes
pbr = nodes.get('Principled BSDF')
pbr.inputs['Roughness'].default_value = .86
attr = nodes.new('ShaderNodeVertexColor')
attr.layer_name = 'Finish'
surface.node_tree.links.new(attr.outputs['Color'], pbr.inputs['Base Color'])
parts = []

def linear(n):
    n /= 255
    return n/12.92 if n < .04045 else ((n+.055)/1.055)**2.4

def finish(o, rgb):
    o.data.materials.append(surface)
    c = o.data.color_attributes.new(name='Finish', type='FLOAT_COLOR', domain='CORNER')
    for face in o.data.polygons:
        wear = random.uniform(.83, 1.09)
        for i in face.loop_indices:
            c.data[i].color = tuple(min(1, linear(x)*wear) for x in rgb) + (1,)
    o.data.color_attributes.active_color = c
    parts.append(o)
    return o

def cube(p, s, rgb, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p)
    o=bpy.context.object
    o.scale=s
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        m=o.modifiers.new('Worn formed edges', 'BEVEL')
        m.width=bevel
        m.segments=1
        bpy.ops.object.modifier_apply(modifier=m.name)
    return finish(o,rgb)

def cylinder(p, radius, length, rgb, axis='z', seg=16):
    rot={'z':(0,0,0),'y':(math.pi/2,0,0),'x':(0,math.pi/2,0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg,radius=radius,depth=length,location=p,rotation=rot)
    return finish(bpy.context.object,rgb)

def complete(name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.join()
    o=bpy.context.object
    o.name=name
    bpy.context.scene.cursor.location=(0,0,0)
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    parts.clear()

# Open perforated delivery crate. The side ribs have open air between them.
teal=(57,101,91)
cube((0,0,.030),(.51,.32,.041),(41,69,62),.007)
for sign in (-1,1):
    for h in (.063,.22):
        cube((0,sign*.155,h),(.53,.026,.043),teal,.005)
        cube((sign*.251,0,h),(.028,.32,.043),teal,.006)
    for j in range(8):
        cube((-.221+j*.063,sign*.151,.143),(.020,.019,.136),teal)
    for j in (0,1,3,4):
        cube((sign*.251,-.127+j*.063,.143),(.019,.021,.136),teal)
    for k in (-1,1):
        cube((sign*.241,k*.144,.118),(.041,.039,.218),(49,82,72),.005)
complete('market-crate')

# A lidded fish box with a separate recessed lid and dirty bottom edge.
cream=(188,179,153)
cube((0,0,.114),(.56,.38,.225),cream,.019)
cube((0,0,.041),(.559,.379,.039),(139,135,113),.015)
cube((.013,-.009,.237),(.576,.395,.052),(201,191,167),.014)
for x in (-.16,.165):
    cube((x,-.192,.153),(.105,.012,.057),(134,132,111),.006)
complete('insulated-box')

# Mechanical scale with a recessed dial, pointer, tick marks, and a low metal pan.
green=(63,102,80)
cube((0,0,.017),(.177,.182,.034),(45,62,46),.008)
cube((0,.019,.099),(.151,.123,.155),green,.011)
cylinder((0,-.054,.121),.071,.021,(110,122,103),'y',24)
cylinder((0,-.066,.121),.060,.005,(213,202,163),'y',24)
for i in range(15):
    a=(i-7)*math.pi/10
    o=cube((math.sin(a)*.052,-.069,.121+math.cos(a)*.052),(.0027,.0014,.010 if i%2==0 else .006),(77,69,58))
    o.rotation_euler.y=a
pointer=cube((.013,-.072,.133),(.0032,.002,.047),(160,57,38))
pointer.rotation_euler.y=.72
cylinder((0,-.074,.121),.006,.004,(103,63,49),'y',9)
cube((0,0,.188),(.075,.080,.043),green,.006)
cube((0,0,.216),(.226,.192,.020),(136,136,125),.008)
for i in (-1,1):
    cube((i*.108,0,.229),(.017,.188,.018),(163,161,144),.003)
    cube((0,i*.089,.229),(.223,.016,.018),(163,161,144),.003)
complete('dial-scale')

# Well-used card cartons for the covered wholesale stock.
tan=(151,115,77)
cube((0,0,.146),(.48,.32,.292),tan,.014)
cube((0,0,.291),(.082,.321,.014),(179,151,107),.002)
cube((0,-.162,.193),(.17,.003,.105),(201,187,151))
for i, w in enumerate((.108,.103,.076,.093)):
    cube((.01,-.165,.222-.016*i),(w,.002,.005),(108,92,65))
cube((-.18,-.161,.073),(.075,.004,.038),(127,92,59),.001)
complete('taped-carton')

out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_materials='EXPORT',
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False)
print(out)
