// Usage (from the V2 repository root):
// node scripts/asset-build/tuan-wrist-rebuild.mjs input.glb output.glb
// Input is Tuấn's first articulated-hand mesh before the forearm twist fix.
// Keeps the authored GLB identity and digit topology. Only the distal
// forearm/wrist joins and their skin weights are rebuilt.
import { createRequire } from 'node:module';
const appRequire = createRequire(new URL('../../apps/game/package.json',import.meta.url));
const T = appRequire('three');
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
const [src,dst] = process.argv.slice(2);
if (!src || !dst || src === dst) throw Error('Give separate input and output GLB paths.');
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
const oldWrist = parts.filter(p=>p.getMaterial()?.getName().startsWith('Wrist transition'));
if (hands.length!==2 || oldWrist.length!==2) throw Error('Unexpected Tuấn articulated hand topology.');
const buffer = doc.getRoot().listBuffers()[0];
const acc = (name,type,array) => doc.createAccessor(name).setType(type).setArray(array).setBuffer(buffer);
const ib = sk.getInverseBindMatrices().getArray();
const joints = sk.listJoints();
const bind = new T.Matrix4().fromArray(joints[0].getWorldMatrix()).multiply(new T.Matrix4().fromArray(ib));
const unbind = bind.clone().invert();
const world = p=>new T.Vector3(...p).applyMatrix4(bind);
const median = q => [...q].sort((a,b)=>a-b)[Math.floor(q.length*.5)];
const newJointMatrices = [...ib];
const arms = {};
const smooth=T.MathUtils.smoothstep;
for (const s of ['l','r']) {
  const side = s==='l'?1:-1;
  const joint = name=>joints.find(j=>j.getName()===name+'_'+s);
  const currFore = joint('lowerarm');
  const at = new T.Vector3(...currFore.getWorldTranslation());
  const foreVec = new T.Vector3(...joint('hand').getTranslation());
  const tracked = [joints.indexOf(currFore)];
  for (const [i,f] of [.40,.74,1].entries()) {
    // Skinned radius/ulna roll zones, not an extra controller on the hand;
    // their axes pass through the same forearm line.
    const p = doc.createNode('tuan_fore_twist_'+(i+1)+'_'+s).setTranslation(foreVec.clone().multiplyScalar(f).toArray());
    currFore.addChild(p);
    newJointMatrices.push(...new T.Matrix4().fromArray(p.getWorldMatrix()).invert().multiply(bind).elements);
    tracked.push(sk.listJoints().length);
    sk.addJoint(p);
  }
  arms[s]={side,at,foreVec,tracked,upper:joints.indexOf(joint('upperarm')),hand:joints.indexOf(joint('hand'))};
}
sk.setInverseBindMatrices(acc('Bind with forearm roll joints','MAT4',Float32Array.from(newJointMatrices)));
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
  const elbow=.65*(1-smooth(t,-.02,.36));
  return normalize([[at.upper,elbow],[at.tracked[step-1],(1-part)*(1-elbow)],[at.tracked[step],part*(1-elbow)]]);
}
const rawBody = bundle(body);
const clipped = planes(rawBody, [[1,.479],[-1,.474]]);
for(const v of clipped.v){
  if(v.p[1]<1.18 || v.p[1]>1.47 || Math.abs(v.p[0])<.341) continue;
  const arm=arms[v.p[0]>0?'l':'r'];
  v.jw=weights(v.jw,rollWeights(arm,v.p),smooth(Math.abs(v.p[0]),.341,.405));
}
for(const [p,s] of [[clipped.loop[0],'l'],[clipped.loop[1],'r']]){
  for(const v of p) v.jw=rollWeights(arms[s],v.p);
}
apply(body,clipped,'Clipped native wrist');
const material = doc.createMaterial('Tuấn restored skin transition').setMetallicFactor(0).setRoughnessFactor(.86);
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
  for(let ring=1;ring<10;ring++){
    const f=ring/10, fBlend=smooth(f,0,1);
    const center=a.center.clone().lerp(b.center,f);
    const vertices=[];
    const count=40;
    for(let k=0;k<count;k++){
      const angle=2*Math.PI*k/count, u=sample(a,angle),v=sample(b,angle);
      const w=mixed(u,v,f);
      // Cross-section tapers to the neutral wrist anatomical constriction,
      // then widens at the thumb base. Shape is static; the rig never scales it.
      const taper=1-.095*Math.sin(Math.PI*f);
      w.p[1]=center.y+(w.p[1]-center.y)*taper;
      w.p[2]=center.z+(w.p[2]-center.z)*taper;
      const radial=new T.Vector3(-arm.side*.13, w.p[1]-center.y, w.p[2]-center.z);
      radial.x*=.2; radial.normalize();
      const boundaryNormal=f<.5?u.n:v.n;
      w.n=new T.Vector3(...boundaryNormal).lerp(radial,Math.sin(Math.PI*f)*.76).normalize().toArray();
      const neutral=lerp(aMedian,bMedian,fBlend);
      w.col=lerp(w.col,neutral,Math.sin(Math.PI*f)*.28).map(c=>T.MathUtils.clamp(c,0,1));
      w.angle=angle;
      w.jw=weights(rollWeights(arm,w.p),v.jw,smooth(f,.59,1));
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
