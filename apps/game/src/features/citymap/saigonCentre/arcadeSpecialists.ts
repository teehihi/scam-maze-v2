import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export type ArcadeSpecialist='B1-18'|'B1-19'|'L3-42'|'L3-47';
const names={'B1-18':'SABLUME','B1-19':'CLARROW','L3-42':'CLOUD TREK','L3-47':'FRESH BRIM'} as const;
const color={
  'B1-18':[0xa2a98f,0x8a6740,0xeee2c6,[0x968465,0x9d6853,0x92896a,0x745744,0x444d3d]],
  'B1-19':[0xe1ceb0,0x463a2b,0xf3e4ca,[0x4f4035,0x73543d,0x985e38,0x292627,0x686758]],
  'L3-42':[0x10372d,0x278e91,0xe0e5d7,[0xa3afb1,0xad7b51,0x2f645e,0x427180,0x554d59]],
  'L3-47':[0x322338,0x46704e,0xe1d6c0,[0x603c54,0x52705b,0xb5ad92,0x93825c,0x46515d]],
} as const;
const box=axis(0,0), buckle=steel(0xb89752,.47), black=paint(0x29292b,Finish.enamel,.59);
const thread=paint(0xe0d4ad,Finish.fabric,.69), jade=paint(0x2c7778,Finish.enamel,.56);
export function isArcadeSpecialist(id:string):id is ArcadeSpecialist{
  return Object.prototype.hasOwnProperty.call(names,id);
}
export function arcadeSpecialistScheme(s:Scheme,id:ArcadeSpecialist):Scheme{
  const [field,accent,pale,swatch]=color[id];
  const fascia=paint(field,Finish.enamel,.57), trim=steel(accent,.50),lining=paint(pale,Finish.stone,.69);
  return {...s,fascia,trim,lining,end:lining,backing:fascia,top:lining,
    cabinetry:id==='B1-19'?veneer(0x977251):fascia,swatch:[...swatch],lamp:light(0xffebd1,1.31),logo:0x40392e};
}
export function arcadeSpecialistMark(c:Joinery,id:ArcadeSpecialist,b:Bay,x:number,y:number,z:number,w:number,h:number,inside=false){
  return c.mill.print.suppliedSign(id,c.a,b,x,y,z,Math.max(.03,Math.min(w/3,h)),inside);
}
export function arcSpecialistProp(a:Atelier,id:ArcadeSpecialist,n:number){
  const colorNow=paint(color[id][3][n%5],Finish.fabric,.63);
  if(id==='B1-18'){
    // Broad gusset and folded, petal-shaped flap: distinctive city handbag, not luggage.
    const w=.142,h=(n%2?.195:.222),d=.064;
    form(a,box,0,0,0,[[0,w*.84,d*.75],[.019,w,d],[h*.71,w*.96,d*.91],[h,w*.80,d*.73]],colorNow,17,.64);
    a.oval(0,h*.77,-d,.110,.046,.014,colorNow,18,8);
    a.oval(0,h*.58,-d-.012,.026,.013,.007,buckle,12,8);
    for(const side of [-1,1]){
      arc(a,box,0,h-.022,side*.038,.073,.073,.009,black,11);
      a.box(side*.073,h-.012,-.038,.024,.033,.014,buckle);
    }
    for(const k of [-1,1])a.tube([.10*k,.027,-.043],[.093*k,h*.64,-.048],.003,thread,6);
    return;
  }
  if(id==='L3-47'){
    // Two different hat silhouettes stay on a display stanchion.
    const bucket=n%3!==1;
    a.oval(0,.009,0,.082,.009,.071,black,16,6);
    a.box(0,.055,0,.028,.093,.029,black);
    if(bucket){
      form(a,box,0,.096,0,[[0,.111,.101],[.027,.084,.078],[.049,.072,.068],[.133,.063,.058]],colorNow,21,.82);
      form(a,box,0,.115,0,[[0,.087,.083],[.008,.086,.082],[.012,.083,.079]],thread,18,.8);
    }else{
      form(a,box,0,.108,.01,[[0,.081,.077],[.04,.079,.075],[.068,.063,.057],[.092,.035,.032],[.096,.004,.005]],colorNow,18,.83);
      a.oval(0,.115,-.068,.080,.010,.069,colorNow,19,8);
      a.oval(0,.189,-.054,.019,.01,.007,thread,12,8);
    }
    return;
  }
  const trail=id==='L3-42',sole=trail?thread:black;
  for(const side of [-1,1]){
    const x=side*.063;
    a.oval(x,.021,0,.050,.021,.125,sole,20,8);
    if(trail){
      // Segmented pod tread differs from the low leather everyday shoe.
      for(const row of [-1,0,1])for(const k of [-1,1])
        a.box(x+k*.028,.012,row*.062,.032,.023,.043,jade);
      a.oval(x,.052,-.008,.046,.031,.111,colorNow,18,8);
      a.oval(x,.077,.051,.044,.051,.062,colorNow,18,8);
      for(const k of [-1,1])
        a.beam([x+k*.040,.061,-.082],[x+k*.033,.078,.042],.008,.014,jade);
    }else{
      a.oval(x,.045,-.022,.047,.024,.099,colorNow,19,8);
      a.oval(x,.056,.054,.044,.035,.063,colorNow,19,9);
      a.box(x,.017,.074,.067,.034,.076,black);
      a.tube([x-.040,.062,-.062],[x+.040,.062,-.062],.004,thread,8);
    }
    for(let j=0;j<4;j++){
      const z=-.028+j*.015,y=(trail?.082:.063)+j*.006;
      a.tube([x-.024,y,z],[x+.024,y+.002,z+.010],.003,thread,6);
    }
  }
}
export function arcadeSpecialistStock(c:Joinery,id:ArcadeSpecialist,b:Bay,x:number,y:number,z:number,len:number,seed:number){
  const count=len>.69?2:1,scale=Math.min(1,len/count/.34);
  for(let j=0;j<count;j++){
    const n=(seed+2*j)%5;
    c.put(names[id]+' display '+n,a=>arcSpecialistProp(a,id,n),
      b,x+(j-(count-1)/2)*len*.48,y,z,scale,scale,scale,((n%3)-1)*.19);
  }
}
