import { Atelier, axis, Finish, light, paint, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const alluverraUnit='B2-22';
const paper=(c:number)=>paint(c,Finish.enamel,.72);
const ivory=paper(0xf7e7c9);
const cacao=paper(0x552f2a);
const rust=paper(0x9d392b);
const thread=paper(0xedba72);
const biscuit=veneer(0xd09b64);
const oak=veneer(0xa66846);
const root=axis(0,0);
const editions=[
  [0xc34836,0x73332f,0xf6c95d],
  [0xec8e39,0xb05138,0xf8d987],
  [0x567b64,0x264a50,0xefd39a],
  [0x386b87,0x203f5d,0xe5cead],
  [0xc37965,0x7f464f,0xffd8ae],
  [0xd6aa4c,0xa16a2d,0xffe5a6],
] as const;

export function alluverraScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:ivory,logo:0x802a22,style:0,trim:rust,lining:ivory,end:cacao,
    floor:paint(0xd5a875,Finish.granite,.63),cabinetry:oak,top:biscuit,backing:paint(0x775043,Finish.stone,.68),
    lamp:light(0xffe3b8,1.63),ceiling:ivory,fabric:ivory,
  };
}

function bean(a:Atelier,x:number,y:number,z:number,r:number,n:number) {
  a.oval(x,y,z,r*1.16,r*.51,r*.72,paper([0x765048,0x965746,0x5c372d][n%3]),8,5,n*.61);
  a.box(x,y+r*.43,z,r*.88,.004,.005,thread);
}

function bar(a:Atelier,x:number,z:number,ed:number) {
  const [skin,low,mark]=editions[ed%editions.length];
  a.box(x,.007,z,.145,.014,.117,cacao);
  a.box(x,.109,z,.131,.207,.035,paper(skin));
  a.box(x,.027,z-.019,.128,.039,.007,paper(low));
  a.box(x,.167,z-.019,.113,.029,.007,ivory);
  a.box(x,.167,z-.024,.074,.008,.003,paper(low));
  const line=paper(mark),deep=paper(low);
  // Distinct printed wave color, seal and thin fold; not a flat uniform block.
  for(let k=0;k<5;k++){
    const p=x-.06+k*.024;
    a.beam([p,.078+.015*Math.sin(k*.7+ed),z-.0205],[p+.024,.078+.015*Math.sin(k*.7+.7+ed),z-.0205],.005,.004,line);
    a.beam([p,.06+.009*Math.sin(k*.8+ed),z-.021],[p+.024,.06+.009*Math.sin(k*.8+.8+ed),z-.021],.0045,.004,deep);
  }
  a.box(x,.116,z-.021,.078,.012,.004,line);
  a.box(x+.047,.136,z-.024,.018,.017,.004,line);
  a.box(x,.212,z,.11,.005,.031,thread);
}

function gift(a:Atelier,x:number,z:number,n:number,open:boolean) {
  const [skin,low,mark]=editions[n%editions.length];
  const body=paper(skin),print=paper(mark);
  const w=.266,d=.253,y=open?.041:.054;
  a.box(x,y,z,w,2*y,d,body);
  a.box(x+d*.04,.026,z-d/2-.001,w*.75,.019,.006,paper(low));
  if(open){
    a.box(x,.084,z,w-.019,.009,d-.018,ivory);
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      const u=x+(col-1)*.078,v=z+(row-1)*.074;
      a.box(u,.097,v,.061,.017,.055,paper([0xc0724e,0x9e6c42,0x477469][(row+col+n)%3]));
      a.box(u,.107,v,.045,.004,.014,print);
    }
    // Prop the display lid at the back, supported by the gift base.
    const lowZ=z+d*.37,topZ=z+d*.50;
    a.beam([x,.089,lowZ],[x,.292,topZ],w,.018,body);
    a.beam([x,.145,lowZ-.005],[x,.232,topZ-.004],w*.74,.013,ivory);
    a.beam([x,.177,lowZ-.012],[x,.200,topZ-.010],w*.54,.014,paper(low));
  } else {
    a.box(x,.108,z,w+.008,.024,d+.008,paper(low));
    a.box(x,.122,z,w-.022,.007,d-.018,body);
    for(let m=0;m<2;m++)for(let j=0;j<5;j++) {
      const u=x-.099+j*.04;
      a.beam([u,.127,z+(m-1)*.057+.012*Math.sin(n+j)],[u+.041,.127,z+(m-1)*.057+.012*Math.sin(n+j+1)],.009,.004,print);
    }
    a.box(x,.127,z+.067,w*.72,.006,d*.22,ivory);
    a.box(x,.132,z+.067,w*.57,.003,.008,paper(low));
  }
}

