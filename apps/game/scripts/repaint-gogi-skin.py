"""Replace the projected double-hand coloration with one continuous skin albedo.

Usage: python repaint-gogi-skin.py A_POSE_50K.glb RIGGED_GAME.glb OUTPUT.glb
The source gives anatomical positions at UV texels. This changes the color
texture only; all optimized geometry, skin weights and animation are retained.
"""
import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

def glb(path):
    data = Path(path).read_bytes()
    assert data[:8] == b'glTF\x02\x00\x00\x00'
    n = struct.unpack_from('<I',data,12)[0]
    doc = json.loads(data[20:20+n])
    return doc,data[28+n:28+n+doc['buffers'][0]['byteLength']]

def block(doc, binary, i):
    view = doc['bufferViews'][i]
    start = view.get('byteOffset',0)
    return binary[start:start+view['byteLength']]

def ease(a,b,x):
    t = np.clip((x-a)/(b-a),0.,1.)
    return t*t*(3-2*t)

ref, rb = glb(sys.argv[1])
doc, binary = glb(sys.argv[2])
prim = ref['meshes'][0]['primitives'][0]
def array(index,dtype,width):
    a = ref['accessors'][index]
    assert 'byteStride' not in ref['bufferViews'][a['bufferView']]
    return np.frombuffer(block(ref,rb,a['bufferView']),dtype=dtype,offset=a.get('byteOffset',0),
                         count=a['count']*width).reshape(-1,width)
xyz = array(prim['attributes']['POSITION'],'<f4',3)
uv = array(prim['attributes']['TEXCOORD_0'],'<f4',2)
tri = array(prim['indices'],'<u2',1).reshape(-1,3)
assert len(tri)==50_000
view_id = doc['images'][0]['bufferView']
assert doc['images'][0]['name']=='GoGi_Albedo'
im = Image.open(io.BytesIO(block(doc,binary,view_id))).convert('RGB')
w,h = im.size
pixels = np.asarray(im).astype(np.float32)
mask = np.zeros((h,w),dtype=np.float32)
height = np.zeros_like(mask)
cross = np.zeros_like(mask)
side = np.zeros_like(mask)
coverage = np.zeros((h,w),dtype=bool)
for face in tri:
    p = xyz[face]
    t = uv[face]*np.array([w,h])-.5
    low = np.maximum(np.floor(t.min(axis=0)).astype(int),0)
    high = np.minimum(np.ceil(t.max(axis=0)).astype(int),(w-1,h-1))
    x,y = np.meshgrid(np.arange(low[0],high[0]+1),np.arange(low[1],high[1]+1))
    uv0,uv1 = t[1]-t[0],t[2]-t[0]
    det = uv0[0]*uv1[1]-uv0[1]*uv1[0]
    if abs(det)<1e-8:
        continue
    a=((x-t[0,0])*uv1[1]-(y-t[0,1])*uv1[0])/det
    b=(uv0[0]*(y-t[0,1])-uv0[1]*(x-t[0,0]))/det
    inside=(a>=-1e-5)&(b>=-1e-5)&(a+b<=1+1e-5)
    iy,ix=y[inside],x[inside]
    if not iy.size:
        continue
    coverage[iy,ix]=True
    q=p[0]+a[inside,None]*(p[1]-p[0])+b[inside,None]*(p[2]-p[0])
    xx,yy,zz=q.T
    edge = np.interp(yy,[.72,.93,1.04,1.18,1.25],[.231,.242,.199,.171,.170])
    # Preserve the red sleeve cuff; the arm treatment tapers before the fabric.
    amount=ease(0,.014,np.abs(xx)-edge)*(1-ease(1.194,1.235,yy))*ease(.731,.753,yy)
    mask[iy,ix]=amount
    height[iy,ix]=yy
    cross[iy,ix]=zz
    side[iy,ix]=xx
# Extend texel coverage into unused UV padding, without painting any other UV chart.
dist, nearest = distance_transform_edt(~coverage,return_indices=True)
pad=(~coverage)&(dist<=3)
for raster in (mask,height,cross,side):
    raster[pad]=raster[nearest[0][pad],nearest[1][pad]]
luma=pixels @ np.array([.2126,.7152,.0722],dtype=np.float32)
neutral=(mask>.9)&(height>1.0)&(height<1.12)&(luma>110)&(luma<183)&(pixels[:,:,0]-pixels[:,:,2]>18)
base=np.median(pixels[neutral],axis=0)
print('sampled arm skin',base, 'median donor pixels',np.count_nonzero(neutral))
assert 1000 < np.count_nonzero(neutral)
# Do not preserve broad camera-baked shading: the in-game light defines the
# silhouette. Keep soft color variation, not the old contrast or finger outlines.
mottle=(np.sin(cross*233+height*149)+np.sin(cross*331-height*267))*.75
hand=ease(.91,.77,height)
skin=base + mottle[...,None]*np.array([1.,.81,.77]) + hand[...,None]*np.array([4.,-2.,-3.])
# Protect dark watch surfaces close to wrist height, but not the dark streak
# crossing onto the back of the hand. The immutable protrusion stays intact.
band=ease(.917,.932,height)*(1-ease(.968,.981,height))*(side>0)*(1-ease(76,118,luma))
# The original red sleeve fabric is not skin.
red = ease(1.39,1.57,(pixels[:,:,0]+1)/(pixels[:,:,1]+1))*ease(24,43,pixels[:,:,0]-pixels[:,:,1])*ease(1.11,1.16,height)
cuff = ease(1.145,1.184,height)*(1-ease(63,109,luma))
mask*=(1-band)*(1-red)*(1-cuff)
changed=np.clip(pixels*(1-mask[...,None])+skin*mask[...,None],0,255).round().astype('uint8')
assert np.count_nonzero(mask>.95)>10000
img=io.BytesIO()
Image.fromarray(changed).save(img,format='WEBP',lossless=True,method=5)
tex=img.getvalue()
view=doc['bufferViews'][view_id]
old_offset=view.get('byteOffset',0)
old_size=view['byteLength']
assert old_offset+old_size<=len(binary)
successors=[v for v in doc['bufferViews'] if v is not view and v['buffer']==0]+[v['extensions']['EXT_meshopt_compression'] for v in doc['bufferViews'] if 'EXT_meshopt_compression' in v.get('extensions',{}) and v['extensions']['EXT_meshopt_compression']['buffer']==0]
start=min(e.get('byteOffset',0) for e in successors)
# Move the complete packed mesh block, retaining the logical fallback layout
# and every meshopt byte. Drop the original image and any superseded tail image.
end=max(e.get('byteOffset',0)+e['byteLength'] for e in successors)
assert start>=old_offset+old_size or old_offset>=end
if old_offset==0:
    assert start>=old_size
new=bytearray(tex)
new.extend(b'\0'*((-len(new))%4))
for e in successors:
    e['byteOffset']=e.get('byteOffset',0)+len(new)-start
new.extend(binary[start:end])
view['byteOffset']=0
view['byteLength']=len(tex)
doc['buffers'][0]['byteLength']=len(new)
new.extend(b'\0'*((-len(new))%4))
j=json.dumps(doc,separators=(',',':')).encode()
j+=b' '*((-len(j))%4)
Path(sys.argv[3]).write_bytes(struct.pack('<4sII',b'glTF',2,28+len(j)+len(new))+
    struct.pack('<I4s',len(j),b'JSON')+j+
    struct.pack('<I4s',len(new),b'BIN\0')+new)
