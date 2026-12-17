import { Atelier, Finish, axis, glass, light, locate, paint, steel } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const esselyraUnit='L1-42';
const berry=paint(0x842542,Finish.enamel,.29,.15);
const plum=paint(0x4e1b34,Finish.enamel,.39,.12);
const cranberry=paint(0xaf4152,Finish.enamel,.36,.10);
const gold=steel(0xd8ad91,.37);
const rose=steel(0xbe8c83,.43);
const pearl=paint(0xf2dedb,Finish.marble,.42);
const frost=glass(0xf5cad6,.33);
const crystal=glass(0xe3d6eb,.23);
const silk=paint(0xf3c7bd,Finish.enamel,.56);
const ceramic=paint(0xf7e4de,Finish.ceramic,.39);
const liquid=paint(0xe8a5a9,Finish.enamel,.55,.04);
const warm=light(0xffe4cd,1.20);
const rim=light(0xf5cedf,.51);
const brow=axis(0,0);

export function esselyraScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:plum,trim:gold,top:pearl,lining:pearl,end:berry,
    backing:plum,cabinetry:berry,floor:pearl,lamp:warm,glazing:crystal,
    fabric:paint(0x8c3d58,Finish.textile,.70),swatch:[0x842542,0xaf4152,0xf5cad6,0xc37c8f,0x4e1b34],
    logo:0xffe9de,style:1,
  };
}

// Fictional essence line: a frosted soft-rect bottle, a slim pipette
// vessel, and a low velvet-lid cream jar. No borrowed product trade dress.
export function esselyraBottle(a:Atelier,style:number,hero=false){
  const s=hero?1.23:1;
  if(style===2){
    const r=.067*s;
    form(a,brow,0,0,0,[[0,r*.82,r*.76],[.011*s,r,r*.90],[.063*s,r,r*.90],
      [.071*s,r*.91,r*.84]],frost,15,.70);
    a.round(0,.032*s,0,r*.72,.056*s,ceramic,16,r*.71);
    a.round(0,.077*s,0,r*.94,.010*s,rose,16,r*.94);
    form(a,brow,0,.081*s,0,[[0,r*.91,r*.82],[.018*s,r*.91,r*.82],[.025*s,r*.76,r*.73]],plum,15,.64);
    a.block(brow,0,.039*s,-r*.905,.046*s,.027*s,.006,ceramic);
    a.block(brow,0,.043*s,-r*.956,.020*s,.004*s,.003,rose);
    return;
  }
  const slim=style===1, h=(slim?.166:.218)*s,r=(slim?.040:.059)*s,d=r*(slim?.9:.76);
  form(a,brow,0,0,0,[[0,r*.84,d*.76],[.018*s,r,d],[h*.35,r*1.02,d],[h*.79,r*.907,d*.94],
    [h*.925,r*.619,d*.77],[h,r*.397,d*.55]],slim?crystal:frost,18,slim?.81:.54);
  form(a,brow,0,.019*s,0,[[0,r*.692,d*.69],[h*.27,r*.752,d*.72],[h*.641,r*.702,d*.705]],
    slim?silk:liquid,15,.60);
  a.round(0,h+.009*s,0,r*.419,.017*s,gold,14,r*.405);
  form(a,brow,0,h+.019*s,0,slim?[[0,r*.50,d*.61],[.018*s,r*.51,d*.62],
    [.041*s,r*.39,d*.50],[.055*s,r*.27,d*.35]]
    : [[0,r*.616,d*.688],[.025*s,r*.617,d*.688],[.043*s,r*.470,d*.58]],
    slim?berry:plum,16,.77);
  a.block(brow,-.005*s,h*.45,-d*.991,r*1.23,h*.479,.005,ceramic);
  a.block(brow,-.005*s,h*.479,-d*1.070,r*.79,.004*s,.002,rose);
  a.block(brow,-.005*s,h*.392,-d*1.070,r*.52,.003*s,.002,cranberry);
}

// Shallow transparent ripple arcs: relief/light-catching acrylic only,
// not a usability or lighting rig. Radius and projection stay within the panel.
function ripple(a:Atelier,b:Bay,x:number,y:number,v:number,rx:number,ry:number,tone:number){
  const start=.19*tone;
  for(let j=0;j<22;j++){
    const p=start+j*Math.PI/(12),q=start+(j+1)*Math.PI/12;
    a.tube(locate(b,x+rx*Math.cos(p),y+ry*Math.sin(p),v),
      locate(b,x+rx*Math.cos(q),y+ry*Math.sin(q),v),
      .0105,tone%2?crystal:rose,6,.0105,false);
  }
}

