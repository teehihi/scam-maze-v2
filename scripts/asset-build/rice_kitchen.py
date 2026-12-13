"""Scene 06. Author the Bình Tây rice station, tools and material splits.
blender -b -t 1 --factory-startup --python scripts/asset-build/rice_kitchen.py -- /tmp/rice-kitchen
node scripts/asset-build/rice_kitchen_pack.mjs /tmp/rice-kitchen
Original geometry. Metres; z in these helpers points toward the street, h up.
"""
import bpy
from pathlib import Path
from math import cos, sin, pi, tau
import os
import random
import sys

out = Path(sys.argv[sys.argv.index('--') + 1])
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
font = bpy.data.fonts.load(os.getenv('RICE_FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf'))


def finish(name, color, rough=.48, metal=0, opacity=1):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = tuple((c/255)**2.2 for c in color) + (1,)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if opacity < 1:
        m.surface_render_method = 'BLENDED'
        p.inputs['Alpha'].default_value = opacity
    return m


steel = finish('Folded steel', (180, 187, 186), .41, .66)
bright = finish('Rolled rim', (212, 220, 217), .26, .68)
dark = finish('Brushed shadows', (83, 95, 98), .51, .69)
rubber = finish('Bakelite', (33, 40, 36), .62)
enamel = finish('Green enamel', (22, 89, 79), .43, .12)
plate = finish('Rice porcelain', (229, 224, 203), .30)
paint = finish('Butter sign paint', (254, 228, 149), .55)
glass = finish('Sneeze shield', (187, 221, 213), .22, .02, .075)
paddle = finish('Melamine', (240, 212, 148), .38)
parts = []


def mesh(name, verts, faces, mat, smooth=False):
    data = bpy.data.meshes.new(name)
    # Proper basis rotation: game (x, y=height, z) -> Blender (x, -z, y).
    data.from_pydata([(x, -z, h) for x, z, h in verts], [], faces)
    data.update()
    for p in data.polygons:
        p.use_smooth = smooth
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    parts.append(obj)
    return obj


def ring(x, z, h, w, d, r, seg=4):
    pts = []
    for i,(a,b) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for j in range(seg + 1):
            angle = (i + j/seg)*pi/2
            pts.append((x+a*(w*.5-r)+r*cos(angle), z+b*(d*.5-r)+r*sin(angle), h))
    return pts


def loft(rows, mat, caps=True, smooth=False):
    n = len(rows[0])
    faces = []
    if caps:
        faces.append(tuple(range(n)))
    for i in range(len(rows)-1):
        for j in range(n):
            a = i*n+j
            b = i*n+(j+1)%n
            faces.append((a, a+n, b+n, b))
    if caps:
        faces.append(tuple(range(len(rows)*n-1, len(rows)*n-1-n, -1)))
    return mesh('Flanged', sum(rows, []), faces, mat, smooth)


def section(x,z,h,w,d,th,mat,r=.002):
    r = min(w*.49,d*.49,r)
    return loft([ring(x,z,y,w,d,r,2 if r<.01 else 4) for y in (h-th/2,h+th/2)],mat)


def lathe(x,z,profile,mat,seg=24,caps=True):
    return loft([[(x+r*cos(tau*i/seg),z+r*sin(tau*i/seg),h) for i in range(seg)]
                 for r,h in profile],mat,caps,True)


def sign(s,x,z,h,width,height,mat):
    data = bpy.data.curves.new('Lettering', 'FONT')
    data.font = font
    data.body = s
    data.align_x = 'CENTER'
    data.align_y = 'CENTER'
    data.resolution_u = 3
    obj = bpy.data.objects.new('Sign', data)
    bpy.context.collection.objects.link(obj)
    obj.location = (x,-z,h)
    obj.rotation_euler.x = pi/2
    bpy.context.view_layer.update()
    k = min(width/obj.dimensions.x,height/obj.dimensions.y)
    obj.scale = (k,k,k)
    obj.data.materials.append(mat)
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target='MESH')
    parts.append(bpy.context.object)


def finish_node(name, pivot=(0,0,0)):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    bpy.context.scene.cursor.location = (pivot[0],-pivot[1],pivot[2])
    bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    parts.clear()


def bar(x,z,h,w,d,th,mat):
    # Square-cut rails; avoid tessellating fillets on 4 mm sheet edges.
    return loft([[(x+a*w/2,z+b*d/2,y) for a,b in [(1,1),(-1,1),(-1,-1),(1,-1)]]
                 for y in (h-th/2,h+th/2)],mat)


