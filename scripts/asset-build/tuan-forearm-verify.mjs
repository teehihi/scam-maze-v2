// node scripts/asset-build/tuan-forearm-verify.mjs approved.glb updated.glb
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const req=createRequire(new URL('../../apps/game/package.json',import.meta.url));
const {NodeIO}=req('@gltf-transform/core');
const {ALL_EXTENSIONS}=req('@gltf-transform/extensions');
const {dequantize}=req('@gltf-transform/functions');
const {MeshoptDecoder}=req('meshoptimizer');
const T=req('three');
const [old,newer]=process.argv.slice(2);
if(!old||!newer)throw Error('Specify both original baseline and result.');
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const read=async src=>{const d=await io.read(src);await d.transform(dequantize());return d.getRoot();};
const [a,b]=await Promise.all([read(old),read(newer)]);
const find=r=>r.listNodes().find(n=>n.getSkin()&&n.getMesh());
const A=find(a),B=find(b),SA=A.getSkin(),SB=B.getSkin();
const na=SA.listJoints(),nb=SB.listJoints();
assert.deepEqual(na.map(j=>j.getName()),nb.map(j=>j.getName()));
const same=(a,b,e=1e-7)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<=e,'Changed locked value at '+i);};
same(SA.getInverseBindMatrices().getArray(),SB.getInverseBindMatrices().getArray());
na.forEach((j,i)=>same(j.getWorldMatrix(),nb[i].getWorldMatrix()));
a.listAnimations().forEach((clip,i)=>{const c=b.listAnimations()[i];assert.equal(clip.getName(),c.getName());clip.listSamplers().forEach((s,k)=>{const t=c.listSamplers()[k];same(s.getInput().getArray(),t.getInput().getArray());same(s.getOutput().getArray(),t.getOutput().getArray());});});
assert.equal(a.listAnimations().length,b.listAnimations().length);
a.listTextures().forEach((tex,i)=>assert.deepEqual(tex.getImage(),b.listTextures()[i].getImage()));
const bind=new T.Matrix4().fromArray(na[0].getWorldMatrix()).multiply(new T.Matrix4().fromArray(SA.getInverseBindMatrices().getArray()));
const ap=A.getMesh().listPrimitives(),bp=B.getMesh().listPrimitives();
assert.equal(ap.length,bp.length);
let changed=0,weighted=0,maxDelta=0;
for(const [pi,p] of ap.entries()){
 const q=bp[pi];assert.equal(p.getMaterial().getName(),q.getMaterial().getName());
 same(p.getIndices().getArray(),q.getIndices().getArray(),0);
 for(const attr of p.listSemantics())if(!['POSITION','NORMAL','JOINTS_0','WEIGHTS_0'].includes(attr))same(p.getAttribute(attr).getArray(),q.getAttribute(attr).getArray());
 const pos=p.getAttribute('POSITION').getArray(), np=q.getAttribute('POSITION').getArray(), n=p.getAttribute('NORMAL').getArray(),nn=q.getAttribute('NORMAL').getArray();
 const j=p.getAttribute('JOINTS_0').getArray(),nj=q.getAttribute('JOINTS_0').getArray(),w=p.getAttribute('WEIGHTS_0').getArray(),nw=q.getAttribute('WEIGHTS_0').getArray();
 for(let i=0;i<pos.length/3;i++){
  const v=new T.Vector3().fromArray(pos,i*3).applyMatrix4(bind);
  const delta=v.distanceTo(new T.Vector3().fromArray(np,i*3).applyMatrix4(bind));maxDelta=Math.max(maxDelta,delta);
  const alteredNormal=Math.max(...n.slice(i*3,i*3+3).map((a,k)=>Math.abs(a-nn[i*3+k])))>1e-7;
  if(delta>1e-7||alteredNormal){
   assert.ok(Math.abs(v.x)>.326&&Math.abs(v.x)<.5495&&v.y>1.22&&v.y<1.49&&!p.getMaterial().getName().includes('at hands'),'Changed geometry beyond lock region');
   changed++;
  }
  if([...w.slice(i*4,i*4+4)].some((a,k)=>Math.abs(a-nw[i*4+k])>1e-7||j[i*4+k]!==nj[i*4+k])){
   assert.ok(pi===0&&Math.abs(v.x)>.335&&Math.abs(v.x)<.428,'Changed skinning beyond elbow');
   assert.ok(Math.abs(nw.slice(i*4,i*4+4).reduce((a,b)=>a+b,0)-1)<1e-6);
   weighted++;
  }
 }
}
assert.ok(changed>100&&weighted>100&&maxDelta<.022);
console.log(JSON.stringify({changed,weighted,maxDisplacementMm:maxDelta*1000,locked:'hand mesh/normals/weights, bind joints, animations, textures, topology, UVs and colours'}));
