import { axis, Finish, light, paint, steel, type Atelier, type V3 } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const hokkaiUnit='B2-33';
const b=axis(0,0);
const gold=paint(0xdfae37,Finish.enamel,.57), honey=paint(0xb56d39,Finish.enamel,.58);
const vanilla=paint(0xf5e0a4,Finish.enamel,.47), sea=paint(0x272c3b,Finish.enamel,.53);
const ivory=paint(0xf4e7c0,Finish.enamel,.48), steelMat=steel(0xb8bec4,.43);
const biscuit=paint(0xc88c44,Finish.fabric,.69), cocoa=paint(0x5d3a34,Finish.fabric,.67);
const lamp=light(0xffe6b4,1.19);

export function hokkaiScheme(s:Scheme):Scheme{
  return {...s,fascia:gold,trim:sea,lining:ivory,end:gold,cabinetry:gold,top:ivory,
    backing:sea,lamp,style:3,logo:0x252a38};
}
export function hokkaiMark(print:Mill['print'],a:Atelier,host:Bay,u:number,y:number,z:number,w:number,h:number){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(hokkaiUnit,a,host,u,y,z,size))
    print.sign(a,host,u,y,z,size*3,size,'HOKKAI SWIRL',0x252a38,3,.22);
}
function tart(a:Atelier,x:number,z:number,n:number){
  const disk=n%2===0?.052:.047;
  a.block(b,x,.013,z,.125,.012,.113,ivory);
  form(a,b,x,.017,z,[[0,disk*.73,disk*.73],[.013,disk*.87,disk*.84],
    [.032,disk,disk*.95],[.037,disk*.92,disk*.89]],biscuit,17,.86);
  a.oval(x,.048,z,disk*.83,.011,disk*.81,vanilla,17,8);
  for(let i=0;i<3;i++)a.oval(x-.023+i*.021,.058,z+(i%2?.014:-.007),.009,.0018,.007,honey,8,4);
}
function swirl(a:Atelier,x:number,z:number,n:number){
  a.block(b,x,.018,z,.128,.012,.118,ivory);
  const base=.023;
  form(a,b,x,base,z,[[0,.019,.019],[.019,.022,.022],[.078,.040,.040],[.086,.041,.041]],n%2?cocoa:biscuit,16,.71);
  form(a,b,x,base+.080,z,[[0,.038,.038],[.018,.048,.048],[.064,.039,.038],
    [.109,.023,.023],[.132,.009,.009]],vanilla,18,.83);
  const ring=(i:number):V3=>{
    const r=.045-i*.00135, angle=i*.65;
    return [x+r*Math.cos(angle),base+.089+i*.0049,z+r*Math.sin(angle)];
  };
  for(let i=1;i<24;i++)a.tube(ring(i-1),ring(i),.0042,vanilla,7,.0039,false);
  a.oval(x+.006,base+.224,z,.009,.019,.010,vanilla,10,5);
}
export function hokkaiTray(a:Atelier,kind:number){
  a.block(b,0,.007,0,.554,.014,.361,sea);
  a.block(b,0,.016,0,.517,.006,.326,ivory);
  for(let j=0;j<3;j++){
    const u=(j-1)*.154;
    if(kind!==0)swirl(a,u,-.042,j);
    else tart(a,u,-.074,j);
    tart(a,u,.076,kind+j);
  }
}
export function hokkaiFreezer(a:Atelier){
  a.box(0,.037,0,.591,.063,.48,sea);
  a.box(0,.333,.04,.563,.579,.426,steelMat);
  a.box(0,.504,-.183,.506,.148,.03,gold);
  a.box(0,.306,-.182,.508,.231,.033,sea);
  a.box(0,.13,-.215,.471,.038,.209,steelMat);
  for(const k of [-1,0,1]){
    a.box(k*.151,.392,-.226,.032,.175,.045,sea);
    a.tube([k*.151,.318,-.221],[k*.151,.273,-.234],.025,ivory,10,.021);
  }
  for(let j=0;j<8;j++)a.box(-.167+j*.047,.533,-.203,.021,.016,.006,sea);
}
export function hokkaiMenu(c:Joinery,host:Bay,d:number){
  const {a,y,mill}=c,w=host.width,z=-d*.5-.065;
  a.block(host,0,y+2.71,z,w-.065,.58,.128,gold);
  hokkaiMark(mill.print,a,host,0,y+2.791,z-.071,w-.144,.366);
  mill.print.sign(a,host,0,y+2.527,z-.071,w-.224,.112,'TART PHÔ MAI  ·  KEM XOẮN',0x242938,3,.26);
}
