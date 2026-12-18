import { Finish, light, locate, paint, steel, veneer } from '../atelier';
import type { Joinery } from '../casework';
import type { Item } from '../fit';
import type { Bay } from '../geometry';

const brass=steel(0xc29e6d,.273), antique=steel(0x92704b,.326), ink=steel(0x27201e,.428);
const mocha=veneer(0x623728), maple=veneer(0xb77c51), tan=veneer(0xb07048), oak=veneer(0x926045);
const lining=paint(0x40281f,Finish.fabric,.73), cream=paint(0xe7d8c0,Finish.marble,.24);
const under=light(0xffdfb1,1.56), reveal=paint(0x201916,Finish.enamel,.582);
const slats=[oak,tan,maple,tan,oak,tan];

export function leatherHouse(id:string){
  return id==='L1-08'||id==='L1-03'||id==='L1-11';
}

/** Dress the back of the existing arcade return. The shop-facing slats stand
 * 14 mm proud of the wood, only on the inside. The window display stays intact. */
export function returnPanelling(c:Joinery,i:Item){
  const {a,s,y}=c,{b,depth}=i;
  if(!leatherHouse(s.id))return;
  const w=b.width, face=-depth/2;
  const count=Math.max(1,Math.round(w/(s.id==='L1-08'?.122:.091))),pitch=w/count;
  a.block(b,0,y+1.541,face-.001,w,2.681,.003,reveal);
  for(let j=0;j<count;j++){
    const u=(j-(count-1)*.5)*pitch;
    const mat=slats[(j*5+i.number)%slats.length];
    a.block(b,u,y+1.536,face-.006,pitch-.004,2.618,.01,mat);
    a.block(b,u-pitch*.5+.0026,y+1.536,face-.011,.0017,2.615,.002,antique);
  }
  for(const sign of [-1,1]){
    const u=sign*(w*.5-.025);
    a.block(b,u,y+1.561,face-.009,.049,2.918,.013,mocha);
    a.block(b,u,y+1.561,face-.017,.011,2.911,.004,brass);
  }
  a.block(b,0,y+.154,face-.009,w,.305,.015,mocha);
  for(const h of [.068,.285,.312,2.85,2.988])
    a.block(b,0,y+h,face-.018,w,.009,.004,brass);
  a.block(b,0,y+2.838,face-.017,w-.062,.009,.006,under);
  a.block(b,0,y+.039,face-.017,w,.044,.009,ink);
}

export function bagBay(c:Joinery,b:Bay,y:number,d:number,h:number){
  const {a,s}=c,w=b.width,back=d/2-.079;
  a.block(b,0,y+h/2+.101,back,w+.011,h-.544,.017,s.id==='L1-08'?lining:oak);
  for(const side of [-1,1]){
    const u=side*(w/2-.021);
    a.block(b,u,y+h/2+.101,back-.011,.006,h-.589,.008,brass);
    a.block(b,u,y+h/2+.101,back-.018,.006,h-.622,.007,under);
    a.block(b,side*w*.25,y+.197,-d*.5+.043,w*.5-.009,.325,.024,mocha);
    a.block(b,side*w*.25,y+.177,-d*.5+.025,w*.5-.038,.221,.017,oak);
    const handle=(offset:number,v:number)=>locate(b,side*w*.25+offset,y+.259,-d*.5+v);
    for(const k of [-1,1])a.tube(handle(k*.069,.025),handle(k*.069,.006),.0054,antique,10);
    a.tube(handle(-.083,.006),handle(.083,.006),.006,brass,12);
  }
  a.block(b,0,y+.078,-d*.5+.013,w,.007,.005,brass);
  a.block(b,0,y+h-.109,-d*.5+.009,w,.012,.009,brass);
}

export function bagShelf(c:Joinery,b:Bay,y:number,d:number,level:number) {
  const {a}=c,w=b.width,front=.018-d*.4115;
  a.block(b,0,y-.013,front-.005,w-.011,.008,.011,brass);
  a.block(b,0,y-.031,front-.005,w-.011,.023,.01,mocha);
  if(level){
    a.block(b,0,y-.046,front+.071,w-.022,.013,.025,under);
    for(const s of [-1,1]){
      a.block(b,s*(w/2-.024),y-.052,.025,.023,.018,d*.738,antique);
      a.block(b,s*(w/2-.024),y-.083,.28*d,.029,.062,.054,brass);
    }
  }
}

export function bagPlinth(c:Joinery,i:Item) {
  if(!leatherHouse(c.s.id))return;
  const {a,y,s}=c,{b,depth:d}=i,w=b.width;
  const ledge=y+.873;
  const timber=s.id==='L1-08'?oak:s.id==='L1-03'?maple:mocha;
  for(const face of [-1,1]){
    const v=face*d/2;
    const count=Math.max(3,Math.round(w/.093)),pitch=(w-.107)/count;
    for(let j=0;j<count;j++){
      const u=(j-(count-1)/2)*pitch;
      a.block(b,u,y+.411,v-face*.031,pitch-.004,.537,.012,timber);
      a.block(b,u-pitch/2+.002,y+.411,v-face*.025,.0019,.536,.002,antique);
    }
    for(const [height,gauge] of [[.139,.014],[.684,.008],[.788,.013],[.84,.006]]){
      a.block(b,0,y+height,v-face*(height>.813?-.002:.024),w-.05,gauge,.009,brass);
    }
    a.block(b,0,ledge+.0005,v-face*.056,w-.115,.0019,.0025,brass);
    a.block(b,face*(w/2-.055),ledge+.0006,0,.0025,.002,d-.112,brass);
    a.block(b,face*(w/2-.027),y+.397,0,.011,.52,d-.099,timber);
    a.block(b,face*(w/2-.02),y+.421,0,.006,.557,.012,brass);
  }
  if(d>.83){
    const v=d*.251-d*.2135;
    a.block(b,0,y+.942,v-.004,w-.123,.127,.011,mocha);
    a.block(b,0,y+.893,v-.011,w-.131,.005,.003,brass);
    a.block(b,0,y+.995,v-.011,w-.131,.004,.003,brass);
    a.block(b,0,y+.967,v-.012,w-.159,.048,.003,lining);
    a.block(b,0,y+.978,d*.454,w-.159,.006,.007,cream);
  }
}
