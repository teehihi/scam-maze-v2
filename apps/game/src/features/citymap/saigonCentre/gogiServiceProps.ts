import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { Finish, locate, paint, porcelain, type Atelier, type RectUV, type Skin, type V3 } from './atelier';
import { form } from './forms';
import type { Bay } from './geometry';

type Ring = readonly [height: number, radius: number];
export const gogiSauces = [
  { radius: .031, height: .163, tone: 0x673127, cap: 0x332928, fill: .118 },
  { radius: .032, height: .148, tone: 0xa3442e, cap: 0x712e25, fill: .092 },
  { radius: .029, height: .174, tone: 0xad8246, cap: 0x3c362d, fill: .121 },
] as const;
export const gogiBeverages = [
  { height: .219, radius: .028, tone: 0x4b6341, cap: 0x364332, can: false },
  { height: .131, radius: .031, tone: 0xcc8643, cap: 0xa5a59d, can: true },
  { height: .235, radius: .029, tone: 0x8aafbf, cap: 0xcee0e2, can: false },
  { height: .121, radius: .03, tone: 0x8e3a33, cap: 0xa5a59d, can: true },
  { height: .223, radius: .025, tone: 0x507564, cap: 0x355e4e, can: false },
] as const;

// Smooth radial walls, curved shoulders, heel and ferrule. An explicit
// normal per ring prevents sixteen evenly spaced plastic highlights.
function lathe(a: Atelier, b: Bay, u: number, y: number, v: number,
  profile: readonly Ring[], material: Skin, segments = 24, cap = false) {
  function point(r: Ring, i: number) {
    const t = i * Math.PI * 2 / segments;
    return locate(b, u + Math.cos(t) * r[1], y + r[0], v + Math.sin(t) * r[1]);
  }
  function normal(j: number, i: number): V3 {
    const l = profile[Math.max(0, j - 1)], h = profile[Math.min(profile.length - 1, j + 1)];
    const t = i * Math.PI * 2 / segments;
    const slope = l[1] - h[1], dy = h[0] - l[0];
    const length = Math.hypot(slope, dy) || 1;
    const x = dy * Math.cos(t) / length, z = dy * Math.sin(t) / length;
    return [b.dx * x - b.dz * z, slope / length, b.dz * x + b.dx * z];
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const k = i + 1, l = profile[j], h = profile[j + 1];
    a.quad(point(l,k),point(l,i),point(h,i),point(h,k),material,
      [k / segments,l[0],i / segments,h[0]],normal(j,k),normal(j,i),normal(j+1,i),normal(j+1,k));
  }
  if (cap) {
    const r = profile[profile.length - 1];
    const rim = Array.from({length:segments},(_,i): [number,number] => {
      const p=point(r,i); return [p[0],p[2]];
    });
    a.plane(rim,y+r[0],material);
  }
}

const print = paint(0xffffff,Finish.gogiPropPaper,.78);
const neutralMetal = paint(0xb0afaa,Finish.brushedBand,.52,.62);
const gasket = paint(0x252525,Finish.gogiPanel,.86);

function rect(i: number): RectUV {
  const col=i%4, row=Math.floor(i/4);
  return [(col*128+4)/512,1-((row+1)*128-4)/256,((col+1)*128-4)/512,1-(row*128+4)/256];
}

function band(a: Atelier,b: Bay,u: number,y: number,v: number,
  radius: number,base: number,height: number,index: number,rotation: number,wrap = 1.83) {
  const [x0,y0,x1,y1]=rect(index);
  const at=(i:number,h:number) => {
    const t=rotation+(i/12-.5)*wrap;
    return locate(b,u+Math.cos(t)*radius,y+h,v+Math.sin(t)*radius);
  };
  const n=(i:number): V3 => {
    const t=rotation+(i/12-.5)*wrap,x=Math.cos(t),z=Math.sin(t);
    return [b.dx*x-b.dz*z,0,b.dz*x+b.dx*z];
  };
  for(let j=0;j<12;j++) {
    const k=j+1;
    a.quad(at(k,base),at(j,base),at(j,base+height),at(k,base+height),print,
      [x1-(x1-x0)*k/12,y0,x1-(x1-x0)*j/12,y1],n(k),n(j),n(j),n(k));
  }
}

