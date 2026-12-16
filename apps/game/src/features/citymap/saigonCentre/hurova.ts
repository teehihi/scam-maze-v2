import { Atelier, Finish, axis, glass, light, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const hurovaUnit='L3-08';
const leaf=paint(0x2c634b,Finish.enamel,.46);
const forest=paint(0x1e473b,Finish.enamel,.38);
const sage=paint(0x92a17b,Finish.enamel,.54);
const carbon=paint(0x353735,Finish.enamel,.52,.14);
const dark=paint(0x222a25,Finish.enamel,.57,.08);
const ivory=paint(0xf3ebdc,Finish.enamel,.36,.05);
const stone=paint(0xe2d9c4,Finish.honedTile,.61);
const ash=veneer(0xc39663);
const satin=steel(0xb5b6a4,.46);
const greenJug=glass(0xa5cbb7,.37);
const clearJug=glass(0xc1d2c8,.27);
const ginger=paint(0xdc9a4d,Finish.enamel,.61);
const beet=paint(0xb75169,Finish.enamel,.59);
const celery=paint(0x809949,Finish.enamel,.57);
const paper=paint(0xe2d1ac,Finish.carton,.77);
const greenPaper=paint(0x657e5e,Finish.carton,.71);
const soft=light(0xf6f0dc,1.12);
const root=axis(0,0);

export function hurovaScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:forest,cabinetry:ash,top:stone,floor:paint(0xb8ae99,Finish.honedTile,.70),
    lining:ivory,backing:sage,end:ivory,ceiling:paint(0xeee7d5,Finish.stone,.74),trim:satin,
    logo:0xf7eed6,style:3,lamp:soft,glazing:clearJug,swatch:[0x2c634b,0x353735,0xede5d5,0x92a17b,0xc9a77f],
  };
}

function glassCup(a:Atelier,x:number,y:number,z:number,flavour:number,pulp:boolean) {
  const r=pulp?.052:.064,h=pulp?.132:.108,tint=pulp?greenJug:clearJug;
  const juice=[celery,ginger,beet][flavour];
  form(a,root,x,y,z,[[0,r*.79,r*.77],[h*.105,r*.884,r*.855],[h*.88,r,r*.931],
    [h,r,r*.935],[h+.003,r*.951,r*.891],[h*.845,r*.917,r*.834],
    [h*.18,r*.835,r*.809],[h*.12,0,0]],tint,16,.67,false);
  if(pulp){
    a.round(x,y+.041,z,r*.675,.064,juice,12,r*.711);
    for(let j=0;j<7;j++) {
      const t=j*2.4, offset=j%2*.024+.012;
      a.oval(x+Math.cos(t)*offset,y+.072+j%3*.009,z+Math.sin(t)*offset,.014,.015,.013,
        j%2?juice:stone,7,4);
    }
    a.block(root,x,y+.083,z-r*.874,.048,.031,.008,greenPaper);
  }else{
    a.round(x,y+.040,z,r*.815,.075,juice,15,r*.856);
    const s=x+r*.76;
    a.tube([s,y+.082,z],[s+.029,y+.076,z],.006,satin,6);
    a.tube([s+.029,y+.076,z],[s+.023,y+.034,z],.006,satin,6);
    a.tube([s+.023,y+.034,z],[s,y+.029,z],.006,satin,6);
    for(let j=0;j<3;j++)a.block(root,x-r*.495,y+.049+j*.015,z-r*.852,.019-j*.002,.003,.006,ivory);
  }
}

