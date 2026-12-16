import { Atelier, axis, black, Finish, light, paint, steel, veneer, type Skin } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const kookUnit = 'L3-07', akemoriUnit = 'L3-09';
export type HomeEditorialUnit = typeof kookUnit | typeof akemoriUnit;
export function isHomeEditorial(id: string): id is HomeEditorialUnit {
  return id === kookUnit || id === akemoriUnit;
}

const rust = paint(0x65120f, Finish.enamel, .57);
const milk = paint(0xf5eddd, Finish.stone, .73);
const walnut = veneer(0x8f6240);
const paleOak = veneer(0xd2be9e);
const steelCool = steel(0xaeb4b7, .31);
const steelDark = steel(0x5e6268, .35);
const cast = paint(0x2c3031, Finish.ceramic, .48);
const cream = paint(0xe1d8c3, Finish.ceramic, .33);
const indigo = paint(0x273f55, Finish.enamel, .53);
const textile = (rgb:number) => paint(rgb, Finish.textile, .83);
const origin = axis(0,0);

export function homeEditorialScheme(s: Scheme, id:HomeEditorialUnit): Scheme {
  // The branch's warm timber cookware grids contrast the lighter bedding lane.
  if(id===kookUnit) return {
    ...s, fascia:rust, logo:0xfff1d9, style:3, trim:steel(0x88583e,.47),
    lining:paint(0xd5b99c,Finish.stone,.67), end:walnut, floor:veneer(0xb68a5c),
    cabinetry:walnut, top:paint(0xd6c4a9,Finish.stone,.52), backing:veneer(0xb98c60),
    lamp:light(0xffe4c2,1.63), ceiling:milk,
  };
  return {
    ...s, fascia:milk, logo:0x30465a, style:3, trim:indigo,
    lining:paint(0xebe6dc,Finish.stone,.72), end:paleOak, floor:paint(0xded7c9,Finish.carpet,.87),
    cabinetry:paleOak, top:milk, backing:paint(0xd1d8db,Finish.stone,.64),
    lamp:light(0xf0f5ff,1.48), ceiling:milk, fabric:textile(0x677e93),
  };
}

export function homeEditorialTill(c:Joinery, i:Item) {
  const {a,y,st,mill,s}=c,{b,depth:d}=i;
  // Two labels owned by the same counter: the customer-facing apron and the
  // exact former countertop campaign position, clear of the existing POS.
  const v=-(d-.025)/2;
  a.block(b,0,y+.528,v+.006,.732,.246,.025,st.fascia);
  mill.print.suppliedSign(s.id,a,b,0,y+.528,v-.010,.229);
  const u=-b.width*.37, h=.147;
  a.block(b,u,y+1.095,-.16,.483,.173,.025,st.fascia);
  mill.print.suppliedSign(s.id,a,b,u,y+1.095,-.176,h);
}

export function homeEditorialPanel(c:Joinery,b:Item['b'],u:number,y:number,v:number,h:number) {
  c.a.block(b,u,y,v,3*h+.046,h+.028,.026,c.st.fascia);
  c.mill.print.suppliedSign(c.s.id,c.a,b,u,y,v-.016,h);
}

function saucepan(a:Atelier,x:number,z:number,r:number,h:number,body:Skin,single=false) {
  // A formed base, contrasting steel lip, domed lid and visible handle gap.
  form(a,origin,x,0,z,[[0,r*.78,r*.78],[.019,r*.94,r*.94],[h,r,r]],body,16);
  a.round(x,h-.006,z,r*1.017,.021,steelCool,16);
  form(a,origin,x,h+.005,z,[[0,r*.989,r*.989],[.025,r*.95,r*.95],[.060,r*.34,r*.34],[.066,r*.133,r*.133]],body,16);
  a.round(x,h+.079,z,r*.146,.026,cast,10);
  if(single){
    a.tube([x-r*.82,h*.71,z],[x-r-.127,h*.90,z+.013],.021,steelDark,7);
    a.tube([x-r-.098,h*.87,z+.011],[x-r-.211,h*.92,z+.023],.029,cast,8);
  } else for(const k of [-1,1]){
    for(const f of [-1,1])a.tube([x+k*r*.91,h*.67,z+f*.047],[x+k*(r+.063),h*.83,z+f*.031],.012,steelDark,7);
    a.tube([x+k*(r+.063),h*.83,z-.031],[x+k*(r+.063),h*.83,z+.031],.014,body,8);
  }
}

function pan(a:Atelier,x:number,z:number,r:number) {
  // Open stepped well; the inner return intentionally leaves a dark rim.
  form(a,origin,x,0,z,[[0,r*.70,r*.70],[.036,r*.96,r*.96],[.081,r,r],
    [.083,r*.90,r*.90],[.029,r*.72,r*.72],[.024,r*.009,r*.009]],cast,18,1,false);
  a.tube([x+r*.95,.068,z],[x+r+.221,.105,z-.042],.022,steelDark,8);
  a.tube([x+r+.074,.081,z-.014],[x+r+.211,.105,z-.038],.026,black,8);
}

function foldedSet(a:Atelier,x:number,z:number,w:number,d:number,n:number,colors:readonly number[],tag:boolean) {
  for(let j=0;j<n;j++){
    const y=j*.061, ww=w*(1-.035*j), zz=d*(1-.032*j), offset=x+.014*(j%2);
    form(a,origin,offset,y,z,[[0,ww*.43,zz*.43],[.014,ww*.5,zz*.49],[.048,ww*.5,zz*.49],[.061,ww*.444,zz*.44]],
      textile(colors[j%colors.length]),12,.32);
    a.box(offset,y+.025,z-zz*.492,ww*.69,.005,.003,textile(0xdedbd2));
    if(tag&&j===n-1){
      a.box(offset+ww*.19,y+.059,z-zz*.14,.048,.004,.101,milk);
      a.box(offset+ww*.19,y+.034,z-zz*.495,.048,.049,.004,milk);
    }
  }
}

export function homeEditorialStock(a:Atelier,id:HomeEditorialUnit,group:number) {
  if(id===kookUnit){
    if(group===0){
      saucepan(a,-.186,.005,.182,.234,steelCool);
      saucepan(a,.252,-.015,.127,.133,steelCool);
    } else if(group===1) {
      pan(a,-.218,.008,.181);
      saucepan(a,.235,-.025,.136,.176,cast);
    } else if(group===2){
      saucepan(a,-.144,.026,.175,.154,cream);
      saucepan(a,.249,-.017,.122,.101,cast);
    } else {
      saucepan(a,-.018,.004,.212,.169,steelCool,true);
      a.round(.332,.045,.004,.124,.09,cream,14);
      a.round(.332,.092,.004,.115,.008,cast,14);
    }
    return;
  }
  const packs=[
    [0x293f5c,0x57718b,0x8e9faf,0xdbe0df],
    [0xb6c1c7,0xeee9dd,0xd8d2c9,0x546c87],
    [0x77939d,0xb5c4c8,0xc5d4d7,0xf6eee2],
    [0xdedbd1,0xa8b1b9,0x7d899c,0x425773],
  ];
  foldedSet(a,-.202,.001,.397,.34,group%2===0?4:3,packs[group],true);
  foldedSet(a,.237,-.019,.298,.313,group===1?4:2,packs[(group+2)%4],group!==2);
}
