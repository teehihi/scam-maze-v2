// npm deps are resolved from apps/game. Use a separate output file.
// node scripts/asset-build/tuan-forearm-sculpt.mjs approved-tuan.glb updated-tuan.glb
import { createRequire } from 'node:module';
const req=createRequire(new URL('../../apps/game/package.json',import.meta.url));
const T=req('three');
const {NodeIO}=req('@gltf-transform/core');
const {ALL_EXTENSIONS,EXTMeshoptCompression}=req('@gltf-transform/extensions');
const {dequantize}=req('@gltf-transform/functions');
const {MeshoptDecoder,MeshoptEncoder}=req('meshoptimizer');
const sharp=req('sharp');
const [input,output]=process.argv.slice(2);
if(!input||!output||input===output) throw Error('Specify separate input and output GLBs.');
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const rawDoc=await io.read(input);
const doc=await io.read(input);
await doc.transform(dequantize());
// Work in decoded coordinates. Write only changed values into the original
// quantized accessors; do not requantize the unmodified model.
const node=doc.getRoot().listNodes().find(n=>n.getMesh()&&n.getSkin());
if(!node)throw Error('Expected Tuấn’s skinned model.');
const parts=node.getMesh().listPrimitives(), skin=node.getSkin();
if(parts.filter(p=>p.getMaterial()?.getName()==='Tuan skin at hands').length!==2)throw Error('Use articulated Tuấn baseline.');
const bind=new T.Matrix4().fromArray(skin.listJoints()[0].getWorldMatrix()).multiply(new T.Matrix4().fromArray(skin.getInverseBindMatrices().getArray()));
const inv=bind.clone().invert();
const raw=rawDoc.getRoot().listNodes().find(n=>n.getMesh()&&n.getSkin()).getMesh().listPrimitives();
const data=parts.map((p,pi)=>{
 const pos=p.getAttribute('POSITION'), points=pos.getArray(), n=p.getAttribute('NORMAL')?.getArray();
 return {primitive:p,raw:raw[pi],pos,n,tri:p.getIndices().getArray(),v:Array.from({length:points.length/3},(_,i)=>new T.Vector3().fromArray(points,i*3).applyMatrix4(bind))};
});
// The source geometry has its widest point midway down the arm. Build a
// soft, proximal muscle envelope, a flatter distal cross-section and tiny
// asymmetric surface landmarks. Blend within the bare arm only, with C1
// falloff at the sleeve/upper arm and at the existing welded hand seam.
const profile=[
 [.326,.114,.105],[.354,.111,.097],[.377,.110,.095],[.397,.102,.092],
 [.418,.092,.086],[.44,.080,.078],[.462,.071,.070],
 [.484,.064,.063],[.504,.059,.061],[.525,.052,.062],[.542,.054,.068],
 [.551,.053,.074]
];
function dims(x){
 let j=profile.findIndex(p=>p[0]>=x);j=Math.min(profile.length-1,Math.max(1,j));
 const [a,y,z]=profile[j-1],[b,Y,Z]=profile[j];
 const f=T.MathUtils.clamp((x-a)/(b-a),0,1);
 return [T.MathUtils.lerp(y,Y,f),T.MathUtils.lerp(z,Z,f)];
}
const smooth=T.MathUtils.smoothstep;
const before=new Map(), after=new Map(), strength=new Map();
const key=v=>v.toArray().map(n=>Math.round(n*100000)).join(',');
for(const s of [-1,1]){
 // Cross sections of the actual triangle surface, not estimated from the rig axes.
 const sections=[];
 for(let j=0;j<=116;j++){
  const x=.322+j*.002, slice=[];
  for(const {tri,v} of data)for(let i=0;i<tri.length;i+=3)for(let edge=0;edge<3;edge++){
   const a=v[tri[i+edge]], b=v[tri[i+(edge+1)%3]];
   const u=s*a.x-x,w=s*b.x-x;
   if((u>0)===(w>0))continue;
   const q=a.clone().lerp(b,u/(u-w));
   if(q.y>1.22&&q.y<1.49) slice.push(q);
  }
  const box=new T.Box3().setFromPoints(slice);
  if(box.isEmpty())throw Error('Missing arm section');
  sections.push({center:box.getCenter(new T.Vector3()),width:box.getSize(new T.Vector3())});
 }
 for(const {v} of data)for(const p of v){
  const x=p.x*s;
  if(x<=.326||x>=.5495||p.y<1.22||p.y>1.49)continue;
  const k=key(p);
  if(after.has(k))continue;
  const r=(x-.322)/.002,i=Math.floor(r),f=r-i;
  const c=sections[i].center.clone().lerp(sections[i+1].center,f);
  const sz=sections[i].width.clone().lerp(sections[i+1].width,f);
  const a=(p.y-c.y)/(sz.y*.5),b=(p.z-c.z)/(sz.z*.5),theta=Math.atan2(b,a);
  const [dy,dz]=dims(x);
  const prox=Math.exp(-(((x-.382)/.040)**2));
  const distal=Math.exp(-(((x-.519)/.019)**2));
  // A shallow proximal ridge on the radial side and a modest distal ulnar
  // landmark; avoid the sharp ridges of a contracted/muscular character.
  const lobe=1+prox*(.033*Math.cos(2*(theta-.49))+.022*Math.cos(3*(theta+.16)))+distal*.029*Math.cos(2*(theta+.36));
  const blend=smooth(x,.326,.365)*(1-smooth(x,.529,.5495));
  const newY=c.y+.5*dy*Math.cos(theta)*lobe;
  const newZ=c.z+.5*dz*Math.sin(theta)*lobe;
  before.set(k,p.clone()); after.set(k,new T.Vector3(p.x,T.MathUtils.lerp(p.y,newY,blend*.86),T.MathUtils.lerp(p.z,newZ,blend*.86)));
  strength.set(k,blend);
 }
}
// Area-weighted smooth normals on the changed band only, shared across
// UV/material seams. Never touch approved palms, fingers, or baked colour.
const normals=new Map();
for(const {v,tri} of data){
 const keys=v.map(key);
 for(let j=0;j<tri.length;j+=3){
  const ids=[tri[j],tri[j+1],tri[j+2]], ks=ids.map(i=>keys[i]);
  if(!ks.some(k=>after.has(k)))continue;
  const [a,b,c]=ids.map((i,j)=>after.get(ks[j])??v[i]);
  const n=b.clone().sub(a).cross(c.clone().sub(a));
  for(const k of ks) if(after.has(k)) {
   if(!normals.has(k)) normals.set(k,new T.Vector3());
   normals.get(k).add(n);
  }
 }
}
const max=[0,0];let count=0,reweighted=0;
const joints=skin.listJoints().map(j=>j.getName());
const body=parts[0], tex=body.getMaterial().getBaseColorTexture();
const {data:colors,info}=await sharp(tex.getImage()).removeAlpha().raw().toBuffer({resolveWithObject:true});
const uv=body.getAttribute('TEXCOORD_0').getArray();
function bareSkin(i){
 const u=Math.round(T.MathUtils.clamp(uv[i*2],0,1)*(info.width-1));
 const v=Math.round(T.MathUtils.clamp(uv[i*2+1],0,1)*(info.height-1));
 const t=(v*info.width+u)*info.channels;
 return colors[t]-colors[t+2]>24 && colors[t]-colors[t+1]>10;
}
function polishElbow(primitive,i,p){
 if(primitive!==body || !bareSkin(i))return;
 const x=Math.abs(p.x), side=p.x>0?'l':'r';
 const mask=smooth(x,.335,.359)*(1-smooth(x,.409,.428))*(side==='r'?.70:.49);
 if(mask<=0)return;
 const j=primitive.getAttribute('JOINTS_0').getArray(),w=primitive.getAttribute('WEIGHTS_0').getArray(), base=i*4;
 const upper=joints.indexOf('upperarm_'+side),lower=joints.indexOf('lowerarm_'+side),twist=joints.indexOf('tuan_fore_twist_1_'+side);
 // Keep torso weights out of the flexing skin. Delay roll at the bony elbow
 // and transition into the existing twist zones before the distal forearm.
 const upperWeight=.83*(1-smooth(x,.345,.416));
 const twistWeight=smooth(x,.368,.426)*(1-upperWeight)*.91;
 const weights=new Map([[upper,upperWeight*mask],[lower,(1-upperWeight-twistWeight)*mask],[twist,twistWeight*mask]]);
 for(let a=0;a<4;a++)weights.set(j[base+a],(weights.get(j[base+a])??0)+w[base+a]*(1-mask));
 const top=[...weights.entries()].filter(([,q])=>q>1e-6).sort((a,b)=>b[1]-a[1]).slice(0,4);
 const total=top.reduce((a,[,q])=>a+q,0);
 while(top.length<4)top.push([0,0]);
 for(let a=0;a<4;a++){j[base+a]=top[a][0];w[base+a]=top[a][1]/total;}
 reweighted++;
}
for(const {v,n,primitive,raw} of data)for(const [i,p] of v.entries()){
 const k=key(p), q=after.get(k);
 if(!q || (primitive===body && Math.abs(p.x)<.363 && !bareSkin(i)))continue;
 const oldWeights=reweighted;
 polishElbow(primitive,i,p);
 if(reweighted!==oldWeights){
  const j=primitive.getAttribute('JOINTS_0').getArray(),w=primitive.getAttribute('WEIGHTS_0').getArray(), base=i*4;
  const weights=[...w.slice(base,base+4)].map(q=>q*255);
  const ints=weights.map(Math.floor), order=[0,1,2,3].sort((a,b)=>(weights[b]-ints[b])-(weights[a]-ints[a]));
  const remaining=255-ints.reduce((a,b)=>a+b,0);
  for(let k=0;k<remaining;k++)ints[order[k]]++;
  raw.getAttribute('JOINTS_0').getArray().set(j.slice(base,base+4),base);
  raw.getAttribute('WEIGHTS_0').getArray().set(ints,base);
 }
 max[p.x>0?0:1]=Math.max(max[p.x>0?0:1],p.distanceTo(q));
 const xyz=q.clone().applyMatrix4(inv).toArray();
 const encoded=raw.getAttribute('POSITION').getArray();
 if(!(encoded instanceof Int16Array)||!raw.getAttribute('POSITION').getNormalized())throw Error('Baseline quantization changed.');
 // Axial position is intentionally invariant. Coordinate flattening
 // in the original material seam is preserved with the same quantizer.
 for(const axis of [1,2])encoded[i*3+axis]=Math.round(xyz[axis]*32767);
 count++;
 if(!n||!normals.get(k)?.lengthSq())continue;
 const orig=new T.Vector3().fromArray(n,i*3);
 const smoothNormal=normals.get(k).clone().normalize().transformDirection(inv);
 if(orig.dot(smoothNormal)>0){
  const encoded=raw.getAttribute('NORMAL').getArray();
  if(!(encoded instanceof Int16Array)||!raw.getAttribute('NORMAL').getNormalized())throw Error('Baseline normal quantization changed.');
  const normal=orig.lerp(smoothNormal,strength.get(k)*.93).normalize().toArray();
  for(let a=0;a<3;a++)encoded[i*3+a]=Math.round(normal[a]*32767);
 }
}
if(count<300||count>4500)throw Error('Unexpected number of modified vertices: '+count);
rawDoc.createExtension(EXTMeshoptCompression).setRequired(true);
await io.write(output,rawDoc);
console.log(JSON.stringify({changedVertices:count,reweighted,maxDisplacementMm:max.map(x=>x*1000)}));
