import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export type LastSportBay='L3-27'|'L3-46';
export const lastSportNames={'L3-27':'FLEXSTRIDE LAB','L3-46':'SUPERSIDE SPORT'} as const;
const field={'L3-27':0x286457,'L3-46':0x314d6c};
const neutral=paint(0xe3d5af,Finish.stone,.61), foil=steel(0xbf9250,.46);
const base=axis(0,0), matte=paint(0x333843,Finish.textile,.71), lightTape=paint(0xe3d4ab,Finish.textile,.75);
const fabrics=[0x6b9381,0x424b65,0xb0764d,0x72715c,0xa18479].map(x=>paint(x,Finish.textile,.72));
const ball=[0xb9704b,0x7e7963,0xc59861,0x526273,0x905f59].map(x=>paint(x,Finish.enamel,.59));
export function isLastSportBay(id:string):id is LastSportBay{
 return id==='L3-27'||id==='L3-46';
}
export function lastSportScheme(s:Scheme,id:LastSportBay):Scheme{
 const fascia=paint(field[id],Finish.enamel,.62), trim=steel(id==='L3-27'?0xb5aa66:0xcc9060,.51);
 return {...s,fascia,trim,lining:neutral,end:veneer(0x958065),backing:fascia,cabinetry:fascia,top:neutral,
    logo:0xffe8c1,lamp:light(0xffe8ce,1.22)};
}
export function lastSportMark(c:Joinery,id:LastSportBay,b:Bay,x:number,y:number,z:number,w:number,h:number,reversed=false){
 const size=Math.min(w/3,h);
 if(!c.mill.print.suppliedSign(id,c.a,b,x,y,z,size,reversed))
  c.mill.print.sign(c.a,b,x,y,z,3*size,size,lastSportNames[id],0xffecd2,3,.29,reversed);
}
export function flexProp(a:Atelier,n:number){
 const m=fabrics[n%5];
 a.box(0,.007,0,.225,.014,.151,neutral);
 if(n%2===0){
   for(const k of [-1,1]){
     const x=k*.041;
     a.tube([x-.025,.052,.015],[x+.025,.052,.015],.039,m,20);
     a.tube([x-.028,.052,.015],[x-.025,.052,.015],.021,lightTape,16);
     a.tube([x+.025,.052,.015],[x+.028,.052,.015],.021,lightTape,16);
     a.tube([x-.029,.052,.015],[x+.029,.052,.015],.011,matte,12);
   }
 }else{
   for(let k=0;k<3;k++){
     const h=.013+k*.019;
     a.box(0,h+.011,-.002,.151,.022,.116,k%2?lightTape:m);
     a.box(0,h+.010,-.064,.036,.014,.005,foil);
   }
 }
}
export function superProp(a:Atelier,n:number){
 const m=ball[n%5];
 if(n%3===0){
   a.oval(0,.016,0,.073,.016,.061,neutral,14,7);
   a.oval(0,.111,0,.083,.082,.081,m,22,12);
   for(let i=0;i<16;i++){
     const point=(j:number):[number,number,number]=>[Math.cos(j*Math.PI/8)*.083,.111,Math.sin(j*Math.PI/8)*.081];
     const side=(j:number):[number,number,number]=>[.002,.111+Math.cos(j*Math.PI/8)*.082,Math.sin(j*Math.PI/8)*.081];
     a.tube(point(i),point(i+1),.0025,matte,7);
     a.tube(side(i),side(i+1),.0025,matte,7);
   }
 }else{
   for(const k of [-1,1]){
     const x=k*.064;
     form(a,base,x,0,0,[[0,.028,.026],[.021,.046,.042],[.111,.012,.011]],m,14,.82);
     a.round(x,.113,0,.012,.020,m,13);
     a.round(x,.033,0,.043,.009,lightTape,15);
   }
 }
}
export function lastSportStock(c:Joinery,id:LastSportBay,b:Bay,x:number,y:number,z:number,w:number,seed:number){
 const count=Math.max(1,Math.min(5,Math.floor(w/.266))),step=w/count,scale=Math.min(1,step/.245);
 for(let j=0;j<count;j++){
  const n=(seed+j*2)%5;
  c.put(lastSportNames[id]+' stock '+n,a=>id==='L3-27'?flexProp(a,n):superProp(a,n),
    b,x+(j-(count-1)*.5)*step,y,z,scale,scale,scale,(n%3-1)*.17);
 }
}
