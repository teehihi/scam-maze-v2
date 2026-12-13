// node scripts/asset-build/tuan-arm-proportions.mjs input.glb output.glb 0.10
// Pass --measure in place of output to inspect without editing.
import { createRequire } from "node:module";
const req=createRequire(new URL("../../apps/game/package.json",import.meta.url));
const T=req("three");
const { NodeIO }=req("@gltf-transform/core");
const { ALL_EXTENSIONS }=req("@gltf-transform/extensions");
const { dequantize, meshopt }=req("@gltf-transform/functions");
const { MeshoptDecoder,MeshoptEncoder }=req("meshoptimizer");
const sharp=req("sharp");
const [input,output,amount="0"]=process.argv.slice(2);
if(!input||!output||output===input)throw Error("Specify separate model and output.");
const gain=Number(amount);
if(![0,.10,.15].includes(gain))throw Error("Expected a volume candidate of 0, .10, or .15.");
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({"meshopt.decoder":MeshoptDecoder,"meshopt.encoder":MeshoptEncoder});
const d=await io.read(input);await d.transform(dequantize());
const root=d.getRoot(), body=root.listNodes().find(n=>n.getMesh()&&n.getSkin());
const skin=body.getSkin(),joints=skin.listJoints(),nim=skin.getInverseBindMatrices().getArray();
const base=new T.Matrix4().fromArray(joints[0].getWorldMatrix()).multiply(new T.Matrix4().fromArray(nim)), inv=base.clone().invert();
const V=(n)=>new T.Vector3(...n.getWorldTranslation());
const arms=["l","r"].map(s=>{
 const joint=name=>joints.find(j=>j.getName()===name+"_"+s);
 const shoulder=V(joint("upperarm")),elbow=V(joint("lowerarm")),wrist=V(joint("hand"));
 const upper=elbow.clone().sub(shoulder), lower=wrist.clone().sub(elbow);
 const a=upper.length(),b=lower.length();
 return {s,joint,shoulder,elbow,wrist,a,b,ua:upper.normalize(),fa:lower.normalize(),deltaU:new T.Vector3(),deltaF:new T.Vector3(),tip:null};
});
const parts=body.getMesh().listPrimitives();
const height=new T.Box3(), tor=new T.Box3(), p=new T.Vector3();
for(const primitive of parts){
 const P=primitive.getAttribute("POSITION").getArray();
 const hs=primitive.getMaterial().getName().includes("skin at hands");
 for(let i=0;i<P.length/3;i++){
  p.fromArray(P,i*3).applyMatrix4(base);height.expandByPoint(p);
  if(!hs&&p.y>=.98&&p.y<=1.19&&Math.abs(p.x)<.26)tor.expandByPoint(p);
  if(hs){
   const a=arms[p.x>0?0:1];
   if(!a.tip||p.clone().sub(a.wrist).dot(a.fa)>a.tip.clone().sub(a.wrist).dot(a.fa))a.tip=p.clone();
  }
 }
}
const summary=arms.map(({s,a,b,wrist,tip})=>({side:s,boneUpperMm:a*1000,boneForeMm:b*1000,wristToLongestFingerMm:wrist.distanceTo(tip)*1000}));
console.log(JSON.stringify({heightMm:height.getSize(new T.Vector3()).y*1000,shoulderBreadthMm:arms[0].shoulder.distanceTo(arms[1].shoulder)*1000,torsoBreadthMm:tor.getSize(new T.Vector3()).x*1000,arms:summary}));
if(output==="--measure") process.exit();
if(!parts.some(p=>p.getMaterial().getName().includes("MakeHuman anatomy transfer")))throw Error("Use the replacement-topology baseline.");
const smooth=T.MathUtils.smoothstep;
for(const a of arms){
 a.deltaU.copy(a.ua).multiplyScalar(.247-a.a);
 a.deltaF.copy(a.fa).multiplyScalar(.229-a.b);
}
const ft=new T.Vector3(),n=new T.Vector3();
const bendPoint=(a,p)=>{
 const u=p.clone().sub(a.shoulder).dot(a.ua)/a.a;
 const f=p.clone().sub(a.elbow).dot(a.fa)/a.b;
 if(f>=1)return p.clone().add(a.deltaU).add(a.deltaF);
 // Near the elbow the longitudinal translation blends continuously
 // through the deformation rows; the hands shift rigidly after the wrist.
 const seam=1-smooth(f,-.10,.10);
 const uShift=a.deltaU.clone().multiplyScalar(T.MathUtils.clamp(u,0,1));
 const lShift=a.deltaU.clone().addScaledVector(a.deltaF,T.MathUtils.clamp(f,0,1));
 const q=p.clone().add(uShift.lerp(lShift,1-seam));
 if(!gain)return q;
 const at=(f>=0?a.elbow.clone().addScaledVector(a.fa,f*a.b):a.shoulder.clone().addScaledVector(a.ua,u*a.a));
 const lon=f>=0?a.fa:a.ua;
 const radial=p.clone().sub(at);
 radial.addScaledVector(lon,-radial.dot(lon));
 const volumeMask=f<0
   ? smooth(u,.34,.73)*(1-.34*smooth(u,.86,1))
   : (1-.78*smooth(f,.58,.91))*(1-smooth(f,.87,1))*(.96-.20*Math.exp(-((f-.035)**2)/.022));
 // The two cross-sectional axes are not scaled equally: add a little more
 // natural front/back muscle depth and preserve the flattened wrist.
 radial.y*=.83;radial.z*=1.12;
 return q.addScaledVector(radial, gain*volumeMask);
};
for(const primitive of parts){
 const material=primitive.getMaterial().getName(), hs=material.includes("skin at hands"),armPatch=material.includes("anatomy transfer");
 const P=primitive.getAttribute("POSITION").getArray(), N=primitive.getAttribute("NORMAL").getArray();
 const J=primitive.getAttribute("JOINTS_0").getArray(), W=primitive.getAttribute("WEIGHTS_0").getArray();
 for(let i=0;i<P.length/3;i++){
  p.fromArray(P,i*3).applyMatrix4(base);
  const a=arms[p.x>0?0:1];
  if(p.y<1.20||p.y>1.51||Math.abs(p.x)<.19)continue;
  const influence=[0,1,2,3].reduce((sum,k)=>sum+((/^(upperarm|lowerarm|hand)_/.test(joints[J[i*4+k]].getName())||joints[J[i*4+k]].getName().startsWith("tuan_"))? W[i*4+k]:0),0);
  if(!hs&&!armPatch&&influence<.42)continue;
  const sleeveBlend=hs||armPatch?1:smooth(Math.abs(p.x),.195,.316);
  if(sleeveBlend<1e-6)continue;
  const warped=hs?p.clone().add(a.deltaU).add(a.deltaF):bendPoint(a,p);
  p.clone().lerp(warped,sleeveBlend).applyMatrix4(inv).toArray(P,i*3);
  if(hs)continue;
  // Transform the existing direction by the local warp Jacobian, including
  // sleeve blend; no global normal smoothing or topology editing.
  const dw=(axis)=>{
   const r=p.clone().addScaledVector(axis,.00015);
   const mask=armPatch?1:smooth(Math.abs(r.x),.195,.316);
   return r.lerp(bendPoint(a,r),mask);
  };
  const a0=p.clone().lerp(warped,sleeveBlend);
  const M=new T.Matrix4().makeBasis(dw(new T.Vector3(1,0,0)).sub(a0).divideScalar(.00015),dw(new T.Vector3(0,1,0)).sub(a0).divideScalar(.00015),dw(new T.Vector3(0,0,1)).sub(a0).divideScalar(.00015));
  if(Math.abs(M.determinant())>.25){
   n.fromArray(N,i*3).transformDirection(base).applyMatrix3(new T.Matrix3().getNormalMatrix(M)).transformDirection(inv).toArray(N,i*3);
  }
 }
}
for(const a of arms){
 const fore=a.joint("lowerarm"), hand=a.joint("hand"), upper=a.joint("upperarm");
 const localDelta=(parent,delta)=>{
   const m=new T.Matrix4().fromArray(parent.getWorldMatrix()).invert();
   return delta.clone().applyMatrix3(new T.Matrix3().setFromMatrix4(m));
 };
 const dU=localDelta(upper,a.deltaU),dF=localDelta(fore,a.deltaF);
 fore.setTranslation(new T.Vector3(...fore.getTranslation()).add(dU).toArray());
 hand.setTranslation(new T.Vector3(...hand.getTranslation()).add(dF).toArray());
 for(const [i,t] of [.40,.74,1].entries()){
  const j=a.joint("tuan_fore_twist_"+(i+1));
  j.setTranslation(new T.Vector3(...j.getTranslation()).addScaledVector(dF,t).toArray());
 }
}
skin.getInverseBindMatrices().setArray(Float32Array.from(joints.flatMap(j=>new T.Matrix4().fromArray(j.getWorldMatrix()).invert().multiply(base).toArray())));
// Match the original hand's matte response. Modulate micro-normal and
// roughness slightly on the new shell only. Existing albedo stays untouched.
const normal=Buffer.alloc(96*96*3), rough=Buffer.alloc(normal.length);
for(let y=0;y<96;y++)for(let x=0;x<96;x++){
 const i=3*(y*96+x), u=x/96*Math.PI*2,v=y/96*Math.PI*2;
 normal[i]=128+Math.round(11*Math.sin(15*u+19*v)+4*Math.sin(31*u-24*v));
 normal[i+1]=128+Math.round(10*Math.cos(13*u-17*v)+3*Math.sin(22*u+37*v));
 normal[i+2]=254;
 rough[i]=255;rough[i+1]=240+Math.round(4*Math.sin(13*u+19*v)+3*Math.cos(23*u-17*v));rough[i+2]=0;
}
const packed=async (name,data)=>d.createTexture(name).setMimeType("image/png").setImage(await sharp(data,{raw:{width:96,height:96,channels:3}}).png().toBuffer());
const normalTex=await packed("Local skin micro-normal",normal);
const roughTex=await packed("Local skin micro-roughness",rough);
for(const m of root.listMaterials())if(m.getName().includes("MakeHuman anatomy transfer")) {
 m.setNormalTexture(normalTex).setNormalScale(.12).setMetallicRoughnessTexture(roughTex).setRoughnessFactor(.90);
}
if(joints.some(j=>j.getScale().some((v,k,a)=>Math.abs(v-a[0])>1e-7)))throw Error("Non-uniform bone scale not permitted.");
for(const part of parts){
 const weight=part.getAttribute("WEIGHTS_0");
 const w=weight.getArray();
 for(let i=0;i<w.length;i+=4)if(Math.abs(w[i]+w[i+1]+w[i+2]+w[i+3]-1)>.011)throw Error("Unnormalized skin weights.");
}
await d.transform(meshopt({encoder:MeshoptEncoder,level:"medium"}));
await io.write(output,d);
