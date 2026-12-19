import * as T from 'three';
import { point, panel, side, type Bay, type Point, type Ring } from './geometry';

export const Finish = {
  enamel:0, marble:1, wood:2, stone:3, steel:4, fabric:5, tile:6, tower:7, lattice:8,
  sign:9, handrail:10, tread:11, display:12, brick:13, ceramic:14, textile:15,
  glass:16, shade:17, halo:18, carpet:19, granite:20, mirror:21, slats:22, skylight:23, insert:24, deckBoard:25, leaf:26,
  flute:27, tide:28, scales:29, scaleShadow:30, fleck:31, counterOak:32,
  brushedRail:33, brushedBand:34, railGlass:35, wovenSeat:36, wovenBack:37,
  underglaze:38, displayBack:39, carton:40, honedTile:41, tenantArtwork:42, gogiArtwork:43, gogiQuartz:44, gogiFlue:45,
  gogiDeck:46, gogiGreens:47, gogiBeef:48,
  gogiPanel:49, gogiHoned:50, gogiTicket:51, gogiHood:52, gogiWool:53, gogiCutlery:54, gogiCutleryBowl:55,
  gogiDiningStone:56, gogiDiningWood:57, gogiDiningWoven:58, gogiDiningHide:59,
  gogiArchitecturalOak:60, gogiPorcelainFloor:61, gogiHonedSlate:62,
  gogiVessel:63, gogiPropPaper:64, gogiPaper:65, gogiGrillGlaze:66, gogiGrillBelly:67, gogiCeramicTray:68,
  calf:69, salonSilk:70, honedLimestone:71, landingPlate:72, entryMat:73, glazedRed:74, satinPanel:75,
} as const;
export type Pigment = {rgb:number;finish:number;rough:number;metal:number;glow:number};
export type Skin = number | Pigment;
export type V3 = [number,number,number];
export type RectUV = [number,number,number,number];
export type UV = readonly [number,number];
export type Studio = {solid:T.ShaderMaterial;clear:T.ShaderMaterial;shadow:T.ShaderMaterial};
export const GALLERY_LAYER=27;
export const paint=(rgb:number,finish:number=0,rough=.53,metal=0,glow=0):Pigment=>({rgb,finish,rough,metal,glow});
export const light=(rgb=0xfff5de,glow=1.75)=>paint(rgb,0,.36,.05,glow);
export const steel=(rgb=0xaea9a1,rough=.28)=>paint(rgb,Finish.steel,rough,.86);
export const veneer=(rgb=0xb8895c)=>paint(rgb,Finish.wood,.45);
export const glass=(rgb=0x97bcbe,opacity=.16)=>paint(rgb,Finish.glass,.08,.08,opacity);
export const brass=steel(0xc8a569,.245),nickel=steel(0xcececa,.21),black=steel(0x302f31,.34);
export const clear=glass(),porcelain=paint(0xf1eae1,Finish.ceramic,.32);

export function locate(b:Bay,u:number,y:number,v:number):V3 {
  return [b.x+b.dx*u-b.dz*v,y,b.z+b.dz*u+b.dx*v];
}
export const axis=(x:number,z:number,yaw=0,width=1):Bay=>
  ({x,z,dx:Math.cos(yaw),dz:-Math.sin(yaw),width});
export const yawOf=(b:Bay)=>Math.atan2(-b.dz,b.dx);
export const shift=(b:Bay,u:number,v:number)=>panel(b,u,v,b.width);
export function place([x,z]:Point,y:number,yaw=0,scale=1) {
  return new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(scale,scale,scale)).setPosition(x,y,z);
}

const tau=Math.PI*2,uv1:RectUV=[0,0,1,1],up:V3=[0,1,0],down:V3=[0,-1,0];
function unit(x:number,y:number,z:number):V3 {
  const l=Math.hypot(x,y,z)||1;
  return [x/l,y/l,z/l];
}
const cross=(a:V3,b:V3)=>unit(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);
const delta=(a:V3,b:V3):V3=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
const swatches=new Map<number,Pigment>();
function colour(s:Skin) {
  if(typeof s!=='number')return s;
  let c=swatches.get(s);
  if(!c){ c=paint(s);swatches.set(s,c); }
  return c;
}

