import { axis, Finish, light, locate, paint, steel, veneer, type Atelier, type V3 } from './atelier';
import { terminal, type Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { PrintRoom } from './printRoom';

export const botanyUnit='L2-53';
const root=axis(0,0);
const cream=paint(0xede3ce,Finish.honedTile,.60);
const parchment=paint(0xdfcdbc,Finish.stone,.63), oak=veneer(0xb59668);
const moss=paint(0x515b42,Finish.enamel,.51), ink=paint(0x353d32,Finish.enamel,.52);
const rim=steel(0x9d8765,.60), lamp=light(0xffebd1,1.38);
const clay=paint(0xa87358,Finish.ceramic,.54), green=paint(0x8b9873,Finish.ceramic,.54);
const creamLabel=paint(0xe5d7bc,Finish.stone,.67);

export const botanyLook={body:moss,top:cream,trim:rim,highlight:parchment,light:lamp,ink:0xf1e6ce} as const;

/** Same two rods, plaque, and light line as the old vanity sign.
 * Apply the supplied mark to both faces, not the old generic cosmetics art. */
export function botanyHeader(a:Atelier,b:Bay,ceiling:number,head:number,print:PrintRoom){
  const w=2.52,h=.473,rod=ceiling-head-h/2;
  for(const k of [-1,1])a.block(b,k*w*.36,ceiling-rod/2,0,.019,rod,.019,rim);
  a.block(b,0,head,0,w,h,.139,ink);
  a.block(b,0,head-h*.5,0,w-.05,.028,.118,lamp);
  for(const k of [-1,1])
    print.suppliedSign(botanyUnit,a,b,0,head,k*.072,.406,k>0);
}

const tone=[0xad6c43,0x657650,0xc9ab75,0xb97d6a,0x929973,0x97755e];
/** Original stock shapes: chunky frosted shoulder for the washes,
 * smooth low clay jars, and quiet paper envelopes for soaps or scrubs. */
export function botanyProduct(a:Atelier,kind:number,palette:number){
  const colour=tone[palette%tone.length];
  if(kind===0) {
    const body=paint(colour,Finish.enamel,.35,.08);
    form(a,root,0,0,0,[[0,.044,.039],[.021,.064,.059],[.145,.062,.057],
      [.191,.057,.052],[.221,.039,.035],[.228,.029,.026]],body,18,.52);
    a.round(0,.237,0,.031,.022,rim,13);
    a.round(0,.259,0,.011,.027,ink,10);
    a.box(.020,.275,0,.060,.014,.024,ink);
    a.box(.047,.267,0,.012,.013,.016,ink);
    a.face(root,0,.106,-.058,.075,.073,creamLabel);
    a.block(root,0,.112,-.061,.038,.005,.003,ink);
    a.block(root,0,.098,-.061,.051,.003,.003,ink);
  } else if(kind===1) {
    const glaze=paint(colour,Finish.ceramic,.49);
    form(a,root,0,0,0,[[0,.065,.061],[.011,.076,.073],[.080,.080,.077],[.098,.071,.07]],glaze,24,.88);
    a.round(0,.113,0,.083,.034,ink,24);
    a.round(0,.129,0,.065,.011,creamLabel,20);
    a.face(root,0,.055,-.074,.085,.044,creamLabel);
    for(let j=-1;j<=1;j++) a.block(root,0,.054+j*.009,-.077,.050-Math.abs(j)*.009,.003,.002,moss);
  } else {
    const paper=paint(colour,Finish.stone,.68);
    form(a,root,0,0,0,[[0,.052,.025],[.018,.065,.032],[.142,.058,.029],[.183,.041,.016]],
      paper,12,.36);
    a.block(root,0,.161,0,.089,.009,.038,rim);
    a.face(root,0,.079,-.033,.088,.075,creamLabel);
    a.block(root,0,.085,-.035,.056,.004,.002,ink);
    a.block(root,0,.071,-.035,.040,.004,.002,ink);
  }
}
function pack(c:Joinery,b:Bay,u:number,h:number,v:number,type:number,palette:number,scale=1,angle=0){
  const shift=palette%tone.length;
  c.put('BOTANY ROOM '+type+' '+shift,a=>botanyProduct(a,type,shift),b,u,h,v,scale,scale,scale,angle);
}

function botanical(c:Joinery,b:Bay,u:number,y:number,v:number,flop:number){
  const {a}=c;
  const wood=paint(0x69775c,Finish.enamel,.60);
  const dry=paint(0xc99474,Finish.ceramic,.57);
  const px=(x:number,dy:number,dz=0):V3=>locate(b,u+x*flop,y+dy,v+dz);
  a.tube(px(-.142,-.124),px(-.075,.003),.005,wood,6);
  a.tube(px(-.075,.003),px(.023,.133),.0048,wood,6);
  for(let j=0;j<3;j++){
    const x=-.104+j*.052,h=-.047+j*.067;
    for(const s of [-1,1]){
      const a0=px(x,h),a1=px(x+s*.105,h+.066),a2=px(x+s*.072,h+.077),a3=px(x+s*.022,h+.04);
      a.quad(a0,a1,a2,a3,s===1?wood:dry);
      a.quad(a3,a2,a1,a0,s===1?wood:dry);
    }
  }
}

function tray(c:Joinery,b:Bay,u:number,h:number,v:number,kind:number,n:number){
  const {a}=c;
  a.block(b,u,h+.018,v,1.119,.036,.418,oak);
  a.block(b,u,h+.044,v+.153,1.091,.021,.061,parchment);
  a.block(b,u,h+.058,v+.107,1.086,.028,.331,kind===2?clay:kind===1?green:cream);
  // A low front row lets the pump silhouette remain visible beyond the jars.
  for(let j=0;j<5;j++){
    const x=u+(j-2)*.197;
    pack(c,b,x,h+.037,v-.091,(kind+1+(j===2?1:0))%3,n+j,.91,(j%3-1)*.085);
    pack(c,b,x,h+.073,v+.105,kind,n+3+j,.96,(j%3-1)*.092);
  }
}

function campaign(c:Joinery,i:Item,h:number){
  const {a,mill}=c,b=i.b;
  // Retain the original promo-frame silhouette, both light bars and keylines.
  a.block(b,0,h+.585,0,.855,1.17,.096,rim);
  a.block(b,0,h+.017,0,.889,.034,.232,rim);
  for(const k of [-1,1]) {
    const f=rotated(b,0,k*.052,b.width,k>0?Math.PI:0);
    const fU=k>0?1:-1;
    a.face(f,0,h+.585,-.006,.807,1.118,parchment);
    a.block(f,0,h+.953,-.011,.733,.257,.014,ink);
    mill.print.suppliedSign(botanyUnit,a,f,0,h+.952,-.02,.217);
    botanical(c,f,0,h+.57,-.02,fU);
    mill.print.sign(a,f,0,h+.254,-.021,.722,.096,'CHĂM SÓC CƠ THỂ',0x4a4d3d,3,.39);
    a.block(b,k*.466,h+.575,0,.026,1.15,.038,lamp);
  }
}

export function botanyCounter(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const top=.924,h=y+top,hero=number===0;
  // Original vanity sales footprint and counter top; no extra shelf projects into the aisle.
  form(a,b,0,y,0,[[.025,(w-.189)/2,(d-.173)/2],[.144,(w-.189)/2,(d-.173)/2]],ink,16,.52);
  form(a,b,0,y,0,[[.129,(w-.114)/2,(d-.115)/2],[top-.078,(w-.069)/2,(d-.069)/2]],moss,20,.52);
  form(a,b,0,y,0,[[.119,(w-.096)/2,(d-.09)/2],[.154,(w-.096)/2,(d-.09)/2]],rim,20,.52);
  form(a,b,0,y,0,[[top-.097,(w-.057)/2,(d-.057)/2],[top-.069,(w-.046)/2,(d-.040)/2]],lamp,20,.52);
  form(a,b,0,y,0,[[top-.069,w/2,d/2],[top-.014,w/2,d/2],[top,(w-.025)/2,(d-.025)/2]],cream,20,.52);
  if(hero)campaign(c,i,h);
  else terminal(a,b,0,h,0);
  for(const k of [-1,1]){
    const f=rotated(b,0,0,w,k>0?Math.PI:0);
    const face=-d/2+.021,label=w*.48;
    a.block(f,0,y+.473,face,label,.486,.035,oak);
    a.face(f,0,y+.473,face-.019,label-.094,.398,ink);
    mill.print.suppliedSign(botanyUnit,a,f,0,y+.476,face-.024,.305);
    for(const s of [-1,1]) for(let j=0;j<8;j++)
      a.block(f,s*(label/2+.057+j*.057),y+.470,face+.006+.0004*j*j,.035,.571,.023,oak);
    tray(c,f,-w*.304,h,-.328,hero?0:2,k>0?2:0);
    tray(c,f,w*.304,h,-.328,hero?1:0,k>0?4:1);
    const x=hero?-.368:-.318;
    a.block(f,x,h+.018,-.364,.553,.035,.319,hero?parchment:green);
    if(hero) {
      pack(c,f,x-.161,h+.038,-.363,1,3,.99,-.13);
      pack(c,f,x+.022,h+.038,-.363,1,1,.96,.06);
      pack(c,f,x+.196,h+.038,-.363,2,2,.95,.14);
    } else {
      for(let j=0;j<3;j++)
        pack(c,f,x+(j-1)*.177,h+.037,-.387,2,j,.89,j*.11);
      a.block(f,.394,h+.044,-.357,.551,.086,.29,clay);
      mill.print.sign(a,f,.394,h+.045,-.504,.474,.055,'BƠ DƯỠNG',0xf4e9d7,3,.36);
    }
  }
}
