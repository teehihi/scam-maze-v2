import { Atelier, axis, Finish, light, locate, paint, steel } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const clefUnit='L1-37';
const aubergine=paint(0x321e33,Finish.enamel,.47,.09);
const garnet=paint(0x4b263e,Finish.enamel,.48,.06);
const velvet=paint(0x43313d,Finish.fabric,.83);
const dark=paint(0x271728,Finish.enamel,.45,.07);
const gold=steel(0xdab789,.37);
const rim=steel(0xc39f72,.45);
const warm=light(0xffe4b8,1.36);
const pearl=paint(0xeee1c9,Finish.ceramic,.27,.16);
const opal=paint(0xd1b8ae,Finish.ceramic,.36,.12);
const porcelain=paint(0xe4d2c1,Finish.stone,.48);
const reflect=paint(0xd8cfc2,Finish.mirror,.089,.82);
const origin=axis(0,0);
const pinks=[0x9d344a,0xc86467,0xa64f5e,0x853c50,0xc4867d,0x5a324b];

export function clefScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:dark,logo:0xf6ddab,style:0,trim:gold,lining:porcelain,end:aubergine,
    floor:paint(0xbb9187,Finish.stone,.62),cabinetry:aubergine,top:porcelain,backing:garnet,
    lamp:warm,ceiling:porcelain,fabric:velvet,
  };
}

function pearlPot(a:Atelier,x:number,y:number,z:number,n:number) {
  const scale=n%3===0?.80:n%3===1?1:.88, r=.085*scale;
  // Alternating corner size gives a conspicuous faceted pearl jar, unlike
  // the simple silver cylinders of the adjacent counter.
  form(a,origin,x,y,z,[[0,r*.74,r*.74],[.013,r,r],[.034,r*1.05,r*1.05],[.082,r*.96,r*.96],
    [.101,r*.78,r*.78]],n%2?pearl:opal,8,.82);
  form(a,origin,x,y+.098,z,[[0,r*.83,r*.83],[.010,r*1.03,r*1.03],[.022,r*1.01,r*1.01],
    [.042,r*.81,r*.81],[.051,r*.64,r*.64]],gold,8,.78);
  a.round(x,y+.153,z,r*.43,.008,pearl,10);
  const mark=paint(0xf7ecd3,Finish.enamel,.47);
  a.box(x,y+.061,z-r*.981,r*.89,.021,.008,mark);
  a.box(x,y+.062,z-r*1.031,r*.59,.006,.004,rim);
}

function serum(a:Atelier,x:number,y:number,z:number,n:number) {
  const h=n%2?.226:.172,w=n%3===0?.047:.055;
  const skin=n%3===0 ? garnet : n%3===1 ? opal : pearl;
  form(a,origin,x,y,z,[[0,w*.72,w*.59],[.015,w,w*.80],[.034,w,w*.8],
    [h-.036,w*.944,w*.78],[h-.011,w*.661,w*.53],[h,w*.481,w*.44]],skin,8,.58);
  a.round(x,y+h+.027,z,w*.49,.06,gold,10,.025);
  a.round(x,y+h+.062,z,w*.386,.019,velvet,10,.023);
  a.box(x,y+h*.48,z-w*.784,.043,.089,.009,pearl);
  a.box(x,y+h*.40,z-w*.896,.029,.009,.003,rim);
  a.box(x,y+h*.58,z-w*.895,.024,.006,.003,rim);
}
function lipstick(a:Atelier,x:number,y:number,z:number,n:number) {
  a.round(x,y+.037,z,.023,.074,dark,10);
  a.round(x,y+.083,z,.021,.022,gold,10);
  form(a,origin,x,y+.092,z,[[0,.015,.015],[.029,.015,.015],[.049,.011,.012,.003,.004]],
    paint(pinks[n%pinks.length],Finish.enamel,.42),10,.81);
}

/** Side-by-side low serum sets, richer cream jars and a few deliberate
 * lip testers, each on a velvet inset sized to their existing counter bay. */
export function clefTray(a:Atelier,kind:number,n:number) {
  a.box(0,.017,0,.745,.034,.561,dark);
  a.box(0,.037,0,.731,.009,.547,gold);
  a.box(0,.046,0,.711,.01,.528,velvet);
  if(kind===0){
    a.box(0,.078,.098,.608,.054,.234,aubergine);
    for(let j=0;j<3;j++) pearlPot(a,(j-1)*.191,.105,.108,n+j);
    for(let j=0;j<2;j++) pearlPot(a,(j-.5)*.185,.051,-.156,n+j+2);
  }else if(kind===1){
    a.box(0,.090,.104,.609,.078,.215,garnet);
    for(let j=0;j<3;j++) serum(a,(j-1)*.194,.129,.098,n+j);
    for(const k of [-1,1]) pearlPot(a,k*.145,.051,-.163,n+k+1);
  }else{
    a.box(0,.081,.097,.611,.06,.222,garnet);
    for(let j=0;j<5;j++)lipstick(a,(j-2)*.113,.111,.12,n+j);
    for(let j=0;j<5;j++)a.box((j-2)*.103,.06,-.105,.084,.017,.132,paint(pinks[(n+j)%pinks.length],Finish.enamel,.38));
  }
}

