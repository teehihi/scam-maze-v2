"""Blender 4.3: fit GoGi runner to the supplied five-view portrait sheet.

blender -b -P apps/game/scripts/fit-gogi-runner.py -- sheet.png runner-base.glb work/gogi-runner-full.glb

Keep the original sheet outside the repository. runner-base.glb is produced
by build-gogi-staff.py on the decoded Yoshida mesh and supplies topology,
skin weights, and animation compatibility, not the final face or hair.
The editable Blender scene and baked image intermediates are saved next to
the GLB. Only the optimized GLB produced by bake-gogi-staff.mjs is shipped.
"""
from pathlib import Path
import math,sys
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
src,base,dest=map(lambda p:Path(p).resolve(),sys.argv[sys.argv.index('--')+1:])
R=dest.parent
R.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(base))
bpy.context.view_layer.update()
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
body=scene.objects.get('HumanBody')
assert body and len(body.data.vertices)>8000
ref=bpy.data.images.load(str(src))
W,H=ref.size
ref_rgba=np.empty(W*H*4,'f');ref.pixels.foreach_get(ref_rgba);ref_rgba=ref_rgba.reshape(H,W,4)[::-1]
def photo(x,y):
    p=np.clip(x*H/850,0,W-1.01);q=np.clip(y*H/850,0,H-1.01)
    i=p.astype(int);j=q.astype(int);a=(p-i)[...,None];b=(q-j)[...,None]
    return (ref_rgba[j,i,:3]*(1-a)+ref_rgba[j,i+1,:3]*a)*(1-b)+(ref_rgba[j+1,i,:3]*(1-a)+ref_rgba[j+1,i+1,:3]*a)*b
def ramp(x,lo,hi):
    v=np.clip((x-lo)/(hi-lo),0,1);return v*v*(3-2*v)
# Match the printed front close-up to the orthographic model in metres.
scale=.00131
def rx(px):return -.006+(px-107)*scale
def rz(py):return 1.669-(py-638)*scale
def ox(px):return (px-300)*.0006
def oz(py):return 1.651+(300-py)*.0006
# Paintable control positions taken from the literal front and profile, not
# an assumption that the old mesh features or silhouette are already correct.
g=[
 ((234,274),(84,638)),((333,271),(130,639)),
 ((211,273),(75,637)),((258,274),(94,638)),((308,274),(121,640)),((356,268),(141,638)),
 ((236,258),(84,625)),((330,250),(130,625)),
 ((270,338),(101,664)),((289,340),(107,665)),((311,332),(113,664)),
 ((253,385),(94,686)),((287,382),(107,685)),((328,374),(124,686)),
 ((285,449),(106,716)),((235,425),(83,706)),((363,414),(130,704)),
 ((210,389),(68,687)),((384,378),(146,686)),((194,321),(55,659)),((402,313),(155,653)),
 ((173,274),(45,647)),((445,274),(164,647)),((184,325),(49,673)),((429,327),(156,675)),
 ((192,211),(62,617)),((405,201),(155,618)),((299,170),(106,605)),
 ((225,472),(72,737)),((405,478),(140,739)),((175,532),(41,768)),((437,530),(164,767)),
 ((170,174),(51,610)),((426,172),(163,609)),((300,86),(107,565)),
]
A=np.array([[ox(p[0]),oz(p[1])] for p,q in g])
B=np.array([[rx(q[0]),rz(q[1])] for p,q in g])
def kernel(a,b):
    d2=((a[:,None,:]-b[None,:,:])**2).sum(2);return np.exp(-d2/(.032**2))
coef=np.linalg.solve(kernel(A,A)+np.identity(len(A))*.002,B-A)
def deform(ps):
    pp=ps.copy()
    delta=kernel(ps[:,[0,2]],A)@coef
    fade=ramp(ps[:,2],1.469,1.553)
    front=1-ramp(ps[:,1],-.075,.075)*.60
    ear=1-ramp(abs(ps[:,0]),.058,.078)*(1-ramp(ps[:,2],1.694,1.715))
    pp[:,0]+=delta[:,0]*fade*ear
    pp[:,2]+=delta[:,1]*fade*ear
    # Soften a wide angular base jaw and reduce the old hooked profile.
    nose=np.exp(-((ps[:,0]+.006)/.029)**2-((ps[:,2]-1.638)/.039)**2)
    jaw=np.exp(-((ps[:,2]-1.576)/.032)**2)
    pp[:,1]+=fade*front*(.008*nose+.005*jaw)
    return pp