export function gogiPropPrint() {
  const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=256;
  const c=canvas.getContext('2d')!;
  const copy = [
    ['TƯƠNG','ĐẬU NÀNH','#e8cf9c','#73332d'],
    ['SỐT','ỚT NƯỚNG','#ecd2a4','#8a3527'],
    ['DẦU','MÈ RANG','#e9d69a','#5c4e2e'],
    ['TRÀ','LÚA MẠCH','#d6c68e','#374c31'],
    ['SODA','QUÝT','#e9b568','#77402d'],
    ['NƯỚC','TINH KHIẾT','#dce8e8','#345a73'],
    ['SODA','MẬN','#d3a39b','#672e38'],
    ['TRÀ','XANH','#d4dfbd','#315449'],
  ];
  for(let i=0;i<copy.length;i++) {
    const [title,sub,paper,ink]=copy[i],x=128*(i%4),y=128*Math.floor(i/4);
    c.fillStyle=paper;c.fillRect(x,y,128,128);
    c.fillStyle=ink;c.fillRect(x+5,y+5,118,18);c.fillRect(x+5,y+104,118,19);
    c.textAlign='center';c.font='bold 25px sans-serif';c.fillText(title,x+64,y+55,100);
    c.font='bold 14px sans-serif';c.fillText(sub,x+64,y+79,101);
    c.fillRect(x+35,y+89,58,2);
    c.fillStyle=paper;c.font='9px sans-serif';c.fillText(i<3?'BẾP · SAIGON':'ĐỒ UỐNG',x+64,y+117,90);
  }
  const t=new CanvasTexture(canvas);
  t.name='GoGi · service prop labels';
  t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.anisotropy=4;
  return t;
}

export function sauceBottle(a: Atelier,b: Bay,u: number,y: number,v: number,i: number) {
  const {radius:r,height:h,cap,fill,tone}=gogiSauces[i];
  const body=paint(tone,Finish.gogiVessel,.49);
  const trim=paint(cap,Finish.gogiPanel,.67);
  a.shade(b,u,y-.008,v,r*2.46,r*2.55,.47);
  lathe(a,b,u,y,v,[[.002,r*.81],[.004,r*.94],[.009,r],[.071,r],
    [fill,r],[h-.039,r*.986],[h-.028,r*.89],[h-.02,r*.68],[h-.017,r*.51]],body);
  // The seam below the cap is the neck mould, not a second lid.
  lathe(a,b,u,y,v,[[h-.020,r*.51],[h-.019,r*.68],[h-.015,r*.72],
    [h-.006,r*.72],[h-.004,r*.64],[h-.003,r*.46]],trim,28,true);
  const tip=paint(0xd6cfbb,Finish.gogiVessel,.65);
  lathe(a,b,u,y,v,[[h-.004,r*.33],[h+.001,r*.32],[h+.013,r*.176],
    [h+.019,r*.145],[h+.02,r*.095],[h+.017,r*.074]],tip,24,true);
  for(let k=0;k<18;k++) {
    const t=k*Math.PI/9;
    const p=(dh:number) => locate(b,u+Math.cos(t)*r*.719,y+h+dh,v+Math.sin(t)*r*.719);
    a.tube(p(-.014),p(-.007),.00055,trim,4);
  }
  band(a,b,u,y,v,r+.00065,.036,.053,i,-Math.PI*.5+.21*(i-1),2.28);
  // A faint transparent-looking fold at the body seal, not a metal ring.
  lathe(a,b,u,y,v,[[.014,r+.00028],[.015,r+.0003]],
    paint(tone,Finish.gogiVessel,.64));
}

export function coolerDrink(a:Atelier,b:Bay,u:number,y:number,v:number,row:number,column:number) {
  const {radius:r,height:h,tone,cap,can}=gogiBeverages[row];
  const mat=paint(tone,Finish.gogiVessel,can?.47:.40,can?.22:0);
  if(can){
    lathe(a,b,u,y,v,[[.002,r*.85],[.004,r*.91],[.011,r],[h-.009,r],
      [h-.004,r*.92],[h-.002,r*.91]],mat);
    a.round(...locate(b,u,y+h-.001,v),r*.915,.003,neutralMetal,24);
    a.round(...locate(b,u,y+.003,v),r*.895,.003,neutralMetal,24);
    a.oval(...locate(b,u+.005,y+h+.001,v-.003),.006,.0016,.0032,gasket,12,5);
  }else{
    const t=paint(cap,Finish.gogiPanel,.62);
    lathe(a,b,u,y,v,[[.002,r*.75],[.005,r*.93],[.017,r],[.061,r],[h-.087,r],
      [h-.074,r*.97],[h-.063,r*.86],[h-.053,r*.67],[h-.044,r*.49],[h-.016,r*.49]],mat);
    a.round(...locate(b,u,y+h-.012,v),r*.61,.004,t,24);
    lathe(a,b,u,y,v,[[h-.011,r*.57],[h-.008,r*.64],[h-.002,r*.64],[h,r*.53]],t,24,true);
  }
  band(a,b,u,y,v,r+.00052,can?.025:.047,can?.072:.068,3+row,-Math.PI*.5+(column%3-1)*.11,2.8);
}

