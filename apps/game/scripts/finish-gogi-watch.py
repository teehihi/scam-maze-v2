"""Paint the watch housing and strap without modifying the skin or rig.

Usage: python finish-gogi-watch.py INPUT.glb WATCH_MASK.json OUTPUT.glb
The mask traces the watch from three matched closeups of the 50k GoGi NPC.
"""
import io
import json
import struct
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter

blob=Path(sys.argv[1]).read_bytes()
assert blob[:8]==b'glTF\x02\x00\x00\x00'
n=struct.unpack_from('<I',blob,12)[0]
d=json.loads(blob[20:20+n])
binary=blob[28+n:28+n+d['buffers'][0]['byteLength']]
img=d['images'][0]
assert img['name']=='GoGi_Albedo' and img['mimeType']=='image/webp'
view=d['bufferViews'][img['bufferView']]
assert view.get('byteOffset',0)==0
old=view['byteLength']
px=np.array(Image.open(io.BytesIO(binary[:old])).convert('RGB'),dtype=np.float32)
assert px.shape==(2048,2048,3)
masks=json.loads(Path(sys.argv[2]).read_text())
def mask(key):
    m=np.zeros((2048,2048),dtype=bool)
    for y,start,end in masks[key]:
        m[y,start:end]=True
    return m
strap=mask('watch')
dial=mask('dial')&strap
depth=distance_transform_edt(strap)
strength=np.clip(gaussian_filter(strap.astype('float32'),.66),0,1)
strength[~strap]=0
luma=px @ np.array([.2126,.7152,.0722],dtype=np.float32)
fine=np.clip(luma-gaussian_filter(luma,2.2),-12,12)*.15
edge=np.exp(-((depth-1.7)/1.15)**2)*5.
tone=(edge+fine)[...,None]
# Graphite rubber/metal and a slightly cooler inset; no baked duplicate
# hands, text, logo or fake bright highlight on the housing.
base=np.broadcast_to(np.array([45,43,41]),px.shape).copy().astype('float32')
base[dial]=[34,40,43]
color=np.clip(px*(1-strength[...,None])+(base+tone)*strength[...,None],0,255).round().astype('uint8')
assert np.array_equal(color[~strap],px[~strap])
encoded=io.BytesIO()
Image.fromarray(color).save(encoded,format='WEBP',lossless=True,method=5)
tex=encoded.getvalue()
views=d['bufferViews']
successors=[v for v in views if v is not view and v['buffer']==0]+[v['extensions']['EXT_meshopt_compression'] for v in views if 'EXT_meshopt_compression' in v.get('extensions',{}) and v['extensions']['EXT_meshopt_compression']['buffer']==0]
start=min(v.get('byteOffset',0) for v in successors)
end=max(v.get('byteOffset',0)+v['byteLength'] for v in successors)
assert start>=old
out=bytearray(tex)
out.extend(b'\0'*((-len(out))%4))
for v in successors:
    v['byteOffset']=v.get('byteOffset',0)+len(out)-start
out.extend(binary[start:end])
view['byteLength']=len(tex)
d['buffers'][0]['byteLength']=len(out)
out.extend(b'\0'*((-len(out))%4))
header=json.dumps(d,separators=(',',':')).encode()
header+=b' '*((-len(header))%4)
Path(sys.argv[3]).write_bytes(struct.pack('<4sII',b'glTF',2,28+len(header)+len(out))+
    struct.pack('<I4s',len(header),b'JSON')+header+
    struct.pack('<I4s',len(out),b'BIN\0')+out)
print('Recolored watch atlas mask:', int(strap.sum()), 'texels')
