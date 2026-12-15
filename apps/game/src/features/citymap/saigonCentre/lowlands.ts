import { type Atelier, Finish, axis, light, locate, paint, steel, veneer } from './atelier';
import { form, leaf } from './forms';
import { rotated, type Item } from './fit';
import type { Joinery } from './casework';
import type { Bay } from './geometry';
import type { Deck } from './plan';
import type { Space } from './programme';
import type { Mill } from './studio';

export const lowlandsUnit = 'B2-30';
export const lowlandsName = 'LOWLANDS COFFEE';
const maroon = paint(0x702129, Finish.enamel, .52);
const border = steel(0xb19060, .43);
const wood = veneer(0x855635);
export const lowlandsBarWood = veneer(0x593727);
export const lowlandsBarTrim = veneer(0x8a5739);
const ceiling = paint(0x1c1b1a, Finish.enamel, .79);
const rail = steel(0x232825,.55);
const panels = [0xb78340,0xca984f,0xb58846,0xdaac61,0xc2914b].map(veneer);
const paper = paint(0xe9d3ac, Finish.enamel, .67);
const warm = light(0xffeed0, .94);
const cream = 0xffebc8;

/** An original rice-field badge, using stepped plots instead of the real cafe's mountain emblem. */
export function lowlandsMark(a:Atelier,b:Bay,u:number,y:number,v:number,size:number) {
  a.face(b,u,y,v,size,size,maroon);
  const profile=(x:number,h:number)=>locate(b,u+size*x,y+size*h,v-.001);
  for (let j=0;j<3;j++) {
    const bottom=-.29+j*.18, x=-.35+.047*j;
    const p=profile(x,bottom),q=profile(.34,bottom+.08),r=profile(.34,bottom+.146),s=profile(x,bottom+.068);
    a.quad(p,q,r,s,warm);
  }
  a.quad(profile(.085,.254),profile(.17,.166),profile(.255,.254),profile(.17,.341),warm);
}
function lockup(a:Atelier,b:Bay,u:number,y:number,v:number,w:number,h:number,mill:Mill){
  lowlandsMark(a,b,u-w*.375,y,v-.002,h*.73);
  mill.print.sign(a,b,u+w*.088,y+.009,v-.004,w*.77,h*.61,lowlandsName,cream,3,.71);
}

/** The two fascia runs meet over the in-bay seating, not over the public landing. */
export function lowlandsFront(a:Atelier,d:Deck,s:Space,mill:Mill){
  const {front:b,width,depth}=s;
  const top=d.soffit-.065, join=width*.5-.09;
  const edge=rotated(b,-join,depth*.376,depth*.75,Math.PI/2);
  const front=rotated(b,0,.14,width-.18);
  const canopyV=depth*.493;
  a.block(b,0,top-.102,canopyV,width-.18,.176,depth-.23,ceiling);
  function wrap(side:Bay, outward:number) {
    const w=side.width,n=Math.ceil(w/.122);
    a.block(side,0,top-.278,0,w,.422,.22,rail);
    for(let j=0;j<n;j++){
      const u=(j-(n-1)/2)*w/n;
      a.block(side,u,top-.272,outward*.114,w/n-.009,.36,.023,panels[(j*7+Math.floor(j/5))%panels.length]);
    }
    a.block(side,0,top-.482,0,w,.048,.237,rail);
  }
  wrap(front,-1);
  wrap(edge,1);
  const sideSign=rotated(b,-join,2.42,3.55,-Math.PI/2);
  a.block(sideSign,0,top-.514,-.13,3.37,.544,.101,maroon);
  mill.print.sign(a,sideSign,0,top-.503,-.185,3.20,.39,lowlandsName,cream,3,.88);
  const discU=.89, discY=top-.999, discV=.258;
  for(const k of [-1,1])a.tube(locate(b,discU+k*.212,discY+.366,discV),locate(b,discU+k*.212,top-.46,discV),.012,rail,7);
  for (const [r,z,tone] of [[.374,discV,rail],[.352,discV-.020,warm],[.335,discV-.029,maroon]] as const)
    a.tube(locate(b,discU,discY,z),locate(b,discU,discY,z-.016),r,tone,32);
  // The round red lightbox carries our stepped river fields, not a real mountain mark.
  lowlandsMark(a,b,discU,discY+.02,discV-.048,.279);
  mill.print.sign(a,b,discU,discY+.222,discV-.049,.509,.099,'LOWLANDS',cream,3,.86);
  mill.print.sign(a,b,discU,discY-.184,discV-.049,.464,.108,'COFFEE',cream,3,.86);
  for(let j=0;j<6;j++){
    const v=.8+j*1.89;
    a.block(b,0,top-.212,v,width-.26,.089,.092,rail);
    for(const k of [-1,1]){
      const [x,h,z]=locate(b,k*(1.09+(j%2)*.87),top-.287,v-.10);
      a.round(x,h,z,.088,.021,warm,12);
      a.halo(b,k*1.96,top-.316,v,.35,.12,0xf5d29a,.089);
    }
  }
}