# Open service side, flanged top, service shelf, foot pads, splash guard.
for x in (-.739,.739):
    for z in (-.283,.283):
        if x<0:
            section(x,z,.433,.042,.042,.794,steel,.005)
            section(x,z,.025,.047,.047,.05,rubber,.007)
            section(x,z,.065,.044,.044,.012,bright)
        else:
            section(x,z,.474,.042,.042,.712,steel,.005)
            section(x,z,.121,.052,.066,.014,bright)
            for side in (-1,1):
                bar(x+side*.019,z,.087,.006,.036,.058,steel)
            for profile,mat in [([(.036,-.014),(.049,-.014),(.055,-.009),(.055,.009),(.049,.014),(.036,.014)],rubber),
                                ([(.036,-.012),(.036,.012)],dark),([(.009,-.025),(.009,.025)],bright)]:
                wheel=lathe(0,0,profile,mat,16)
                wheel.rotation_euler.y=pi/2
                wheel.location=(x,-z,.055)
    section(x,.277,1.202,.025,.029,.781,bright)
    section(x,.126,1.56,.022,.33,.024,steel)
section(0,0,.820,1.561,.65,.040,steel,.025)
section(0,0,.837,1.567,.656,.007,bright,.026)
section(0,0,.794,1.537,.608,.014,dark,.014)
section(0,.296,.49,1.508,.018,.61,steel)
section(0,.307,.503,1.429,.009,.525,enamel)
for h in (.270,.735):
    section(0,.312,h,1.374,.004,.005,paint)
section(0,0,.178,1.50,.59,.027,steel,.012)
section(0,-.277,.191,1.442,.016,.027,bright)
section(0,.277,1.399,1.479,.023,.024,steel)
bar(0,.279,1.120,1.448,.004,.55,glass)
section(0,.282,1.191,1.468,.012,.010,bright)
section(0,.122,1.587,1.583,.372,.036,enamel,.015)
section(0,.281,1.487,1.494,.017,.159,enamel)
for h in (1.421,1.552):
    section(0,.292,h,1.446,.004,.004,paint)
sign('CƠM BÌNH DÂN',0,.294,1.488,1.375,.092,plate)
for x in (-.315,.315):
    section(x,.106,1.556,.57,.041,.023,plate,.012)
# Pressed cabinet sign with the actual V6 menu; no invented price or phone number.
for i,(food,price) in enumerate([('SƯỜN NƯỚNG','35.000'),('GÀ CHIÊN','30.000'),
                                 ('THỊT KHO TRỨNG','30.000'),('TRỨNG ỐP LA','20.000')]):
    h = .655-i*.101
    sign(food,-.185,.314,h,.79,.063,plate)
    sign(price,.463,.314,h,.31,.067,paint)

# Warm steel pans with inset, rolled corners, folded rim and a darker inner floor.
for x in (.343,.616):
    for z in (-.144,.127):
        loft([ring(x,z,h,w,d,r) for h,w,d,r in [
            (.841,.219,.213,.025),(.9,.242,.242,.030),(.907,.255,.251,.029),
            (.913,.255,.251,.029),(.913,.227,.225,.022),(.906,.223,.220,.022),
            (.855,.201,.199,.021),(.853,.180,.178,.018)
        ]],bright)
        section(x,z,.854,.179,.176,.0015,dark,.017)
# Glazed plate stacks, open rice pot and spare bowls.
for x,z,count,r,h0 in [(-.57,-.06,10,.119,.194),(-.294,-.073,13,.119,.194),
                      (.084,.164,7,.09,.193),(.363,-.08,9,.096,.193),
                      (-.189,.175,6,.086,.841),(.053,.145,4,.119,.841)]:
    for i in range(count):
        h=h0+i*.010
        # Only the top dish exposes its well. Retain every visible rolled lip.
        profile=[(r*.64,h),(r*.96,h+.016),(r,h+.02),(r*.95,h+.022)]
        if i==count-1: profile.append((r*.56,h+.009))
        lathe(x,z,profile,plate,18 if h0<.3 else 22,i==count-1 or i==0)
    lathe(x,z,[(r*.9,h+.0205),(r*.87,h+.019)],enamel,22,False)
x,z = -.497,-.038
lathe(x,z,[(.161,.841),(.178,.854),(.18,.87),(.18,1.020),(.175,1.04)],enamel,36,False)
lathe(x,z,[(.149,.941),(.149,.944)],steel,32)
lathe(x,z,[(.178,1.023),(.187,1.027),(.189,1.05),(.161,1.053),(.156,1.04),(.148,.942)],bright,36,False)
lathe(x,z,[(.18,.854),(.182,.862),(.18,.869)],rubber,36,False)
for s in (-1,1):
    section(x+s*.186,z,.997,.056,.113,.036,rubber,.017)
