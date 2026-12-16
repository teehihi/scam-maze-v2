import { type Atelier, axis, Finish, light, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { arc, form } from './forms';
import type { Scheme } from './shopStyles';

export const bosoundUnit = 'L4-22';
const root = axis(0,0);
const ink = paint(0x20262b, Finish.enamel, .53);
const mesh = paint(0x343b40, Finish.fabric, .84);
const rubber = paint(0x222725, Finish.fabric, .85);
const alloy = steel(0x737c81, .58);
const white = paint(0xe7e6dc, Finish.enamel, .62);
const darkWood = veneer(0x997351);
const lamp = light(0xf3eee3, 1.26);
const accent = paint(0x83a0a3, Finish.enamel, .66);
const label = paint(0xc6cac1, Finish.enamel, .72);
const fabric = [mesh,paint(0x78827b,Finish.fabric,.84),paint(0x88847c,Finish.fabric,.82)];

export function bosoundScheme(s: Scheme): Scheme {
  return {...s, fascia:ink, trim:alloy, floor:darkWood, cabinetry:ink, lining:white, end:ink,
    backing:ink, top:white, ceiling:white, lamp, logo:0xf3eee4, fabric:mesh};
}

// Original silhouettes. No copied product graphics or enclosure proportions.
export function bosoundProduct(a: Atelier, kind: number, tone: number) {
  const grille=fabric[tone%fabric.length];
  if(kind===0) { // Headphones on a physical U-shaped demo stand.
    a.box(0,.011,0,.23,.022,.165,ink);
    a.box(0,.124,.037,.022,.21,.022,alloy);
    a.box(0,.232,.009,.114,.021,.078,ink);
    arc(a,root,0,.117,-.013,.111,.142,.015,ink,16);
    arc(a,root,0,.115,-.013,.099,.135,.010,grille,16);
    for(const k of [-1,1]) {
      a.oval(k*.105,.119,-.013,.026,.057,.048,alloy,12,7);
      a.oval(k*.088,.118,-.014,.024,.055,.044,rubber,12,7);
    }
  } else if(kind===1) { // Fabric-wrapped portable, edge grip at the top.
    form(a,root,0,0,0,[[0,.104,.050],[.014,.121,.058],[.167,.119,.057],[.185,.102,.046]],grille,16,.52);
    a.box(0,.179,0,.102,.015,.037,rubber);
    for(const j of [-1,0,1]) a.box(j*.024,.188,0,.010,.005,.009,alloy);
    a.box(0,.122,-.059,.037,.004,.002,accent);
  } else if(kind===2) { // Low soundbar, separately modeled fabric center and feet.
    a.box(0,.039,.002,.53,.056,.092,ink);
    a.box(0,.039,-.047,.475,.047,.015,grille);
    for(const k of [-1,1]) a.box(k*.187,.007,.006,.057,.014,.07,rubber);
    a.box(0,.041,-.055,.033,.003,.002,accent);
  } else { // Subwoofer, seated on four pads. Deliberately not generic display blocks.
    for(const k of [-1,1]) for(const j of [-1,1])
      a.box(k*.116,.011,j*.102,.043,.022,.041,rubber);
    form(a,root,0,.021,0,[[0,.131,.118],[.022,.15,.129],[.29,.15,.129],[.319,.132,.119]],ink,16,.54);
    a.oval(0,.178,-.114,.097,.105,.026,grille,16,9);
    a.box(0,.290,-.129,.030,.004,.002,accent);
  }
}

function stock(c: Joinery,i:Item,u:number,y:number,v:number,kind:number,tone:number,turn=0) {
  c.put('BOSOUND '+kind+' '+tone,a=>bosoundProduct(a,kind,tone),i.b,u,y,v,1,1,1,turn);
}

function shelves(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const front=-d/2+.034, n=Math.max(2,Math.floor((w-.13)/.68)), step=(w-.15)/n;
  a.block(b,0,y+.108,0,w-.025,.215,d-.027,ink);
  a.block(b,0,y+1.323,d/2-.053,w-.027,2.61,.087,ink);
  a.block(b,0,y+2.523,0,w-.020,.118,d-.031,ink);
  a.block(b,0,y+2.436,front+.035,w-.086,.019,.024,lamp);
  const titles=['HEADPHONES','PORTABLE AUDIO','HOME CINEMA'] as const;
  mill.print.sign(a,b,0,y+2.523,front-.026,w-.185,.100,titles[number%3],0xf0ede6,3,.54);
  for(const k of [-1,1]) a.block(b,k*(w/2-.039),y+1.304,0,.051,2.57,d-.048,white);
  for(let j=0;j<3;j++) {
    const h=y+.488+j*.62;
    a.block(b,0,h-.025,0,w-.079,.050,d-.063,white);
    a.block(b,0,h+.497,front+.078,w-.137,.014,.022,lamp);
    const kind=(number+j)%3===0?0:(number+j)%3===1?1:j===0?3:2;
    for(let p=0;p<n;p++) {
      const u=(p-(n-1)*.5)*step;
      stock(c,i,u,h,j===0?.012:.002,kind,(p+number)%3,kind===0&&(p%2)?-.12:0);
      a.face(b,u,h-.029,front-.003,.072,.018,label);
    }
  }
}

function windowDemo(c:Joinery,i:Item) {
  const {a,y}=c,{b,depth:d,number}=i,w=b.width;
  a.block(b,0,y+.257,0,w-.047,.508,d-.045,ink);
  a.block(b,0,y+.528,0,w,.034,d,white);
  a.block(b,0,y+.493,-d*.48,w-.16,.018,.018,lamp);
  const h=y+.545;
  if(number%2){
    stock(c,i,-w*.24,h,0,0,1,.18);
    stock(c,i,w*.22,h,0,1,2,-.17);
  } else {
    stock(c,i,-w*.19,h,.026,2,0);
    stock(c,i,w*.29,h,.053,3,0,.11);
  }
}

export function bosoundTill(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d}=i;
  const h=Math.min(.254,(b.width-.16)/3), front=-d/2+.004;
  a.block(b,0,y+.463,front+.006,3*h+.051,h+.036,.031,ink);
  mill.print.suppliedSign(bosoundUnit,a,b,0,y+.463,front-.013,h);
}

export function bosoundItem(c:Joinery,i:Item) {
  if(c.s.id!==bosoundUnit)return false;
  if(i.kind==='wall')shelves(c,i);
  else if(i.kind==='plinth')windowDemo(c,i);
  else return false;
  return true;
}
