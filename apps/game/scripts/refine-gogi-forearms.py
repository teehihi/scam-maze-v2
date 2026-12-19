"""Refine photographed shadow contours on both arms of the supplied GoGi model.

Usage: python refine-gogi-forearms.py SOURCE_A_POSE MODEL_IN_GAME OUTPUT
Requires NumPy, Pillow, and SciPy. Source mesh is used for UV masks only.
The optimized game mesh, buffer views, weights and animation are kept intact.
"""
import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

def glb(path):
    data = Path(path).read_bytes()
    assert data[:8] == b'glTF\x02\x00\x00\x00'
    n = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20+n])
    binary = data[28+n:28+n+doc['buffers'][0]['byteLength']]
    return doc, binary

def block(doc, binary, index):
    v = doc['bufferViews'][index]
    start = v.get('byteOffset', 0)
    return binary[start:start+v['byteLength']]

ref, rb = glb(sys.argv[1])
doc, binary = glb(sys.argv[2])
prim = ref['meshes'][0]['primitives'][0]
def read(index, dtype, width):
    a = ref['accessors'][index]
    v = ref['bufferViews'][a['bufferView']]
    assert 'byteStride' not in v
    return np.frombuffer(block(ref, rb, a['bufferView']), dtype=dtype,
                         offset=a.get('byteOffset',0),
                         count=a['count']*width).reshape(-1,width)
xyz = read(prim['attributes']['POSITION'], '<f4', 3)
uv = read(prim['attributes']['TEXCOORD_0'], '<f4', 2)
idx = read(prim['indices'], '<u2', 1).reshape(-1,3)
assert len(idx) == 50000
surface = doc['images'][0]
view_id = surface['bufferView']
assert surface['name'] == 'GoGi_Albedo' and surface['mimeType'] == 'image/webp'
im = Image.open(io.BytesIO(block(doc,binary,view_id))).convert('RGB')
w,h = im.size
px = np.asarray(im).astype(np.float32)
original = px.copy()
x,y,z = xyz.T

def mask(inside):
    target = Image.new('L',im.size)
    d = ImageDraw.Draw(target)
    for tri in idx[np.count_nonzero(inside[idx],axis=1)>=2]:
        d.polygon([(float(u)*(w-1),float(v)*(h-1)) for u,v in uv[tri]],fill=255)
    return np.asarray(target)>0

coeff = np.array([.2126,.7152,.0722],dtype=np.float32)
Y = original @ coeff
for side in (-1,1):
    # Leave the strap and bare-skin seam band intact on the watch side.
    xx = x*side
    fore = mask((xx>.195+(.95-y)*.13)&(y>(.947 if side>0 else .903))&(y<1.155))
    hand = mask((xx>.241)&(y>.728)&(y<(.870 if side>0 else .902)))
    changed = 0
    for region in (fore,hand):
        rgb = original
        # Estimate local skin colour using the surrounding unshadowed part of
        # that same atlas region. Do not borrow a donor from the other arm.
        donor = region & (Y>102) & (rgb[:,:,0]-rgb[:,:,2]>17) & (rgb[:,:,0]>rgb[:,:,1]+5)
        med = np.median(rgb[donor],axis=0)
        wgt = gaussian_filter(donor.astype(np.float32),6.5)
        estimate = np.stack([gaussian_filter(rgb[:,:,c]*donor,6.5)/np.maximum(.002,wgt) for c in range(3)],axis=-1)
        estimate[wgt<.075] = med
        ref_y = estimate @ coeff
        extra = ref_y-Y
        # This removes narrow projected edges while retaining broader skin
        # gradients and any shadows rendered by the game lighting.
        shoulder = np.clip((extra-21.)/61.,0,.84)
        strength = gaussian_filter(shoulder*region,1.1)*region
        px = px*(1-strength[...,None])+estimate*strength[...,None]
        changed += np.count_nonzero(strength>.13)
    print('arm',side,'changed',changed)
    assert 0 < changed < 12000

new = io.BytesIO()
Image.fromarray(px.round().clip(0,255).astype('uint8')).save(new,format='WEBP',lossless=True,method=6)
data = new.getvalue()
out = bytearray(binary)
while len(out)%4:
    out.append(0)
view = doc['bufferViews'][view_id]
view['byteOffset'] = len(out)
view['byteLength'] = len(data)
out.extend(data)
doc['buffers'][0]['byteLength'] = len(out)
out.extend(b'\0'*((-len(out))%4))
header = json.dumps(doc,separators=(',',':')).encode()
header += b' '*((-len(header))%4)
Path(sys.argv[3]).write_bytes(struct.pack('<4sII',b'glTF',2,28+len(header)+len(out))+
    struct.pack('<I4s',len(header),b'JSON')+header+
    struct.pack('<I4s',len(out),b'BIN\0')+out)
