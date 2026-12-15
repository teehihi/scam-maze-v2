import { type Atelier, axis, Finish, light, locate, nickel, paint, porcelain, steel } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const cnjUnit = 'L2-34';
export const cnjNavy = paint(0x182944, Finish.enamel, .49);
const ink = paint(0x1b202b, Finish.enamel, .44);
const pale = paint(0xe6decf, Finish.fabric, .68);
const gold = steel(0xc69545, .36);
const goldenLight = paint(0xf4cd76, Finish.enamel, .4, .2, .4);
const goldenShade = paint(0xb27c31, Finish.enamel, .44, .2, .25);
const root = axis(0,0);

export function cnjScheme(s: Scheme): Scheme {
  return {
    ...s, fascia: cnjNavy, trim: gold, lining: paint(0xd7cebc,Finish.stone,.58),
    end: ink, cabinetry: ink, backing: cnjNavy, top: porcelain,
    lamp: light(0xfcf0df,1.45), logo: 0xfff8e8, style: 3, ceiling: 0xeee9dd,
  };
}

function gem(a: Atelier,b: Bay,u: number,y: number,v: number,size: number) {
  // Original offset facets, not a copy of the reference brand's flame/ribbon.
  const at=(x:number,h:number)=>locate(b,u+x*size,y+h*size,v);
  const left=at(-.52,.06), top=at(-.08,.50), right=at(.53,.15), bottom=at(.09,-.51), inner=at(.13,.155);
  a.quad(left,top,inner,inner,goldenLight);
  a.quad(top,right,inner,inner,gold);
  a.quad(right,bottom,inner,inner,goldenShade);
  a.quad(bottom,left,inner,inner,gold);
}

export function cnjLockup(a: Atelier,b: Bay,u: number,y: number,v: number,size: number,mill: Mill) {
  gem(a,b,u,y+size*.72,v,size*.59);
  mill.print.sign(a,b,u,y-size*.06,v,size*2.65,size*.78,'CNJ',0xfffbef,3,.63);
}

/** Low-profile entrance lettering on the existing stone lintel; not a hanging sign. */
export function cnjEntranceSign(a: Atelier, b: Bay, y: number, cap: number, mill: Mill) {
  const h = Math.min(.53, cap * .65);
  const v = -.041;
  gem(a, b, -h * 1.46, y, v, h * .86);
  mill.print.sign(a, b, h * .40, y, v, h * 2.53, h, 'CNJ', 0x21314a, 3, .08);
}

export function cnjWallSign(a: Atelier,b: Bay,y: number,w: number,depth: number,mill: Mill) {
  const width = Math.min(1.34,w-.17), h = 1.78, v = -depth*.5+.075;
  const bottom = y+.53, radius = Math.min(.25,width*.24);
  a.block(b,0,bottom+radius+(h-radius)*.5,v,width,h-radius,.075,cnjNavy);
  // The bottom follows a round arc, restrained within the back display.
  const center=locate(b,0,bottom+radius,v-.041);
  for(let j=0;j<12;j++){
    const pt=(i:number)=>{
      const t=Math.PI*i/12;return locate(b,-width*.5*Math.cos(t),bottom+radius-radius*Math.sin(t),v-.041);
    };
    a.quad(pt(j+1),pt(j),center,center,cnjNavy);
  }
  cnjLockup(a,b,0,bottom+1.06,v-.044,.31,mill);
  mill.print.sign(a,b,0,bottom+.39,v-.044,width-.18,.12,'TRANG SỨC',0xf5dfad,3,.3);
}

export function cnjTray(a: Atelier,n: number) {
  a.box(0,.016,0,.62,.032,.35,porcelain);
  a.box(0,.035,0,.584,.008,.316,pale);
  const metal=n===1?nickel:gold, x=n===2?.115:-.11;
  form(a,root,x,.039,.043,[
    [0,.085,.053],[.048,.112,.063],[.113,.095,.058],[.180,.052,.045],[.214,.038,.036],
  ],pale,12,.81);
  arc(a,root,x,.198,-.024,.076,.112,.0038,metal,14,Math.PI,Math.PI);
  a.oval(x,.086,-.030,.013,.019,.009,metal,8,4);
  a.oval(x,.088,-.036,.009,.011,.005,[0x9dc7b9,0xe6e4d8,0xb34651][n],8,4);
  const ox=n===2?-.176:.167;
  a.box(ox,.058,-.028,.141,.039,.167,ink);
  for(const off of [-.038,.039]){
    arc(a,root,ox+off,.100,-.043,.026,.027,.005,metal,10,0,Math.PI*2);
    a.oval(ox+off,.129,-.045,.010,.008,.010,porcelain,8,4);
  }
}

export function cnjStock(c: Joinery,i: Item,y: number) {
  const { b, depth: d } = i;
  const n=Math.max(1,Math.floor((b.width-.16)/.7)), step=(b.width-.16)/n;
  for(let j=0;j<n;j++){
    const v=(j+i.number)%3;
    c.put('L2 CNJ jewelry '+v,a=>cnjTray(a,v),b,(j-(n-1)*.5)*step,y,0,
      Math.min(1,step/.68),1,Math.min(1,(d-.16)/.4));
  }
}

export function cnjCaseFace(c: Joinery,i: Item,h: number) {
  const { a,y,mill }=c,{ b,depth }=i;
  const pos=-depth*.5+.019, w=b.width;
  a.block(b,0,y+h*.10,pos,w-.10,.049,.028,gold);
  a.block(b,0,y+h*.61,pos,w-.12,.019,.018,gold);
  a.block(b,0,y+h*.40,pos,.68,.32,.025,cnjNavy);
  cnjLockup(a,b,0,y+h*.37,pos-.017,.13,mill);
}
