"""Remove baked dark borders from the ears of the GoGi runner.

Usage: python refine-gogi-ear-rims.py SOURCE_A_POSE.glb GAME_RUNNER.glb OUTPUT.glb
Dependencies: NumPy, Pillow, SciPy. Mesh/rig, hair, face and clothing
are kept intact. Source XYZ restricts the edit to the outer ear skin.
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
delta=np.zeros((h,w,3),dtype=np.float32)
for side in (-1.,1.):
    # Outer helix/lobe, below the curl. The depth gate leaves the sideburn
    # and dark hair behind the helix untouched.
    ear=coverage*ramp(.069,.082,x*side)*ramp(1.489,1.504,y)*(1-ramp(1.551,1.570,y))*ramp(-.057,-.018,z)*(1-ramp(.033,.052,z))
    usable=(ear>.28)&(Y>92)&(Y<200)&(chroma>18)
    if np.count_nonzero(usable)<150:
        raise ValueError('Ear mask did not identify intact skin')
    cue=np.median(orig[usable],axis=0)
    weights=gaussian_filter(usable.astype(np.float32),4.8)
    estimate=np.stack([gaussian_filter(orig[:,:,i]*usable,4.8)/np.maximum(.002,weights) for i in range(3)],axis=-1)
    estimate[weights<.13]=cue
    target=estimate*(.84+ear[...,None]*.08)
    target_luma=target @ np.array([.2126,.7152,.0722],dtype=np.float32)
    strength=ear*ramp(18,61,target_luma-Y)*.91
    strength=gaussian_filter(strength,1.05)*(ear>.02)
    delta+=(target-orig)*strength[...,None]
    print('Touched side',side,'texels',int(np.count_nonzero(strength>.12)))
dist,near=distance_transform_edt(~coverage,return_indices=True)
pad=(~coverage)&(dist<=2)
delta[pad]=delta[near[0][pad],near[1][pad]]*.83
result=(orig+delta).round().clip(0,255).astype('uint8')
changed=int(np.any(result!=orig,axis=-1).sum())
assert 250<changed<12_000,changed
print('Ear rim texels adjusted:',changed)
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