def wp(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return np.array([tuple(e.matrix_world@v.co) for v in e.data.vertices])
def put(o,pp):
    inv=o.matrix_world.inverted()
    for v,p in zip(o.data.vertices,pp):v.co=inv@Vector(p)
    o.data.update()
# Remove the moulded haircut and rigid curl loops of the rejected build.
# Brows are visible in the projected skin; old stickers cause doubled brows.
for o in list(scene.objects):
    if o.type=='MESH' and (o.name.startswith(('Asset_hair_','GoGi short curl','Asset_eyebrows_','Asset_eyelashes_'))):
        bpy.data.objects.remove(o,do_unlink=True)
    elif o.type=='MESH' and o.name.startswith(('Asset_eyes','Asset_eyelashes','HumanBody')):
        q=wp(o)
        raw=np.array([tuple(o.matrix_world@v.co) for v in o.data.vertices])
        put(o,raw+deform(q)-q)
# Bake front photography to the existing skin atlas with smooth transition to
# the side/back and neck, so none of the portrait's background becomes skin.
def skin_project(pos,norm):
    x,z=pos[...,0],pos[...,2]
    px=107+(x+.006)/scale; py=638+(1.669-z)/scale
    c=photo(px,py)
    front=ramp(-norm[...,1],.005,.52)
    xmax=np.interp(py,[602,628,653,674,686,704,716,740,760],[39,49,51,46,41,30,18,34,28])
    xmid=np.interp(py,[601,638,672,717,750],[106,107,107,106,104])
    side=(1-ramp(abs(px-xmid),xmax*.91,xmax*1.09))
    # Keep the eye opening on the 3D rig; avoid painting a second eyeball next
    # to the lip of a lid when looked at from across the room.
    er=np.minimum(((px-84)/12)**2+((py-638)/5.1)**2,((px-130)/12)**2+((py-639)/5.1)**2)
    hole=ramp(er,.53,1.22)
    fringe=ramp(py,608,620)
    width=front*side*hole*fringe*(1-ramp(py,748,766))
    # Preserve skin variation without splicing the original falloff at the face border.
    return np.clip(c*1.12+[.015,.012,.010],0,1),width
def raster_skin(obj):
    m=obj.data.materials[0]
    n=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    texNode=next(q for q in m.node_tree.nodes if q.type=='TEX_IMAGE' and q.image and q.image.colorspace_settings.name=='sRGB');old=texNode.image
    tw,th=old.size
    data=np.empty(tw*th*4,'f');old.pixels.foreach_get(data);data=data.reshape(th,tw,4)
    assert min(tw,th)>=256
    # Allocate a larger atlas so eyebrow and lip detail is not limited
    # by the small patch available in the original body UV chart.
    data=np.repeat(np.repeat(data,2,axis=0),2,axis=1)
    tw*=2;th*=2
    tex=data.copy(); mask=np.zeros((th,tw),dtype=np.uint8)
    p=wp(obj)
    mesh=obj.data
    norm=np.array([tuple(obj.matrix_world.to_3x3()@v.normal) for v in mesh.vertices])
    mesh.calc_loop_triangles()
    uv=mesh.uv_layers.active.data
    for t in mesh.loop_triangles:
        ids=list(t.vertices); P=p[ids]
        if P[:,2].max()<1.503: continue
        aa=np.array([list(uv[i].uv) for i in t.loops])*[tw,th]-.5
        xi=max(0,math.floor(aa[:,0].min()));xf=min(tw-1,math.ceil(aa[:,0].max()))
        yi=max(0,math.floor(aa[:,1].min()));yf=min(th-1,math.ceil(aa[:,1].max()))
        if xf<xi or yf<yi:continue
        xx,yy=np.meshgrid(np.arange(xi,xf+1),np.arange(yi,yf+1))
        u,v=aa[1]-aa[0],aa[2]-aa[0];det=u[0]*v[1]-u[1]*v[0]
        if abs(det)<1e-8:continue
        dx=xx-aa[0,0];dy=yy-aa[0,1]
        s=(dx*v[1]-dy*v[0])/det;t1=(u[0]*dy-u[1]*dx)/det
        k=(s>=-.002)&(t1>=-.002)&(s+t1<=1.002)
        if not np.any(k):continue
        X=xx[k];Y=yy[k]
        weights=np.stack([1-s[k]-t1[k],s[k],t1[k]],axis=1)
        changed,w=skin_project(weights@P,weights@norm[ids])
        tex[Y,X,:3]=data[Y,X,:3]*(1-w[:,None])+changed*w[:,None]
        mask[Y,X]=255
    # Pad the adjacent UV margin to prevent a line where the atlas splits.
    for _ in range(3):
        new_mask=mask.copy()
        for ax,axis in ((1,0),(-1,0),(1,1),(-1,1)):
            rr=np.roll(mask,ax,axis=axis);q=(mask==0)&(rr>0)&(new_mask==0)
            if np.any(q):tex[q]=np.roll(tex,ax,axis=axis)[q];new_mask[q]=rr[q]
        mask=new_mask
    im=bpy.data.images.new('GoGi source fitted skin',width=tw,height=th,alpha=True)
    im.pixels.foreach_set(tex.ravel()); im.filepath_raw=str(R/'GoGi-fitted-face.png'); im.file_format='PNG';im.save()
    im=bpy.data.images.load(im.filepath_raw,check_existing=False);im.pack()
    texNode.image=im
    n.inputs['Roughness'].default_value=.68
    n.inputs['Metallic'].default_value=0
bpy.context.view_layer.update()
raster_skin(body)

def material(name, roughness=.64):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes['Principled BSDF'];n.inputs['Roughness'].default_value=roughness
    n.inputs['Specular IOR Level'].default_value=.24
    return m,n
# Rebuild the hair as a dense, gently ridged scalp surface. The silhouette is
# fit to the curls in the front/profile, with actual photographic curl grain.
bodyBVH=BVHTree.FromPolygons([Vector(p) for p in wp(body)],[list(f.vertices) for f in body.data.polygons])
def scalp(t,h):
    c=math.cos(t);s=math.sin(t)
    # Most of the sides sit above the ear; only the temple tuft overlaps it.
    bottom=1.668 + .022*max(0,c) + .025*max(0,c)**7 + .016*abs(s)**3 - .016*max(0,-c)**3
    angle=h*math.pi/2
    radius=math.cos(angle)**.86
    noise=(.42*math.sin(t*17+h*21)+.32*math.sin(t*27-h*36)+.18*math.sin(t*41+h*59)+.08*math.sin(t*63-h*47))
    fuller=.008*math.sin(angle)*max(0,c)
    cap=1.792+.004*noise
    x=-.006+.082*s*radius*(1+.046*noise)
    y=-.036-(.103 if c>=0 else .092)*c*radius*(1+.035*noise)-fuller
    z=bottom+(cap-bottom)*math.sin(angle)+noise*.007*radius
    base=Vector((-.006,-.036,z)); ray=Vector((x-base.x,y-base.y,0))
    if ray.length>1e-5:
        d=ray.normalized()
        hit,_,_,dist=bodyBVH.ray_cast(base,d,.24)
        if hit is not None and dist<.12 and dist+.0045>ray.length:
            p=hit+d*(.0045+.0015*noise)
            x,y=p.x,p.y
    return x,y,z
cols,rows=144,76
points=[scalp(i/cols*math.tau,j/rows*.999) for j in range(rows+1) for i in range(cols+1)]
faces=[(j*(cols+1)+i,j*(cols+1)+i+1,(j+1)*(cols+1)+i+1,(j+1)*(cols+1)+i)
       for j in range(rows) for i in range(cols)]
data=bpy.data.meshes.new('Reference-fit curl volume');data.from_pydata(points,[],faces);data.update()
o=bpy.data.objects.new('GoGi reference-fit curl volume',data);scene.collection.objects.link(o)
hm,hn=material('GoGi photographed curl grain',.74); data.materials.append(hm)
uv=data.uv_layers.new()
for face in data.polygons:
    face.use_smooth=True
    for j in face.loop_indices:
        i=data.loops[j].vertex_index;uv.data[j].uv=((i%(cols+1))/cols,(i//(cols+1))/rows)
# Texture for the scaffold is projected from three angles into a seamless
# atlas. Blend the two real sides with the front crop without a texture seam.
N=512; atlas=np.zeros((N,N,4),'f');atlas[:,:,3]=1
for j in range(N):
    t=np.linspace(0,math.tau,N);c=np.cos(t);s=np.sin(t)
    v=np.array([scalp(float(x),j/(N-1)*.999) for x in t])
    x,y,z=v.T
    pX=107+(x+.006)/scale; pY=638+(1.669-z)/scale
    # At the photos' hairline keep safely inside hair rather than projecting skin.
    pY=np.minimum(pY,611-.005*(pX-105)**2)
    front=photo(np.clip(pX,50,164),np.clip(pY,555,613))
    side=photo(np.clip(435+(-y-.0277)*268,410,454),np.clip(58+(1.669-z)*268,29,72))
    rear=photo(np.clip(688+x*261,666,710),np.clip(63+(1.669-z)*263,26,80))
    front_mix=ramp(c,-.02,.70);back_mix=ramp(-c,.16,.75)
    rgb=side*(1-front_mix[:,None])+front*front_mix[:,None]
    rgb=rgb*(1-back_mix[:,None])+rear*back_mix[:,None]
    rgb=np.clip(rgb*[.69,.66,.63],.023,.134)
    # Fine strand groups native to the UV, no glossy solid-black highlight.
    grain=.011*np.sin(t*193+np.sin(t*28+j*.026)*2.8+j*.14)
    atlas[j,:,:3]=np.clip(rgb+grain[:,None],.018,.18)
im=bpy.data.images.new('GoGi photographed curls',width=N,height=N,alpha=True)
im.pixels.foreach_set(atlas.ravel());im.filepath_raw=str(R/'GoGi-fitted-curls.png');im.file_format='PNG';im.save()
im=bpy.data.images.load(im.filepath_raw,check_existing=False);im.pack()
tex=hm.node_tree.nodes.new('ShaderNodeTexImage');tex.image=im;hm.node_tree.links.new(tex.outputs['Color'],hn.inputs['Base Color'])
bpy.context.view_layer.update()
orig=o.matrix_world.copy();o.parent=rig;o.parent_type='BONE';o.parent_bone='head';bpy.context.view_layer.update();o.matrix_world=orig
# Thin tapered curls around the true contour break the shell silhouette.
import random
rng=random.Random(5002)
strands=[]; strand_faces=[]
for i in range(375):
    t=rng.random()*math.tau
    h=.045+.81*rng.random()
    X=Vector(scalp(t,h))
    U=Vector(scalp(t+.003,h))-X;V=Vector(scalp(t,h+.003))-X
    U.normalize();V.normalize();D=U.cross(V).normalized()
    if D.dot(Vector((X.x+.006,X.y+.036,max(0,X.z-1.736))))<0:D.negate()
    phi=rng.random()*math.tau;A=math.cos(phi)*U+math.sin(phi)*V;B=D.cross(A).normalized()
    r=rng.uniform(.0028,.006); length=rng.uniform(3.6,6.1); lift=rng.uniform(.004,.012)
    for j in range(9):
        f=j/8; phase=f*length
        center=X+(math.sin(phase)*A+(1-math.cos(phase))*B)*r + (lift*math.sin(math.pi*f)-.001)*D
        angleV=math.cos(phase)*B-math.sin(phase)*A
        w=(1-f*.82)*rng.uniform(.00022,.00061)
        J=len(strands)
        for k in range(3):
            angle=k*math.tau/3;strands.append(tuple(center+w*(math.cos(angle)*D+math.sin(angle)*angleV)))
        if j:
            for k in range(3):
                nxt=(k+1)%3;strand_faces.append((J-3+k,J-3+nxt,J+nxt,J+k))
groomMesh=bpy.data.meshes.new('Individually tapered loose curls');groomMesh.from_pydata(strands,[],strand_faces);groomMesh.update()
groom=bpy.data.objects.new('GoGi loose silhouette curls',groomMesh);scene.collection.objects.link(groom)
gm,gn=material('GoGi dark tapered strands',.68);gn.inputs['Base Color'].default_value=(.007,.006,.005,1)
groomMesh.materials.append(gm)
for p in groomMesh.polygons:p.use_smooth=True
bpy.context.view_layer.update()
orig=groom.matrix_world.copy();groom.parent=rig;groom.parent_type='BONE';groom.parent_bone='head'
bpy.context.view_layer.update();groom.matrix_world=orig

# Fit the actual branding details in Ngân's sheet to garment surfaces.
# Raycasts wrap the printed patches to the fabric rather than floating text.
for o in list(scene.objects):
    if o.type=='MESH' and o.name.startswith(('GoGi chest embroidery','GoGi chest subtitle',
        'GoGi badge lettering','GoGi nametag','GoGi apron embroidery','GoGi red polo collar')):
        bpy.data.objects.remove(o,do_unlink=True)
bpy.context.view_layer.update()
shirt=next(o for o in scene.objects if o.name.startswith('Asset_top'))
apron=scene.objects['GoGi half apron']
pocket=scene.objects['GoGi apron pocket']
def bvh(objects):
    pts=[];fs=[]
    for obj in objects:
        offset=len(pts)
        pts.extend([Vector(v) for v in wp(obj)])
        fs.extend([[offset+i for i in f.vertices] for f in obj.data.polygons])
    return BVHTree.FromPolygons(pts,fs)
def joint_attachment(obj,bone):
    bpy.context.view_layer.update();world=obj.matrix_world.copy()
    obj.parent=rig;obj.parent_type='BONE';obj.parent_bone=bone
    bpy.context.view_layer.update();obj.matrix_world=world
def photo_patch(name,clip,rect,targets,front,bone,cut=True):
    x0,y0,x1,y1=clip
    xb,zb,ww,hh=rect
    # Photo crop contains both dark stitching and thread; discard cloth outside
    # the print. Preserve the contrasting facial details inside the mascot.
    n=144
    X,Y=np.meshgrid(np.linspace(x0,x1,n),np.linspace(y1,y0,n))
    c=photo(X,Y);l=c.mean(axis=2)
    tex=np.zeros((n,n,4),'f')
    tex[:,:,:3]=np.clip(c*1.13+.019,0,1)
    if cut:
        # Preserve small dark channels with a close neighborhood mask.
        a=ramp(l,.19,.46); support=a.copy()
        for _ in range(3):support=np.maximum.reduce([support,np.roll(support,1,0),np.roll(support,-1,0),np.roll(support,1,1),np.roll(support,-1,1)])
        tex[:,:,3]=np.maximum(a,support*.70)
    else:
        ls=np.minimum(np.minimum(X-x0,x1-X)/1.4,np.minimum(Y-y0,y1-Y)/1.4)
        tex[:,:,3]=ramp(ls,0,1)
    im=bpy.data.images.new(name,width=n,height=n,alpha=True)
    im.pixels.foreach_set(tex.ravel());im.filepath_raw=str(R/(name.lower().replace(' ','-')+'.png'));im.file_format='PNG';im.save()
    im=bpy.data.images.load(im.filepath_raw,check_existing=False);im.pack()
    mat,bs=material(name,.82);mat.surface_render_method='DITHERED'
    node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=im
    mat.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
    mat.node_tree.links.new(node.outputs['Alpha'],bs.inputs['Alpha'])
    tree=bvh(targets);cols=14;verts=[];polys=[];okay=[]
    for j in range(cols+1):
        for i in range(cols+1):
            x=xb+ww*(i/cols-.5)*(1 if front else -1)
            z=zb+hh*(j/cols-.5)
            hit,normal,_,d=tree.ray_cast(Vector((x,-.5 if front else .5,z)),Vector((0,1 if front else -1,0)),.76)
            okay.append(hit is not None)
            verts.append((x,(-.112 if front else .070) if hit is None else hit.y+(-.0013 if front else .0013),z))
    for j in range(cols):
        for i in range(cols):
            k=j*(cols+1)+i
            f=(k,k+1,k+cols+2,k+cols+1)
            if all(okay[a] for a in f):polys.append(f)
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],polys);me.update()
    assert len(polys)>90,name
    o=bpy.data.objects.new(name,me);scene.collection.objects.link(o);me.materials.append(mat)
    uv=me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth=True
        for j in p.loop_indices:
            ix=me.loops[j].vertex_index;uv.data[j].uv=(ix%(cols+1)/cols,ix//(cols+1)/cols)
    joint_attachment(o,bone)
photo_patch('GoGi chest mascot from reference',(321,661,376,731),(.072,1.349,.062,.078),[shirt],True,'spine_03')
photo_patch('GoGi name tag from reference',(209,690,253,715),(-.070,1.366,.065,.027),[shirt],True,'spine_03',False)
photo_patch('GoGi apron mascot from reference',(442,665,486,704),(-.058,.899,.065,.057),[apron,pocket],True,'pelvis')
photo_patch('GoGi back mascot from reference',(565,628,628,703),(0,1.396,.106,.125),[shirt],False,'spine_03')
# Set the cloth's response separately from the skin and footwear; mylar shine
# is particularly conspicuous on the front of a black cotton polo.
for o in [shirt,apron,pocket]:
    for m in o.data.materials:
        bs=m.node_tree.nodes.get('Principled BSDF')
        if not bs:continue
        bs.inputs['Roughness'].default_value=.81
        bs.inputs['Metallic'].default_value=0
        bs.inputs['Specular IOR Level'].default_value=.22
# Use the actual connected tailoring pieces, not approximate polygon cuts
# across the chest. The connected collar is its own sewn mesh island.
verm,bs=material('GoGi oxblood woven collar and cuffs',.79)
bs.inputs['Base Color'].default_value=(.175,.016,.019,1)
bpy.context.view_layer.update()
Q=wp(shirt); si=len(shirt.data.materials);shirt.data.materials.append(verm)
parents=list(range(len(Q)))
def find_root(i):
    while parents[i]!=i:
        parents[i]=parents[parents[i]];i=parents[i]
    return i
for poly in shirt.data.polygons:
    for n in poly.vertices[1:]:parents[find_root(n)]=find_root(poly.vertices[0])
pieces={}
for i in range(len(Q)):pieces.setdefault(find_root(i),[]).append(i)
collar=next(k for k,v in pieces.items() if len(v)>80 and Q[v,2].min()>1.425 and Q[v,2].max()>1.535 and abs(Q[v,0]).max()<.12)
sleeves={k for k,v in pieces.items() if len(v)>180 and abs(Q[v,0]).min()>.145}
for f in shirt.data.polygons:
    k=find_root(f.vertices[0])
    if k==collar:f.material_index=si
    # A modest contrast at the finished turnback, leaving the upper sleeve black.
    elif k in sleeves:
        ps=Q[pieces[k]]
        coords=ps[:,2]-.68*abs(ps[:,0])
        edge=np.quantile(coords,.13)
        q=Q[list(f.vertices)]
        if (q[:,2]-.68*abs(q[:,0])).mean()<edge:f.material_index=si
# Pull the draped apron around the stitched waist and away from underlying
# clothing, including the curved side and the image-projected pocket emblem.
for o in list(scene.objects):
    if o.type!='MESH' or not o.name.startswith(('GoGi half apron','GoGi apron waist','GoGi apron pocket',
       'GoGi red piped pocket','GoGi apron mascot')):continue
    inv=o.matrix_world.inverted()
    for v in o.data.vertices:
        p=o.matrix_world@v.co
        e=min(1.,abs(p.x)/.19)
        p.y-=.008+.043*e*e+.012*math.exp(-((p.z-.98)/.10)**2)
        p.z-=.034*max(0,min(1,(1.12-p.z)/.43))
        v.co=inv@p
    o.data.update()
# Side and rear ties taper in thickness and follow the belt line.
waist=bpy.data.materials.get('GoGi cotton twill')
verts=[];faces=[]
for i in range(81):
    t=math.pi*(.15+1.70*i/80)
    for j in range(5):
        z=1.098+.023*j/4+.004*math.sin(t*3)
        verts.append((.171*math.cos(t),.135*math.sin(t)-.013,z))
        if i and j:
            a=i*5+j;faces.append((a-6,a-1,a,a-5))
mesh=bpy.data.meshes.new('GoGi waist tie cloth');mesh.from_pydata(verts,[],faces);mesh.update()
ties=bpy.data.objects.new('GoGi waist tie cloth',mesh);scene.collection.objects.link(ties);mesh.materials.append(waist)
for f in mesh.polygons:f.use_smooth=True
joint_attachment(ties,'pelvis')
# Reference outsole is a narrow muted rubber border, not a polished boot.
shoe=next(o for o in scene.objects if o.name.startswith('Asset_shoes'))
sole,bs=material('GoGi matte grey work shoe sole',.84)
bs.inputs['Base Color'].default_value=(.098,.092,.083,1)
P=wp(shoe); idx=len(shoe.data.materials);shoe.data.materials.append(sole)
for f in shoe.data.polygons:
    V=P[list(f.vertices)];position=V.mean(axis=0)
    side=(P[:,0]>=0)==(position[0]>=0);heel=P[side,2].min()
    if position[2]<heel+.025+.014*max(0,position[1]+.15):f.material_index=idx
# Reference sheet is not embedded in the runtime GLB; only baked artwork.
for o in scene.objects:o.select_set(o.type in {'MESH','ARMATURE'})
bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(R/'GoGi-runner-photo-fit.blend'))
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,
 export_animations=False,export_yup=True,export_rest_position_armature=False)
