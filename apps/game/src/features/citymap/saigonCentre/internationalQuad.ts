import { axis, Finish, glass, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
export type IntlQuad='L2-09'|'L2-10'|'L2-19'|'L2-21';
export const quadNames={'L2-09':'DANH PHÚ WATCH','L2-10':'KATIE VANE','L2-19':'MAXELLE STUDIO','L2-21':'CHERVA LINKS'} as const;
const t={
 'L2-09':[0x303845,0xa08d6e,0xe8dfcc,[0x42434b,0x6f7478,0xb8a677,0x875944,0x3e4c4d]],
 'L2-10':[0xe7dfcd,0x587261,0xf3e9d3,[0xaac1a0,0x474e44,0xa0726e,0xc0986d,0x684944]],
 'L2-19':[0x792e39,0x9b8a76,0xf0e6d8,[0x982d47,0x3f383a,0xd8c49b,0x74675e,0xb09286]],
 'L2-21':[0x76303e,0xa4a188,0xe0d6bf,[0x825340,0x483343,0x62594d,0xb99d7b,0x3c4651]],
} as const;
const b0=axis(0,0);
const sand=paint(0xe4d1ad,Finish.fabric,.73), brown=paint(0x473731,Finish.fabric,.67);
const metallic=steel(0xb8a372,.47), charcoal=paint(0x323640,Finish.enamel,.5);
const gl=glass(0xc5dde0,.13);
export function isIntlQuad(id:string):id is IntlQuad{
 return Object.prototype.hasOwnProperty.call(quadNames,id);
}
export function quadScheme(s:Scheme,id:IntlQuad):Scheme{
 const [field,accent,pale,swatch]=t[id];
 const fascia=paint(field,Finish.enamel,.55), trim=steel(accent,.49),lining=paint(pale,Finish.stone,.63);
 return {...s,fascia,trim,lining,end:veneer(accent),cabinetry:fascia,top:lining,backing:fascia,
   lamp:light(0xffecd9,1.28),swatch:[...swatch],logo:id==='L2-10'?0x3e4a3f:0xffead7};
}
export function quadMark(c:Joinery,id:IntlQuad,b:Bay,x:number,y:number,z:number,w:number,h:number,inside=false){
 const size=Math.min(w/3,h);
 if(!c.mill.print.suppliedSign(id,c.a,b,x,y,z,size,inside))
  c.mill.print.sign(c.a,b,x,y,z,size*3,size,quadNames[id],c.st.logo,3,.4,inside);
}
export function quadBag(a:Atelier,n:number){
 const v=paint(t['L2-10'][3][n%5],Finish.fabric,.58);
 const w=.129, h=n%2===0?.183:.227, d=n%2===0?.066:.073;
 form(a,b0,0,0,0,[[0,w*.81,d*.72],[.023,w,d],[h*.65,w*.94,d*.91],[h,w*.82,d*.66]],v,18,.66);
 a.oval(0,h*.62,-d,.099,.056,.014,v,16,9);
 a.box(0,h*.541,-d-.011,.032,.018,.009,metallic);
 for(const side of [-1,1]) {
   arc(a,b0,0,h-.024,side*.044,.067,.078,.010,brown,11);
   a.box(side*.068,h-.012,-.042,.025,.039,.013,metallic);
 }
 a.box(.107,h*.51,-.055,.023,.054,.011,sand);
}
export function quadWatch(a:Atelier,n:number){
 const body=paint(t['L2-09'][3][n%5],Finish.enamel,.53);
 a.box(0,.013,0,.141,.026,.114,charcoal);
 a.oval(0,.045,.008,.059,.024,.042,sand,15,8);
 for(let i=0;i<7;i++){
  const z=-.047+i*.016,y=.052+Math.sin(i*Math.PI/7)*.018;
  a.box(0,y,z,.032,.009,.019,n%4===0?metallic:body);
 }
 const y=.082,z=-.013;
 a.tube([0,y-.008,z],[0,y+.004,z],.030,metallic,18);
 a.tube([0,y+.003,z],[0,y+.005,z],.025,n%2?charcoal:sand,16);
 for(let i=0;i<12;i++){
  const k=i*Math.PI/6;
  a.oval(Math.cos(k)*.021,y+.006,z+Math.sin(k)*.021,.0017,.001,.0017,n%2?sand:charcoal,5,4);
 }
 a.beam([0,y+.008,z],[-.008,y+.008,z-.012],.0018,.0018,metallic);
 a.beam([0,y+.008,z],[.013,y+.008,z-.003],.0018,.0018,metallic);
 a.tube([0,y+.009,z],[0,y+.012,z],.026,gl,18);
}
export function quadFold(a:Atelier,id:'L2-19'|'L2-21',n:number){
 const body=paint(t[id][3][n%5],Finish.textile,.75);
 const p=id==='L2-21';
 for(let i=0;i<3;i++){
  const h=i*.032;
  const edge=p?.107:.12;
  form(a,b0,0,h,0,[[0,edge*.91,.100],[.010,edge,.112],[.025,edge*.98,.107],[.032,edge*.88,.096]],i%2===0?body:sand,16,.45);
 }
 for(const sign of [-1,1])
  a.beam([sign*.019,.096,-.035],[sign*.067,.096,.018],.009,.007,p?sand:body);
 a.box(0,.102,-.016,.012,.009,.057,p?metallic:brown);
 if(p) a.box(.039,.103,.046,.043,.006,.012,metallic);
}
export function quadGarment(a:Atelier,id:'L2-19'|'L2-21',n:number){
 const body=paint(t[id][3][n%5],Finish.textile,.69), sport=id==='L2-21';
 form(a,b0,0,0,0,[[-.693,.170,.042],[-.670,.184,.048],[-.529,.166,.064],
   [-.395,.161,.052],[-.260,.184,.052],[-.181,.174,.043],[-.156,.080,.034]],body,19,.57);
 for(const k of [-1,1]){
  const armEnd: [number,number,number]=[k*(sport?.252:.243),sport?-.310:-.525,.013];
  a.tube([k*.149,-.207,.003],armEnd,.043,body,12,.028);
  a.beam([k*.145,-.212,-.041],[k*.149,-.384,-.058],.007,.007,sport?sand:body);
 }
 a.beam([0,-.169,-.027],[0,-.626,-.045],sport?.012:.023,.011,sport?sand:brown);
 a.tube([0,-.184,0],[0,-.04,0],.006,metallic,8);
 a.tube([0,-.04,0],[.021,-.012,0],.005,metallic,8);
 a.tube([.021,-.012,0],[0,.018,0],.005,metallic,8);
}
export function quadStock(c:Joinery,id:IntlQuad,b:Bay,x:number,y:number,z:number,w:number,seed:number){
 const pitch=id==='L2-09'?.178:id==='L2-10'?.34:.29;
 const count=Math.max(1,Math.min(5,Math.floor(w/pitch))), step=w/count;
 const scale=Math.min(1,step/pitch);
 for(let j=0;j<count;j++){
  const n=(seed+j*2)%5;
  c.put(quadNames[id]+' stock '+n,a=>id==='L2-09'?quadWatch(a,n):id==='L2-10'?quadBag(a,n):quadFold(a,id,n),
    b,x+(j-(count-1)*.5)*step,y,z,scale,scale,scale,((n%3)-1)*.16);
 }
}
export function quadRail(c:Joinery,id:'L2-19'|'L2-21',b:Bay,y:number,z:number,w:number,seed:number){
 const count=Math.max(1,Math.floor(w/.255)),step=w/count;
 for(let j=0;j<count;j++){
  const n=(seed+j)%5;
  c.put(quadNames[id]+' rail '+n,a=>quadGarment(a,id,n),b,(j-(count-1)*.5)*step,y,z,.96,1,1,1.27);
 }
}