export function napkinBox(a:Atelier,b:Bay,u:number,y:number,v:number) {
  // Round, low ABS shell with an actual cut-out and folded removable top
  // tissue. The visible slot does not sit on top of a second solid lid.
  const shell=paint(0x393836,Finish.gogiPanel,.8), paper=paint(0xf2ede0,Finish.gogiPaper,.91);
  const lx=.117,lz=.071,h=.089;
  form(a,b,u,y,v,[[.002,lx-.011,lz-.008],[.008,lx-.004,lz-.002],
    [.018,lx,lz],[h-.009,lx,lz],[h,lx-.008,lz-.007]],shell,28,.25,false);
  const outline=Array.from({length:28},(_,i):[number,number]=>{
    const t=i*Math.PI/14, p=(x:number)=>Math.sign(x)*Math.pow(Math.abs(x),.25);
    const [x,,z]=locate(b,u+(lx-.008)*p(Math.cos(t)),y+h,v+(lz-.007)*p(Math.sin(t)));
    return [x,z];
  });
  const slot=[[-.081,-.009],[.081,-.009],[.081,.009],[-.081,.009]].map(([x,z]):[number,number]=>{
    const p=locate(b,u+x,y+h,v+z);return [p[0],p[2]];
  });
  a.plane(outline,y+h,shell,[slot]);
  a.block(b,u,y+h-.014,v,.171,.006,.022,gasket);
  for(const k of [-1,1]) a.block(b,u,y+h-.005,v+k*.01,.166,.008,.004,shell);
  for(const k of [-1,1]) a.block(b,u+k*(lx-.021),y+.003,v,.017,.006,lz*1.35,gasket);
  a.shade(b,u,y-.008,v,.257,.163,.57);
  const tissue=(i:number,j:number):V3=>{
    const x=i/12*2-1,f=j/7,edge=Math.pow(Math.abs(x),2.6);
    return locate(b,u+x*(.073-.014*f)-.008*f,y+h-.008+(.045-.018*edge)*f+.004*Math.sin(7*x)*f,
      v+.004*Math.sin(x*8)*(.36+.64*f)+.017*f*f);
  };
  for(let j=0;j<7;j++) for(let i=0;i<12;i++){
    const x=tissue(i,j),b0=tissue(i+1,j),c=tissue(i+1,j+1),d=tissue(i,j+1);
    a.quad(x,b0,c,d,paper);a.quad(b0,x,d,c,paper);
  }
}

export function serviceDishes(a:Atelier,b:Bay,u:number,y:number,v:number,count:number,r:number) {
  a.shade(b,u,y-.008,v,r*2.09,r*2.09,.42);
  for(let j=0;j<count;j++){
    const h=y+j*.018;
    lathe(a,b,u,h,v,[[.002,r*.60],[.004,r*.66],[.01,r*.79],[.017,r*.989],[.02,r],
      [.022,r*.98],[.019,r*.905],[.011,r*.62]],porcelain,32,j===count-1);
  }
}

export function serviceBin(a:Atelier,b:Bay,u:number,y:number,v:number,tint:number) {
  const skin=paint(tint,Finish.gogiPanel,.83);
  const profile=[[.003,.094,.153],[.013,.097,.155],[.125,.112,.171],
    [.134,.117,.176],[.143,.117,.176],[.144,.108,.166],[.129,.105,.164],[.018,.088,.146]] as const;
  form(a,b,u,y,v,profile,skin,24,.28,false);
  a.block(b,u,y+.018,v,.173,.004,.287,skin);
  a.block(b,u,y+.113,v-.176,.101,.019,.009,gasket);
}
