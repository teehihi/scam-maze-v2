"""Scene 06. Author the Bình Tây rice station, tools and material splits.
blender -b -t 1 --factory-startup --python scripts/asset-build/rice_kitchen.py -- /tmp/rice-kitchen
node scripts/asset-build/rice_kitchen_pack.mjs /tmp/rice-kitchen
Original geometry. Metres; z in these helpers points toward the street, h up.
"""
import bpy
from pathlib import Path
from math import cos, sin, pi, tau
import random
import sys

out = Path(sys.argv[sys.argv.index('--') + 1])
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)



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
rubber = finish('Phenolic and rubber', (35, 34, 33), .68)
inox = finish('Cooker inox', (209, 205, 196), .37, .74)
control = finish('Cook switch', (255,255,255), .48)
grains = finish('Steamed rice', (255,255,255), .81)
wood = finish('Oiled wood', (255,255,255), .55)
plate = finish('Rice porcelain', (229, 224, 203), .30)
trim = finish('Oxidised aluminium', (134, 114, 101), .44, .67)
vinyl = finish('Printed vinyl', (255,255,255), .58)
tube = finish('Task strip',(255,251,236), .46)
emitter=tube.node_tree.nodes.get('Principled BSDF')
emitter.inputs['Emission Color'].default_value=(1,.96,.84,1)
emitter.inputs['Emission Strength'].default_value=.89
glass = finish('Sneeze shield', (187, 221, 213), .32, .02, .065)
paddle = finish('Melamine', (240, 212, 148), .38)
carrot=finish('Pickled carrot',(236,116,45),.47)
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


# Four swivel yokes beneath a folded stainless counter. The owner reference
# has no overhead marquee: lettering belongs to the adhesive lower wrap.
for x in (-.721,.721):
    for z in (-.272,.272):
        bar(x,z,.474,.042,.042,.712,steel)
        bar(x,z,.121,.052,.066,.014,bright)
        for side in (-1,1):
            bar(x+side*.019,z,.087,.006,.036,.058,steel)
        for profile,mat in [([(.036,-.014),(.049,-.014),(.055,-.009),(.055,.009),(.049,.014),(.036,.014)],rubber),
                            ([(.036,-.012),(.036,.012)],dark),([(.009,-.025),(.009,.025)],bright)]:
            wheel=lathe(0,0,profile,mat,16)
            wheel.rotation_euler.y=pi/2
            wheel.location=(x,-z,.055)
section(0,0,.820,1.561,.65,.040,steel,.025)
section(0,0,.837,1.567,.656,.007,bright,.026)
bar(0,0,.794,1.537,.608,.014,dark)
bar(0,.302,.489,1.516,.018,.655,steel)
section(0,0,.178,1.50,.59,.027,steel,.012)
bar(0,-.277,.191,1.442,.016,.027,bright)
bar(0,.313,.735,1.533,.009,.151,bright)
bar(0,.312,.173,1.528,.01,.014,trim)
# Separate single-sided fronts keep the print out of the cabinet interior.
mesh('Long vinyl',[(-.75,.314,.18),(.75,.314,.18),(.75,.314,.658),(-.75,.314,.658)],[(0,1,2,3)],vinyl)
for side in (-1,1):
    x=side*.758
    bar(x,.003,.489,.012,.61,.655,steel)
    bar(x,.002,.735,.016,.613,.151,bright)
    bar(x,.002,.173,.016,.612,.014,trim)
    mesh('End vinyl',[(side*.767,z,h) for z,h in [(.3,.18),(-.3,.18),(-.3,.658),(.3,.658)]],
         [(0,1,2,3) if side==1 else (3,2,1,0)],vinyl)
    for z in (-.3,.306):
        bar(x,z,.496,.023,.023,.664,trim)

# Front pane leans back by 120 mm. Only the upper shelf is shallow;
# the bottom pans, cooker, plate stacks and IK work area remain unchanged.
def slope(z,h,w,d,th,mat):
    obj=bar(0,0,0,w,d,th,mat)
    obj.rotation_euler.x=-.187
    obj.location=(0,-z,h)
    return obj


