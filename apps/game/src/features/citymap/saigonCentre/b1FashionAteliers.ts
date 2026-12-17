import { axis, Finish, glass, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export type B1Atelier = 'B1-15' | 'B1-25' | 'B1-26' | 'B1-33';
export const b1AtelierNames = {'B1-15':'BAGAMI','B1-25':'CROMELLO','B1-26':'PAZELLE','B1-33':'MELISSE ATELIER'} as const;
export function isB1Atelier(id:string): id is B1Atelier {
  return Object.prototype.hasOwnProperty.call(b1AtelierNames,id);
}
const tones = {
  'B1-15': [0xcb8776,0x59232d,0xf0ceab,[0xb64e63,0xcb804c,0x905e52,0x706a59,0xd1ad80]],
  'B1-25': [0x54202c,0xa78750,0xe6cdb7,[0x773746,0x2b252b,0x6b5642,0xa48569,0x5b5d69]],
  'B1-26': [0xe0c5ae,0x806454,0xeee0c9,[0x6a3146,0x342c29,0xbd8f70,0xd9ba8a,0x766553]],
  'B1-33': [0xe3a8ac,0x903159,0xf7dcba,[0xca6381,0xc77d53,0x7966a5,0xb6ae73,0xc590a4]],
} as const;
const a0=axis(0,0);
const gold=steel(0xc29b5a,.43);
const linen=paint(0xf4d1ae,Finish.fabric,.72);
export function b1AtelierScheme(s:Scheme,id:B1Atelier): Scheme {
  const [field,accent,stone,colours]=tones[id];
  const fascia=paint(field,Finish.enamel,.56), trim=steel(accent,.55);
  const lining=paint(stone,Finish.stone,.67);
  return {...s,fascia,trim,lining,end:lining,top:lining,cabinetry:id==='B1-25'?veneer(0x723943):fascia,
    backing:fascia,logo:id==='B1-25'?0xffead6:0x4e2538,lamp:light(id==='B1-33'?0xffefdb:0xffe2c0,1.24),
    swatch:[...colours]};
}
export function b1AtelierSign(c:Joinery,id:B1Atelier,b:Bay,x:number,y:number,z:number,w:number,h:number,reverse=false) {
  return c.mill.print.suppliedSign(id,c.a,b,x,y,z,Math.max(.03,Math.min(h,w/3)),reverse);
}
export function b1AtelierShoe(a:Atelier,id:'B1-26'|'B1-33',n:number) {
  const picked=tones[id][3][n%5], molded=id==='B1-33', pump=molded||n%3!==1;
  const sole=paint(molded?picked:0x544032,Finish.enamel,.57);
  const body=molded?glass(picked,.43):paint(picked,Finish.fabric,.47);
  const arch=pump?(molded?.063:.072):.022;
  for(const side of [-1,1]){
    const x=side*.059;
    // Heel touches the shelf; front pad is the second stable contact point.
    form(a,a0,x,0,.075,[[0,molded?.024:.012,.024],[arch*.76,.019,.024],[arch,.032,.039]],sole,13,.74);
    a.oval(x,.012,-.055,.047,.012,.082,sole,16,8);
    const profile:[number,number,number][]=[[x,.02,-.114],[x,.023,-.040],[x,.043,.016],[x,arch+.008,.078],[x,arch+.008,.116]];
    for(let i=1;i<profile.length;i++) a.beam(profile[i-1],profile[i],.083,.012,sole);
    if(molded && n%2===0){
      for (const z of [-.056,-.025]) for(let i=0;i<9;i++){
        const q=(j:number):[number,number,number]=>[x+Math.cos(j*Math.PI/9)*.043,.027+Math.sin(j*Math.PI/9)*.044,z];
        a.tube(q(i),q(i+1),.009,body,8);
      }
    }else{
      form(a,a0,x,.022,-.067,[[0,.044,.067],[.018,.038,.062],[.029,.023,.043]],body,15,.62);
      a.oval(x,.041,-.087,.018,.007,.010,molded?body:gold,10,6);
    }
    for(let i=0;i<8;i++){
      const q=(j:number):[number,number,number]=>[x+Math.cos(j*Math.PI/8)*.039,arch+.008+Math.sin(j*Math.PI/8)*.035,.082];
      a.tube(q(i),q(i+1),.006,body,7);
    }
  }
}
export function b1AtelierBag(a:Atelier,id:'B1-15'|'B1-25',n:number){
  const custom=id==='B1-15', tote=n%3===0;
  const skin=paint(tones[id][3][n%5],Finish.fabric,custom?.54:.46);
  const edge=paint(custom?0x7d4336:0x613741,Finish.fabric,.62);
  const w=tote?.145:.124, h=tote?.238:.172, depth=tote?.067:.058;
  form(a,a0,0,0,0,[[0,w*.86,depth*.77],[.022,w,depth],
    [h*.75,w*.98,depth*.92],[h,tote?w*1.03:w*.84,depth*.77]],skin,18,.61);
  for(const side of [-1,1]){
    const z=side*depth*.63;
    arc(a,a0,0,h-.029,z,w*.54,tote?.089:.069,.009,edge,11);
    for(const k of [-1,1]) a.box(k*w*.54,h-.018,z,.019,.033,.018,gold);
  }
  if(custom){
    const z=-depth-.004,x=w*.54;
    a.oval(x,h*.85,z,.015,.015,.008,gold,11,7);
    a.tube([x,h*.85,z],[x+.015,h*.55,z-.01],.003,gold,7);
    a.oval(x+.015,h*.55,z-.01,.016,.011,.007,linen,12,7);
    if(tote) a.oval(x+.018,h*.42,z-.011,.011,.013,.008,skin,12,7);
  }else{
    a.face(a0,0,h*.68,-depth-.002,w*1.62,h*.43,edge);
    a.box(0,h*.52,-depth-.006,.036,.025,.019,gold);
    a.box(0,h*.52,-depth-.017,.014,.007,.008,edge);
  }
}
export function b1AtelierStock(c:Joinery,id:B1Atelier,b:Bay,x:number,y:number,z:number,len:number,n:number) {
  const shoes=id==='B1-26'||id==='B1-33';
  const count=len>.77?2:1, scale=Math.min(1,(len/count)/.34);
  for(let j=0;j<count;j++){
    const tone=(n+j*2)%5, u=x+(j-(count-1)/2)*len*.46;
    c.put(b1AtelierNames[id]+(shoes?' footwear ':' handbag ')+tone,kit=>
      id==='B1-26'||id==='B1-33'?b1AtelierShoe(kit,id,tone):b1AtelierBag(kit,id,tone),
      b,u,y,z,scale,scale,scale,((tone%3)-1)*.18);
  }
}
export function b1AtelierScreen(c:Joinery,id:B1Atelier,i:{b:Bay;depth:number}) {
  const {a,y,st}=c, {b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
  for(const side of [-1,1]){
    const z=side*(d*.5+.01);
    a.face(b,0,y+1.295,z,w-.14,1.37,st.lining,undefined,side>0);
    b1AtelierSign(c,id,b,0,y+1.49,z+side*.002,w-.28,.29,side>0);
    for(const x of [-1,1]) a.tube(locate(b,x*(w/2-.11),y+.65,z),locate(b,x*(w/2-.11),y+1.92,z),.009,st.trim,6);
    c.mill.print.sign(a,b,0,y+1.11,z+side*.002,w-.31,.13,id==='B1-15'?'CHỌN TÚI · PHỐI CHARM':'BỘ SƯU TẬP',0x442e32,3,.33,side>0);
  }
}
