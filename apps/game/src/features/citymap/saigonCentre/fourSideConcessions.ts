import { axis, Finish, glass, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
export type FourSide='B1-17'|'L2-01'|'L3-11'|'L4-20';
export const fourSideNames={'B1-17':'DELSARY','L2-01':'LACQUART','L3-11':'TINY SHELF','L4-20':'BASICS MOTION'} as const;
const p={
  'B1-17':[0xb19c76,0x756347,0xe6d9be,[0xd1b78e,0x786479,0x666e6f,0x77584a,0x596555]],
  'L2-01':[0x214c44,0x7c9b50,0xe8e1ca,[0xb4b7a7,0x425c52,0xd2c7aa,0x68654e,0xa58162]],
  'L3-11':[0x79a6bc,0x62445c,0xe4d6b7,[0xb47b5e,0xb5a971,0x528285,0x866587,0xab7383]],
  'L4-20':[0x263c57,0xae6944,0xe0d2b6,[0x8c92a8,0xb47f6e,0x788580,0x426f91,0xa89472]],
} as const;
const b0=axis(0,0), black=paint(0x2d3234,Finish.enamel,.59);
const pale=paint(0xefdfbd,Finish.fabric,.70), plate=steel(0xb6a57e,.48), clear=glass(0xced9ce,.17);
export function isFourSide(id:string):id is FourSide{
 return Object.prototype.hasOwnProperty.call(fourSideNames,id);
}
export function fourSideScheme(s:Scheme,id:FourSide):Scheme{
 const [field,edge,lightField,swatch]=p[id],fascia=paint(field,Finish.enamel,.57);
 const lining=paint(lightField,Finish.stone,.67);
 return {...s,fascia,lining,end:veneer(edge),trim:steel(edge,.50),backing:fascia,cabinetry:fascia,
  top:lining,lamp:light(0xffead1,1.27),swatch:[...swatch],logo:0x403936};
}
export function fourSideMark(c:Joinery,id:FourSide,b:Bay,x:number,y:number,z:number,w:number,h:number,reverse=false){
 const size=Math.min(w/3,h);
 if(!c.mill.print.suppliedSign(id,c.a,b,x,y,z,size,reverse))
  c.mill.print.sign(c.a,b,x,y,z,size*3,size,fourSideNames[id],c.st.logo,3,.34,reverse);
}
export function delSaryCase(a:Atelier,n:number){
 const body=paint(p['B1-17'][3][n%5],Finish.enamel,.48),h=n%3===0?.382:.441;
 const w=n%3===0?.120:.131,d=.078;
 form(a,b0,0,0,0,[[.022,w*.78,d*.85],[.045,w*.96,d],[h*.80,w,d],[h-.038,w*.95,d*.95],[h,w*.77,d*.78]],body,18,.55);
 for(const side of [-1,1]) for(const front of [-1,1]){
   const x=side*w*.72,z=front*d*.74;
   a.tube([x-.018,.022,z],[x+.017,.022,z],.021,black,8);
 }
 for(let i=-2;i<=2;i++){
   const x=i*w*.249;
   a.beam([x,.081,-d*.90],[x,h-.037,-d*.94],.007,.010,body);
 }
 a.beam([0,.053,-d*.909],[0,h-.043,-d*.943],.008,.008,black);
 for(const k of [-1,1])a.box(k*.046,h+.006,0,.018,.016,.023,plate);
 a.tube([-.045,h+.017,0],[.045,h+.017,0],.011,black,8);
 a.box(.061,h*.71,-d*.94,.036,.024,.007,plate);
}
export function capsuleShelfProp(a:Atelier,n:number){
 const skin=paint(p['L3-11'][3][n%5],Finish.enamel,.59);
 a.box(0,.008,0,.193,.016,.139,pale);
 if(n%3===0){
  form(a,b0,0,.017,0,[[0,.049,.045],[.02,.054,.05],[.123,.054,.05],[.156,.038,.034]],skin,14,.69);
  a.round(0,.18,0,.042,.019,plate,14);
  a.box(0,.100,-.052,.082,.046,.006,pale);
 }else if(n%3===1){
  for(const k of [-1,1]){
   a.box(k*.045,.071,0,.071,.11,.09,skin);
   a.box(k*.045,.096,-.047,.058,.058,.005,clear);
   a.oval(k*.045,.088,-.050,.015,.010,.005,pale,9,6);
  }
 }else{
  a.oval(-.035,.076,0,.046,.051,.039,skin,15,10);
  a.oval(.047,.059,.01,.024,.052,.024,pale,14,8);
  a.box(.047,.117,.01,.035,.021,.028,plate);
 }
}
export function fourSideShoe(a:Atelier,id:'L2-01'|'L4-20',n:number){
 const upper=paint(p[id][3][n%5],Finish.textile,.70),run=id==='L4-20';
 for(const k of [-1,1]){
  const x=k*.060;
  a.oval(x,.016,0,.048,.016,.125,black,19,8);
  a.oval(x,.034,0,.048,.017,.121,pale,19,8);
  a.oval(x,.056,-.015,.043,.029,.103,upper,18,8);
  a.oval(x,.078,.053,.040,.037,.061,upper,18,8);
  for(let j=0;j<5;j++){
   const z=-.041+j*.015,y=.084+j*.002;
   a.tube([x-.024,y,z],[x+.024,y,z+.006],.003,pale,7);
  }
  for(const h of [-1,1]){
   const v=h*.043;
   if(run){
    a.beam([x+v,.061,-.07],[x+v,.065,-.019],.008,.008,upper);
    a.beam([x+v,.065,-.019],[x+v,.095,.060],.009,.012,plate);
    a.oval(x+v,.027,.053,.004,.010,.025,black,9,5);
   }else{
    a.oval(x+v,.060,.018,.005,.012,.036,upper,12,7);
    a.beam([x+v,.034,-.068],[x+v,.034,.055],.003,.007,pale);
   }
  }
 }
}
export function fourSideStock(c:Joinery,id:FourSide,b:Bay,x:number,y:number,z:number,len:number,n:number){
 const pitch=id==='B1-17'?.36:id==='L3-11'?.22:.27;
 const count=Math.max(1,Math.min(5,Math.floor(len/pitch))), step=len/count,scale=Math.min(1,step/pitch);
 for(let j=0;j<count;j++){
    const k=(n+j*2)%5;
    c.put(fourSideNames[id]+' stock '+k,a=>id==='B1-17'?delSaryCase(a,k):id==='L3-11'?capsuleShelfProp(a,k):fourSideShoe(a,id,k),
      b,x+(j-(count-1)*.5)*step,y,z,scale,scale,scale,((k%3)-1)*.17);
 }
}
