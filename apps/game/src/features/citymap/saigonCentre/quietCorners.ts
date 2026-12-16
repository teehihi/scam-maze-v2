import { axis, Finish, glass, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
export type QuietCorner='B2-07'|'B2-15'|'B1-21'|'L1-29';
export const quietNames={'B2-07':'FUKUVER TEA','B2-15':'BẾP NHÀ QUÊ','B1-21':'MÂY MISONG','L1-29':'OASIS BOTANICS'} as const;
const tones={
 'B2-07':[0x466352,0xb89a64,0xe5d1a4,[0x7b996b,0xcab482,0x66846d,0x7c6449,0x8f915d]],
 'B2-15':[0x854332,0x987d50,0xf0d9b2,[0x945c45,0x9d8a62,0xad8665,0x8c6b56,0x6f8270]],
 'B1-21':[0x916040,0xc6a678,0xecd8b5,[0xbb8e66,0x8f6f58,0x7b6656,0xd0b29b,0xd0b6a3]],
 'L1-29':[0x416255,0x8da692,0xe9e4ca,[0x849576,0xb9b398,0x5e8877,0x9bac81,0xafbec0]],
} as const;
const b0=axis(0,0), paper=paint(0xeddcba,Finish.fabric,.69);
const stone=paint(0xd0c5aa,Finish.stone,.55), dark=paint(0x413c36,Finish.enamel,.57);
const terracotta=paint(0x9f6451,Finish.enamel,.66), moss=paint(0x688651,Finish.enamel,.61);
const clay=paint(0x97684c,Finish.fabric,.61), white=paint(0xf1e6ce,Finish.ceramic,.64);
export function isQuietCorner(id:string):id is QuietCorner{
 return Object.prototype.hasOwnProperty.call(quietNames,id);
}
export function quietScheme(s:Scheme,id:QuietCorner):Scheme{
 const [field,edge,pale,swatch]=tones[id],fascia=paint(field,Finish.enamel,.62);
 const trim=steel(edge,.48),lining=paint(pale,Finish.stone,.67);
 return {...s,fascia,trim,lining,end:veneer(edge),backing:fascia,cabinetry:fascia,top:lining,
  lamp:light(0xffe6c8,1.28),fabric:paint(swatch[3],Finish.fabric,.75),swatch:[...swatch],logo:0xffecd1};
}
export function quietMark(c:Joinery,id:QuietCorner,b:Bay,x:number,y:number,z:number,w:number,h:number,inside=false){
 const size=Math.min(w/3,h);
 if(!c.mill.print.suppliedSign(id,c.a,b,x,y,z,size,inside))
  c.mill.print.sign(c.a,b,x,y,z,size*3,size,quietNames[id],c.st.logo,3,.32,inside);
}
export function fukuTea(a:Atelier,n:number){
 a.box(0,.009,0,.238,.018,.156,clay);
 const x=.058;
 form(a,b0,x,.018,0,[[0,.028,.024],[.018,.037,.034],[.094,.035,.033],[.107,.031,.034]],moss,16,.76);
 a.round(x,.133,0,.037,.018,paper,17);
 a.box(x,.088,-.034,.063,.045,.006,paper);
 form(a,b0,-.055,.018,.01,[[0,.029,.027],[.016,.046,.041],[.042,.056,.049],[.053,.055,.049]],white,16,.77);
 a.round(-.055,.068,.01,.051,.008,n%2?moss:teaColor,16);
 a.box(-.019,.022,-.052,.120,.008,.011,stone);
}
const teaColor=paint(0xa2a35f,Finish.enamel,.61);
export function homeRice(a:Atelier,n:number){
 const rice=paint(0xe4d5ae,Finish.enamel,.59),sauce=paint(0xb17d57,Finish.enamel,.53);
 a.oval(0,.011,0,.139,.011,.114,terracotta,21,8);
 a.oval(0,.023,0,.125,.008,.102,white,19,8);
 a.oval(-.038,.04,-.010,.045,.022,.049,rice,18,8);
 for(let j=0;j<5;j++){
  const u=.027+(j%2)*.029,v=-.052+j*.021;
  a.oval(u,.037,v,.024,.015,.011,j%3?sauce:moss,13,6);
 }
 for(const k of [-1,1]){
   a.oval(k*.026,.031,.051,.023,.004,.010,n%2?moss:teaColor,9,6);
 }
 a.box(.078,.026,-.051,.014,.006,.072,paper);
}
export function quietBeautyProp(a:Atelier,id:'B1-21'|'L1-29',n:number){
 const skin=paint(tones[id][3][n%5],Finish.enamel,.51);
 a.box(0,.009,0,.200,.018,.135,stone);
 if(n%2===0){
   a.box(-.038,.038,0,.092,.045,.091,paper);
   a.box(-.038,.061,0,.088,.017,.088,white);
   form(a,b0,.053,.018,.012,[[0,.026,.026],[.014,.030,.028],[.094,.028,.026],[.103,.017,.018]],skin,16,.6);
   a.round(.053,.127,.012,.020,.019,dark,12);
 }else{
   form(a,b0,-.034,.018,.007,[[0,.038,.032],[.013,.041,.035],[.107,.039,.036],[.114,.032,.030]],
     glass(id==='L1-29'?0x94b091:0xcb965f,.52),15,.57);
   a.round(-.034,.134,.007,.032,.016,dark,13);
   a.box(-.034,.092,-.025,.063,.036,.006,paper);
   a.oval(.044,.044,-.012,.033,.026,.031,skin,12,7);
 }
}
export function quietStock(c:Joinery,id:QuietCorner,b:Bay,x:number,y:number,z:number,w:number,seed:number){
 const count=Math.max(1,Math.min(5,Math.floor(w/.285))),step=w/count,scale=Math.min(1,step/.282);
 for(let j=0;j<count;j++){
  const n=(j+seed)%5;
  c.put(quietNames[id]+' stock '+n,a=>id==='B2-07'?fukuTea(a,n):id==='B2-15'?homeRice(a,n):quietBeautyProp(a,id,n),
    b,x+(j-(count-1)*.5)*step,y,z,scale,scale,scale,((n%3)-1)*.12);
 }
}