export function esselyraPanel(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.112,0,w-.027,2.224,d-.033,st.cabinetry);
  for(const k of [-1,1]){
    const front=k*(d*.5-.021);
    a.block(b,0,y+1.241,front,w-.102,1.91,.013,plum);
    a.block(b,0,y+.566,front,w-.117,.365,.016,berry);
    for(const u of [-1,1]) {
      a.block(b,u*(w*.5-.078),y+1.122,front,.039,2.191,.024,st.trim);
      a.block(b,u*(w*.5-.113),y+1.188,front+k*.005,.019,1.94,.013,rim);
    }
    const x=-k*w*.167;
    mill.print.suppliedSign(esselyraUnit,a,b,x,y+1.747,front+k*.014,.304,k>0);
    mill.print.sign(a,b,x,y+1.387,front+k*.015,1.28,.117,'ESSENCE DE CRISTAL',0xf4d4cb,1,.73,k>0);
    a.block(b,x,y+1.242,front+k*.01,.86,.013,.009,gold);
    const u=k*w*.253;
    for(let j=0;j<4;j++)ripple(a,b,u,y+1.228,front+k*.009,.20+j*.107,.22+j*.138,j);
    for(let j=0;j<3;j++){
      const location=locate(b,u+(j-1)*.137,y+1.26-(j%2)*.176,front+k*.012);
      a.oval(...location,.047-j*.011,.091-j*.011,.009,j===1?rose:crystal,10,6);
    }
  }
}

export function esselyraCounter(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width,top=y+.963;
  const x=w*.5,z=d*.5;
  // Original collision and rolled top datum are retained.
  form(a,b,0,y,0,[[0,x-.049,z-.057],[.106,x-.049,z-.057]],plum,20,.22);
  form(a,b,0,y,0,[[.106,x-.034,z-.038],[.147,x-.034,z-.038]],rose,20,.22);
  form(a,b,0,y,0,[[.147,x-.033,z-.032],[.856,x-.033,z-.032]],berry,20,.19);
  form(a,b,0,y,0,[[.856,x-.023,z-.024],[.893,x-.023,z-.024]],gold,20,.20);
  form(a,b,0,y,0,[[.893,x-.019,z-.018],[.914,x,z],[.953,x,z],[.963,x-.007,z-.006]],st.top,24,.22);
  for(const k of [-1,1]){
    const f=rotated(b,0,0,w,k<0?Math.PI:0);
    const v=-z+.016;
    a.block(f,0,y+.494,v+.006,1.03,.335,.024,plum);
    mill.print.suppliedSign(esselyraUnit,a,f,0,y+.497,v-.009,.286);
    a.block(f,0,y+.808,v+.009,w*.84,.021,.018,st.lamp);
    for(const j of [-1,1]){
      a.block(f,j*w*.325,y+.468,v+.011,.021,.277,.019,rose);
      a.block(f,j*w*.291,y+.468,v+.012,.012,.195,.019,cranberry);
    }
  }
  for(let j=0;j<5;j++){
    const step=(w-.176)/5,u=(j-2)*step;
    const lead=(j+n)%3;
    a.block(b,u,top+.015,-.193,step-.066,.030,.404,plum);
    a.block(b,u,top+.035,-.204,step-.104,.010,.348,silk);
    for(let k=-1;k<=1;k++){
      const shade=(lead+3+k)%3;
      c.put('ESSELYRA essence '+shade,kit=>esselyraBottle(kit,shade),b,
        u+k*step*.213,top+.040,-.207+k*.039,1,1,1,k*.113);
    }
    const rear=.221;
    const rH=j===2?.144:.095;
    a.block(b,u,top+rH*.5,rear,step-.085,rH,.334,cranberry);
    a.block(b,u,top+rH+.008,rear,step-.104,.016,.307,j===2?gold:ceramic);
    if(j===2){
      for(const k of [-1,1]) mill.print.suppliedSign(esselyraUnit,a,b,u,top+rH*.51,rear+k*.169,.104,k>0);
      c.put('ESSELYRA frosted essence hero',kit=>esselyraBottle(kit,0,true),b,u,top+rH+.016,rear);
      for(const k of [-1,1]) {
        const t=u+k*step*.226;
        a.round(...locate(b,t,top+rH+.028,rear+.014),.058,.027,crystal,14,.061);
        a.round(...locate(b,t,top+rH+.038,rear+.014),.027,.022,ceramic,10,.029);
      }
    }else{
      for(const k of [-1,1]){
        const shade=(lead+k+3)%3;
        c.put('ESSELYRA essence '+shade,kit=>esselyraBottle(kit,shade),b,u+k*step*.218,
          top+rH+.016,rear+k*.022,.94,.94,.94,k*.09);
      }
    }
  }
}
