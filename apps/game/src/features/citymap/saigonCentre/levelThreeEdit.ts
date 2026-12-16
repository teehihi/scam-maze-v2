import { axis, Finish, glass, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
export type LevelThreeEdit='L3-28'|'L3-45'|'L3-48'|'L3-49';
export const levelThreeNames={'L3-28':'WAVE TIDE','L3-45':'STRIDE BALANCE','L3-48':'VALENCOURT','L3-49':'FREDEROW CLUB'} as const;
const tone={
  'L3-28':[0x1c4567,0x5ab6c1,0xe2e4d9,[0x29546f,0x436173,0x3e92a6,0xb8c0b5,0x2d5860]],
  'L3-45':[0x253c5b,0xc78447,0xe4dbcc,[0x9cabb6,0x74808a,0xb4a087,0x686d70,0xa86d50]],
  'L3-48':[0xd1bc9b,0x6b4b41,0xeee2cb,[0x6a534b,0x8d735d,0x524549,0x41434d,0xc6aa84]],
  'L3-49':[0xd1c5a5,0x485340,0xf0e3c9,[0x495247,0x514953,0x78694c,0xa07562,0xd0b38b]],
} as const;
const b0=axis(0,0);
const cream=paint(0xe3d4b2,Finish.fabric,.7);
const rubber=paint(0x393e49,Finish.enamel,.56);
const buckle=steel(0xbba681,.43);
const cyan=glass(0x70bcc4,.38);
export function isLevelThreeEdit(id:string):id is LevelThreeEdit{
  return Object.prototype.hasOwnProperty.call(levelThreeNames,id);
}
export function levelThreeScheme(s:Scheme,id:LevelThreeEdit):Scheme{
  const [field,edge,pale,swatch]=tone[id];
  const fascia=paint(field,Finish.enamel,.61),trim=steel(edge,.51),lining=paint(pale,Finish.stone,.61);
  return {...s,fascia,trim,lining,end:veneer(edge),backing:fascia,cabinetry:fascia,top:lining,
    logo:id==='L3-28'||id==='L3-45'?0xffead5:0x393027,swatch:[...swatch],lamp:light(0xffedd1,1.25)};
}
export function l3EditMark(c:Joinery,id:LevelThreeEdit,b:Bay,x:number,y:number,z:number,w:number,h:number,inside=false){
  const size=Math.min(w/3,h);
  if(!c.mill.print.suppliedSign(id,c.a,b,x,y,z,size,inside))
    c.mill.print.sign(c.a,b,x,y,z,size*3,size,levelThreeNames[id],c.st.logo,3,.32,inside);
}
export function poolStock(a:Atelier,n:number){
  const v=paint(tone['L3-28'][3][n%5],Finish.enamel,.56);
  a.box(0,.009,0,.237,.018,.142,cream);
  for(const k of [-1,1]){
    const x=k*.049;
    a.oval(x,.041,-.013,.035,.021,.022,v,14,8);
    a.oval(x,.043,-.031,.030,.017,.007,cyan,14,8);
  }
  a.beam([-.015,.048,-.012],[.017,.048,-.012],.009,.007,rubber);
  for(let i=1;i<=12;i++){
    const p=(j:number):[number,number,number]=>[Math.cos(j*Math.PI/12)*.084,.043,.066*Math.sin(j*Math.PI/12)-.025];
    a.tube(p(i-1),p(i),.005,rubber,7);
  }
  if(n%2===0)a.oval(0,.026,.046,.053,.018,.033,v,16,8);
}
export function strideShoe(a:Atelier,n:number){
  const shade=paint(tone['L3-45'][3][n%5],Finish.textile,.75);
  for(const k of [-1,1]){
    const x=k*.061;
    a.oval(x,.015,0,.048,.015,.130,rubber,20,8);
    a.oval(x,.030,-.003,.050,.017,.127,cream,20,8);
    a.oval(x,.054,-.019,.044,.031,.106,shade,18,9);
    a.oval(x,.075,.054,.043,.044,.058,shade,18,9);
    for(let j=0;j<4;j++){
      const z=-.045+j*.016, y=.082+j*.004;
      a.tube([x-.023,y,z],[x+.023,y,z+.008],.0029,cream,6);
    }
    const mark=paint(0xc28654,Finish.enamel,.57);
    for(const side of [-1,1]){
      a.beam([x+side*.045,.049,-.060],[x+side*.045,.054,.036],.006,.011,mark);
      a.beam([x+side*.046,.054,.036],[x+side*.044,.078,.072],.006,.011,mark);
    }
  }
}
export function l3EditFold(a:Atelier,id:'L3-48'|'L3-49',n:number){
  const shade=paint(tone[id][3][n%5],Finish.textile,.77),tailored=id==='L3-48';
  for(let j=0;j<3;j++){
    const h=j*.035;
    form(a,b0,0,h,0,[[0,.10,.095],[.012,.116,.109],[.023,.109,.104],[.035,.099,.096]],j%2===0?shade:cream,17,.68);
  }
  for(const k of [-1,1]){
    a.beam([k*.023,.104,-.055],[k*.064,.105,.004],.010,.005,tailored?shade:cream);
    if(!tailored) a.box(k*.064,.108,.032,.023,.005,.048,cream);
  }
  a.box(0,.107,-.026,.015,.007,.064,tailored?buckle:shade);
}
export function l3EditJacket(a:Atelier,id:'L3-48'|'L3-49',n:number){
  const shade=paint(tone[id][3][n%5],Finish.textile,.73);
  const suit=id==='L3-48';
  form(a,b0,0,0,0,[[-.731,.176,.042],[-.702,.181,.054],[-.507,.158,.061],[-.348,.173,.054],
    [-.234,.177,.052],[-.187,.087,.036]],shade,17,.52);
  for(const side of [-1,1]){
    const p: [number,number,number]=[side*(suit?.242:.232),suit?-.553:-.329,0];
    a.tube([side*.147,-.227,.001],p,.044,shade,10,.029);
    a.beam([side*.077,-.246,-.042],[side*.018,-.376,-.061],.012,.010,suit?shade:cream);
  }
  for(let k=0;k<(suit?3:2);k++) a.oval(0,-.405-k*.059,-.061,.006,.006,.004,buckle,8,6);
  a.tube([0,-.188,0],[0,-.049,0],.006,buckle,8);
  a.tube([0,-.049,0],[.023,-.014,0],.005,buckle,8);
  a.tube([.023,-.014,0],[0,.018,0],.005,buckle,8);
}
export function l3EditStock(c:Joinery,id:LevelThreeEdit,b:Bay,x:number,y:number,z:number,w:number,seed:number){
  const count=Math.max(1,Math.min(5,Math.floor(w/.30))),step=w/count,scale=Math.min(.99,step/.275);
  for(let j=0;j<count;j++){
    const n=(seed+j*2)%5;
    c.put(levelThreeNames[id]+' stock '+n,a=>id==='L3-28'?poolStock(a,n):id==='L3-45'?strideShoe(a,n):l3EditFold(a,id,n),
      b,x+(j-(count-1)*.5)*step,y,z,scale,scale,scale,((n%3)-1)*.145);
  }
}
export function l3EditRail(c:Joinery,id:'L3-48'|'L3-49',b:Bay,h:number,z:number,w:number,seed:number){
  const count=Math.max(1,Math.floor(w/.267)),step=w/count;
  for(let j=0;j<count;j++){
    const n=(j+seed)%5;
    c.put(levelThreeNames[id]+' rail '+n,a=>l3EditJacket(a,id,n),b,(j-(count-1)*.5)*step,h,z,.96,1,1,1.26);
  }
}
