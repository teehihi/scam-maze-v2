// Usage (from the V2 repository root):
// node scripts/asset-build/tuan-arm-replacement.mjs input.glb output.glb base.obj
// Inputs: the approved articulated Tuấn GLB and the CC0 MakeHuman base.obj.
// Keeps the authored GLB identity and digit topology. Only the distal
// sleeve-to-wrist arm surfaces and their skin weights are replaced.
import { createRequire } from 'node:module';
const appRequire = createRequire(new URL('../../apps/game/package.json',import.meta.url));
const T = appRequire('three');
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
const [src,dst,donorPath] = process.argv.slice(2);
if (!src || !dst || !donorPath || src === dst) throw Error('Give separate input and output GLB paths.');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder':MeshoptDecoder, 'meshopt.encoder':MeshoptEncoder,
});
const doc = await io.read(src);
await doc.transform(dequantize());
const obj = doc.getRoot().listNodes().find(n=>n.getMesh() && n.getSkin());
if (!obj) throw Error('Expected one skinned Tuấn model.');
const mesh = obj.getMesh(), sk = obj.getSkin();
const parts = mesh.listPrimitives();
const body = parts[0];
const hands = parts.filter(p=>p.getMaterial()?.getName()==='Tuan skin at hands');
const oldWrist = parts.filter(p=>p.getMaterial()?.getName().includes('restored skin transition'));
if (hands.length!==2 || oldWrist.length!==2) throw Error('Unexpected Tuấn articulated hand topology.');
const buffer = doc.getRoot().listBuffers()[0];
const acc = (name,type,array) => doc.createAccessor(name).setType(type).setArray(array).setBuffer(buffer);
const ib = sk.getInverseBindMatrices().getArray();
const joints = sk.listJoints();
const bind = new T.Matrix4().fromArray(joints[0].getWorldMatrix()).multiply(new T.Matrix4().fromArray(ib));
const unbind = bind.clone().invert();
const world = p=>new T.Vector3(...p).applyMatrix4(bind);
const median = q => [...q].sort((a,b)=>a-b)[Math.floor(q.length*.5)];
const arms = {};
const smooth=T.MathUtils.smoothstep;
for (const s of ['l','r']) {
  const joint=name=>joints.find(j=>j.getName()===name+'_'+s);
  const at=new T.Vector3(...joint('lowerarm').getWorldTranslation());
  const foreVec=new T.Vector3(...joint('hand').getWorldTranslation()).sub(at);
  const tracked=[joints.indexOf(joint('lowerarm')),...[1,2,3].map(i=>joints.indexOf(joint('tuan_fore_twist_'+i)))];
  if(tracked.includes(-1))throw Error('Use the approved baseline rig without new helpers.');
  arms[s]={side:s==='l'?1:-1,at,foreVec,tracked,upper:joints.indexOf(joint('upperarm')),hand:joints.indexOf(joint('hand'))};
}
const objVertices=[], objFaces=[], groups=new Map();let group='';
for(const line of fs.readFileSync(donorPath,'utf8').split(/\r?\n/)){
 const [kind,...words]=line.trim().split(/\s+/);
 if(kind==='v')objVertices.push(new T.Vector3(...words.slice(0,3).map(Number)));
 else if(kind==='g')group=words[0];
 else if(kind==='f'){
  const ids=words.map(w=>Number(w.split('/')[0])-1);
  if(group==='body')for(let i=1;i<ids.length-1;i++)objFaces.push([ids[0],ids[i],ids[i+1]]);
  else if(group?.startsWith('joint-')){if(!groups.has(group))groups.set(group,new Set());ids.forEach(id=>groups.get(group).add(id));}
 }
}
function keyJoint(side,n){
 const indexes=[...(groups.get('joint-'+side+'-'+n)??[])];
 if(!indexes.length)throw Error('Missing donor landmark: '+n);
 return indexes.reduce((a,i)=>a.add(objVertices[i]),new T.Vector3()).divideScalar(indexes.length);
}
function donorRing(side,t){
 const shoulder=keyJoint(side,'shoulder'),elbow=keyJoint(side,'elbow'),wrist=keyJoint(side,'hand');
 const upper=elbow.clone().sub(shoulder).normalize(),lower=wrist.clone().sub(elbow).normalize();
 const at=t<0?elbow.clone().lerp(shoulder,-t):elbow.clone().lerp(wrist,t);
 const axis=upper.clone().lerp(lower,smooth(t,-.16,.16)).normalize();
 const up=new T.Vector3(0,1,0).addScaledVector(axis,-axis.y).normalize();
 const depth=new T.Vector3().crossVectors(axis,up).normalize().multiplyScalar(side==='l'?1:-1);
 const minX=Math.abs(shoulder.x)*.99, slice=[];
 for(const face of objFaces)for(let j=0;j<3;j++){
  const a=objVertices[face[j]],b=objVertices[face[(j+1)%3]];
  if(a.x*(side==='l'?1:-1)<minX||b.x*(side==='l'?1:-1)<minX)continue;
  const u=a.clone().sub(at).dot(axis), v=b.clone().sub(at).dot(axis);
  if((u<0)===(v<0))continue;
  const q=a.clone().lerp(b,u/(u-v)).sub(at);
  if(q.length()>1.10)continue;
  slice.push([q.dot(up),q.dot(depth)]);
 }
 if(slice.length<12)throw Error('Too few body section intersections: '+side+' '+t);
 const c=[0,1].map(k=>(Math.max(...slice.map(q=>q[k]))+Math.min(...slice.map(q=>q[k])))*.5);
 const cloud=slice.map(q=>{
  const y=q[0]-c[0],z=q[1]-c[1];
  return {angle:(Math.atan2(z,y)+2*Math.PI)%(2*Math.PI), yz:[y,z]};
 }).sort((a,b)=>a.angle-b.angle);
 return theta=>{
  let j=cloud.findIndex(q=>q.angle>=theta);if(j<0)j=0;
  const a=cloud[(j+cloud.length-1)%cloud.length], b=cloud[j];
  const f=((theta-a.angle+2*Math.PI)%(2*Math.PI))/Math.max(1e-7,(b.angle-a.angle+2*Math.PI)%(2*Math.PI));
  return [T.MathUtils.lerp(a.yz[0],b.yz[0],f),T.MathUtils.lerp(a.yz[1],b.yz[1],f)];
 };
}
const bundle = (p) => {
  const arr=k=>p.getAttribute(k).getArray();
  const P=arr('POSITION'),N=arr('NORMAL'),uv=arr('TEXCOORD_0'),J=arr('JOINTS_0'),W=arr('WEIGHTS_0');
  return {v:Array.from({length:P.length/3},(_,i)=>({p:world(P.subarray(i*3,i*3+3)).toArray(),
    n:[...N.subarray(i*3,i*3+3)],uv:[...uv.subarray(i*2,i*2+2)],
    jw:[...J.subarray(i*4,i*4+4)].map((j,k)=>[j,W[i*4+k]])})), i:[...p.getIndices().getArray()]};
};
const lerp=(a,b,k)=>a.map((q,i)=>T.MathUtils.lerp(q,b[i],k));
function normalize(pairs) {
  const totals = new Map();
  for (const [j,w] of pairs) if(w>0) totals.set(j,(totals.get(j)??0)+w);
  const top=[...totals.entries()].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,4);
  const sum=top.reduce((a,[,w])=>a+w,0);
  while(top.length<4)top.push([0,0]);
  return top.map(([j,w])=>[j,w/sum]);
}
const weights = (a,b,t)=>normalize([...a.map(([j,w])=>[j,w*(1-t)]),...b.map(([j,w])=>[j,w*t])]);
const mixed = (a,b,t) => ({
  p:lerp(a.p,b.p,t),
  n:new T.Vector3(...lerp(a.n,b.n,t)).normalize().toArray(),
  uv:lerp(a.uv,b.uv,t),
  jw:weights(a.jw,b.jw,t),
  ...(a.col&&b.col?{col:lerp(a.col,b.col,t)}:{}),
});
function planes(part,cuts) {
  const v=[],i=[], cache=new Map(), loop=cuts.map(()=>new Map());
  const key = (p,nd)=>p.map(x=>x.toFixed(nd)).join(',');
  const add=(a)=>{
    const k=key([...a.p,...a.uv,...a.n],7);
    if(!cache.has(k)){cache.set(k,v.length);v.push(a);}
    return cache.get(k);
  };
  for(let k=0;k<part.i.length;k+=3){
    let poly=part.i.slice(k,k+3).map(j=>part.v[j]);
    for(const [pi,[s,x]] of cuts.entries()){
      const out=[];
      for(let q=0;q<poly.length;q++){
        const u=poly[q],v=poly[(q+1)%poly.length],a=u.p[0]*s-x,b=v.p[0]*s-x;
        if(a<=0)out.push(u);
        if((a<=0)!==(b<=0)){
          const p=mixed(u,v,a/(a-b));out.push(p);
          loop[pi].set(key(p.p,6),p);
        }
      }
      poly=out;
    }
    for(let j=1;j+1<poly.length;j++)i.push(add(poly[0]),add(poly[j]),add(poly[j+1]));
  }
  return {v,i,loop:loop.map(m=>[...m.values()])};
}
function apply(part,data,name) {
  const raw=(key)=>data.v.flatMap(x=>x[key]);
  const write=(attr,type,x)=>part.setAttribute(attr,acc(name+' '+attr,type,x));
  write('POSITION','VEC3',Float32Array.from(data.v.flatMap(({p})=>new T.Vector3(...p).applyMatrix4(unbind).toArray())));
  write('NORMAL','VEC3',Float32Array.from(raw('n')));
  write('TEXCOORD_0','VEC2',Float32Array.from(raw('uv')));
  write('JOINTS_0','VEC4',Uint16Array.from(data.v.flatMap(x=>x.jw.map(([j])=>j))));
  write('WEIGHTS_0','VEC4',Float32Array.from(data.v.flatMap(x=>x.jw.map(([,w])=>w))));
  if(data.v[0]?.col)write('COLOR_0','VEC3',Float32Array.from(raw('col')));
  part.setIndices(acc(name+' triangles','SCALAR',Uint32Array.from(data.i)));
}
function rollWeights(at,p) {
  const t = new T.Vector3(...p).sub(at.at).dot(at.foreVec)/at.foreVec.lengthSq();
  const fractions=[0,.40,.74,1];
  const step=fractions.findIndex((f,i)=>i>0 && t<=f);
  if(step<0)return [[at.tracked[3],1]];
  const part=smooth(t,fractions[step-1],fractions[step]);
  const elbow=1-smooth(t,-.14,.24);
  return normalize([[at.upper,elbow],[at.tracked[step-1],(1-part)*(1-elbow)],[at.tracked[step],part*(1-elbow)]]);
}
const rawBody = bundle(body);
const clipped = planes(rawBody, [[1,.321],[-1,.321]]);
apply(body,clipped,'Clipped native wrist');
const material = doc.createMaterial('Tuấn MakeHuman anatomy transfer').setMetallicFactor(0).setRoughnessFactor(.86);
const sampleImage= async p=>await sharp(p.getMaterial().getBaseColorTexture().getImage()).removeAlpha().raw().toBuffer({resolveWithObject:true});
function pixel(im,v){
  const {width:w,height:h,channels:n}=im.info, u=T.MathUtils.clamp(v.uv[0],0,1)*(w-1), y=T.MathUtils.clamp(v.uv[1],0,1)*(h-1);
  const x0=Math.floor(u),x1=Math.min(x0+1,w-1), y0=Math.floor(y),y1=Math.min(y0+1,h-1);
  const read=(x,y)=>[...im.data.subarray((y*w+x)*n,(y*w+x)*n+3)].map(c=>c/255);
  const [r,g,b]=lerp(lerp(read(x0,y0),read(x1,y0),u-x0),lerp(read(x0,y1),read(x1,y1),u-x0),y-y0);
  return new T.Color().setRGB(r,g,b,T.SRGBColorSpace).toArray();
}
const bodyImage = await sampleImage(body);
for(const [t,s] of ['l','r'].entries()){
  const arm=arms[s],proximal=clipped.loop[t],handPart=hands[t],hand=bundle(handPart);
  const x=hand.v.map(v=>v.p[0]*arm.side);
  if(median(x)<.55)throw Error('Unexpected hand order: '+s);
  const distal = [...new Map(hand.v.filter(v=>Math.abs(v.p[0]*arm.side-Math.min(...x))<2e-6).map(v=>[v.p.map(x=>x.toFixed(6)).join(','),v])).values()];
  if(proximal.length<15 || distal.length<15)throw Error('Could not recover closed wrist boundaries.');
  const handImage=await sampleImage(handPart);
  const contour=(list,img)=>{
    const center=list.reduce((v,{p})=>v.add(new T.Vector3(...p)),new T.Vector3()).divideScalar(list.length);
    const verts=list.map(u=>{
      const col=pixel(img,u);
      const angle=(Math.atan2(u.p[2]-center.z,u.p[1]-center.y)+Math.PI*2)%(Math.PI*2);
      return {...u,col,angle};
    }).sort((a,b)=>a.angle-b.angle);
    return {verts,center};
  };
  const a=contour(proximal,bodyImage),b=contour(distal,handImage);
  const aMedian=[0,1,2].map(k=>median(a.verts.map(v=>v.col[k]))),bMedian=[0,1,2].map(k=>median(b.verts.map(v=>v.col[k])));
  const sample=(c,angle)=>{
    const n=c.verts.length,h=c.verts.findIndex(v=>v.angle>=angle);
    const hi=(h+n)%n,lo=(hi+n-1)%n;
    const u=c.verts[lo],v=c.verts[hi],range=(v.angle-u.angle+Math.PI*2)%(Math.PI*2);
    return mixed(u,v,range ? ((angle-u.angle+Math.PI*2)%(Math.PI*2))/range : 0);
  };
  const authored=[a.verts];
  const xs=[.325,.331,.338,.344,.349,.354,.359,.364,.370,.377,.385,.394,.405,.417,.429,.442,.455,.468,.480,.492,.504,.515,.525,.533,.540,.546,.549];
  for(const ax of xs){
    const f=(ax-Math.abs(a.center.x))/(Math.abs(b.center.x)-Math.abs(a.center.x)), fBlend=smooth(f,0,1);
    const tx=ax<.355 ? (ax-.355)/.191 : (ax-.355)/.194;
    const donor=donorRing(s,tx);
    const interior=smooth(f,0,.23)*(1-smooth(f,.73,1));
    const center=a.center.clone().lerp(b.center,f);
    const vertices=[];
    const count=40;
    for(let k=0;k<count;k++){
      const angle=2*Math.PI*k/count, u=sample(a,angle),v=sample(b,angle);
      const w=mixed(u,v,f);
      // The cross sections come from the MakeHuman mesh, not from an
      // ellipse or shrink/smooth pass on the existing subject.
      const [dy,dz]=donor(angle);
      const scale=T.MathUtils.lerp(.106,.096,smooth(f,.18,.72));
      w.p[0]=ax*arm.side;
      w.p[1]=T.MathUtils.lerp(w.p[1],center.y+dy*scale,interior);
      w.p[2]=T.MathUtils.lerp(w.p[2],center.z+dz*scale,interior);
      const radial=new T.Vector3(0,Math.cos(angle),Math.sin(angle));
      const seamNormal=new T.Vector3(...u.n).lerp(new T.Vector3(...v.n),fBlend).normalize();
      w.n=seamNormal.lerp(radial,smooth(f,0,.17)*(1-smooth(f,.82,1))).normalize().toArray();
      const skin=lerp(aMedian,bMedian,smooth(f,0,.18));
      const natural=lerp(skin,bMedian,smooth(f,.45,1));
      w.col=lerp(lerp(u.col,v.col,fBlend),natural,interior*.94);
      w.angle=angle;
      w.jw=weights(weights(u.jw,rollWeights(arm,w.p),smooth(f,0,.16)),v.jw,smooth(f,.87,1));
      vertices.push(w);
    }
    authored.push(vertices);
  }
  authored.push(b.verts);
  const out={v:authored.flat(),i:[]};
  const add=(i,j,k)=>{
    const a=out.v[i],b=out.v[j],c=out.v[k];
    const pa=new T.Vector3(...a.p),pb=new T.Vector3(...b.p),pc=new T.Vector3(...c.p);
    if(pb.sub(pa).cross(pc.sub(pa)).dot(new T.Vector3(...a.n))<0)out.i.push(i,k,j);else out.i.push(i,j,k);
  };
  let offset=0;
  for(let r=1;r<authored.length;r++){
    const a=authored[r-1],b=authored[r], n=a.length,m=b.length;
    let i=0,j=0;
    while(i<n||j<m){
      const ni=i>=n?Infinity:i===n-1?a[0].angle+2*Math.PI:a[i+1].angle;
      const nj=j>=m?Infinity:j===m-1?b[0].angle+2*Math.PI:b[j+1].angle;
      if(ni<nj){add(offset+i%n,offset+n+j%m,offset+(++i)%n);}
      else {add(offset+i%n,offset+n+j%m,offset+n+(++j)%m);}
    }
    offset+=n;
  }
  // Use the rebuilt surface's area-weighted normals, preserving exact
  // source normals at the two cut edges so a card-like stripe cannot form.
  const sum=out.v.map(()=>new T.Vector3());
  const u=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3();
  for(let j=0;j<out.i.length;j+=3){
    const [i,k,l]=out.i.slice(j,j+3);
    u.fromArray(out.v[i].p);v.fromArray(out.v[k].p).sub(u);w.fromArray(out.v[l].p).sub(u).cross(v).negate();
    sum[i].add(w);sum[k].add(w);sum[l].add(w);
  }
  let no=a.verts.length;
  for(let ring=1;ring<authored.length-1;ring++){
    const len=authored[ring].length, blend=Math.sin(Math.PI*ring/(authored.length-1))*.72;
    for(let i=0;i<len;i++){
      const surface=out.v[no+i], base=new T.Vector3(...surface.n);
      if(sum[no+i].lengthSq()>1e-12) {
        const face=sum[no+i].normalize();
        if(face.dot(base)>.52)surface.n=base.lerp(face,blend).normalize().toArray();
      }
    }
    no+=len;
  }
  const patch=doc.createPrimitive().setMaterial(material);
  apply(patch,out,'Continuous wrist '+s);
  mesh.removePrimitive(oldWrist[t]).addPrimitive(patch);
  console.log(s,'wrist surface',out.v.length,'vertices',out.i.length/3,'triangles; cut loops',proximal.length,distal.length);
}
await doc.transform(prune({keepAttributes:true}),meshopt({encoder:MeshoptEncoder,level:'medium'}));
await io.write(dst,doc);
