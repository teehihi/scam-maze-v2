import { axis, Finish, light, locate, paint, steel, type Atelier } from './atelier';
import { terminal, type Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { PrintRoom } from './printRoom';
import type { Scheme } from './shopStyles';

export const prismEditUnit='B1-30';
const root=axis(0,0);
const porcelain=paint(0xe4e3ec,Finish.stone,.56);
const white=paint(0xf3f1ec,Finish.enamel,.50);
const slate=paint(0x514d69,Finish.enamel,.52);
const lavender=paint(0xa997bc,Finish.enamel,.57);
const indigo=paint(0x3e3956,Finish.enamel,.50);
const divider=steel(0x968ca8,.59);
const opal=paint(0xd9d8e3,Finish.mirror,.087,.74);
const lamp=light(0xf7f1ef,1.34);
const skinTones=[0xefd0b0,0xd3a88f,0xbb8777,0xba6480,0xa57491,0x6c567c];
const collection=[
  paint(0xcac0dd,Finish.enamel,.45),paint(0x969ebb,Finish.enamel,.43),
  paint(0xb8cbd7,Finish.enamel,.46),paint(0xebc5ca,Finish.enamel,.45),
];

export function prismEditScheme(s:Scheme):Scheme {
  return {...s,fascia:white,trim:divider,lining:porcelain,end:slate,cabinetry:porcelain,backing:lavender,
    floor:porcelain,top:white,ceiling:white,lamp,style:3,logo:0x3e3956};
}

function palette(a:Atelier,x:number,y:number,z:number,w:number,n:number){
  a.block(root,x,y+.014,z,w,.027,.134,indigo);
  a.block(root,x,y+.029,z,w-.019,.011,.117,porcelain);
  for(let j=0;j<6;j++){
    const u=x+(j%3-1)*w*.263;
    const v=z+(j<3?-.027:.027);
    a.block(root,u,y+.036,v,w*.21,.009,.037,divider);
    a.round(u,y+.041,v,.018,.008,paint(skinTones[(j+n)%6],Finish.fabric,.68),9);
  }
  // Hinged test compact opens toward the customer, no transferred packaging.
  a.block(root,x,y+.108,z+.064,w-.008,.160,.013,indigo);
  a.block(root,x,y+.109,z+.056,w-.033,.124,.007,opal);
  a.block(root,x,y+.042,z+.069,w*.84,.019,.021,divider);
  a.block(root,x,y+.012,z-.070,w*.26,.013,.010,divider);
}

function serum(a:Atelier,x:number,y:number,z:number,n:number){
  const h=.117+.023*(n%2),r=.032;
  form(a,root,x,y,z,[[0,r*.8,r*.7],[.014,r,r*.81],[h*.80,r*.964,r*.814],
    [h*.96,r*.74,r*.69],[h,r*.63,r*.55]],collection[n%4],12,.72);
  a.round(x,y+h+.018,z,.023,.036,lavender,12);
  a.round(x,y+h+.045,z,.017,.033,white,12,.013);
  a.box(x,y+h*.54,z-.027,.044,.035,.004,white);
  a.box(x,y+h*.53,z-.029,.027,.007,.004,indigo);
}

function spf(a:Atelier,x:number,y:number,z:number,n:number){
  const r=.037+(n%3)*.006,h=.134+(n%2)*.020;
  a.round(x,y+.016,z,.025,.032,white,14);
  form(a,root,x,y+.032,z,[[0,r*.69,.022],[h*.16,r*.87,.027],
    [h*.52,r,.025],[h*.92,r*.98,.020],[h,r*.98,.014]],collection[(n+2)%4],14,.54);
  a.block(root,x,y+.036+h,z,r*1.9,.011,.026,indigo);
  a.box(x,y+h*.60,z-.025,r*1.26,.038,.006,white);
  a.box(x,y+h*.594,z-.030,r*.81,.007,.004,slate);
}

export function prismEditTester(a:Atelier,kind:number,n:number){
  a.box(0,.009,0,.641,.018,.438,indigo);
  a.box(0,.022,0,.609,.010,.409,porcelain);
  if(kind===0){
    for(const k of [-1,1])palette(a,k*.15,.027,.053,.234,n+(k>0?1:0));
    for(let j=0;j<5;j++){
      a.round((j-2)*.105,.036,-.130,.041,.018,white,12);
      a.round((j-2)*.105,.046,-.130,.033,.010,paint(skinTones[(j+n)%6],Finish.fabric,.63),12);
    }
  }else if(kind===1){
    a.box(0,.068,.089,.56,.080,.172,lavender);
    for(let j=0;j<5;j++) serum(a,(j-2)*.108,.108,.088,j+n);
    for(let j=0;j<3;j++){
      const x=(j-1)*.153;
      a.round(x,.055,-.104,.065,.056,white,16);
      a.round(x,.088,-.104,.067,.012,collection[(j+n)%4],16);
      a.round(x,.096,-.104,.052,.004,porcelain,12);
    }
  }else{
    a.box(0,.063,.095,.576,.072,.170,slate);
    for(let j=0;j<5;j++)spf(a,(j-2)*.111,.100,.094,j+n);
    for(let j=0;j<3;j++){
      const x=(j-1)*.161;
      a.box(x,.047,-.101,.118,.039,.130,collection[(j+n)%4]);
      a.box(x,.070,-.102,.093,.007,.103,white);
      a.round(x,.076,-.104,.028,.007,lavender,12);
    }
  }
}

function mirror(a:Atelier,i:Item,y:number){
  const {b}=i,u=0;
  a.round(...locate(b,u,y+.014,0),.143,.028,indigo,18);
  a.round(...locate(b,u,y+.122,0),.017,.195,divider,12);
  const p=rotated(b,u,0,.38,i.number===1?.16:-.16);
  a.round(...locate(p,0,y+.220,0),.018,.05,lavender,10);
  for(const k of [-1,1]){
    a.tube(locate(p,0,y+.386,k*.017),locate(p,0,y+.386,k*.026),.172,slate,32);
    a.tube(locate(p,0,y+.386,k*.025),locate(p,0,y+.386,k*.035),.156,lamp,32);
    a.tube(locate(p,0,y+.386,k*.033),locate(p,0,y+.386,k*.041),.141,opal,32);
  }
}

export const prismEditLook={ name:'MÀU', trim:divider, body:porcelain, top:white, highlight:lavender, light:lamp, ink:0x3e3956 } as const;

export function prismEditHeader(a:Atelier,b:Bay,ceiling:number,y:number,print:PrintRoom) {
  // Preserve MÀU's exact floating sign (and original rod locations).
  const w=3.4,h=.571,rod=ceiling-y-h*.5;
  for(const k of [-1,1])
    a.block(b,k*w*.36,ceiling-rod*.5,0,.019,rod,.019,divider);
  a.block(b,0,y,0,w,h,.139,white);
  a.block(b,0,y-h*.5,0,w-.05,.028,.118,lamp);
  for(const k of [-1,1])
    print.suppliedSign(prismEditUnit,a,b,0,y,k*.072,.446,k>0);
}

export function prismEditCounter(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number:n}=i,w=b.width,h=.949,top=y+h;
  const room=(width:number,depth:number)=>[width*.5,depth*.5] as const, cut=.367;
  form(a,b,0,y,0,[[.025,...room(w-.189,d-.173)],[.144,...room(w-.189,d-.173)]],indigo,16,cut);
  form(a,b,0,y,0,[[.129,...room(w-.114,d-.115)],[h-.078,...room(w-.069,d-.069)]],porcelain,20,cut);
  form(a,b,0,y,0,[[.119,...room(w-.096,d-.09)],[.154,...room(w-.096,d-.09)]],divider,20,cut);
  form(a,b,0,y,0,[[h-.097,...room(w-.057,d-.057)],[h-.069,...room(w-.046,d-.04)]],lamp,20,cut);
  form(a,b,0,y,0,[[h-.069,...room(w,d)],[h-.014,...room(w,d)],[h,...room(w-.025,d-.025)]],white,20,cut);
  const labels=['COLOR TESTERS','SKINCARE','DAILY SPF'] as const;
  for(const k of [-1,1]){
    const face=rotated(b,0,0,w,k>0?Math.PI:0),v=-d*.5;
    a.block(face,0,y+.486,v+.025,w*.507,.340,.020,white);
    a.block(face,0,y+.315,v+.020,w*.47,.014,.013,lavender);
    mill.print.suppliedSign(prismEditUnit,a,face,0,y+.501,v+.009,.273);
    a.block(face,0,y+.833,v+.045,w-.095,.016,.020,lamp);
    const inset=rotated(face,0,-d*.235,w,0);
    for(const j of [-1,1]){
      const tone=(j+n+5)%6;
      c.put('PRISM EDIT tester '+n+' '+tone,kit=>prismEditTester(kit,n,tone),inset,j*w*.237,
        top,0,.94,1,.914,j*.058);
    }
    const z=-d*.5+.119;
    a.block(face,0,top+.050,z,.504,.076,.025,slate);
    mill.print.sign(a,face,0,top+.052,z-.015,.467,.044,labels[n],0xfff7eb,3,.48);
  }
  if(n===0)terminal(a,b,0,top,0);
  else if(n===1)mirror(a,i,top);
  else {
    a.block(b,0,top+.193,0,.654,.386,.13,white);
    for(const k of [-1,1])
      mill.print.suppliedSign(prismEditUnit,a,b,0,top+.205,k*.069,.186,k>0);
  }
}