section(x,z+.183,.941,.087,.014,.068,plate)
section(x,z+.193,.943,.046,.014,.019,rubber,.004)
# Cover kept upright at hinge; opening faces the cook and not the pavement.
cx = -.492
for radius,h,material in [(.188,.017,dark),(.17,.020,bright),(.118,.023,steel)]:
    lid=lathe(0,0,[(radius,.017-h),(radius,h)],material,32)
    lid.rotation_euler.x=pi/2-.18
    lid.location=(cx,-.195,1.23)
section(cx,.196,1.057,.101,.053,.023,rubber,.008)
# Low charcoal stove. A ventilated charcoal bed and steel grate carrying the
# real pork model beside the cabinet, clear of the glass shield and hot pot.
iron = finish('Patinated iron',(59,55,50),.70,.42)
grate = finish('Seasoned grate',(110,105,95),.68,.44)
ash = finish('Burnt charcoal',(111,104,99),.89)
ember = finish('Sweet ember',(98,34,20),.84)
cx, cz = -1.067, .012
for dx in (-.189,.189):
    for dz in (-.174,.174):
        section(cx+dx,cz+dz,.302,.023,.023,.57,iron,.004)
        section(cx+dx,cz+dz,.012,.029,.029,.024,rubber,.005)
    section(cx+dx,cz,.217,.020,.362,.024,iron,.005)
section(cx,cz,.222,.400,.350,.022,iron,.003)
section(cx,cz,.585,.443,.432,.029,iron,.005)
for dz in (-.214,.214):
    section(cx,cz+dz,.688,.449,.016,.197,iron,.004)
    section(cx,cz+dz,.780,.457,.023,.011,grate,.004)
    for ix in range(-6,7):
        section(cx+.031*ix,cz+dz*1.043,.657,.014,.004,.038,rubber,.002)
for dx in (-.218,.218):
    section(cx+dx,cz,.688,.015,.422,.197,iron,.005)
    section(cx+dx,cz,.78,.019,.431,.011,grate,.004)
for dz in (-.19,.0,.19):
    section(cx,cz+dz,.788,.464,.006,.006,grate)
rng=random.Random(46)
for i in range(-10,11):
    # Heat-bowed round stock, not rectangular bars across the food.
    rows=[]
    for distance in (-.225,0,.225):
        h=.794 + (rng.uniform(-.0011,.0004) if not distance else 0)
        centre=cx+i*.021+rng.uniform(-.00075,.00075)
        rows.append([(centre+.0025*cos(tau*k/7),cz+distance,h-.0025*sin(tau*k/7)) for k in range(7)])
    loft(rows,grate,True,True)
rng=random.Random(46)
for ix in range(-4,5):
    for iz in range(-4,5):
        x=cx+.045*ix+rng.uniform(-.008,.008)
        z=cz+.044*iz+rng.uniform(-.008,.008)
        r=rng.uniform(.020,.032)
        h=rng.uniform(.709,.749)
        color=rng.choices([ash,ember,iron],[5,1,6])[0]
        if color==ember: h-=.017
        loft([[(x+r*k*cos(tau*i/6),z+r*k*sin(tau*i/6),h+y+rng.uniform(-.006,.006))
               for i in range(6)] for k,y in [(.67,-.034),(1,0),(.72,.019)]],color)
# Two-level display: vendor-facing bypass doors occupy only the upper
# condiment bay. Lower counter stays open for the existing paddle/tongs arcs.
for x in (-.731,.731):
    bar(x,.157,1.125,.004,.235,.542,glass)
    bar(x,.034,1.118,.014,.014,.557,steel)
    bar(x,.156,.853,.016,.25,.013,bright)
    bar(x,.156,1.396,.018,.25,.015,steel)
    bar(x,.034,1.474,.014,.014,.152,steel)
for x in (-.255,.726):
    bar(x,.147,1.291,.004,.248,.182,glass)
    bar(x,.020,1.296,.015,.023,.21,steel)
bar(.236,.15,1.191,.977,.253,.012,steel)
bar(.236,.262,1.205,.977,.009,.022,bright)
for h in (1.202,1.385):
    bar(.236,.026,h,.96,.045,.009,dark)
    for z in (.006,.026,.046):
        bar(.236,z,h,.96,.003,.014,bright)

# Stacked takeaway clamshells and inserts of pickles, chopped greens and
# seasoned oil. Slightly mismatched nesting and heights, no photographed art.
for i in range(6):
    h=1.197+i*.014
    x=-.124+.002*(i%3)
    loft([ring(x,.155,h,.178,.135,.013,2),ring(x,.155,h+.026,.192,.152,.014,2),
          ring(x,.155,h+.028,.197,.156,.014,2)],plate)
