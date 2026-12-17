import { axis, Finish, light, paint, steel, type Atelier } from './atelier';
import { terminal, type Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { PrintRoom } from './printRoom';
import type { Scheme } from './shopStyles';

export const luxiLoopUnit='B1-31';
const root=axis(0,0);
const sea=paint(0x255259,Finish.enamel,.51);
const aqua=paint(0x658d8c,Finish.enamel,.56);
const pale=paint(0xdeece5,Finish.honedTile,.59);
const warm=paint(0xf0eee5,Finish.enamel,.55);
const rubber=paint(0x454d4b,Finish.fabric,.83);
const silver=steel(0x9badab,.43);
const lamp=light(0xedfaf1,1.24);
const skins=[
  paint(0x679593,Finish.enamel,.48),paint(0xa697ad,Finish.enamel,.54),
  paint(0xe1baa4,Finish.enamel,.52),paint(0x9aafbb,Finish.enamel,.49)
];
const bump=[0x84aea3,0xb7aeca,0xdec4b8,0xb2cdd8].map(c=>paint(c,Finish.fabric,.78));

export const luxiLoopLook={name:'BỘT',trim:silver,body:sea,top:warm,highlight:aqua,light:lamp,ink:0x1a4247} as const;
export function luxiLoopScheme(s:Scheme):Scheme{
  return {...s,fascia:warm,trim:silver,lining:pale,end:sea,floor:pale,cabinetry:sea,top:warm,
    backing:aqua,ceiling:warm,lamp,style:3,logo:0x20464b};
}
export function luxiLoopHeader(a:Atelier,b:Bay,ceiling:number,y:number,print:PrintRoom){
  // Reuse BỘT's 2.678 m floating sign, not the larger neighboring island silhouette.
  const w=2.678,h=.473,rod=ceiling-y-h*.5;
  for(const k of [-1,1])a.block(b,k*w*.36,ceiling-rod*.5,0,.019,rod,.019,silver);
  a.block(b,0,y,0,w,h,.139,warm);
  a.block(b,0,y-h*.5,0,w-.05,.028,.118,lamp);
  for(const k of [-1,1])print.suppliedSign(luxiLoopUnit,a,b,0,y,k*.072,.367,k>0);
}

function pod(a:Atelier,x:number,y:number,z:number,n:number){
  a.round(x,y+.012,z,.060,.024,rubber,18,.055);
  a.round(x,y+.024,z,.050,.010,silver,18);
  form(a,root,x,y+.029,z,[[0,.040,.027],[.019,.048,.032],[.075,.058,.034],
    [.127,.057,.029],[.156,.046,.025],[.172,.025,.017]],skins[n%4],16,.74);
  for(let j=0;j<7;j++)for(let k=-3;k<=3;k++){
    if(j>=5&&Math.abs(k)>=3)continue;
    const u=x+k*.011,v=z-.032+(Math.abs(k)*.002)+(j>4?.002:0);
    const h=y+.099+j*.011;
    a.tube([u,h,v],[u,h+.002,v-.006],.0029,bump[n%4],5);
  }
  a.tube([x,y+.079,z-.036],[x,y+.079,z-.040],.009,silver,11);
  a.tube([x,y+.079,z-.041],[x,y+.079,z-.044],.0045,lamp,9);
}
function wand(a:Atelier,x:number,y:number,z:number,n:number){
  a.round(x,y+.010,z,.051,.02,rubber,18);
  a.round(x,y+.027,z,.043,.016,silver,15);
  form(a,root,x,y+.035,z,[[0,.025,.024],[.029,.032,.027],[.098,.029,.024],[.133,.024,.021]],skins[n%4],14,.56);
  a.tube([x,y+.158,z],[x,y+.195,z+.013],.014,sea,10,.017);
  a.tube([x,y+.213,z-.010],[x,y+.213,z+.018],.031,sea,14);
  a.tube([x,y+.213,z-.014],[x,y+.213,z-.022],.026,silver,16);
  a.tube([x,y+.213,z-.022],[x,y+.213,z-.027],.016,bump[n%4],14);
  a.box(x,y+.118,z-.025,.024,.048,.008,rubber);
  a.box(x,y+.127,z-.031,.010,.019,.003,lamp);
}
function serviceKit(a:Atelier,n:number){
  form(a,root,0,.018,.023,[[0,.206,.112],[.017,.227,.131],[.034,.222,.126]],sea,22,.42);
  a.box(0,.058,.091,.409,.038,.079,silver);
  pod(a,-.101,.053,.021,n);
  wand(a,.091,.058,.015,(n+2)%4);
  for(const k of [-1,1])a.round(k*.043,.062,-.063,.029,.015,bump[(n+(k>0?1:0))%4],12);
}

/** Original silicone-ribbed cleansing domes, cool-touch wands and kit docks;
 * no actual model labels, trademarks or mechanical performance claims. */
export function luxiLoopTray(a:Atelier,kind:number,n:number){
  a.box(0,.010,0,.658,.020,.421,sea);
  a.box(0,.026,0,.626,.012,.393,pale);
  if(kind===0){
    for(let j=0;j<4;j++)pod(a,(j-1.5)*.139,.032,.035,(n+j)%4);
  }else if(kind===1){
    for(let j=0;j<4;j++)wand(a,(j-1.5)*.139,.032,.038,(n+j)%4);
  }else serviceKit(a,n);
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.142;
    a.box(x,.039,-.150,.104,.015,.057,warm);
    a.box(x,.048,-.145,.065,.003,.009,sea);
  }
}

