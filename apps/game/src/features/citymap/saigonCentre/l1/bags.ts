import { axis, Finish, paint, steel, type Atelier, type Skin, type V3 } from '../atelier';
import type { Joinery } from '../casework';
import type { Bay } from '../geometry';
import { form } from '../forms';
import { ring } from './turned';
import { decimillimetres as unpack, pattern } from './patterns';
import satchel from './satchel.json';
import shopper from './shopper.json';
import traveller from './traveller.json';

const origin=axis(0,0);
const scale=(p:V3,x:number,y:number,z:number):V3=>[p[0]+x,p[1]+y,p[2]+z];
const gilt=steel(0xcfa761,.209), silver=steel(0xc3bfba,.223), buckle=steel(0x986b3f,.251);
const suede=paint(0x302421,Finish.fabric,.827);
const flax=paint(0xe2c193,Finish.fabric,.609);
const ivory=paint(0xf9ebce,Finish.ceramic,.308);
const chestnut=paint(0x512c22,Finish.calf,.419,.07);
const dye=[0x814023,0x2c4e40,0x46232a,0xc2a177,0x2a2322,0x903227,0xb56c40,0x3c302b,0xecdec1];
const facing=([x,y,z]:V3):V3=>[x,z,-y];

function seam(a:Atelier,curve:V3[],r:number,skin:Skin){
  for(let k=1;k<curve.length;k++)a.tube(curve[k-1],curve[k],r,skin,6,r,false);
}

function backstitch(a:Atelier,curve:V3[],skin:Skin){
  for(let k=1;k<curve.length;k++){
    const [x,y,z]=curve[k-1],[u,h,v]=curve[k];
    const dx=u-x,dy=h-y,dz=v-z;
    const n=Math.max(1,Math.round(Math.hypot(dx,dy,dz)/.007));
    const point=(t:number):V3=>[x+t*dx/n,y+t*dy/n,z+t*dz/n];
    for(let j=0;j<n;j++)a.tube(point(j+.07),point(j+.78),.00056,skin,4,.00056,false);
  }
}

function handle(a:Atelier,p:V3,q:V3,side:number,height:number,trim:Skin,edge:Skin){
  const start:V3=[p[0]*.852,p[1]+.009,p[2]+side*.003];
  const end:V3=[q[0]*.852,q[1]+.009,q[2]+side*.003];
  const loop=(k:number):V3=>{
    const t=Math.PI*k/26;
    return [(start[0]+end[0])*.5-(end[0]-start[0])*.5*Math.cos(t),
      start[1]+height*Math.max(0,Math.sin(t))**.796+(end[1]-start[1])*k/26,
      start[2]+(end[2]-start[2])*k/26-side*.021*Math.sin(t)];
  };
  const grip=Array.from({length:27},(_,i)=>loop(i));
  seam(a,grip,.0075,trim);
  backstitch(a,grip.map(p=>scale(p,0,-.001,side*.0074)),flax);
  for(const at of [start,end]){
    ring(a,scale(at,0,-.005,0),.011,.0022,.002,edge,20,facing);
    const belt=scale(at,0,-.015,side*.0015);
    const lower=scale(belt,Math.sign(at[0])*.005,-.049,side*.0095);
    a.tube(belt,lower,.008,trim,10,.011);
    for(const y of [-.004,-.031]){
      const u=scale(belt,Math.sign(at[0])*.003,y,side*(.009-y*.25));
      a.oval(...u,.0026,.0026,.0022,edge,10,6);
    }
  }
}

function flap(a:Atelier,w:number,base:number,top:number,front:number,depth:number,skin:Skin,trim:Skin){
  const row=(j:number,i:number):V3=>{
    const t=i/30*2-1,h=j/10;
    const sag=.016*(1-t*t);
    return [w*t*(.905+.057*h),base+(top-base)*h-sag*(1-h),
      -front-(depth-front)*(1-h)+(h>.79?.013*((h-.79)/.21)**2:0)+.004*t*t];
  };
  for(let j=0;j<10;j++)for(let i=0;i<30;i++)a.quad(row(j,i+1),row(j,i),row(j+1,i),row(j+1,i+1),skin);
  const lip=Array.from({length:31},(_,i)=>row(0,i));
  seam(a,lip,.0023,trim);
  backstitch(a,lip.map(p=>scale(p,0,.005,-.0016)),flax);
  for(const i of [0,30])seam(a,Array.from({length:11},(_,j)=>row(j,i)),.0018,trim);
  a.box(0,base-.009,-depth-.003,.055,.027,.005,trim);
  a.box(0,base-.009,-depth-.0066,.047,.019,.003,gilt);
  a.box(0,base-.009,-depth-.009,.033,.009,.002,suede);
  a.oval(0,base-.009,-depth-.012,.011,.004,.0033,gilt,16,7);
}

