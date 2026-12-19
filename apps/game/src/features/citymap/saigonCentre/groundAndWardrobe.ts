import { axis, Finish, glass, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import { foldedOxford, oxfordDetails } from './l1/clubFittings';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
export type GroundWardrobe='L1-21'|'L1-41'|'L2-11'|'L2-52';
const names={'L1-21':'GENT FIELD CLUB','L1-41':'ÉTÉ ROSELLE','L2-11':'MOSCATO EDIT','L2-52':'COPEN LOOM'} as const;
const tones={
 'L1-21':[0x1a2d44,0xa3936d,0xe7d9bd,[0x4c5455,0x576653,0x825b55,0xbb9a6f,0xc5b8a0]],
 'L1-41':[0x522843,0xbd936d,0xece2ce,[0x856472,0xa45565,0x49435b,0xab8d80,0x735563]],
 'L2-11':[0x9a3934,0x514541,0xf0d4b8,[0xe07a55,0x673b49,0x544a4c,0x75788b,0xb08e71]],
 'L2-52':[0xb7bbaa,0x895e44,0xf0e2c5,[0x9f9c85,0xc4ab80,0xa27865,0x748473,0xe3c79e]],
} as const;
const b0=axis(0,0);
const linen=paint(0xe4d5b4,Finish.fabric,.76), gold=steel(0xc8a272,.47), ink=paint(0x392c34,Finish.enamel,.48);
export function isGroundWardrobe(id:string):id is GroundWardrobe {
 return Object.prototype.hasOwnProperty.call(names,id);
}
export function groundWardrobeScheme(s:Scheme,id:GroundWardrobe):Scheme {
 const [field,edge,pale,swatch]=tones[id];
 const fascia=paint(field,Finish.enamel,.55), trim=steel(edge,.45), lining=paint(pale,Finish.stone,.60);
 return {...s,fascia,trim,lining,top:lining,backing:fascia,
  cabinetry:id==='L1-21'?veneer(0x51392e):fascia,swatch:[...swatch],
  logo:id==='L2-52'?0x513238:0xf9e8bd,lamp:light(0xffebd8,1.28)};
}
export function groundMark(c:Joinery,id:GroundWardrobe,b:Bay,x:number,y:number,z:number,w:number,h:number,inside=false){
 const size=Math.min(w/3,h);
 if(!c.mill.print.suppliedSign(id,c.a,b,x,y,z,size,inside))
   c.mill.print.sign(c.a,b,x,y,z,size*3,size,names[id],c.st.logo,3,.39,inside);
}
export function roseTester(a:Atelier,n:number){
 const glassTint=glass(tones['L1-41'][3][n%5],.44);
 a.box(0,.008,0,.213,.016,.123,linen);
 if(n%3===0){
   const h=.133;
   form(a,b0,0,.016,0,[[0,.047,.037],[.011,.053,.040],[h-.014,.048,.037],[h,.027,.026]],glassTint,18,.79);
   a.round(0,h+.026,0,.029,.020,gold,17);
   a.round(0,h+.043,0,.020,.015,ink,13);
   a.oval(0,.096,-.039,.021,.015,.004,linen,11,7);
 }else if(n%3===1){
   form(a,b0,-.028,.016,.01,[[0,.049,.046],[.012,.054,.051],[.058,.054,.051],[.069,.050,.049]],glassTint,17,.77);
   a.round(-.028,.091,.01,.056,.018,gold,17);
   a.box(.049,.035,-.022,.068,.038,.068,ink);
 }else{
   for(const k of [-1,1]){
     const u=k*.05;
     form(a,b0,u,.017,0,[[0,.028,.023],[.017,.036,.029],[.111,.031,.025],[.128,.021,.021]],glassTint,14,.65);
     a.round(u,.153,0,.022,.021,gold,14);
   }
 }
}
export function curatedFold(a:Atelier,id:Exclude<GroundWardrobe,'L1-41'>,n:number){
 const shade=paint(tones[id][3][n%5],Finish.textile,.76), oxford=id==='L1-21', light=id==='L2-52';
 for(let j=0;j<3;j++){
  const h=j*.031, w=light?.114:oxford?.109:.118;
  form(a,b0,0,h,0,[[0,w*.88,.096],[.012,w,.110],[.025,w*.98,.103],[.032,w*.91,.094]],j%2===0?shade:linen,17,.48);
 }
 if(oxford||light) for(const s of [-1,1]) a.beam([s*.022,.099,-.048],[s*.060,.098,.013],.012,.008,light?shade:linen);
 if(!oxford&&!light)for(let k=0;k<3;k++) a.box(-.039+k*.038,.102,.039,.023,.006,.012,linen);
 a.box(0,.103,-.015,.012,.008,.048,oxford?linen:shade);
}
export function curatedGarment(a:Atelier,id:Exclude<GroundWardrobe,'L1-41'>,n:number){
 const shade=paint(tones[id][3][n%5],Finish.textile,.74), light=id==='L2-52',oxford=id==='L1-21';
 form(a,b0,0,0,0,[[light?-.783:-.729,.182,.039],[-.691,.176,.052],
  [-.480,.164,.056],[-.335,.177,.052],[-.243,.175,.051],[-.172,.080,.035]],shade,19,light?.57:.51);
 for(const s of [-1,1]){
  const end:[number,number,number]=[s*.241,oxford?-.557:-.328,.009];
  a.tube([s*.146,-.212,0],end,.041,shade,12,.031);
  a.beam([s*.077,-.201,-.035],[s*.019,-.337,-.056],.011,.006,light?shade:linen);
 }
 if(oxford||light){for(let j=0;j<5;j++) a.oval(0,-.272-j*.063,-.057,.0045,.0045,.003,linen,8,6);}
 else{
   for(let j=0;j<3;j++) a.box(-.055+j*.042,-.373,-.054,.016,.046,.008,linen);
   a.beam([-.097,-.426,-.052],[.097,-.426,-.052],.004,.004,linen);
 }
 a.tube([0,-.182,0],[0,-.042,0],.006,gold,8);
 a.tube([0,-.042,0],[.026,-.016,0],.005,gold,8);
 a.tube([.026,-.016,0],[0,.018,0],.005,gold,8);
}
export function groundWardrobeStock(c:Joinery,id:GroundWardrobe,b:Bay,x:number,y:number,z:number,w:number,seed:number){
 const count=Math.max(1,Math.min(5,Math.floor(w/(id==='L1-41'?.22:.29)))), step=w/count;
 const scale=Math.min(1,step/(id==='L1-41'?.219:.263));
 for(let j=0;j<count;j++){
  const t=(seed+j*2)%5;
  c.put(names[id]+' stock '+t,a=>{
   if(id==='L1-41')return roseTester(a,t);
   curatedFold(a,id,t);
   if(id==='L1-21')foldedOxford(a,tones[id][3][t],t);
  },
   b,x+(j-(count-1)*.5)*step,y,z,scale,scale,scale,((t%3)-1)*.15);
 }
}
export function groundWardrobeRail(c:Joinery,id:Exclude<GroundWardrobe,'L1-41'>,b:Bay,h:number,z:number,w:number,seed:number){
 const count=Math.max(1,Math.floor(w/.258)),step=w/count;
 for(let j=0;j<count;j++){
  const n=(j+seed)%5;
  c.put(names[id]+' rail '+n,a=>{
   curatedGarment(a,id,n);
   if(id==='L1-21')oxfordDetails(a,tones[id][3][n],n);
  },b,(j-(count-1)*.5)*step,h,z,.96,1,1,1.29);
 }
}