export function luxiLoopCounter(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number:n}=i,w=b.width,h=.878,top=y+h;
  const shape=(width:number,depth:number)=>[width*.5,depth*.5] as const,cut=.367;
  form(a,b,0,y,0,[[.025,...shape(w-.189,d-.173)],[.144,...shape(w-.189,d-.173)]],rubber,16,cut);
  form(a,b,0,y,0,[[.129,...shape(w-.114,d-.115)],[h-.078,...shape(w-.069,d-.069)]],sea,20,cut);
  form(a,b,0,y,0,[[.119,...shape(w-.096,d-.09)],[.154,...shape(w-.096,d-.09)]],silver,20,cut);
  form(a,b,0,y,0,[[h-.097,...shape(w-.057,d-.057)],[h-.069,...shape(w-.046,d-.04)]],lamp,20,cut);
  form(a,b,0,y,0,[[h-.069,...shape(w,d)],[h-.014,...shape(w,d)],[h,...shape(w-.025,d-.025)]],warm,20,cut);
  const labels=['CLEANSING DEVICES','FACIAL MASSAGE','TRAVEL DOCKS'] as const;
  for(const k of [-1,1]){
    const face=rotated(b,0,0,w,k>0?Math.PI:0),v=-d*.5;
    a.block(face,0,y+.446,v+.030,w*.433,.291,.019,warm);
    a.block(face,0,y+.294,v+.032,w*.428,.013,.010,aqua);
    mill.print.suppliedSign(luxiLoopUnit,a,face,0,y+.454,v+.018,.234);
    const pos=rotated(face,0,-d*.237,w);
    for(const j of [-1,1]){
      const tone=(j+n+4)%4;
      c.put('LUXI LOOP device '+n+' '+tone,kit=>luxiLoopTray(kit,n,tone),
        pos,j*w*.246,top,0,1,1,.95,j*.07);
    }
    const z=-d*.5+.117;
    a.block(face,0,top+.046,z,.462,.072,.021,sea);
    mill.print.sign(a,face,0,top+.052,z-.012,.420,.044,labels[n],0xfff4de,3,.48);
  }
  if(n===0)terminal(a,b,0,top,0);
  else if(n===1){
    a.block(b,0,top+.043,0,.688,.086,.392,sea);
    a.block(b,0,top+.095,0,.645,.027,.313,aqua);
    c.put('LUXI LOOP demo dock',kit=>serviceKit(kit,0),b,0,top+.1085,0,1.13,1.30,1.12);
  } else {
    a.block(b,0,top+.193,0,.654,.386,.13,aqua);
    for(const k of [-1,1])
      mill.print.suppliedSign(luxiLoopUnit,a,b,0,top+.205,k*.069,.185,k>0);
  }
}
