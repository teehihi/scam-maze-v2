import { Finish, glass, light, locate, paint, steel, type Atelier, type V3 } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const wilvexUnit='L3-18';
const graphite=paint(0x343738,Finish.enamel,.54), slate=paint(0x435454,Finish.enamel,.52);
const cream=paint(0xebe4d6,Finish.stone,.52), line=paint(0xe0d9c8,Finish.enamel,.64);
const clay=paint(0x924e40,Finish.enamel,.58), brass=steel(0x938b7c,.58);
const lamp=light(0xffe9ce,1.46), shade=paint(0x292929,Finish.textile,.83);
const bright=paint(0xc9cf48,Finish.fabric,.84), seam=paint(0xe7e7b1,Finish.textile,.77);
const caps=paint(0x434549,Finish.enamel,.55), strings=steel(0xd1c4ab,.73);
const tones=[0x935846,0x5e7b6b,0xe2d9c7,0x3d4b4e];
const cupGlass=glass(0xdfedcf,.17);

export function wilvexScheme(s:Scheme):Scheme {
  return {...s,fascia:graphite,logo:0xf3eadb,trim:brass,lining:cream,end:clay,floor:cream,
    cabinetry:slate,top:cream,backing:graphite,lamp,fabric:shade,swatch:tones};
}

/** Working visual structure: an open frame, narrower yoke, wrapped grip
 * and real crossed strings. Carry a single colour down the beam without
 * commercial marks; hero demo models may sit inclined over the table. */
export function wilvexRacket(a:Atelier,tone:number,lean=0) {
  const rx=.119+(tone%3)*.006, ry=.161-(tone%3)*.004, middle=.524;
  const frame=paint(tones[tone%tones.length],Finish.enamel,.46);
  const angle=Math.max(0,Math.min(1.29,lean)), cs=Math.cos(angle),sn=Math.sin(angle);
  function p(x:number,y:number,z=0):V3 {return [x,.019+y*cs-z*sn,y*sn+z*cs];}
  function around(t:number,offset=0):V3 {return p((rx+offset)*Math.cos(t),middle+(ry+offset)*Math.sin(t));}
  for(let k=0;k<28;k++) {
    const t=k*Math.PI/14,n=(k+1)*Math.PI/14;
    a.tube(around(t),around(n),.0093,k===6||k===7||k===20||k===21?graphite:frame,7);
  }
  for(const k of [-1,1]){
    a.tube(p(0,.187),p(k*.038,.295),.009,frame,8);
    a.tube(p(k*.038,.295),p(k*.078,.405),.009,frame,8);
  }
  a.tube(p(-.054,.378),p(.054,.378),.008,frame,8);
  a.tube(p(0,0),p(0,.205),.017,shade,9);
  a.tube(p(0,0),p(0,.018),.019,caps,9);
  for(let j=1;j<=9;j++) {
    const y=.019+j*.0166;
    a.tube(p(0,y),p(0,y+.003),.0178,graphite,8);
  }
  a.tube(p(0,.174),p(0,.194),.0182,frame,8);
  // Clip the stringbed against the inside of the oval; no opaque insert.
  const wx=rx-.006, hy=ry-.007;
  for(let j=-5;j<=5;j++){
    const x=j*wx*.162,h=hy*Math.sqrt(1-(x/wx)**2);
    a.tube(p(x,middle-h,.0004),p(x,middle+h,.0004),.00145,strings,5);
  }
  for(let j=-6;j<=6;j++){
    const y=j*hy*.143,w=wx*Math.sqrt(1-(y/hy)**2);
    a.tube(p(-w,middle+y,-.0004),p(w,middle+y,-.0004),.00145,strings,5);
  }
}

export function wilvexBall(a:Atelier,tone=0) {
  const rad=.033;
  const center=.033;
  a.oval(0,center,0,rad,rad,rad,tone%3===2?0xb2c744:bright,14,8);
  for(let j=0;j<20;j++){
    const ring=(n:number):V3=>{
      const t=n*Math.PI*.1;
      return [0.033* Math.sin(t)*Math.cos(.30*Math.sin(t*2)),center+0.033*Math.cos(t),
        .033*Math.sin(t)*Math.sin(.30*Math.sin(t*2))];
    };
    a.tube(ring(j),ring(j+1),.00115,seam,4);
  }
}