function machine(a:Atelier,x:number,y:number,z:number,style:number,flavour:number,demo:boolean){
  const shell=style===0?ivory:style===1?carbon:sage;
  const metal=style===0?satin:forest;
  const r=style===1?.102:.094;
  form(a,root,x,y,z,[[0,r*.924,r*.902],[.014,r,r*.958],[.043,r*1.025,r*.966],
    [.173,r*.981,r*.922],[.206,r*.829,r*.822]],shell,18,style===2?.54:.87);
  a.round(x,y+.009,z,r*.927,.017,dark,18,r*.944);
  a.round(x,y+.204,z,r*.815,.018,metal,17,r*.816);
  const bowlY=y+.213;
  form(a,root,x,bowlY,z,[[0,r*.759,r*.759],[.015,r*.801,r*.813],[.079,r*.789,r*.811],[.101,r*.714,r*.746]],
    clearJug,18,.86);
  a.round(x,bowlY+.043,z,r*.534,.065,greenPaper,14,r*.504);
  a.round(x,bowlY+.102,z,r*.747,.021,metal,18,r*.742);
  const rise=style===2?.116:.153;
  form(a,root,x,bowlY+.107,z,[[0,r*.701,r*.700],[.016,r*.854,r*.799],[rise*.69,r*.866,r*.772],
    [rise,r*.719,r*.678]],shell,18,style===1?.67:.91);
  a.round(x,bowlY+.109+rise,z,r*.729,.014,dark,18,r*.713);
  a.round(x,bowlY+.117+rise,z,r*.666,.012,sage,18,r*.646);
  a.block(root,x,y+.117,z-r*.913,.062,.058,.013,metal);
  a.block(root,x,y+.127,z-r*.991,.029,.008,.005,greenPaper);
  a.block(root,x,y+.109,z-r*.991,.017,.007,.005,ivory);
  // Smooth molded spout and chute visually connect to the two separate cups.
  a.tube([x-r*.59,bowlY+.050,z-.019],[x-r*1.04,bowlY+.047,z-.060],.015,metal,9,.011);
  a.tube([x-r*1.04,bowlY+.047,z-.060],[x-r*1.375,bowlY+.024,z-.086],.011,metal,9,.010);
  a.tube([x+r*.53,bowlY+.050,z-.019],[x+r*1.153,bowlY+.028,z-.069],.016,metal,9,.014);
  if(demo){
    glassCup(a,x-r*1.48,y,z-.116,flavour,false);
    glassCup(a,x+r*1.58,y,z-.102,flavour,true);
  }
}

function filter(a:Atelier,x:number,y:number,z:number){
  const r=.053;
  form(a,root,x,y,z,[[0,.034,.034],[.015,.043,.043],[.072,r,r],[.09,r*.998,r*.999],
    [.092,r*.91,r*.91],[.073,r*.91,r*.91],[.015,.030,.030]],
    satin,16,.86,false);
  for(let j=0;j<11;j++) {
    const t=j*Math.PI*2/11;
    a.round(x+r*.926*Math.cos(t),y+.049,z+r*.926*Math.sin(t),.004,.051,forest,6,.004);
  }
  a.round(x,y+.007,z,.037,.014,dark,13,.039);
}

function bundle(a:Atelier,x:number,y:number,z:number,tone:number){
  const t=tone===0?paper:greenPaper;
  a.block(root,x,y+.124,z,.208,.248,.211,t);
  a.block(root,x,y+.254,z,.212,.015,.216,t);
  a.block(root,x,y+.134,z-.110,.173,.140,.010,tone===0?greenPaper:paper);
  a.block(root,x-.035,y+.168,z-.117,.035,.063,.005,dark);
  a.block(root,x-.035,y+.201,z-.117,.027,.021,.005,ivory);
  a.block(root,x+.039,y+.132,z-.117,.038,.006,.006,ivory);
  a.block(root,x+.030,y+.116,z-.117,.044,.006,.006,ivory);
  a.block(root,x,y+.238,z-.113,.166,.017,.005,leaf);
}

export function hurovaStock(a:Atelier,kind:number,tone:number) {
  if(kind===0){
    machine(a,0,0,.042,tone,tone,true);
  }else if(kind===1){
    machine(a,-.121,0,.036,tone,tone,false);
    filter(a,.156,0,-.046);
    glassCup(a,.176,0,.132,tone,tone===1);
  }else{
    bundle(a,-.132,0,.058,tone);
    bundle(a,.139,0,.035,(tone+1)%3);
    filter(a,.098,0,-.169);
  }
}

function samplePlaque(c:Joinery,i:Item,u:number,y:number,v:number,width:number,lab:boolean){
  const {a,mill,st}=c,b=i.b;
  a.block(b,u,y,v,width,.634,.039,st.fascia);
  mill.print.suppliedSign(hurovaUnit,a,b,u,y+.072,v-.022,Math.min(.359,(width-.100)/3));
  mill.print.sign(a,b,u,y-.144,v-.024,width-.147,.087,lab?'MÁY ÉP CHẬM':'LỌC · TÁCH BÃ',0xf6eed9,3,.55);
  for(const k of [-1,1])a.block(b,u+k*width*.36,y-.231,v-.024,width*.148,.012,.009,satin);
}