slope(.255,1.157,1.488,.004,.645,glass)
for x in (-.748,.748):
    edge=slope(.255,1.157,.022,.023,.662,trim)
    edge.location.x=x
    # Window between the upright and the front rail.
    mesh('Side lite',[(x,z,h) for z,h in [(-.065,.843),(.311,.843),(.195,1.474),(-.065,1.474)]],
         [(3,2,1,0) if x>0 else (0,1,2,3)],glass)
    bar(x,-.068,1.156,.021,.019,.638,trim)
    bar(x,.064,1.474,.023,.281,.024,trim)
    bar(x,.123,.852,.021,.388,.018,steel)
bar(0,.195,1.474,1.516,.024,.024,trim)
bar(0,-.068,1.474,1.516,.022,.024,trim)
bar(0,.065,1.479,1.478,.244,.008,steel)
bar(.06,.072,1.465,.438,.049,.020,bright)
bar(.06,.072,1.451,.409,.032,.010,tube)
bar(0,.31,.852,1.492,.018,.018,bright)
# Cabin is tight to the grill on the left. Park the service leaf vertically
# on the right side, with nested braces inside the allotted street envelope.
for z in (-.181,.181):
    bar(.775,z,.79,.018,.051,.018,dark)
    bar(.773,z,.668,.009,.011,.215,dark)
    brace=bar(0,0,0,.008,.012,.205,trim)
    brace.location=(.781,-z,.674)
    brace.rotation_euler.x=.18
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
        lathe(x,z,profile,plate,15 if h0<.3 else 22,i==count-1 or i==0)
    lathe(x,z,[(r*.9,h+.0205),(r*.87,h+.019)],trim,22,False)
# Rigid pieces stay separate for the vendor animation. Keep the original
# pot and scoop coordinates; work in metres from the existing cart datum.
station=parts
parts=[]
x,z = -.497,-.038
for sx in (-1,1):
    for sz in (-1,1):
        section(x+sx*.093,z+sz*.084,.85,.041,.036,.019,rubber,.009)
lathe(x,z,[(.132,.857),(.155,.858),(.166,.864),(.169,.874),(.17,.882),
           (.166,.886)],inox,40)
lathe(x,z,[(.169,.88),(.172,.881),(.172,.884),(.17,.885)],rubber,40,False)
lathe(x,z,[(.166,.883),(.173,.886),(.174,.891),(.174,.90),(.174,1.01),
           (.175,1.018),(.178,1.024),(.15,1.025)],inox,48,False)
# The grips are bridges, not solid blocks.
for side in (-1,1):
    for d in (-.057,.057):
        loft([ring(x+side*dx,z+d,h,w,.022,.007,2) for dx,h,w in [
            (.164,.971,.024),(.174,.978,.04),(.192,.993,.066),
            (.193,1.006,.068),(.193,1.01,.059)]],rubber,True,True)
    loft([ring(x+side*.222,z,h,w,d,.012,3) for h,w,d in [
        (.991,.02,.119),(.994,.03,.131),(1.006,.03,.133),
        (1.01,.024,.129)]],rubber,True,True)
section(x,z+.172,.934,.084,.032,.092,rubber,.007)
mesh('Switch',[(x+dx,z+.189,h) for dx,h in [(-.036,.893),(.036,.893),(.036,.974),(-.036,.974)]],
     [(0,1,2,3)],control)
bar(x,z+.191,.915,.061,.005,.023,rubber)
section(x,z+.198,.912,.05,.019,.008,rubber,.004)
bar(x,z+.208,.912,.047,.001,.002,inox)
finish_node('RiceCooker')
lathe(x,z,[(.155,1.022),(.178,1.024),(.181,1.028),(.18,1.032),
           (.16,1.032),(.156,1.03),(.15,1.024),(.146,.951),(.137,.944)],inox,48,False)
