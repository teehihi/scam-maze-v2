import { axis, Finish, glass, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';
export type LocalSpecialist='B2-34'|'B2-35'|'B2-38'|'L4-17';
export const localSpecialistNames={'B2-34':'AGATAMI','B2-35':'LỤC MIÊN','B2-38':'AZURE PEPPER','L4-17':'KEEPSAKE & JOY'} as const;
const z0=axis(0,0);
const fields={
  'B2-34':[0xe3d2a7,0x9b3d2b,0xf0e4c8,0x77513c],
  'B2-35':[0x326662,0x986f42,0xf0deaf,0x79563c],
  'B2-38':[0x152b5b,0x3a8a9c,0xe0d9c0,0x4a3e38],
  'L4-17':[0xa9c0a3,0x71587a,0xf0dbbf,0x9d7557],
} as const;
export function isLocalSpecialist(id:string):id is LocalSpecialist{
  return Object.prototype.hasOwnProperty.call(localSpecialistNames,id);
}
export function localSpecialistScheme(s:Scheme,id:LocalSpecialist):Scheme{
  const [field,accent,pale,wood]=fields[id];
  const fascia=paint(field,Finish.enamel,.58), trim=steel(accent,.49), lining=paint(pale,Finish.stone,.62);
  const grain=veneer(wood);
  return {...s,fascia,trim,lining,end:grain,backing:fascia,top:lining,cabinetry:grain,
    logo:id==='B2-38'?0xfaead1:0x4e3327,lamp:light(id==='B2-38'?0xe1eeff:0xffecd3,1.25)};
}
export function localSpecialistMark(print:Mill['print'],a:Atelier,id:LocalSpecialist,b:Bay,x:number,y:number,z:number,w:number,h:number,inside=false){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(id,a,b,x,y,z,size,inside))
    print.sign(a,b,x,y,z,3*size,size,localSpecialistNames[id],id==='B2-38'?0xfaead1:0x4e3327,3,.42,inside);
}
const paper=paint(0xe8d2a7,Finish.enamel,.62), leaf=paint(0x386c57,Finish.enamel,.56);
const kraft=paint(0xaa7b4c,Finish.fabric,.69), red=paint(0xa8422b,Finish.enamel,.54);
const foil=steel(0xbe9258,.45), dark=paint(0x3d3230,Finish.enamel,.55);
const herbs=[0x668365,0xa08e62,0xb17983,0xac8556,0x9d774b].map(v=>paint(v,Finish.fabric,.62));
export function pantryDisplay(a:Atelier,id:'B2-34'|'B2-35',n:number){
  if(id==='B2-34'){
    if(n%3===0){
      form(a,z0,0,0,0,[[0,.048,.047],[.027,.053,.048],[.152,.046,.048],[.199,.035,.039],[.222,.022,.024]],glass(0xc7843a,.51),15,.9);
      a.round(0,.226,0,.026,.015,dark,13);
      a.block(z0,0,.113,-.047,.076,.056,.005,paper);
      a.block(z0,0,.124,-.051,.063,.011,.005,red);
    }else{
      const h=n%3===1?.179:.239;
      a.box(0,h*.5,0,.142,h,.046,n%2?paper:kraft);
      a.box(0,h*.58,-.025,.119,.050,.008,red);
      a.box(0,h*.47,-.025,.083,.013,.008,foil);
      a.box(0,h*.847,-.025,.11,.021,.008,dark);
    }
    return;
  }
  const herb=herbs[n%herbs.length];
  if(n%3===0){
    const h=.154;
    form(a,z0,0,0,0,[[0,.052,.051],[.015,.059,.057],[h-.012,.059,.057],[h,.055,.054]],herb,16,.84);
    a.round(0,h+.005,0,.062,.014,foil,17);
    a.block(z0,0,.082,-.058,.090,.063,.004,paper);
    a.oval(0,.083,-.061,.020,.012,.005,leaf,10,6);
  }else{
    form(a,z0,0,0,0,[[0,.063,.037],[.017,.074,.049],[.166,.073,.035],[.217,.067,.023]],paper,16,.55);
    a.box(0,.211,0,.14,.012,.043,leaf);
    a.box(0,.112,-.04,.113,.071,.009,leaf);
    a.oval(0,.118,-.046,.025,.017,.006,herb,13,7);
  }
}
export function azurePlate(a:Atelier,n:number){
  const ceramic=paint(n%2===0?0x294d6d:0xded5b8,Finish.stone,.45);
  const noodle=paint(0xccaa65,Finish.enamel,.56), bean=paint(0xd2c6a0,Finish.enamel,.62);
  const lime=paint(0x8faa58,Finish.enamel,.61), shrimp=paint(0xdb7e60,Finish.enamel,.62);
  // Shallow oval noodles on a plate, within a 32 cm table sample.
  form(a,z0,0,0,0,[[0,.101,.087],[.013,.136,.103],[.024,.145,.112],[.031,.143,.11]],ceramic,20,.81);
  a.oval(0,.032,0,.117,.018,.084,noodle,20,9);
  for(let j=0;j<8;j++){
    const u=-.086+j*.021;
    a.beam([u,.048,-.054],[u+.042,.052,-.013],.004,.005,noodle);
    a.beam([u+.042,.052,-.013],[u+.015,.049,.052],.005,.005,j%3===0?leaf:noodle);
  }
  for(let j=0;j<7;j++){
    const x=Math.cos(j*2.5)*.055,z=Math.sin(j*2.5)*.061;
    a.oval(x,.052,z,.009,.005,.008,j%3===0?bean:leaf,7,5);
  }
  for(const k of [-1,1]){
    a.oval(k*.055,.057,.014,.030,.013,.021,shrimp,11,7);
    a.oval(k*.056,.057,.020,.015,.011,.012,bean,10,6);
  }
  a.oval(.081,.048,-.063,.028,.012,.019,lime,13,6);
  a.oval(.076,.055,-.063,.021,.008,.012,paper,10,7);
}
export function keepsakeProp(a:Atelier,n:number){
  const cloth=herbs[n%herbs.length], cream=paint(0xe6c18f,Finish.fabric,.76);
  if(n%3===0){
    a.box(0,.071,0,.19,.142,.127,cloth);
    a.box(0,.137,0,.20,.020,.139,cream);
    a.box(0,.082,-.068,.030,.154,.009,leaf);
    a.oval(-.032,.167,0,.034,.014,.014,leaf,11,8);
    a.oval(.032,.167,0,.034,.014,.014,leaf,11,8);
  }else{
    const h=.233;
    a.oval(0,.102,0,.062,.089,.044,cloth,14,9);
    a.oval(0,.196,-.013,.068,.063,.052,cloth,17,10);
    for(const side of [-1,1]){
      a.oval(side*.04,.029,-.034,.037,.029,.042,cloth,13,7);
      a.oval(side*.063,.115,-.014,.026,.043,.026,cloth,12,7);
      a.oval(side*.046,h+.014,.005,.024,n%3===1?.025:.046,.015,cloth,12,7);
      a.oval(side*.027,.207,-.061,.006,.006,.004,dark,10,6);
    }
    a.oval(0,.178,-.061,.025,.017,.010,cream,14,7);
    a.oval(0,.183,-.072,.007,.004,.003,dark,8,6);
    a.box(.065,.082,-.017,.032,.039,.009,paper);
  }
}
export function localSpecialistStock(c:Joinery,id:LocalSpecialist,b:Bay,u:number,h:number,z:number,w:number,seed:number){
  const count=Math.max(1,Math.min(5,Math.floor(w/(id==='B2-38'?.36:.21))));
  const step=w/count,scale=Math.min(1,step/(id==='B2-38'?.322:id==='L4-17'?.24:.175));
  for(let j=0;j<count;j++){
    const n=(seed+j*2)%5;
    c.put(localSpecialistNames[id]+' display '+n,a=>{
      if(id==='B2-34'||id==='B2-35') pantryDisplay(a,id,n);
      else if(id==='B2-38') azurePlate(a,n);
      else keepsakeProp(a,n);
    },b,u+(j-(count-1)/2)*step,h,z,scale,scale,scale,((n%3)-1)*.14);
  }
}
