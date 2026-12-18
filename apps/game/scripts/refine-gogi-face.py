"""Polish the 50k GoGi NPC face/hair atlas without replacing its likeness.

Usage: python refine-gogi-face.py SOURCE_A_POSE.glb GAME_RUNNER.glb OUTPUT.glb
Dependencies: NumPy, Pillow, SciPy. Face geometry, UVs, skinning, watch,
uniform, and animation are never written. The source is used as a head mask.
"""
import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

def read(path):
    data = Path(path).read_bytes()
    assert data[:8] == b'glTF\x02\x00\x00\x00'
    n = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20+n])
    return doc, data[28+n:28+n+doc['buffers'][0]['byteLength']]

def block(doc, data, index):
    view = doc['bufferViews'][index]
    o = view.get('byteOffset', 0)
    return data[o:o+view['byteLength']]

def ramp(a, b, x):
    t = np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)

ref, rb = read(sys.argv[1])
doc, binary = read(sys.argv[2])
p = ref['meshes'][0]['primitives'][0]
def array(index,dtype,width):
    a = ref['accessors'][index]
    assert 'byteStride' not in ref['bufferViews'][a['bufferView']]
    return np.frombuffer(block(ref,rb,a['bufferView']),dtype=dtype,
                         offset=a.get('byteOffset',0),count=a['count']*width).reshape(-1,width)
xyz = array(p['attributes']['POSITION'],'<f4',3)
uv = array(p['attributes']['TEXCOORD_0'],'<f4',2)
tris = array(p['indices'],'<u2',1).reshape(-1,3)
assert len(tris)==50_000
img=doc['images'][0]
assert img['name']=='GoGi_Albedo' and img['mimeType']=='image/webp'
view=doc['bufferViews'][img['bufferView']]
orig=np.array(Image.open(io.BytesIO(block(doc,binary,img['bufferView']))).convert('RGB'),dtype=np.float32)
h,w,_=orig.shape
assert (w,h)==(2048,2048)
coverage=np.zeros((h,w),dtype=bool)
coordinates=np.zeros((h,w,3),dtype=np.float32)
for face in tris:
    p = xyz[face]
    t = uv[face]*np.array([w,h])-.5
    low = np.maximum(np.floor(t.min(axis=0)).astype(int),0)
    high = np.minimum(np.ceil(t.max(axis=0)).astype(int),(w-1,h-1))
    xx,yy=np.meshgrid(np.arange(low[0],high[0]+1),np.arange(low[1],high[1]+1))
    u,v=t[1]-t[0],t[2]-t[0]
    d=u[0]*v[1]-u[1]*v[0]
    if abs(d)<1e-8:
        continue
    a=((xx-t[0,0])*v[1]-(yy-t[0,1])*v[0])/d
    b=(u[0]*(yy-t[0,1])-u[1]*(xx-t[0,0]))/d
    inside=(a>=-1e-5)&(b>=-1e-5)&(a+b<=1+1e-5)
    iy,ix=yy[inside],xx[inside]
    if iy.size:
        coverage[iy,ix]=True
        coordinates[iy,ix]=p[0]+a[inside,None]*(p[1]-p[0])+b[inside,None]*(p[2]-p[0])
x,y,z=coordinates.transpose(2,0,1)
Y=orig @ np.array([.2126,.7152,.0722],dtype=np.float32)
chroma=orig[:,:,0]-orig[:,:,2]
head=coverage&(y>1.453)
# Skin is chosen only within the anatomical head and with source skin tint.
# It excludes the iris, eyeliner, darkest parts of brows, lips and nostrils.
face=head*ramp(1.452,1.485,y)*ramp(44,95,Y)*ramp(12,34,chroma)
# Pick hair above the temple or behind the ears, not the eyebrows or eyes.
hair_top=ramp(1.570,1.606,y)
hair_back=(1-ramp(-.037,.004,z))*ramp(1.524,1.570,y)
hair=head*np.maximum(hair_top,hair_back)*(1-ramp(61,106,Y))*(1-ramp(17,44,chroma))
face*=1-hair
assert np.count_nonzero(face>.15)>2500 and np.count_nonzero(hair>.15)>1500

