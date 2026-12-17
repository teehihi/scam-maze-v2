import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const tachHourUnit='L1-31';
const axis0=axis(0,0);
const ink=paint(0x151d2a,Finish.enamel,.51), slate=paint(0x343e4a,Finish.enamel,.56);
const red=paint(0xb44942,Finish.enamel,.38), silver=steel(0xaab1b5,.34);
const white=paint(0xf3efdc,Finish.enamel,.39), walnut=veneer(0x8b6449);
const cushion=paint(0x47404b,Finish.textile,.76), glow=light(0xffedcf,1.36);
const dials=[paint(0x3c5069,Finish.enamel,.43),white,paint(0x584349,Finish.enamel,.39)];

export function tachHourScheme(s:Scheme):Scheme{
  return {...s,fascia:ink,trim:silver,lining:slate,end:walnut,cabinetry:slate,top:ink,
    backing:ink,lamp:glow,style:3,logo:0xe8edee};
}
export function tachHourMark(print:Mill['print'],a:Atelier,b:Bay,u:number,y:number,z:number,w:number,h:number,inside=false){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(tachHourUnit,a,b,u,y,z,size,inside))
    print.sign(a,b,u,y,z,3*size,size,'TACH HOUR',0xf3eddd,3,.42,inside);
}

export function tachHourTray(a:Atelier,kind:number){
  a.block(axis0,0,.014,0,.667,.027,.274,ink);
  a.block(axis0,0,.028,0,.623,.007,.233,cushion);
  for(let i=-1;i<=1;i++){
    const x=i*.184,d=dials[(i+kind+3)%3], y=.099;
    const radius=.040+(i===0?.005:0);
    a.block(axis0,x,.06,0,.111,.053,.153,cushion);
    a.block(axis0,x,.087,0,.048,.013,.149,(i+kind)%2?silver:ink);
    for(const k of [-1,1])for(let n=0;n<3;n++)
      a.block(axis0,x,.094,k*(.052+.010*n),.047,.006,.007,(i+kind)%2?silver:slate);
    a.oval(x,y,0,radius,.015,radius,silver,18,7);
    a.oval(x,y+.011,0,radius*.82,.007,radius*.82,d,18,6);
    for(let n=0;n<12;n++){
      const angle=n*Math.PI/6;
      a.oval(x+radius*.66*Math.cos(angle),y+.019,radius*.66*Math.sin(angle),.0025,.0014,.0025,n%3===0?red:white,6,4);
    }
    for(const [x0,z0] of [[-.013,.004],[.013,.004],[0,-.013]])
      a.oval(x+x0,y+.019,z0,.006,.0017,.006,slate,9,5);
    a.tube([x,y+.021,0],[x+.019,y+.021,.008],.0015,red,5,.0015,false);
    a.tube([x,y+.021,0],[x-.008,y+.021,-.024],.0015,silver,5,.0015,false);
    a.box(x+radius+.003,y-.001,.003,.010,.008,.011,silver);
  }
}

export function tachHourStock(c:Joinery,i:Item,h:number){
  const {b,depth:d,number:n}=i,w=b.width;
  const count=Math.max(1,Math.floor((w-.09)/.64));
  for(const side of [-1,1]){
    const face=rotated(b,0,0,w,side>0?Math.PI:0);
    for(let j=0;j<count;j++){
      const u=((j+.5)/count-.5)*(w-.092),kind=(n+j+(side>0?1:0))%3;
      c.put('TACH HOUR timing trio '+kind,kit=>tachHourTray(kit,kind),face,
        u,h,-d*.22,Math.min(1,(w-.091)/count/.66),1,Math.min(1,d/.77));
    }
  }
}

export function tachHourFace(c:Joinery,i:Item,h:number){
  const {b,depth:d}=i,w=b.width,{a,y,mill}=c;
  for(const k of [-1,1]){
    const face=rotated(b,0,k*(d*.5-.025),w,k>0?Math.PI:0), y0=y+h*.54;
    a.block(face,0,y0,-.009,Math.min(w-.11,1.48),.355,.029,ink);
    tachHourMark(mill.print,a,face,0,y0,-.027,w-.23,.315);
  }
}

export function tachHourScreen(c:Joinery,i:Item){
  const {b,depth:d}=i,w=b.width,{a,y,mill}=c;
  a.block(b,0,y+1.08,0,w,2.13,d,walnut);
  for(const k of [-1,1]){
    const z=k*(d*.5-.009);
    a.block(b,0,y+1.152,z,w-.108,1.816,.023,ink);
    tachHourMark(mill.print,a,b,0,y+1.68,z+k*.022,w-.19,.382,k>0);
    c.mill.print.sign(a,b,0,y+1.237,z+k*.021,w-.24,.127,'TỐC ĐỘ · CƠ KHÍ',0xffeddd,3,.48,k>0);
    for(let j=0;j<5;j++)a.block(b,(j-2)*(w-.17)*.17,y+.78,z+k*.022,(w-.17)*.078,.225+j*.033,.013,j%2?silver:red);
  }
}
