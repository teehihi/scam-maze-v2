"""Clean projected hand-edge ghosts on the supplied GoGi A-pose atlas.

Use the source texture and its UV charts, never an alternate person or a
generative repaint. Run with Python, NumPy, Pillow and SciPy:
  python clean-gogi-projection.py GoGi-Nam-Apose.glb GoGi-Nam-Apose-clean.glb
Mesh, UVs, watch band and central face/uniform remain unchanged.
"""
from pathlib import Path
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter

src, dst = map(Path, sys.argv[1:3])
blob = src.read_bytes()
glb_magic, version, _ = struct.unpack_from('<4sII',blob)
if glb_magic != b'glTF' or version != 2:
    raise ValueError('Expected glTF binary v2')
length=struct.unpack_from('<I',blob,12)[0]
doc=json.loads(blob[20:20+length])
bin0=28+length
binary=bytearray(blob[bin0:bin0+doc['buffers'][0]['byteLength']])
prim=doc['meshes'][0]['primitives'][0]
def array(index,fmt,width):
    accessor=doc['accessors'][index];view=doc['bufferViews'][accessor['bufferView']]
    assert 'byteStride' not in view
    off=view.get('byteOffset',0)+accessor.get('byteOffset',0)
    return np.frombuffer(binary,dtype=fmt,count=accessor['count']*width,offset=off).copy().reshape(-1,width)
xyz=array(prim['attributes']['POSITION'],'<f4',3)
uv=array(prim['attributes']['TEXCOORD_0'],'<f4',2)
tri=array(prim['indices'],'<u2',1).reshape(-1,3)
assert len(tri)==50_000
tex=doc['images'][0];bv=doc['bufferViews'][tex['bufferView']]
off=bv.get('byteOffset',0)
im=Image.open(io.BytesIO(binary[off:off+bv['byteLength']])).convert('RGB')
w,h=im.size
pixels=np.asarray(im).astype(np.float32)
x,y,z=xyz.T
ax=np.abs(x)
def uv_mask(vertices):
    out=Image.new('L',(w,h));draw=ImageDraw.Draw(out)
    for f in tri[np.count_nonzero(vertices[tri],axis=1)>=2]:
        draw.polygon([((w-1)*float(u),(h-1)*float(v)) for u,v in uv[f]],fill=255)
    return np.asarray(out)>0

luma=pixels @ np.array([.2126,.7152,.0722],dtype=np.float32)
skinish=(pixels[:,:,0]-pixels[:,:,2]>16)&(luma>88)
shadow=(luma<111)
changed=0
for sign in [-1,1]:
    # Below the end of the actual wristband; hands from this mesh only.
    # Tight bound keeps red cuffs and the watch pixels untouched.
    hand=uv_mask((x*sign>.241)&(y>.735)&(y<.913))
    usable=hand&skinish
    valid=pixels[usable]
    if len(valid)<400:
        raise RuntimeError('Unexpected hand UV coverage')
    median=np.median(valid,axis=0)
    mean=gaussian_filter(usable.astype(np.float32),4.2)
    estimate=np.stack([gaussian_filter(pixels[:,:,i]*usable,4.2)/np.maximum(.004,mean) for i in range(3)],axis=-1)
    estimate[mean<.11]=median
    ref=estimate @ np.array([.2126,.7152,.0722],dtype=np.float32)
    # Dark thin outlines copied into the skin by the source photographs
    # are not finger shadows. Blend them towards the matching local chart.
    strength=np.clip((ref-luma-20)/54,0,.93)*hand*shadow
    strength=gaussian_filter(strength,1.1)*hand
    changed+=int(np.count_nonzero(strength>.12))
    pixels=pixels*(1-strength[...,None])+estimate*strength[...,None]
assert 0<changed<20_000,changed

# Mipmapped atlas filtering must not sample opaque black between charts.
# Pad only empty texels, for four pixels, leaving every other UV unchanged.
coverage=uv_mask(np.ones(len(xyz),dtype=bool))
dist,take=distance_transform_edt(~coverage,return_indices=True)
pad=(dist<=4)&~coverage&(np.max(pixels,axis=-1)<24)
pixels[pad]=pixels[take[0][pad],take[1][pad]]
packed=io.BytesIO()
Image.fromarray(pixels.clip(0,255).astype('uint8')).save(packed,format='PNG',optimize=True)
while len(binary)%4:binary.append(0)
bv['byteOffset']=len(binary)
bv['byteLength']=len(packed.getvalue())
binary.extend(packed.getvalue())
doc['buffers'][0]['byteLength']=len(binary)
json_bytes=json.dumps(doc,separators=(',',':')).encode()
json_bytes+=b' '*((-len(json_bytes))%4)
binary.extend(b'\0'*((-len(binary))%4))
dst.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(json_bytes)+len(binary))+
                struct.pack('<I4s',len(json_bytes),b'JSON')+json_bytes+
                struct.pack('<I4s',len(binary),b'BIN\0')+binary)
print(f'Corrected narrow dark projection artifacts at {changed} pixels; padded {int(pad.sum())} empty texels.')