def local(t, radius):
    den=gaussian_filter(t.astype(np.float32),radius)
    blurred=gaussian_filter(Y*t,radius)/np.maximum(den,.001)
    return np.where(den>.1,blurred,Y)

# Reclaim small details from the original instead of generating a new face.
# World-space grain stays aligned across atlas seams, and does not add fake
# facial features or change the base palette.
real_detail=np.clip(Y-local(face,1.24),-12,12)*.56
def object_noise(points, density, seed):
    offset=points*density
    corner=np.floor(offset).astype(np.int64)
    f=offset-corner
    f=f*f*(3-2*f)
    out=np.zeros(len(points),dtype=np.float32)
    for i in range(2):
        for j in range(2):
            for k in range(2):
                ix,iy,iz=(corner+[i,j,k]).T
                value=(ix*73856093)^(iy*19349663)^(iz*83492791)^seed
                value=(value^(value>>13))*1274126177
                noise=((value^(value>>16)) & 65535)/32767.5-1
                out+=noise*(f[:,0] if i else 1-f[:,0])*(f[:,1] if j else 1-f[:,1])*(f[:,2] if k else 1-f[:,2])
    return out

valid=face>.03
grain=np.zeros_like(face)
q=coordinates[valid]
grain[valid]=object_noise(q,535,71531)*1.2+object_noise(q,1490,35717)*2.0
skin_delta=(real_detail+grain)*face
features=head*ramp(1.475,1.5,y)*(1-ramp(1.567,1.598,y))*ramp(.015,.075,z)
feature_delta=np.clip(Y-local(features,1.45),-7,7)*features*.28
# Moderate two-scale local contrast brings out existing curls. Keep the
# darkest roots anchored and avoid painting additional strands over the face.
strand=np.clip(Y-local(hair,1.16),-15,17)*.88
curl=np.clip(Y-local(hair,3.4),-20,21)*.32
hair_delta=(strand+curl)*hair*ramp(9,24,Y)
delta=skin_delta+hair_delta+feature_delta
dist,near=distance_transform_edt(~coverage,return_indices=True)
pad=(~coverage)&(dist<=2)
delta[pad]=delta[near[0][pad],near[1][pad]]*.8
result=(orig+delta[...,None]).round().clip(0,255).astype('uint8')
changed=int(np.any(result!=orig,axis=-1).sum())
assert 1000<changed<100_000,changed
print('Face/skin/hair atlas texels adjusted:',changed)
img_data=io.BytesIO()
Image.fromarray(result).save(img_data,format='WEBP',lossless=True,method=5)
encoded=img_data.getvalue()
previous=view['byteLength']
successors=[v for v in doc['bufferViews'] if v is not view and v['buffer']==0]+[v['extensions']['EXT_meshopt_compression'] for v in doc['bufferViews'] if 'EXT_meshopt_compression' in v.get('extensions',{}) and v['extensions']['EXT_meshopt_compression']['buffer']==0]
start=min(v.get('byteOffset',0) for v in successors)
end=max(v.get('byteOffset',0)+v['byteLength'] for v in successors)
assert view.get('byteOffset',0)==0 and start>=previous
out=bytearray(encoded)
out.extend(b'\0'*((-len(out))%4))
for v in successors:
    v['byteOffset']=v.get('byteOffset',0)+len(out)-start
out.extend(binary[start:end])
view['byteLength']=len(encoded)
doc['buffers'][0]['byteLength']=len(out)
out.extend(b'\0'*((-len(out))%4))
j=json.dumps(doc,separators=(',',':')).encode()
j+=b' '*((-len(j))%4)
Path(sys.argv[3]).write_bytes(struct.pack('<4sII',b'glTF',2,28+len(j)+len(out))+
    struct.pack('<I4s',len(j),b'JSON')+j+
    struct.pack('<I4s',len(out),b'BIN\0')+out)
