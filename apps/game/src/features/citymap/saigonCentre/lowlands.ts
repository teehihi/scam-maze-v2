import { type Atelier, Finish, light, locate, paint, steel, veneer } from './atelier';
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

/** The suspended panel stays inside the existing open front and above head height. */
export function lowlandsFront(a:Atelier,d:Deck,s:Space,mill:Mill){
  const {front:b}=s;
  const w=3.76,h=.64,v=.44,cy=d.soffit-.48;
  a.block(b,0,cy,v,w,h,.086,wood);
  a.block(b,0,cy,v-.046,w-.08,h-.056,.012,maroon);
  a.block(b,0,cy-h*.5+.018,v-.053,w-.018,.019,.015,border);
  lockup(a,b,0,cy,v-.055,w-.17,h-.09,mill);
  for (const k of [-1,1])
    a.tube(locate(b,k*w*.39,cy+h*.5,v),locate(b,k*w*.39,d.soffit-.025,v),.014,border,7);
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