function overnight(a:Atelier,leather:Skin,edge:Skin){
  for(const s of [-1,1]){
    const loop:V3[]=[];
    for(let i=0;i<=23;i++){
      const f=i*Math.PI/23;
      const c=Math.sin(f),z=-.086*Math.cos(f);
      loop.push([s*.102,.048+.149*Math.pow(Math.max(0,c),.72),z*(1-.27*c)]);
    }
    const front:V3=[s*.102,.014,-.084],rear:V3=[s*.102,.014,.084];
    const track=[front,...loop,rear];
    seam(a,track,.0092,leather);
    for(const k of [-1,1])backstitch(a,track.map(p=>scale(p,.006*k,.004,Math.sign(p[2])*.0068)),flax);
    a.box(s*.102,.093,-.088,.023,.028,.005,gilt);
    a.box(s*.102,.093,-.091,.017,.019,.002,leather);
    a.oval(s*.102,.096,-.093,.0026,.0038,.0015,edge,8,4);
  }
}

function makeBag(a:Atelier,v:number){
  const sku=v%3, weekend=sku===2, tote=sku===1;
  const model=weekend?traveller:tote?shopper:satchel;
  const skin=paint(dye[v],Finish.calf,.436-.041*(v%4),.054);
  const edge=v===4||v===7?silver:gilt;
  const trim=v===0||v===1||v===4||v===7?skin:chestnut;
  const {halfDepth:d,halfWidth:w,height:h}=model;
  pattern(a,model.body,skin);
  for(const hem of model.hems)seam(a,hem.map(unpack),.0023,trim);
  const [low,sewing,rim]=model.outline.map(line=>line.map(unpack));
  seam(a,low,.0023,trim);
  seam(a,rim,.00255,trim);
  backstitch(a,sewing,v===4||v===3?chestnut:flax);
  const shoulders=model.shoulders.map(unpack);
  for(const [row,side] of [[0,-1],[2,1]]){
    handle(a,shoulders[row],shoulders[row+1],side,tote?.133:weekend?.108:.096,trim,edge);
    for(const end of [-1,1])a.round(end*w*.647,.003,side*d*.643,.006,.006,buckle,9);
  }
  if(weekend)overnight(a,trim,edge);
  if(v===0||v===3||v===6)flap(a,w,h*.6,h+.005,d*.683,d*.93,skin,trim);
  else{
    const ht=weekend?.127:tote?.163:.139;
    const loc=weekend?-.062:tote?-.063:-.064;
    a.box(0,ht,loc,.052,.017,.004,edge);
    a.box(0,ht,loc-.0025,.047,.013,.002,trim);
    a.box(0,ht,loc-.004,.028,.004,.0018,edge);
    for(const k of [-1,1])a.oval(k*.019,ht,loc-.0042,.0016,.0016,.001,ivory,7,4);
  }
  // The central zip follows the arch between the folded end gussets.
  const zip:V3[]=Array.from({length:40},(_,i)=>{
    const f=i/19.5-1;
    const height=rim[75][1]-(weekend?.014:.006)*Math.pow(f,4);
    return [w*.762*f,height+.0007,0];
  });
  const deck=rim[75][1]-.004;
  form(a,origin,0,0,0,[[deck-.003,w*.787,d*.43],[deck,w*.785,d*.423]],suede,28,.444);
  seam(a,zip,.0033,trim);
  backstitch(a,zip.map(p=>scale(p,0,.004,0)),edge);
  const pull=zip[35];
  a.tube(pull,scale(pull,.013,.003,-.016),.002,edge,8);
  a.box(pull[0]+.012,pull[1]+.003,-.021,.008,.003,.016,edge,-.214);
  // Keep the penumbra close to the bottom panel, then seat the four feet.
  a.shade(origin,0,-.0082,-.001,w*2.53,d*2.99,.272);
  a.shade(origin,0,-.0081,0,w*2.117,d*2.23,.454);
  for(const k of [-1,1])for(const j of [-1,1])
    a.shade(origin,k*w*.647,-.0079,j*d*.643,.036,.037,.593);
}

export function atelierBags(c:Joinery,b:Bay,x:number,y:number,v:number,width:number,key:number){
  const id=c.s.id;
  const capsules=id==='L1-08'?[1,3,2,0,6,4,5,8,7]:id==='L1-03'?[5,0,3,4,8,6,2,1,7]:[4,1,7,5,3,2,0,8,6];
  const count=width<.8?1:width>1.27?3:2, step=width/count;
  for(let i=0;i<count;i++){
    const variant=capsules[(key*2+i)%capsules.length];
    const size=Math.min(1,step/.474)*(variant%3===1?.923:.995);
    const u=x+(i-(count-1)/2)*step;
    c.put('L1 leather pattern '+variant,a=>makeBag(a,variant),b,u,y,v,size,size,size,
      -.138*Math.sin(variant*3.77)+.115*u);
  }
}