for i in range(4):
    bar(-.124,.104+i*.033,1.297,.13,.004,.003,plate)
rng=random.Random(71)
carrot=finish('Pickled carrot',(236,116,45),.47)
leaf=finish('Scallion',(89,141,49),.44)
oil=finish('Scallion oil',(104,94,30),.23)
for i,x in enumerate((.104,.332,.558)):
    loft([ring(x,.151,h,w,d,.019,2) for h,w,d in [
        (1.197,.166,.136),(1.253,.201,.170),(1.258,.207,.174),
        (1.258,.186,.154),(1.209,.161,.133)]],bright)
    bar(x,.151,1.245,.178,.143,.004,[paint,leaf,oil][i])
    # Thin curved pickled strips, sliced scallions; pile towards each centre.
    for j in range(51):
        l=rng.uniform(.029,.052) if not i else rng.uniform(.009,.021)
        w=rng.uniform(.002,.004)
        sag=rng.uniform(-.004,.004)
        x0,z0=rng.uniform(-.063,.063),rng.uniform(-.046,.046)
        garnish=mesh('Sliced',[(dx,dz,y) for dx,y in [(-l/2,0),(0,sag),(l/2,.002)]
                     for dz in (-w,w)],[(0,1,3,2),(2,3,5,4)],
                     rng.choice((carrot,plate)) if not i else rng.choice((leaf,leaf,paint)))
        garnish.rotation_euler=(rng.uniform(-.28,.28),rng.uniform(-.46,.46),rng.uniform(-pi,pi))
        garnish.location=(x+x0,-.15+z0,1.25+.004*(j%4)+.012*(1-max(abs(x0)/.063,abs(z0)/.046)))
# Lidded soup stockpot on the shelf, handles clear of stacked bowls.
lathe(-.028,-.106,[(.121,.192),(.136,.210),(.136,.402),(.142,.407),(.142,.416),(.134,.420),(.106,.441),(.035,.453)],steel,24)
lathe(-.028,-.106,[(.017,.453),(.015,.465),(.026,.470),(.024,.480)],rubber,16)
for z in (-.254,.042):
    bar(-.028,z,.378,.082,.044,.016,rubber)
finish_node('RiceKitchen')

# Independent slider origins in metres, before glTF quantisation.
for name,x,z,edge in [('RiceGlassLeft',.001,.015,-1),('RiceGlassRight',.47,.037,1)]:
    bar(x,z,1.293,.471,.004,.158,glass)
    for dx in (-.24,.24):
        bar(x+dx,z,1.294,.009,.010,.174,steel)
    for h in (1.212,1.375):
        bar(x,z,h,.472,.010,.008,steel)
    reach=.027 if edge<0 else .011
    for h in (1.258,1.328):
        bar(x+edge*.215,z-reach/2,h,.009,reach,.009,steel)
    bar(x+edge*.215,z-reach,1.293,.011,.007,.079,steel)
    finish_node(name,(x,z,1.293))

# A curved, shallow scoop. Pivot at the centre of its grip, blade toward street.
rows=[]
for p,w,lift in [(-.063,.013,0),(-.051,.017,.001),(.056,.012,0),(.078,.017,-.004),(.102,.037,-.018),(.136,.043,-.032),(.17,.04,-.039),(.183,.025,-.037),(.189,.005,-.034)]:
    rows.append([(w*cos(tau*i/16),p,lift+.004*sin(tau*i/16)+max(0,w-.016)*.30*cos(tau*i/16)**2) for i in range(16)])
loft(rows,paddle,True,True)
finish_node('RicePaddle')
# Spring tongs with narrow serrated jaws, individually closable around food.
for s,n in ((-1,'L'),(1,'R')):
    rows=[]
    for p,w,d,gap in [(-.08,.006,.006,.005),(-.057,.004,.008,.013),(.058,.003,.008,.011),(.105,.003,.012,.013),(.129,.003,.016,.017),(.159,.003,.017,.012),(.167,.003,.011,.009)]:
        rows.append([(s*gap+w*cos(tau*i/10),p,-.018*max(0,p)/.167+d*sin(tau*i/10)) for i in range(10)])
    loft(rows,bright,True,True)
    finish_node('RiceTongs'+n,(s*.005,-.08,0))
bpy.ops.export_scene.gltf(filepath=str(out/'kitchen.glb'),export_format='GLB',export_yup=True,
                          export_animations=False,export_cameras=False,export_lights=False)