/** Indexed, metre-scaled vertex streams. Keep normals, finishes and tints in
 * bytes. Shared draw materials can cover a whole sector of differently
 * coloured fittings, including moving instanced assemblies. */
class Batch {
  pos:number[]=[]; n:number[]=[]; uv:number[]=[]; tint:number[]=[]; fx:number[]=[]; faces:number[]=[];
  vertex(p:V3,n:V3,u:number,v:number,m:Pigment) {
    this.pos.push(p[0],p[1],p[2]);
    this.n.push(Math.round(n[0]*127),Math.round(n[1]*127),Math.round(n[2]*127));
    this.uv.push(u,v);
    this.tint.push(m.rgb>>>16,(m.rgb>>>8)&255,m.rgb&255);
    this.fx.push(m.finish,Math.round(m.rough*255),Math.round(m.metal*255),Math.round(Math.min(3.98,m.glow)*64));
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setAttribute('tint',new T.Uint8BufferAttribute(this.tint,3,true));
    g.setAttribute('traits',new T.Uint8BufferAttribute(this.fx,4));
    g.setIndex(this.faces);g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
}

export class Atelier {
  private solid=new Batch();
  private clear=new Batch();
  private shadow=new Batch();
  private target(m:Pigment){
    return m.finish===Finish.glass||m.finish===Finish.flute||m.finish===Finish.railGlass
      ? this.clear : m.finish===Finish.shade||m.finish===Finish.halo ? this.shadow : this.solid;
  }
  get triangles(){return (this.solid.faces.length+this.clear.faces.length+this.shadow.faces.length)/3;}

  /** Indexed prop from offline authored geometry, in this atelier's local metres. */
  retailMesh(vertices: readonly V3[], normals: readonly V3[], indices: readonly number[], skin:Skin, origin:V3, yaw=0, chart?:readonly UV[]) {
    const m=colour(skin), buf=this.target(m), start=buf.pos.length/3;
    const c=Math.cos(yaw), s=Math.sin(yaw);
    for(let j=0;j<vertices.length;j++){
      const uv=chart?.[j];
      const [x,y,z]=vertices[j], [nx,ny,nz]=normals[j];
      buf.vertex([origin[0]+c*x+s*z,origin[1]+y,origin[2]-s*x+c*z],
        [c*nx+s*nz,ny,-s*nx+c*nz],uv?.[0]??0,uv?.[1]??0,m);
    }
    for(const i of indices)buf.faces.push(start+i);
  }