lathe(x,z,[(.138,.942),(.138,.945)],inox,32)
finish_node('RiceLiner')
# Single irregular bed rather than instancing five portions of the player's
# meal. Low-frequency folds support a fine, seeded grain texture.
rng=random.Random(291)
def rice_height(a,b):
    return 1.034-.018*((a*a+b*b)/.0225)**2+.004*sin(78*a+24*b)+.003*sin(123*b-32*a)+.002*sin(161*a+109*b)
def bed_point(r,t):
    a,b=r*cos(t),r*sin(t)
    return (x+a,z+b,rice_height(a,b)+rng.uniform(-.002,.002))
rows=[[(x+.148*cos(tau*j/48),z+.148*sin(tau*j/48),.949) for j in range(48)]]
for i in range(15,0,-1):
    rows.append([bed_point(.00995*i,tau*(j+rng.uniform(-.21,.21))/48) for j in range(48)])
loft(rows,grains,True,True)
# Raised grains at the silhouette; the rest are in the normal/colour tile.
for i in range(190):
    t=rng.random()*tau
    r=.144*rng.random()**.5
    a,b=r*cos(t),r*sin(t)
    angle=rng.random()*pi
    h=rice_height(a,b)+.0008
    g=mesh('Grain',[(-.003,0,0),(0,.0012,0),(.003,0,0),(0,-.0012,0),(0,0,.0015)],
           [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],grains,True)
    g.location=(x+a,-z-b,h)
    g.rotation_euler.z=angle
finish_node('stock-setting')
# Cable snakes behind the pot; terminate at an insulated counter grommet,
# not in the vendor's reach or dangling through the floor.
route=[(-.566,-.188,.88),(-.593,-.22,.857),(-.617,-.222,.845),
       (-.647,-.205,.845),(-.68,-.185,.845),(-.701,-.189,.845),
       (-.71,-.222,.845),(-.701,-.253,.845),(-.676,-.269,.845)]
from mathutils import Vector
wire=[]
for i,point in enumerate(route):
    cur=Vector(point)
    tangent=(Vector(route[min(i+1,len(route)-1)])-Vector(route[max(i-1,0)])).normalized()
    axis=tangent.cross(Vector((0,0,1))).normalized()
    other=axis.cross(tangent)
    wire.append([tuple(cur+.004*(axis*cos(tau*j/8)+other*sin(tau*j/8))) for j in range(8)])
loft(wire,rubber,True,True)
lathe(-.676,-.269,[(.013,.841),(.013,.846),(.009,.849)],rubber,12)
finish_node('RiceCable')
# Independent lift-off cover; attach with a stable wrapper after compression.
cx,cz=-.464,-.041
lathe(cx,cz,[(.013,.548),(.075,.548),(.089,.554),(.145,.545),(.156,.54),(.16,.531),
             (.174,.53),(.177,.534),(.176,.549),(.17,.554),(.145,.556),(.084,.564),
             (.054,.564),(.005,.562)],inox,40)
lathe(cx,cz,[(.008,.543),(.01,.545),(.009,.55)],inox,16)
for side in (-1,1):
    section(cx+side*.05,cz,.581,.014,.023,.04,rubber,.006)
section(cx,cz,.599,.115,.026,.014,rubber,.007)
finish_node('RiceLid')
parts=station
for dx in (-.685,-.243):
    bar(dx,.002,.515,.012,.488,.015,steel)
    bar(dx,-.236,.65,.012,.012,.28,steel)
    bar(dx,.242,.65,.012,.012,.28,steel)
for dz in (-.178,.096):
    bar(-.464,dz,.525,.454,.016,.009,bright)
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
for x in (-.255,.726):
    bar(x,.114,1.291,.004,.17,.182,glass)
    bar(x,.020,1.333,.015,.023,.285,steel)
    bar(x,.195,1.333,.013,.012,.285,steel)
    bar(x,.106,1.464,.017,.204,.012,steel)
