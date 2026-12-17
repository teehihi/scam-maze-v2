import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { arc,form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const vicayaUnit='B2-20';
const b=axis(0,0);
const brown=paint(0x63392b,Finish.enamel,.52), mocha=paint(0x49342d,Finish.enamel,.53);
const cream=paint(0xf2e3c6,Finish.enamel,.58), walnut=veneer(0xa36b44);
const brass=steel(0xb59763,.49), toast=paint(0xd19153,Finish.fabric,.67);
const bread=paint(0xe7b97b,Finish.fabric,.74), kaya=paint(0x918350,Finish.enamel,.46);
const butter=paint(0xe9cc7a,Finish.enamel,.49), coffee=paint(0x643b2a,Finish.enamel,.39);
const shell=paint(0xd2bf9e,Finish.enamel,.55), yolk=paint(0xe9a442,Finish.enamel,.46);
const lamp=light(0xffeac4,1.23);

export function vicayaScheme(s:Scheme):Scheme{
  return {...s,fascia:brown,trim:brass,lining:cream,end:walnut,cabinetry:walnut,
    top:cream,backing:mocha,lamp,style:3,logo:0xf4e1bf};
}
export function vicayaMark(print:Mill['print'],a:Atelier,host:Bay,u:number,y:number,z:number,w:number,h:number){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(vicayaUnit,a,host,u,y,z,size))
    print.sign(a,host,u,y,z,size*3,size,'VICAYA CAFÉ',0xf4e1bf,3,.33);
}
function stack(a:Atelier,x:number,z:number){
  for(let j=0;j<2;j++){
    const h=.032+.035*j;
    form(a,b,x,h,z,[[0,.073,.049],[.007,.079,.055],[.017,.079,.055],[.023,.073,.049]],toast,14,.55);
    a.block(b,x,h+.023,z,.128,.008,.081,bread);
    a.block(b,x,h+.017,z-.050,.113,.008,.013,kaya);
    a.block(b,x+.025,h+.024,z-.042,.037,.006,.013,butter);
  }
}
export function vicayaTray(a:Atelier,kind:number){
  a.block(b,0,.008,0,.53,.015,.34,brown);
  a.block(b,0,.018,0,.501,.007,.312,walnut);
  a.block(b,-.085,.031,0,.263,.02,.217,cream);
  stack(a,-.123,-.047);stack(a,-.022,.049);
  const u=.142,z=-.031;
  a.round(u,.032,z,.073,.019,cream,15);
  form(a,b,u,.041,z,[[0,.033,.033],[.026,.046,.043],[.079,.056,.052],
    [.086,.055,.051],[.086,.048,.045],[.061,.041,.04]],cream,17,.82);
  a.round(u,.118,z,.044,.006,coffee,16);
  arc(a,b,u+.055,.088,z,.027,.024,.008,cream,12,-Math.PI/2,Math.PI/2);
  if(kind===1){
    a.round(.15,.034,.096,.052,.012,cream,12);
    for(const n of [-1,1]){
      a.oval(.15+n*.019,.059,.096,.016,.028,.016,shell,11,7);
      a.oval(.15+n*.019,.083,.096,.010,.005,.010,yolk,9,4);
    }
  }
}
export function vicayaMenu(c:Joinery,host:Bay,d:number){
  const {a,y,mill}=c,w=host.width,z=-d*.5-.069;
  a.block(host,0,y+2.71,z,w-.07,.578,.133,mocha);
  vicayaMark(mill.print,a,host,0,y+2.797,z-.073,w-.16,.38);
  mill.print.sign(a,host,0,y+2.522,z-.074,w-.25,.112,'KAYA TOAST  ·  KOPI',0xffe4b4,3,.47);
}
