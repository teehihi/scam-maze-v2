import { type Atelier, type V3, axis, Finish, glass, light, paint, porcelain, steel } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Mill } from './studio';

export const swarovitUnit = 'L1-34';
export const quackovskiName = 'QUACKOVSKI';
export const crystalInk = paint(0x252c36, Finish.enamel, .48);
export const crystalSilver = steel(0xb9c3ce, .34);
export const crystalPad = paint(0xdfded8, Finish.fabric, .77);
export const crystalGlass = glass(0xe0edf0, .105);
export const crystalEdge = glass(0xa9b9c5, .53);
export const crystalLamp = light(0xf2ecdf, 1.37);
const porcelainSoft = paint(0xe7e5df, Finish.ceramic, .48);
const facetTints = [0xe4eff7, 0x8baccb, 0xc1b4d5, 0xc1d5d5];
const root = axis(0,0);

export function swarovitStand(a:Atelier, b:Bay, floor:number, mill:Mill) {
  // A single counter-mounted plate behind the existing cases, not a new wall
  // or a ceiling box. The two stems stay over the old countertop rectangle.
  const v=.279, h=.39, w=2.38;
  for (const u of [-.78,.78]) {
    a.block(b,u,floor+1.354,v,.029,.190,.041,crystalSilver);
  }
  a.block(b,0,floor+1.63,v,w,h,.042,crystalInk);
  a.block(b,0,floor+1.454,v-.014,w-.03,.018,.026,crystalSilver);
  mill.print.quackovski(a,b,0,floor+1.642,v-.024,.345);
}

function jewel(a:Atelier, x:number,y:number,z:number, r:number, kind:number) {
  const bottom:V3=[x,y-r*.55,z], apex:V3=[x-r*.12,y+r*.70,z-r*.15];
  const band:V3[]=[
    [x-r,y,z],[x-r*.55,y+r*.06,z+r*.81],[x+r*.56,y,z+r*.83],
    [x+r*.93,y+r*.04,z],[x+r*.43,y-r*.02,z-r*.86],[x-r*.54,y+r*.047,z-r*.72],
  ];
  for (let j=0;j<band.length;j++) {
    const p=band[j],q=band[(j+1)%band.length];
    const tint=paint(facetTints[(j+kind)%4],Finish.enamel,.22+(j%3)*.13,.36,.10);
    a.quad(p,q,apex,apex,tint);
    a.quad(q,p,bottom,bottom,tint);
  }
}

export function swarovitTray(a:Atelier, kind:number) {
  a.box(0,.014,0,.556,.028,.298,porcelainSoft);
  a.box(0,.032,0,.516,.008,.257,crystalPad);
  if (kind===0) {
    form(a,root,-.096,.036,.006,[
      [0,.094,.051],[.045,.108,.058],[.105,.087,.053],[.163,.052,.039],[.182,.044,.034],
    ],crystalInk,12,.88);
    arc(a,root,-.096,.145,-.036,.076,.088,.0036,crystalSilver,13,Math.PI,Math.PI);
    jewel(a,-.10,.072,-.060,.024,0);
    a.box(.115,.049,.027,.105,.027,.115,crystalPad);
    jewel(a,.115,.079,.023,.023,2);
  } else if (kind===1) {
    for (const [j,x] of [-.152,0,.152].entries()) {
      const h=.044+j*.019;
      a.box(x,h*.5+.035,0,.099,h,.124,j===1?crystalInk:porcelain);
      for(const off of [-.022,.022]){
        arc(a,root,x+off,h+.058,-.012,.016,.019,.0034,crystalSilver,8,0,Math.PI*2);
        jewel(a,x+off,h+.082,-.016,.012,j);
      }
    }
  } else if (kind===2) {
    for (const [j,x] of [-.15,-.035,.085,.176].entries()) {
      const h=.043+(j%2)*.016, z=j%2?.024:-.035;
      a.box(x,h*.5+.035,z,.084,h,.104,crystalInk);
      arc(a,root,x,h+.058,z-.021,.020,.021,.004,crystalSilver,9,0,Math.PI*2);
      jewel(a,x+.002,h+.082,z-.025,.016,j);
    }
  } else {
    for (const [j,x] of [-.139,0,.135].entries()) {
      const h=.055+(j%2)*.039;
      a.box(x,h*.5+.035,.032,.091,h,.121,j===1?crystalInk:porcelain);
      jewel(a,x,h+.069,.032,j===1?.059:.036,j);
    }
  }
}

export function swarovitStock(c:Joinery,i:Item,y:number) {
  const { b,depth }=i;
  const count=Math.max(1,Math.floor((b.width-.16)/.64)), step=(b.width-.16)/count;
  for(let j=0;j<count;j++){
    const variant=(j+i.number*3)%4;
    c.put('L1 SWAROVỊT crystal '+variant,a=>swarovitTray(a,variant),b,(j-(count-1)*.5)*step,y,0,
      Math.min(1,step/.62),1,Math.min(1,(depth-.15)/.35));
  }
}

export function swarovitCaseFace(c:Joinery,i:Item,h:number) {
  const { a,y }=c,{ b,depth }=i;
  const w=b.width, v=-depth*.5+.031;
  a.block(b,0,y+h*.50,v,w-.12,.48,.022,crystalInk);
  a.block(b,0,y+h*.18,v-.014,w-.13,.021,.029,crystalSilver);
  for (const x of [-1,1]) a.block(b,x*(w*.5-.076),y+h*.53,v-.012,.026,.49,.016,crystalSilver);
}