bar(.236,.124,1.191,.977,.203,.012,steel)
bar(.236,.226,1.205,.977,.009,.022,bright)
bar(.236,.200,1.386,1.00,.010,.013,steel)
for h in (1.202,1.385):
    bar(.236,.026,h,.96,.045,.009,dark)
    for z in (.006,.026,.046):
        bar(.236,z,h,.96,.003,.014,bright)

# Stacked takeaway clamshells and inserts of pickles, chopped greens and
# seasoned oil. Slightly mismatched nesting and heights, no photographed art.
for i in range(6):
    h=1.197+i*.014
    x=-.124+.002*(i%3)
    loft([ring(x,.134,h,.178,.135,.013,2),ring(x,.134,h+.026,.192,.152,.014,2),
          ring(x,.134,h+.028,.197,.156,.014,2)],plate)
for i in range(4):
    bar(-.124,.083+i*.033,1.297,.13,.004,.003,plate)
rng=random.Random(71)
leaf=finish('Scallion',(89,141,49),.44)
oil=finish('Scallion oil',(104,94,30),.23)
for i,x in enumerate((.104,.332,.558)):
    loft([ring(x,.13,h,w,d,.019,2) for h,w,d in [
        (1.197,.166,.136),(1.253,.201,.170),(1.258,.207,.174),
        (1.258,.186,.154),(1.209,.161,.133)]],bright)
    bar(x,.13,1.245,.178,.143,.004,[paddle,leaf,oil][i])
    # Thin curved pickled strips, sliced scallions; pile towards each centre.
    for j in range(51):
        l=rng.uniform(.029,.052) if not i else rng.uniform(.009,.021)
        w=rng.uniform(.002,.004)
        sag=rng.uniform(-.004,.004)
        x0,z0=rng.uniform(-.063,.063),rng.uniform(-.046,.046)
        garnish=mesh('Sliced',[(dx,dz,y) for dx,y in [(-l/2,0),(0,sag),(l/2,.002)]
                     for dz in (-w,w)],[(0,1,3,2),(2,3,5,4)],
                     rng.choice((carrot,plate)) if not i else rng.choice((leaf,leaf,paddle)))
        garnish.rotation_euler=(rng.uniform(-.28,.28),rng.uniform(-.46,.46),rng.uniform(-pi,pi))
        garnish.location=(x+x0,-.129+z0,1.25+.004*(j%4)+.012*(1-max(abs(x0)/.063,abs(z0)/.046)))
# Lidded soup stockpot on the shelf, handles clear of stacked bowls.
lathe(-.028,-.106,[(.121,.192),(.136,.210),(.136,.402),(.142,.407),(.142,.416),(.134,.420),(.106,.441),(.035,.453)],steel,24)
lathe(-.028,-.106,[(.017,.453),(.015,.465),(.026,.470),(.024,.480)],rubber,16)
for z in (-.254,.042):
    bar(-.028,z,.378,.082,.044,.016,rubber)
finish_node('RiceKitchen')
# Independent service-leaf pivot, local Z axis. Leave stowed during gameplay:
# deployed it would extend outside the collision footprint.
bar(.789,0,.673,.006,.440,.221,steel)
for z in (-.218,.218):
    bar(.783,z,.673,.017,.009,.22,bright)
bar(.783,0,.562,.017,.44,.009,bright)
finish_node('RiceServiceLeaf',(.789,0,.786))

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
for p,w,lift in [(-.074,.007,0),(-.071,.013,.001),(-.055,.014,.001),(.039,.010,0),(.056,.012,0),(.078,.017,-.004),(.102,.037,-.018),(.136,.043,-.032),(.17,.04,-.039),(.183,.025,-.037),(.189,.005,-.034)]:
    rows.append([(w*cos(tau*i/16),p,lift+.004*sin(tau*i/16)+max(0,w-.016)*.30*cos(tau*i/16)**2) for i in range(16)])
loft(rows,wood,True,True)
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