function racket(c:Joinery,b:Bay,u:number,y:number,v:number,tone:number,lean:number,scale=1,yaw=0) {
  const n=tone%tones.length;
  c.put('WILVEX racket '+n+' '+lean,a=>wilvexRacket(a,n,lean),b,u,y,v,scale,scale,scale,yaw);
}
function tennisBall(c:Joinery,b:Bay,u:number,y:number,v:number,tone:number){
  const n=tone%3;
  c.put('WILVEX ball '+n,a=>wilvexBall(a,n),b,u,y,v,1,1,1,.17*n);
}
function ballTube(c:Joinery,b:Bay,u:number,y:number,v:number,tone:number){
  const rad=.043,[x,,z]=locate(b,u,y,v);
  c.a.round(x,y+.011,z,rad,.022,caps,14);
  for(let j=0;j<3;j++)tennisBall(c,b,u,y+.022+.069*j,v,tone+j);
  c.a.round(x,y+.128,z,rad-.003,.222,cupGlass,16);
  c.a.round(x,y+.241,z,rad,.024,caps,14);
  c.a.face(b,u,y+.181,v-.043,.054,.025,clay);
}
function displayRail(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  a.block(b,0,y+.157,0,w-.037,.311,d-.032,slate);
  a.block(b,0,y+.318,0,w-.032,.022,d-.028,cream);
  const panelH=1.277;
  a.block(b,0,y+.317+panelH*.5,.234,w-.154,panelH,.071,graphite);
  for(const k of [-1,1]){
    a.block(b,k*(w*.5-.046),y+.798,.142,.064,1.57,d-.14,slate);
    a.block(b,k*(w*.5-.058),y+.791,-.248,.049,1.558,.036,brass);
  }
  a.block(b,0,y+1.527,.188,w-.188,.127,.058,clay);
  a.block(b,0,y+1.449,.173,w-.219,.015,.040,lamp);
  const label=number%2===0?'CONTROL & SPIN':'CLUB & COMPETITION';
  mill.print.sign(a,b,0,y+1.526,.156,w-.248,.096,label,0xf4ebdc,3,.54);
  for(let k=0;k<5;k++){
    const u=(k-2)*(w-.231)/5, foot=y+.567+(k%2?.052:0);
    a.block(b,u,foot-.013,.077,.290,.027,.252,cream);
    a.block(b,u,foot+.114,.09,.035,.216,.055,brass);
    a.block(b,u,foot+.117,.046,.059,.031,.039,graphite);
    racket(c,b,u,foot,-.001,k+number,.10,.99,k%2?.13:-.13);
  }
  for(let j=0;j<4;j++)ballTube(c,b,(j-1.5)*.18,y+.33,-.249,j+number);
  for(const k of [-1,1]) {
    a.block(b,k*(w/2-.072),y+.770,.192,.014,.719,.023,line);
    a.block(b,k*(w/2-.388),y+1.385,.190,.672,.014,.022,line);
  }
}
function serviceBench(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  a.block(b,0,y+.374,0,w-.036,.744,d-.035,slate);
  a.block(b,0,y+.754,0,w-.022,.036,d-.022,cream);
  a.block(b,0,y+.466,-d/2+.012,w-.248,.292,.027,graphite);
  mill.print.suppliedSign(wilvexUnit,a,b,0,y+.466,-d/2-.003,.224);
  if(number===2){
    for(const k of [-1,1]){
      const u=k*.239*w;
      a.block(b,u,y+.81,.042,.653,.070,.622,graphite);
      for(const q of [-1,1])a.block(b,u,y+.887+q*.017,q*.219,.315,.111,.046,slate);
      racket(c,b,u,y+.83,-.249,number+(k>0?1:0),1.18,1,k*.083);
    }
  }else {
    const u=-w*.203;
    a.block(b,u,y+.782,.065,.71,.017,.56,slate);
    for(const k of [-1,1]){
      a.block(b,u+k*.299,y+.886,.065,.047,.188,.433,brass);
      a.block(b,u+k*.241,y+.967,.065,.146,.048,.082,graphite);
    }
    racket(c,b,u,y+.865,-.247,number,1.279,1.03,0);
    mill.print.sign(a,b,w*.21,y+.847,-.292,1.04,.102,'STRING LAB',0x5e4b39,3,.39);
    for(let k=0;k<4;k++)ballTube(c,b,w*.11+k*.16,y+.772,.16,k);
  }
}
function campaign(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.07,0,w-.023,2.14,d-.012,graphite);
  for(const k of [-1,1]){
    const face=rotated(b,0,k*d*.5,w,k>0?Math.PI:0);
    a.face(face,0,y+1.33,-.004,w-.24,1.386,slate);
    a.block(face,0,y+1.573,-.013,w-.48,.631,.014,graphite);
    mill.print.suppliedSign(wilvexUnit,a,face,0,y+1.573,-.023,.431);
    mill.print.sign(a,face,0,y+1.010,-.019,w-.47,.114,'VỢT  ·  BÓNG  ·  CĂNG DÂY',0xf4ead9,3,.47);
    for(const q of [-1,1]){
      a.block(face,q*(w*.5-.154),y+1.33,-.011,.014,1.36,.018,line);
      a.block(face,0,y+1.33+q*.682,-.011,w-.291,.016,.018,line);
    }
    a.block(face,0,y+.798,-.011,w-.304,.014,.017,clay);
    a.block(face,0,y+.724,-.011,.015,.133,.018,line);
  }
}
export function wilvexItem(c:Joinery,i:Item){
  if(c.s.id!==wilvexUnit)return false;
  if(i.kind==='rail')displayRail(c,i);
  else if(i.kind==='plinth')serviceBench(c,i);
  else if(i.kind==='screen')campaign(c,i);
  else return false;
  return true;
}