export function hurovaWall(c:Joinery,i:Item){
  const {a,y,st}=c,{b,depth:d,number:n}=i,w=b.width;
  a.block(b,0,y+1.334,d*.5-.059,w-.014,2.667,.097,st.lining);
  a.block(b,0,y+.126,0,w-.024,.246,d-.036,ash);
  a.block(b,0,y+2.590,0,w-.022,.217,d-.041,forest);
  a.block(b,0,y+2.461,-d*.315,w-.083,.024,.032,soft);
  const p=(w-.056)/2;
  for(const k of [-1,0,1])a.block(b,k*p,y+1.340,.009,.049,2.234,d-.065,st.cabinetry);
  for(let j=0;j<2;j++){
    const u=(j-.5)*p;
    const hero=(n===1&&j===0)||(n===4&&j===1);
    if(hero)samplePlaque(c,i,u,y+2.018,d*.174,p-.12,n===1);
    for(let k=0;k<(hero?2:3);k++){
      const h=y+.589+k*.614;
      a.block(b,u,h-.020,0,p-.067,.04,d-.088,st.top);
      a.block(b,u,h-.028,-d*.413,p-.084,.014,.026,st.trim);
      const kind=k===0?2:(n+j+k)%2,tone=(n+j+k*2)%3;
      if(hero) {
        const shade=(tone+1)%3;
        c.put('HUROVA demo case '+kind+' '+shade,kit=>hurovaStock(kit,kind,shade),b,
          u,h,.029,.94,.89,.91,.095);
      }else for(const kx of [-1,1]){
        const shade=(tone+(kx>0?1:0))%3;
        c.put('HUROVA shelf '+kind+' '+shade,kit=>hurovaStock(kit,kind,shade),b,
          u+kx*p*.234,h,.041,Math.min(.88,p*.56),.90,.87,kx*.092);
      }
    }
  }
}

export function hurovaCabinet(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width,top=y+1.098;
  a.block(b,0,y+.104,0,w-.107,.169,d-.079,dark);
  a.block(b,0,y+.599,0,w-.085,.887,.102,sage);
  for(const k of [-1,1]){
    const u=k*(w*.5-.043);
    a.block(b,u,y+.601,0,.065,.919,d-.067,ash);
    a.block(b,u,y+.601,d*.426*k,.042,.914,.025,satin);
  }
  for(const h of [.245,.622,1.098]){
    a.block(b,0,y+h-.025,0,w-(h>1?.021:.079),.05,d-(h>1?.024:.109),st.top);
    for(const k of [-1,1])a.block(b,0,y+h-.033,k*d*.43,w-.112,.018,.020,st.trim);
  }
  for(const k of [-1,1]){
    const v=d*.5-.020;
    a.block(b,0,y+.438,k*v,.843,.250,.026,st.fascia);
    mill.print.suppliedSign(hurovaUnit,a,b,0,y+.439,k*(v+.015),.209,k>0);
    for(let j=-1;j<=1;j++) {
      const u=j*w*.285,z=k*d*.224, kind=j===0?0:k===1?1:2,tone=(n+j+3)%3;
      a.block(b,u,top+.016,z,w*.227,.032,d*.40,j===0?leaf:sage);
      c.put('HUROVA press table '+kind+' '+tone,kit=>hurovaStock(kit,kind,tone),b,
        u,top+.032,z,j===0?.97:.86,j===0?.97:.94,.84,k>0?Math.PI:0);
    }
    for(const kx of [-1,1]){
      const tone=(n+(kx>0?1:0))%3;
      c.put('HUROVA shelf 2 '+tone,kit=>hurovaStock(kit,2,tone),b,
        kx*w*.223,y+.245,k*d*.23,.88,.90,.86,k>0?Math.PI:0);
      c.put('HUROVA shelf 1 '+tone,kit=>hurovaStock(kit,1,tone),b,
        kx*w*.223,y+.622,k*d*.23,.80,.86,.82,k>0?Math.PI:0);
    }
  }
}

export function hurovaTill(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d}=i,v=-d*.5+.008;
  a.block(b,0,y+.472,v+.009,1.003,.313,.028,st.fascia);
  mill.print.suppliedSign(hurovaUnit,a,b,0,y+.472,v-.008,.287);
  a.block(b,0,y+.315,v-.010,.913,.011,.016,st.trim);
  a.block(b,-.55,y+1.071,-.117,.393,.114,.181,greenPaper);
  mill.print.suppliedSign(hurovaUnit,a,b,-.55,y+1.071,-.210,.100);
}
