import { axis, Finish, light, paint, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const tabbyRollsUnit='B2-13';
const root=axis(0,0);
const cream=paint(0xe9dabe,Finish.enamel,.56), ink=paint(0x263638,Finish.enamel,.48);
const wood=veneer(0xb07952), tile=paint(0xd1bda1,Finish.ceramic,.53);
const brick=paint(0xa24d32,Finish.enamel,.54), leaf=paint(0x707a41,Finish.fabric,.58);
const rice=paint(0xf4e8c8,Finish.enamel,.68), carrot=paint(0xdc7e3b,Finish.enamel,.45);
const egg=paint(0xecc666,Finish.enamel,.54), broth=paint(0xa54e29,Finish.enamel,.42);
const noodles=paint(0xe2ad63,Finish.enamel,.34), nori=paint(0x243f33,Finish.textile,.74);
const glow=light(0xffe5be,1.18);

export function tabbyRollsScheme(s:Scheme):Scheme{
  return {...s,fascia:brick,trim:ink,lining:tile,end:wood,cabinetry:wood,top:cream,
    backing:brick,lamp:glow,style:3,logo:0xffebc6};
}
export function tabbyRollsMark(print:Mill['print'],a:Atelier,b:Bay,u:number,y:number,z:number,w:number,h:number){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(tabbyRollsUnit,a,b,u,y,z,size))
    print.sign(a,b,u,y,z,3*size,size,'TABBY ROLLS',0xffebc6,3,.35);
}
export function tabbyRollsTray(a:Atelier,variant:number){
  a.block(root,0,.011,0,.582,.022,.372,ink);
  a.block(root,0,.025,0,.557,.008,.345,wood);
  if(variant===0){
    a.block(root,0,.037,0,.477,.014,.275,cream);
    for(let row=0;row<2;row++) for(let j=0;j<5;j++){
      const u=(j-2)*.079,z=(row-.5)*.118;
      a.round(u,.066,z,.038,.049,nori,16,.037);
      a.round(u,.092,z,.033,.006,rice,16,.032);
      a.oval(u-.009,.096,z+.006,.009,.003,.012,leaf,8,4);
      a.oval(u+.009,.096,z+.007,.008,.003,.009,egg,8,4);
      a.oval(u+.002,.097,z-.008,.010,.003,.008,carrot,8,4);
    }
  }else{
    const pepper=variant===2;
    form(a,root,-.052,.031,0,[[0,.078,.068],[.014,.091,.082],
      [.063,.124,.115],[.088,.135,.124],[.088,.126,.116],[.074,.108,.096]],pepper?cream:ink,18,.86);
    a.round(-.052,.110,0,.117,.008,broth,18,.110);
    for(let j=0;j<(pepper?9:15);j++){
      const t=j*2.39996,r=.021+.006*(j%10), x=-.052+r*Math.cos(t), z=r*Math.sin(t);
      if(pepper) a.oval(x,.122,z,.020,.010,.008,rice,10,6);
      else a.tube([x-.016,.117,z+.011],[x+.016,.122,z-.01],.004,noodles,6,.0035,false);
      if(j%4===0)a.box(x+.011,.125,z,.018,.009,.012,leaf);
    }
    a.block(root,.178,.033,-.068,.132,.013,.13,cream);
    for(let n=0;n<4;n++)a.oval(.146+.019*n,.045,-.068+(n%2?-.026:.024),.015,.008,.018,carrot,8,5);
    for(let n=0;n<2;n++)a.box(.17+n*.036,.039,.104,.012,.01,.157,ink);
  }
}

export function tabbyRollsMenu(c:Joinery,b:Bay,d:number){
  const {a,y,mill}=c,w=b.width,z=-d*.5-.065;
  const pane=Math.min((w-.20)/3,1.9);
  a.block(b,0,y+2.71,z,w-.1,.564,.131,ink);
  tabbyRollsMark(mill.print,a,b,0,y+2.79,z-.071,pane*1.73,.352);
  for(const [j,t] of ['KIMBAP','RAMYEON','TOKBOKKI'].entries()){
    const u=(j-1)*pane;
    mill.print.sign(a,b,u,y+2.525,z-.073,pane*.83,.113,t,0xf9e5bf,3,.59);
    for(const k of [-1,1])a.block(b,u+k*pane*.452,y+2.526,z-.073,.045,.019,.012,j%2?leaf:brick);
  }
}
