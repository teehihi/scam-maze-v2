// cd apps/game && node --experimental-strip-types scripts/bakeAvenueBark.ts
// A seamless 1.35 m × 2.1 m patch. Colour and relief use the same plates,
// longitudinal splits and occasional colonies of grey-green lichen.
import { createHash } from "node:crypto";
import { writeLightAtlas } from "./writeLightAtlas.ts";

const size=512;
const wrap=(x:number,p:number)=>((x%p)+p)%p;
const saturate=(v:number)=>Math.max(0,Math.min(1,v));

function lattice(x:number,y:number,seed:number) {
  let h=Math.imul(x,382717)+Math.imul(y,731569)+Math.imul(seed,1005491);
  h=Math.imul(h ^ h >>> 16,0x7feb352d);
  h=Math.imul(h ^ h >>> 15,0x846ca68b);
  return ((h ^ h >>> 16)>>>0)/4294967296;
}

function noise(u:number,v:number,w:number,h:number,seed=1) {
  const x=wrap(u*w,w),y=wrap(v*h,h);
  const i=Math.floor(x),j=Math.floor(y);
  const s=x-i,t=y-j,a=s*s*(3-2*s),b=t*t*(3-2*t);
  const row=(k:number)=>(1-a)*lattice(i,k,seed)+a*lattice((i+1)%w,k,seed);
  return (1-b)*row(j)+b*row((j+1)%h);
}

function rim(u:number,v:number,w:number,h:number) {
  const x=wrap(u*w,w),y=wrap(v*h,h);
  const i=Math.floor(x),j=Math.floor(y);
  let d1=10,d2=10,value=0;
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++) {
    const p=wrap(a,w),q=wrap(b,h);
    const dx=a+.12+.76*lattice(p,q,31)-x,dy=b+.12+.76*lattice(p,q,53)-y;
    const d=dx*dx+dy*dy;
    if(d<d1){d2=d1; d1=d; value=lattice(p,q,49);}
    else if(d<d2)d2=d;
  }
  return {gap:Math.sqrt(d2)-Math.sqrt(d1),value};
}

const rgb=Buffer.alloc(3*size*size),heights=new Float32Array(size*size);
for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=i/size,v=j/size;
  const coarse=noise(u,v,6,7),rind=noise(u,v,36,41),pore=noise(u,v,128,163);
  const x=u+.059*coarse+.017*noise(u,v,22,19)+.006*rind+.005*pore;
  const y=v+.036*noise(u,v,14,12)+.013*pore;
  const plate=rim(x,y,19,7);
  const hairline=rim(x,y,43,17);
  const chink=(1-saturate(plate.gap*5.2))**2;
  const split=(1-saturate(hairline.gap*3.5))**2;
  const grain=noise(x,y,98,21,27),thread=noise(x,y,238,47);
  const dust=lattice(i,j,119);
  const relief=.38*plate.value+.45*grain+.21*thread+.2*rind+.19*pore+.13*dust
    -chink*(.54+.35*coarse)-split*.32;
  const crust=saturate((.52*noise(x,y,11,13,17)+.22*rind+.19*pore+.07*dust-.632)*10);
  const dark=.85+.32*noise(u,v,5,3,42);
  const colour=dark*(61+49*relief+11*thread+23*(dust-.5));
  const k=j*size+i;
  heights[k]=relief*.006+crust*.002;
  rgb[k*3]=Math.round(colour+20*crust);
  rgb[k*3+1]=Math.round(colour*.86+40*crust+8*coarse);
  rgb[k*3+2]=Math.round(colour*.73+34*crust+9*rind);
}
const normalSize=size/2;
const normals=Buffer.alloc(normalSize*normalSize*3);
function height(x:number,y:number) {
  const i=2*wrap(x,normalSize)+2*size*wrap(y,normalSize);
  return .25*(heights[i]+heights[i+1]+heights[i+size]+heights[i+size+1]);
}
for(let j=0;j<normalSize;j++)for(let i=0;i<normalSize;i++){
  const dx=(height(i-1,j)-height(i+1,j))*normalSize/(2*1.35);
  const dy=(height(i,j+1)-height(i,j-1))*normalSize/(2*2.1);
  const m=127.5/Math.hypot(dx,dy,1);
  const k=3*(j*normalSize+i);
  normals[k]=Math.round(127.5+m*dx);
  normals[k+1]=Math.round(127.5+m*dy);
  normals[k+2]=Math.round(127.5+m);
}
const fingerprint=createHash("sha256").update(rgb).update(normals).digest("hex");
const base="public/assets/testbus/ow/images/drive-look/avenue-bark";
writeLightAtlas(base+".png",rgb,size,fingerprint);
writeLightAtlas(base+"-normal.png",normals,normalSize,fingerprint);
