import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});
const leafMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,side:T.DoubleSide});
const stemColor=new T.Color('#4b5733');
function dye(g:T.BufferGeometry,color:T.Color){
 const p=g.getAttribute('position'), b=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++) {
  const v=.92+.081*Math.sin(i*9.73)+.04*Math.sin(i*1.81);b.set([color.r*v,color.g*v,color.b*v],i*3);
 }
 g.setAttribute('color',new T.BufferAttribute(b,3));return g;
}
export function planters(kind:'upright'|'trailing'|'broad',scale=1,seed=0){
 const group=new T.Group(), hard:T.BufferGeometry[]=[], green:T.BufferGeometry[]=[];
 const R=kind==='upright'?.20:kind==='trailing'?.158:.22, H=kind==='upright'?.34:kind==='trailing'?.23:.325;
 const clay=kind==='upright'?'#8d684f':kind==='trailing'?'#897e70':'#78786c';
 const pots=[new T.Vector2(R*.72,.025),new T.Vector2(R*.81,0.07),new T.Vector2(R*.96,H*.78),new T.Vector2(R,H*.9),new T.Vector2(R*1.03,H*.92),new T.Vector2(R*1.03,H),new T.Vector2(R*.89,H),new T.Vector2(R*.86,H*.91),new T.Vector2(R*.81,H*.58)];
 const pot=new T.LatheGeometry(pots,22);hard.push(dye(pot,new T.Color(clay)));
 const soil=new T.CylinderGeometry(R*.875,R*.87,.024,20).translate(0,H*.91,0);
 hard.push(dye(soil,new T.Color('#474133')));
 for(let i=0;i<7;i++){
  const a=i*2.4,x=Math.cos(a)*R*(.37+.08*(i%3)),z=Math.sin(a)*R*(.37+.08*(i%3));
  hard.push(dye(new T.IcosahedronGeometry(.013+(i%3)*.002,0).scale(1,.46,.7).translate(x,H*.968,z),new T.Color(i%2?'#69584a':'#585145')));
 }
 const stem=(a:T.Vector3,b:T.Vector3,r=.008)=>{
  const d=b.clone().sub(a);
  const g=new T.CylinderGeometry(r*.72,r,d.length(),5);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
  g.translate(...a.clone().lerp(b,.5).toArray());green.push(dye(g,stemColor));
 };
 const leaf=(a:T.Vector3,angle:number,length:number,width:number,rise:number,arching:number,id:number,strap=false)=>{
   const pos:number[]=[], col:number[]=[], uv:number[]=[], idx:number[]=[];
   const out=new T.Vector3(Math.sin(angle),0,Math.cos(angle)), side=new T.Vector3(Math.cos(angle),0,-Math.sin(angle));
   const shade=new T.Color(strap?(id%3?'#396847':'#55724a'):(id%4===0?'#69894a':'#3c623b'));
   const edge=new T.Color(strap?'#a4a568':'#687949');
   const rows=strap?10:7, cols=5;
   for(let j=0;j<=rows;j++){
     const t=j/rows;
     const span=Math.max(.012,strap?Math.pow(Math.sin(Math.PI*t),.72)*(1-.37*t):Math.pow(Math.sin(Math.PI*t),.77)*(1.20-.54*t));
     for(let k=0;k<cols;k++){
       const v=(k-2)/2, w=v*width*.5*span;
       const zz=length*t*(strap?.24+.44*t:1);
       const yy=rise*t+arching*Math.sin(Math.PI*t)-Math.abs(v)*width*.14*span;
       pos.push(a.x+out.x*zz+side.x*w,a.y+yy,a.z+out.z*zz+side.z*w);
       uv.push(k/(cols-1),t);
       const mix=strap?(Math.abs(v)>.7?.72:.10+.14*Math.sin(41*t+id)):(k===2?.29:.10);
       const c=shade.clone().lerp(edge,mix).multiplyScalar(.83+.2*t+.095*Math.sin(t*26+id+v));
       col.push(c.r,c.g,c.b);
       if(j<rows&&k<cols-1){const n=j*cols+k;idx.push(n,n+cols,n+1,n+cols,n+cols+1,n+1);}
     }
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();green.push(g);
 };
 if(kind==='upright'){
  for(let i=0;i<11;i++){
   const a=i*2.4+seed, r=.026+(i%4)*.029;
   leaf(new T.Vector3(Math.sin(a)*r,H*.94,Math.cos(a)*r),a,.22+(i%4)*.066,.057+i%3*.021,.37+(i*7%11)*.044,.12+(i%3)*.032,i,true);
  }
 }else if(kind==='trailing'){
  for(let i=0;i<5;i++){
   const a=-.94+i*.47+seed*.1;
   let v=new T.Vector3(Math.sin(a)*.035,H*.94,Math.cos(a)*.055);
   for(let j=0;j<4;j++){
    const radial=j===0?.11:.046, next=v.clone().add(new T.Vector3(Math.sin(a)*radial,j===0?.05:-.08-j*.012,Math.cos(a)*radial));
    stem(v,next,.0048);leaf(next,a+(j%2?1:-1)*.7,.105+(i+j)%3*.033,.09+(i*j)%3*.013,-.055-.010*j,.065,i+j);
    v=next;
   }
  }
  for(let i=0;i<6;i++){
   const a=i*2.4;leaf(new T.Vector3(Math.sin(a)*.062,H*.94,Math.cos(a)*.062),a,.13,.093,.053,.083,i);
  }
 }else{
  for(let i=0;i<9;i++){
   const a=i*2.4+seed, base=new T.Vector3(Math.sin(a)*.05,H*.92,Math.cos(a)*.05);
   const b=base.clone().add(new T.Vector3(Math.sin(a)*(.10+i%3*.033),.15+(i*5%9)*.040,Math.cos(a)*(.10+i%3*.033)));
   stem(base,b,.006);leaf(b,a,.16+(i%3)*.047,.13+(i%4)*.021,.045,.103,i);
  }
 }
 for(const [list,m,name] of [[hard,paint,'terracotta and soil'],[green,leafMat,'leaves and stems']] as const){
  const unified=list.map(g=>g.index?g.toNonIndexed():g);
  const geo=mergeGeometries(unified,false);unified.forEach(g=>g.dispose());list.forEach(g=>{if(g.index)g.dispose();});
  if(!geo)throw Error('failed to merge planter materials');
  const mesh=new T.Mesh(geo,m);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 }
 group.scale.setScalar(scale);
 return group;
}
