import { axis, Finish, glass, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
export type FineDetails='L1-22'|'L1-30'|'L1-43'|'L5-19';
export const fineNames={'L1-22':'LỘC THỊNH','L1-30':'WORLD FACET','L1-43':'TERRA GEM','L5-19':'MỘT TEA ATELIER'} as const;
const c={
 'L1-22':[0x344a40,0xb19767,0xf4e0b6],
 'L1-30':[0x3c424c,0xb4b8c0,0xdfe3dd],
 'L1-43':[0xd2b49a,0x9d7050,0xf0e1c8],
 'L5-19':[0x526750,0xac8451,0xf1e4c0],
} as const;
const b0=axis(0,0);
const gold=steel(0xc8a477,.42), silver=steel(0xb6baca,.39), bronze=steel(0xaa7856,.49);
const dove=paint(0xe4d5c0,Finish.fabric,.72), ink=paint(0x2e323c,Finish.fabric,.71);
const jade=glass(0x88b18f,.48), gem=glass(0xe5eaf0,.25);
const paper=paint(0xf1dec0,Finish.enamel,.57), tea=paint(0xa88648,Finish.enamel,.55);
const leaf=paint(0x637b45,Finish.enamel,.60), mint=paint(0xb0ba74,Finish.fabric,.61);
export function isFineDetails(id:string):id is FineDetails {
 return Object.prototype.hasOwnProperty.call(fineNames,id);
}
export function fineScheme(s:Scheme,id:FineDetails):Scheme {
 const [field,edge,lightField]=c[id];
 const fascia=paint(field,Finish.enamel,.55),lining=paint(lightField,Finish.stone,.62);
 return {...s,fascia,trim:steel(edge,.49),lining,end:veneer(edge),backing:fascia,cabinetry:fascia,top:lining,
   lamp:light(0xffedd8,1.25),logo:id==='L1-43'?0x562e27:0xffebcb};
}
export function fineMark(c:Joinery,id:FineDetails,b:Bay,x:number,y:number,z:number,w:number,h:number,rev=false) {
 const size=Math.min(w/3,h);
 if(!c.mill.print.suppliedSign(id,c.a,b,x,y,z,size,rev))
  c.mill.print.sign(c.a,b,x,y,z,size*3,size,fineNames[id],c.st.logo,3,.32,rev);
}
export function fineDisplay(a:Atelier,id:Exclude<FineDetails,'L5-19'>,n:number) {
 const metal=id==='L1-22'?gold:id==='L1-30'?silver:bronze;
 const pad=id==='L1-30'?ink:dove, stone=id==='L1-22'?jade:gem;
 a.box(0,.009,0,.254,.018,.153,pad);
 if(id==='L1-22' && n%2===0){
  a.oval(0,.041,0,.075,.031,.047,pad,15,8);
  arc(a,b0,0,.047,-.035,.064,.058,.004,metal,14);
  for(let i=-1;i<=1;i++)a.oval(i*.021,.068-Math.abs(i)*.006,-.049,.013,.010,.006,stone,11,7);
 }else{
  for(const k of [-1,1]){
   const x=k*.059;
   a.box(x,.028,0,.063,.022,.070,pad);
   arc(a,b0,x,.038,-.003,.023,.029,.004,metal,14);
   form(a,b0,x,.064,-.003,[[0,.013,.012],[.014,.016,.014],[.022,.008,.009]],stone,6,.85);
   if(id==='L1-43')a.oval(x,.061,-.012,.023,.007,.006,metal,16,7);
   if(id==='L1-30') for(const j of [-1,1])
      a.oval(x+j*.014,.071,-.005,.005,.005,.004,stone,8,6);
  }
 }
}
export function motTeaHerbs(a:Atelier,n:number){
 // Ingredient display only; retain the original drink cups in the restaurant.
 a.box(0,.009,0,.244,.018,.144,paper);
 const h=.079;
 for(const side of [-1,1]){
  const x=side*.056;
  form(a,b0,x,.017,0,[[0,.031,.028],[.021,.036,.032],[h-.010,.044,.040],[h,.045,.041]],paper,16,.76);
  a.round(x,.017+h-.005,0,.043,.009,tea,15);
  for(let j=0;j<4;j++){
   const u=x+(j-1.5)*.010,z=.011+j*.005;
   a.tube([u,h+.015,z],[u+.014,h+.056+side*.016,z+.010],.002,leaf,7);
   a.oval(u,h+.02,z,.013,.003,.008,n%2?mint:leaf,12,6);
  }
 }
}
export function fineStock(c:Joinery,id:FineDetails,b:Bay,u:number,y:number,z:number,w:number,seed:number){
 const count=Math.max(1,Math.min(6,Math.floor(w/.28))),step=w/count,scale=Math.min(1,step/.265);
 for(let i=0;i<count;i++){
  const n=(seed+i)%5;
  c.put(fineNames[id]+' stock '+n,a=>id==='L5-19'?motTeaHerbs(a,n):fineDisplay(a,id,n),
   b,u+(i-(count-1)*.5)*step,y,z,scale,scale,scale,((n%3)-1)*.12);
 }
}