  quad(a:V3,b:V3,c:V3,d:V3,skin:Skin,uv:RectUV=uv1,normalA?:V3,normalB?:V3,normalC?:V3,normalD?:V3, chart?:readonly [UV,UV,UV,UV]) {
    const m=colour(skin),buf=this.target(m),i=buf.pos.length/3;
    // The end of a petal or folded fabric panel can taper to a point.
    // Use the other triangle when two corners coincide.
    let n=normalA??cross(delta(a,b),delta(a,d));
    if(!n[0]&&!n[1]&&!n[2]){
      n=cross(delta(a,b),delta(a,c));
      if(!n[0]&&!n[1]&&!n[2])n=cross(delta(a,c),delta(a,d));
      if(!n[0]&&!n[1]&&!n[2])return;
    }
    const o=normalB??n;
    if(chart){
      const [u,v,w,t]=chart;
      buf.vertex(a,n,u[0],u[1],m);buf.vertex(b,o,v[0],v[1],m);
      buf.vertex(c,normalC??o,w[0],w[1],m);buf.vertex(d,normalD??n,t[0],t[1],m);
    }else{
      buf.vertex(a,n,uv[0],uv[1],m);buf.vertex(b,o,uv[2],uv[1],m);
      buf.vertex(c,normalC??o,uv[2],uv[3],m);buf.vertex(d,normalD??n,uv[0],uv[3],m);
    }
    buf.faces.push(i,i+1,i+2,i,i+2,i+3);
  }
  block(bay:Bay,u:number,y:number,v:number,w:number,h:number,d:number,skin:Skin) {
    if(w<=0||h<=0||d<=0)return;
    const l=u-w/2,r=u+w/2,h0=y-h/2,h1=y+h/2,f=v-d/2,k=v+d/2;
    const a=locate(bay,l,h0,f),b=locate(bay,r,h0,f),c=locate(bay,r,h0,k),e=locate(bay,l,h0,k);
    const A:V3=[a[0],h1,a[2]],B:V3=[b[0],h1,b[2]],C:V3=[c[0],h1,c[2]],E:V3=[e[0],h1,e[2]];
    this.quad(b,a,A,B,skin,[0,0,w,h]);this.quad(e,c,C,E,skin,[0,0,w,h]);
    this.quad(a,e,E,A,skin,[0,0,d,h]);this.quad(c,b,B,C,skin,[0,0,d,h]);
    this.quad(A,E,C,B,skin,[0,0,d,w],up);this.quad(a,b,c,e,skin,[0,0,w,d],down);
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,skin:Skin,yaw=0) {
    this.block(axis(x,z,yaw),0,y,0,w,h,d,skin);
  }
  /** Positive v faces into a room. Front signs read from the negative-v side. */
  face(b:Bay,u:number,y:number,v:number,w:number,h:number,skin:Skin,uv:RectUV=[0,0,w,h],inside=false) {
    const l=u+(inside?-w:w)*.5,r=u*2-l,a=y-h/2,c=y+h/2;
    this.quad(locate(b,l,a,v),locate(b,r,a,v),locate(b,r,c,v),locate(b,l,c,v),skin,uv);
  }
  rug(b:Bay,u:number,y:number,v:number,w:number,d:number,skin:Skin,uv:RectUV=[0,0,w,d]) {
    const l=u-w/2,r=u+w/2,s=v-d/2,t=v+d/2;
    this.quad(locate(b,l,y,t),locate(b,r,y,t),locate(b,r,y,s),locate(b,l,y,s),skin,uv,up);
  }
  shade(b:Bay,u:number,y:number,v:number,w:number,d:number,strength=.36) {
    this.rug(b,u,y+.009,v,w,d,paint(0x27180f,Finish.shade,.9,0,strength),uv1);
  }
  halo(b:Bay,u:number,y:number,v:number,w:number,h:number,rgb:number,strength=.24) {
    this.face(b,u,y,v,w,h,paint(rgb,Finish.halo,.9,0,strength),uv1);
  }
  plane(outline:Ring,y:number,skin:Skin,holes:Ring[]=[],ceiling=false) {
    const m=colour(skin),buf=this.target(m),offset=buf.pos.length/3;
    const path=(r:Ring)=>r.map(([x,z])=>new T.Vector2(x,z));
    const outer=path(outline),voids=holes.map(path);
    const tris=T.ShapeUtils.triangulateShape(outer,voids);
    for(const ring of [outer,...voids])for(const p of ring)buf.vertex([p.x,y,p.y],ceiling?down:up,p.x,p.y,m);
    for(const [a,b,c] of tris)buf.faces.push(offset+a,offset+(ceiling?b:c),offset+(ceiling?c:b));
  }
  beam(a:V3,b:V3,w:number,h:number,skin:Skin,start=0) {
    const line=side([a[0],a[2]],[b[0],b[2]]);
    if(line.width<.0001){this.box(a[0],(a[1]+b[1])/2,a[2],w,Math.abs(a[1]-b[1]),h,skin);return;}
    const end=Math.hypot(line.width,b[1]-a[1])+start;
    const p=(v:number,t:number,pos:V3):V3=>[pos[0]-v*line.dz,pos[1]+t,pos[2]+v*line.dx];
    const l=-w/2,r=w/2,d=-h/2,u=h/2;
    const A=p(l,d,a),B=p(l,d,b),C=p(r,d,b),D=p(r,d,a);
    const E=p(l,u,a),F=p(l,u,b),G=p(r,u,b),H=p(r,u,a);
    this.quad(A,B,C,D,skin,[start,0,end,w]);this.quad(H,G,F,E,skin,[start,0,end,w]);
    this.quad(B,A,E,F,skin,[end,0,start,h]);this.quad(D,C,G,H,skin,[start,0,end,h]);
    this.quad(A,D,H,E,skin);this.quad(C,B,F,G,skin);
  }
  tube(a:V3,b:V3,r:number,skin:Skin,n=8,r1=r,closed=true) {
    const v=delta(a,b),dir=unit(...v),height=Math.hypot(...v);
    if(height<1e-6)return;
    const right=cross(dir,Math.abs(dir[1])>.95?[0,0,1]:up),front=cross(dir,right);
    const radial=(i:number):V3=>{
      const c=Math.cos(i*tau/n),s=Math.sin(i*tau/n);
      return [c*right[0]+s*front[0],c*right[1]+s*front[1],c*right[2]+s*front[2]];
    };
    const p=(a:V3,u:V3,r:number):V3=>[a[0]+u[0]*r,a[1]+u[1]*r,a[2]+u[2]*r];
    const m=colour(skin),buf=this.target(m),i0=buf.pos.length/3;
    for(let i=0;i<=n;i++) {
      const u=radial(i),k=(r-r1)/height;
      const normal=unit(u[0]+k*dir[0],u[1]+k*dir[1],u[2]+k*dir[2]);
      buf.vertex(p(a,u,r),normal,i*tau*r/n,0,m);buf.vertex(p(b,u,r1),normal,i*tau*r/n,height,m);
      if(i<n){const j=i0+2*i;buf.faces.push(j,j+2,j+3,j,j+3,j+1);}
    }
    if(!closed)return;
    for(const top of [true,false]){
      const start=buf.pos.length/3,normal:V3=top?dir:[-dir[0],-dir[1],-dir[2]];
      for(let i=0;i<n;i++) {
        const u=radial(top?i:-i);
        buf.vertex(p(top?b:a,u,top?r1:r),normal,u[0],u[2],m);
        if(i>1)buf.faces.push(start,start+i-1,start+i);
      }
    }
  }
  round(x:number,y:number,z:number,r:number,h:number,skin:Skin,n=16,rTop=r) {
    this.tube([x,y-h/2,z],[x,y+h/2,z],r,skin,n,rTop);
  }
  oval(x:number,y:number,z:number,rx:number,ry:number,rz:number,skin:Skin,n=8,rings=5,angle=0){
    const m=colour(skin),buf=this.target(m),i0=buf.pos.length/3;
    const c=Math.cos(angle),s=Math.sin(angle);
    for(let j=0;j<=rings;j++){
      const t=Math.PI*(j/rings-.5),a=Math.cos(t),b=Math.sin(t);
      for(let i=0;i<n;i++){
        const u=a*Math.cos(i*tau/n),v=a*Math.sin(i*tau/n);
        buf.vertex([x+rx*u*c+rz*v*s,y+ry*b,z+rz*v*c-rx*u*s],
          unit(u/rx*c+v/rz*s,b/ry,v/rz*c-u/rx*s),i/n,j/rings,m);
        if(j===rings)continue;
        const k=i0+j*n+i,q=i0+j*n+(i+1)%n;
        if(j>0)buf.faces.push(k,k+n,q);
        if(j<rings-1)buf.faces.push(q,k+n,q+n);
      }
    }
  }
  emit(parent:T.Object3D,studio:Studio,name:string,placements?:T.Matrix4[]) {
    const out=new T.Group();
    out.name=name;
    for(const key of ['solid','shadow','clear'] as const){
      const b=this[key];
      if(!b.faces.length)continue;
      const g=b.geometry();
      let mesh:T.Mesh;
      if(placements?.length){
        const inst=new T.InstancedMesh(g,studio[key],placements.length);
        placements.forEach((m,i)=>inst.setMatrixAt(i,m));
        inst.computeBoundingSphere();mesh=inst;
      }else mesh=new T.Mesh(g,studio[key]);
      mesh.name=name+'-'+key;mesh.layers.enable(GALLERY_LAYER);
      mesh.renderOrder=key==='solid'?0:key==='shadow'?1:2;
      out.add(mesh);
      this[key]=new Batch();
    }
    parent.add(out);
    return out;
  }
}
export function discardBatch(group:T.Object3D) {
  group.removeFromParent();
  group.traverse(n=>{
    if(n instanceof T.InstancedMesh)n.dispose();
    if(n instanceof T.Mesh&&!n.userData.centreShared)n.geometry.dispose();
  });
  group.clear();
}
export { point };