export function alluverraStockModel(a:Atelier,kind:number,edition:number) {
  if(kind===0){
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.171;
      bar(a,x,-.052,(edition+j)%6);
      a.box(x,.019,.064,.128,.038,.107,paper(editions[(edition+j)%6][0]));
      a.box(x,.039,.064,.102,.004,.025,ivory);
    }
  }else if(kind===1){
    gift(a,-.146,.003,edition,true);
    gift(a,.146,-.003,(edition+2)%6,false);
  }else if(kind===2){
    gift(a,-.21,0,edition,false);
    gift(a,.082,0,(edition+1)%6,false);
    bar(a,.302,-.014,(edition+3)%6);
  }else{
    form(a,root,-.178,0,-.025,[[0,.135,.068],[.027,.192,.120],[.055,.197,.124]],cacao,12,.38);
    for(let j=0;j<7;j++)bean(a,-.179+(j%4-1.5)*.072,.071,-.030+(j<4?-.04:.038),.033,edition+j);
    gift(a,.218,.011,(edition+1)%6,false);
  }
}

// One aisle side of one of the four approved pantry cabinets. Match its
// existing shelf heights and product cap; do not extend a corner or walk lane.
export function alluverraShelf(c:Joinery,b:Bay,h:number,w:number,i:number,side:number,level:number) {
  const n=Math.max(1,Math.round(w/.83)),step=w/n;
  for(let j=0;j<n;j++){
    const x=(j-(n-1)*.5)*step,raw=(j+i*2+side+level)%6;
    const type=level===0 ? (j%3===1?0:2) : level===1 ? 0 :
      level===2 ? (j%2?2:0) : j===1 ? 1 : j===2&&i%2===0 ? 3 : (j%2?0:2);
    c.put('ALLUVERRA '+type+' '+raw,(a)=>alluverraStockModel(a,type,raw),b,x,h,0,
      Math.min(1,step/.82),1,1);
  }
}

// Both faces of the original central paper panel, not the shared concourse.
// Integrated cream art, dark trim, and open contrasting atmospheric bands.
export function alluverraScreen(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.07,0,w,2.14,d,st.fascia);
  for(const k of [-1,1]){
    const v=k*(d/2+.004),flip=k>0;
    a.face(b,0,y+.356,v,w,.711,cacao,undefined,flip);
    for(let j=0;j<9;j++){
      const u=w*((j+.5)/9-.5),h=.179+.048*(j%3);
      const hue=editions[j%6][0];
      a.face(b,u,y+h,v+k*.002,w/9-.037,.178,paper(hue),undefined,flip);
      a.face(b,u,y+h-.024,v+k*.004,w/9-.096,.023,thread,undefined,flip);
    }
    const signH=Math.min(.68,(w-.16)/3);
    mill.print.suppliedSign(alluverraUnit,a,b,0,y+1.506,v+k*.003,signH,flip);
    mill.print.sign(a,b,0,y+1.04,v+k*.005,w*.74,.122,'CACAO VIỆT NAM  ·  THANH & HỘP QUÀ',0x743628,3,.19,flip);
    a.block(b,0,y+.729,v-k*.009,w-.05,.024,.010,st.trim);
  }
}
