import { Atelier, Finish, axis, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const jenPelloUnit='L3-22';
const bone=paint(0xece1cf,Finish.stone,.66);
const birch=veneer(0xceb795);
const raw=paint(0xc3b098,Finish.textile,.77);
const denim=paint(0x394e67,Finish.textile,.80);
const trim=steel(0x917966,.58);
const floorCloth=paint(0xc6b59e,Finish.wovenBack,.86);
const soft=light(0xfff1d7,.96);
const porcelain=[0xe3ddcc,0xf1e8d5,0xd6c9b5];
const exterior=[0xb9a98e,0xa79d8f,0xc0a991];
const fabricPal=[0xece2cd,0xac8d7b,0xc0beac,0xdbb99d,0x8293a2,0xc7c2b2];
const textile=(rgb:number)=>paint(rgb,Finish.textile,.79);

export function jenPelloScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:bone,trim,cabinetry:birch,top:bone,backing:denim,end:bone,lining:bone,
    ceiling:paint(0xebe0cd,Finish.stone,.73),floor:floorCloth,logo:0x293847,
    style:1,lamp:soft,fabric:raw,swatch:fabricPal,
  };
}

export function jenPelloChairFinishes(tone:number) {
  return {
    shell:paint(porcelain[tone],Finish.enamel,.48,.05),
    pad:textile(exterior[tone]),
  };
}

// Lofted cushions rather than box props: broaden the shoulders, change
// the visible crown, compress the bottom seam and visibly turn each pillow.
function cushion(
  a:Atelier,x:number,y:number,z:number,r:number,h:number,tone:number,
  tilt:number,lean:number,band=false,
){
  const b=axis(x,z,tilt),cloth=textile(fabricPal[tone]);
  form(a,b,0,y,0,[[0,r*.752,.046,0,.004],[h*.13,r*.912,.064,-.006,.010],
    [h*.48,r,.076,.016,.017],[h*.82,r*.905,.066,.023,lean*.76],
    [h*.96,r*.736,.043,.024,lean],[h,r*.551,.025,.020,lean]],
    cloth,18,.42);
  const seam=textile(fabricPal[(tone+2)%fabricPal.length]);
  for(const k of [-1,1]){
    a.beam(locate(b,k*r*.723,y+.021,-.044),locate(b,k*r*.849,y+h*.28,-.052),.005,.004,seam);
    a.beam(locate(b,k*r*.849,y+h*.28,-.052),locate(b,k*r*.830,y+h*.702,-.046+lean*.36),.005,.004,seam);
    a.beam(locate(b,k*r*.830,y+h*.702,-.046+lean*.36),locate(b,k*r*.649,y+h*.945,-.031+lean),.005,.004,seam);
  }
  if(band){
    a.block(b,r*.479,y+h*.205,-.060,.039,.030,.006,denim);
    a.block(b,r*.479,y+h*.208,-.064,.021,.004,.004,bone);
  }
}

function foldLinen(a:Atelier,x:number,y:number,z:number,tone:number){
  const b=axis(x,z,-.089);
  for(let j=0;j<3;j++){
    const skin=textile(fabricPal[(tone+j+2)%fabricPal.length]),h=y+.026*j,shift=-.008*j;
    form(a,b,shift,h,0,[[0,.139,.088],[.008,.156,.102],[.023,.154,.101],
      [.029,.137,.087]],skin,16,.38);
    a.block(b,shift+.017,h+.019,-.101,.222,.004,.005,bone);
  }
  // Small fabric maker tab, not oversized package graphics.
  a.block(b,.079,y+.063,-.098,.037,.025,.008,denim);
  for (let j=0;j<2;j++) a.block(b,.079,y+.061+j*.008,-.103,.023,.002,.004,bone);
}

export function jenPelloChairStock(a:Atelier,tone:number){
  cushion(a,-.111,.740,.192,.157,.281,(tone+2)%fabricPal.length,.123,.045,false);
  cushion(a,.117,.704,.102,.132,.217,(tone+4)%fabricPal.length,-.216,.047,true);
  foldLinen(a,.007,.529,-.443,tone);
}

export function jenPelloPlate(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b}=i;
  // The existing center card holds the mark on both sides. No added blades
  // or suspended tenant graphics on the public canopy.
  a.block(b,0,y+.116,0,.417,.115,.33,st.cabinetry);
  a.block(b,0,y+.590,0,.041,.87,.064,st.trim);
  a.block(b,0,y+1.123,0,.434,.561,.062,denim);
  for(const k of [-1,1]){
    const f=k*.034;
    a.block(b,0,y+1.242,f,.401,.178,.006,st.fascia);
    mill.print.suppliedSign(jenPelloUnit,a,b,0,y+1.240,f+k*.005,.126,k>0);
    mill.print.sign(a,b,0,y+1.081,f+k*.005,.369,.066,'GỐI & VẢI DỆT',0xe7d9c3,3,.46,k>0);
    for(let j=0;j<3;j++)
      a.block(b,0,y+.998-j*.038,f,.292-j*.037,.008,.011,j%2?trim:bone);
  }
}
