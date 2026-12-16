import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const pepperBoxUnit='B2-40';
const b=axis(0,0);
const brick=paint(0x903437,Finish.enamel,.52), brown=paint(0x6a3b36,Finish.enamel,.50);
export const pepperBoxTile=paint(0xa04039,Finish.ceramic,.58);
const pale=paint(0xf4e2bf,Finish.enamel,.59), wood=veneer(0xad784d);
const iron=paint(0x3b393c,Finish.enamel,.57), steelMat=steel(0xb2a6a2,.46), red=paint(0xc06343,Finish.enamel,.49);
const broth=paint(0xac4b2e,Finish.enamel,.46), rice=paint(0xe8c397,Finish.enamel,.57);
const brass=steel(0xb48c52,.51), grease=paint(0xca7d44,Finish.enamel,.45);
const green=paint(0x7a944d,Finish.enamel,.55), garnish=paint(0xd8bf64,Finish.enamel,.50);
const lamp=light(0xffe6b7,1.27);

export function pepperBoxScheme(s:Scheme):Scheme{
  return {...s,fascia:brick,trim:brass,lining:pale,end:brick,cabinetry:wood,
    backing:brown,top:wood,lamp,style:3,logo:0xf4e4c5};
}
export function pepperBoxMark(print:Mill['print'],a:Atelier,host:Bay,u:number,y:number,z:number,w:number,h:number){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(pepperBoxUnit,a,host,u,y,z,size))
    print.sign(a,host,u,y,z,size*3,size,'PEPPER BOX',0xffe5c5,3,.39);
}

export function pepperBoxTable(a:Atelier,style:number){
  a.block(b,0,.03,0,.422,.051,.368,iron);
  a.block(b,.129,.059,-.148,.062,.006,.039,brick);
  a.oval(.139,.064,-.151,.008,.002,.007,garnish,9,5);
  form(a,b,0,.059,0,[[0,.089,.085],[.031,.132,.123],[.116,.151,.14],
    [.126,.152,.141],[.126,.145,.134],[.113,.136,.126]],steelMat,22,.81);
  a.round(0,.168,0,.138,.009,broth,21,.132);
  for(const k of [-1,1])a.block(b,k*.159,.151,0,.064,.019,.066,iron);
  for(let i=0;i<12;i++){
    const t=i*2.39996,r=.034+.010*(i%8), x=r*Math.cos(t),z=r*Math.sin(t);
    if((style+i)%4===0)a.oval(x,.176,z,.024,.009,.015,green,11,6);
    else a.oval(x,.178,z,.019,.009,.011,i%4===0?grease:rice,11,6,t);
  }
  for(const side of [-1,1]){
    a.round(side*.399,.03,.038,.086,.016,pale,16,.083);
    for(let j=0;j<5;j++)
      a.oval(side*.398+(j-2)*.021,.043,.031+(j%2?.012:-.018),.013,.009,.011,j%2?rice:red,9,5);
    for(let j=0;j<2;j++)a.box(side*(.33+j*.019),.012,-.111,.008,.009,.155,brass);
  }
}

export function pepperBoxServe(a:Atelier,style:number){
  for(const s of [-1,1]){
    const x=s*.147;
    a.block(b,x,.028,0,.226,.049,.229,steelMat);
    a.block(b,x,.059,0,.205,.022,.204,(style+s+4)%3===0?broth:grease);
    for(let j=0;j<9;j++){
      const u=x+(j%3-1)*.052,z=(Math.floor(j/3)-1)*.054;
      a.oval(u,.079,z,.020,.012,.017,style%2?rice:((j+s)%2?grease:green),10,6);
    }
  }
  for(const k of [-1,1])a.box(k*.271,.066,-.012,.022,.01,.198,brass);
}
export function pepperBoxMenu(c:Joinery,host:Bay,d:number){
  const {a,y,mill}=c,w=host.width,z=-d*.5-.064;
  a.block(host,0,y+2.731,z,w-.165,.584,.131,brick);
  pepperBoxMark(mill.print,a,host,0,y+2.823,z-.074,w-.204,.367);
  mill.print.sign(a,host,0,y+2.548,z-.074,w-.28,.116,'LẨU TOKBOKKI  ·  MÓN ĂN KÈM',0xffe9c5,3,.38);
}