function vanity(a:Atelier,b:Bay,u:number,y:number,v:number) {
  a.round(...locate(b,u,y+.014,v),.181,.027,dark,18);
  a.round(...locate(b,u,y+.16,v),.018,.291,gold,9);
  const plate=rotated(b,u,v,.47,.16);
  a.block(plate,0,y+.428,.014,.401,.409,.041,gold);
  a.block(plate,0,y+.428,-.012,.383,.391,.017,aubergine);
  a.block(plate,0,y+.428,-.022,.346,.354,.012,reflect);
  for(const k of [-1,1])a.block(plate,k*.175,y+.428,-.024,.015,.374,.009,warm);
}

export function clefCounter(c:Joinery,i:Item) {
  const {a,y,st,mill}=c, {b,depth:d}=i,w=b.width,top=y+.963;
  // Exact toe, hull and rolled worktop profile retained; only finishes and
  // goods change. Each new tray fits an existing 900 mm bay independently.
  const bands=[
    [0,.106,.05,.055,dark], [.106,.135,.033,.032,st.trim],
    [.135,.858,.030,.030,st.cabinetry], [.858,.887,.023,.026,rim],
  ] as const;
  for(const [bottom,high,edgeX,edgeZ,skin] of bands)
    form(a,b,0,y,0,[[bottom,w/2-edgeX,d/2-edgeZ],[high,w/2-edgeX,d/2-edgeZ]],skin,20,high===.858?.18:.21);
  form(a,b,0,y,0,[[.887,w/2-.017,d/2-.019],[.911,w/2,d/2],[.955,w/2,d/2],
    [.963,w/2-.006,d/2-.006]],st.top,24,.25);
  for(const sign of [-1,1]){
    const side=rotated(b,0,0,w,sign<0?Math.PI:0),v=-d*.5;
    a.block(side,0,y+.822,v+.021,w*.87,.014,.021,st.lamp);
    a.block(side,0,y+.492,v+.02,w*.47,.398,.027,st.fascia);
    for(const dy of [.29,.694])a.block(side,0,y+dy,v+.014,w*.47,.011,.012,st.trim);
    mill.print.suppliedSign(clefUnit,a,side,0,y+.493,v+.004,.295);
  }
  const count=Math.floor((w-.154)/.81),step=(w-.154)/count;
  for(let j=0;j<count;j++){
    const u=(j-(count-1)/2)*step,depth=-.106;
    const hasMirror=i.number===0?j===1:j===2;
    const kind=i.number===0?(j===2?1:0):(j===0?2:j===1?1:2);
    if(hasMirror){
      vanity(a,b,u,top,depth);
      a.block(b,u,top+.019,.226,.515,.038,.223,velvet);
      for(const k of [-1,1]) {
        const style=k===1?1:2;
        c.put('CLEF mirror miniature '+style,(kit)=>pearlPot(kit,0,0,0,style),b,u+k*.136,top+.038,.21);
      }
    }else{
      c.put('CLEF tray '+kind+' '+(j+i.number),(kit)=>clefTray(kit,kind,j+i.number),b,u,top,depth);
      a.shade(b,u,top-.005,depth,.75,.58,.43);
      const height=.196+.038*((j+i.number)%2),rear=d*.5-.146;
      const unitWidth=step-.082;
      a.block(b,u,top+height*.5,rear,unitWidth,height,.192,st.fascia);
      a.block(b,u,top+height+.007,rear,unitWidth,.014,.194,st.trim);
      if (j===0||kind===0) {
        mill.print.suppliedSign(clefUnit,a,b,u,top+height*.55,rear-.099,.135);
        const which=(j+i.number)%3;
        for(const k of [-1,1]) c.put('CLEF carved pearl '+which,(kit)=>pearlPot(kit,0,0,0,which),
          b,u+k*.133,top+height+.014,rear);
      } else {
        const name=kind===2?'ROUGE DE SOIE':'SÉRUM DE SOIE';
        mill.print.sign(a,b,u,top+height*.54,rear-.099,unitWidth-.081,.131,name,st.logo,0,.43);
        for(const k of [-1,1]){
          const which=1+(j+k)%3;
          c.put('CLEF feature sample '+which,(kit)=>serum(kit,0,0,0,which),b,u+k*.132,top+height+.014,rear);
        }
      }
    }
  }
}