export function lowlandsFence(a:Atelier,i:Item,y:number,close:boolean){
  const {b,depth}=i,w=b.width;
  const panel=w>3?w*.68:w*.64;
  const boxW=w-panel-.057, u=(w-boxW)*.5;
  a.block(b,u,y+.203,0,boxW,.409,depth-.016,rail);
  a.block(b,u,y+.410,0,boxW-.042,.014,depth-.052,paint(0x2d2015,Finish.stone,.9));
  const x=-(w-panel)*.5;
  for(const h of [.071,.797])a.block(b,x,y+h,0,panel,.038,.039,rail);
  for(const k of [-1,1]){
    a.block(b,x+k*(panel*.5-.024),y+.43,0,.038,.764,.054,rail);
  }
  const bays=Math.max(2,Math.floor(panel/.54));
  for(let j=0;j<bays;j++){
    const u=x+(j-(bays-1)*.5)*panel/bays;
    for(const s of [-1,1])a.tube(locate(b,u-s*panel/bays*.37,y+.092,0),locate(b,u+s*panel/bays*.37,y+.777,0),.014,rail,5);
  }
  if (!close) return;
  const count=Math.max(3,Math.ceil(boxW/.19));
  const greens=[0x355735,0x4d6b38,0x244638,0x6b8248].map(c=>paint(c,Finish.enamel,.61));
  for(let j=0;j<count;j++){
    const x=u+(j-(count-1)*.5)*(boxW-.09)/count;
    const v=(j%2-.5)*.11;
    for(let k=0;k<7;k++){
      const angle=j*2.14+k*2.38;
      leaf(a,b,x,y+.42,v,.142+(k%3)*.041,.047,.116+(j%4)*.052,.028,angle,greens[(j+k)%4]);
    }
  }
}

const cafeRoot = axis(0,0);
export function lowlandsChair(a:Atelier,n:number){
  const frame=lowlandsBarWood, cloth=paint([0x9a4c34,0x85734b,0x5c583b][n%3],Finish.fabric,.84);
  for(const k of [-1,1])for(const j of [-1,1])
    a.tube([k*.194,.012,j*.195],[k*.170,.432,j*.171],.021,frame,7,.024);
  a.box(0,.408,0,.417,.067,.404,frame);
  form(a,cafeRoot,0,0,0,[[.427,.204,.196],[.459,.224,.214],[.487,.208,.197]],cloth,12,.52);
  for(const k of [-1,1]){
    a.tube([k*.173,.421,.178],[k*.196,.843,.245],.023,frame,7);
    a.tube([k*.195,.840,.244],[k*.152,.900,.245],.022,frame,7);
  }
  form(a,cafeRoot,0,0,.224,[[.558,.160,.038],[.596,.192,.041],[.801,.200,.048],[.855,.161,.043]],cloth,12,.60);
  a.tube([-.154,.897,.245],[.154,.897,.245],.020,frame,7);
}

export function lowlandsMenu(a:Atelier,b:Bay,y:number,depth:number,side:number,mill:Mill){
  const v=-depth*.47,top=y+2.80;
  const menus=[
    [['CÀ PHÊ PHIN','Phin đen đá','Phin sữa đá','Bạc xỉu'],['ĐÁ XAY','Cà phê đá xay','Trà xanh đá xay','Sô-cô-la đá xay']],
    [['TRÀ','Trà sen','Trà đào','Trà thanh mát'],['BÁNH NHẸ','Bánh mì que','Bánh bơ','Bánh sô-cô-la']],
  ] as const;
  for (const [j,[header,...items]] of menus[side%2].entries()){
    const u=(j-.5)*2.16;
    a.block(b,u,top,v,2.04,.852,.09,wood);
    a.face(b,u,top,v-.049,1.98,.796,paper);
    a.face(b,u,top+.239,v-.052,1.965,.274,maroon);
    lowlandsMark(a,b,u-.783,top+.245,v-.053,.172);
    mill.print.sign(a,b,u+.083,top+.238,v-.055,1.49,.16,header,cream,3,.65);
    for(const [k,item] of items.entries()){
      mill.print.sign(a,b,u,top+.045-k*.135,v-.054,1.68,.098,item,0x492d25,0,.07);
    }
    a.block(b,u,top-.373,v-.052,1.94,.016,.014,border);
  }
}

export function lowlandsCup(c:Joinery,b:Bay,u:number,y:number,v:number,cold:boolean){
  const {a,mill}=c;
  const [x,,z]=locate(b,u,y,v);
  const h=cold?.168:.122, r=cold?.047:.044;
  a.round(x,y+h*.5,z,r,h,paper,18,r-.012);
  a.round(x,y+h*.47,z,r-.007,h*.48,maroon,18,r-.013);
  a.round(x,y+h+.006,z,r+.002,.012,cold?paper:maroon,18);
  lowlandsMark(a,b,u,y+h*.49,v-r+.003,.037);
  mill.print.sign(a,b,u,y+h*.24,v-r+.006,.056,.009,'LOWLANDS',cream,3,.24);
  if(cold)a.round(x,y+h+.027,z,.0028,.060,border,8);
}

export function lowlandsCounter(c:Joinery,b:Bay,y:number,edge:number){
  const {a,mill}=c;
  a.block(b,0,y,edge-.019,1.82,.335,.032,maroon);
  lockup(a,b,0,y,edge-.037,1.72,.293,mill);
}
