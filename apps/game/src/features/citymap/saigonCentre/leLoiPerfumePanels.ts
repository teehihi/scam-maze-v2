import { Finish, locate, paint, type Skin } from './atelier';
import type { Joinery } from './casework';
import type { Bay } from './geometry';

const parchment=paint(0xf0dfb3,Finish.enamel,.72);
const sienna=paint(0xc77c3f,Finish.enamel,.71);
const citrus=paint(0xdc9e43,Finish.enamel,.60);
const green=paint(0x5f6541,Finish.enamel,.71);
const lavender=paint(0x8b708b,Finish.enamel,.69);
const burgundy=paint(0x34151c,Finish.enamel,.68);
const wine=paint(0x58303a,Finish.enamel,.56);
const foil=paint(0xc89b64,Finish.enamel,.47,.31);
const gold=paint(0xeac086,Finish.enamel,.43,.29);

export function leLoiPerfumePanel(c:Joinery,b:Bay,item:number,y:number,v:number,w:number,h:number):boolean{
  const id=c.s.id,citrusBoard=id==='L1-05'&&item===0;
  if(!citrusBoard&&!(id==='L1-06'&&item===1))return false;
  const a=c.a,field=citrusBoard?parchment:burgundy,rule=citrusBoard?sienna:foil;
  a.face(b,0,y,v,w,h,field);

  // Art remains a wide logo on a portrait panel, never stretched to the frame.
  // On missing art, the physical panel still reads as a quiet tenant-owned display.
  c.mill.print.suppliedSign(id,a,b,0,y+h*.307,v-.004,Math.min(w*.915/3,h*.19));
  for(const side of [-1,1])
    a.face(b,side*w*.459,y,v-.002,.009,h*.879,rule);
  for(const band of [-.439,-.358,.193,.439])
    a.face(b,0,y+h*band,v-.002,w*.915,.011,rule);

  // Flat product illustration; even the accents stay on the old poster plane.
  const block=(x:number,yy:number,ww:number,hh:number,ink:Skin)=>a.face(b,x*w,y+yy*h,v-.002,ww*w,hh*h,ink);
  const fill=(xy: readonly (readonly [number,number])[],ink:Skin)=>{
    const p=([x,yy]:readonly [number,number])=>locate(b,x*w,y+yy*h,v-.003);
    const [first,...rest]=xy;
    for(let j=1;j<rest.length;j++){
      const b=rest[j-1],d=rest[j];
      const winding=(b[0]-first[0])*(d[1]-first[1])-(b[1]-first[1])*(d[0]-first[0]);
      if(winding<0)a.quad(p(first),p(b),p(d),p(d),ink);
      else if(winding>0)a.quad(p(first),p(d),p(b),p(b),ink);
    }
  };
  if(citrusBoard){
    // Amber apothecary glass and painted botanical notes for the citrus store.
    fill([[-.19,.033],[-.12,.082],[-.108,.125],[.108,.125],[.12,.082],[.19,.033],[.19,-.258],[.163,-.282],[-.163,-.282],[-.19,-.258]],sienna);
    block(0,.134,.222,.026,green);
    block(0,.153,.187,.025,green);
    block(0,-.121,.303,.158,parchment);
    block(-.141,-.032,.023,.083,citrus);
    fill([[-.10,-.083],[-.075,-.057],[-.030,-.057],[-.001,-.080],[-.001,-.111],[-.029,-.132],[-.075,-.132],[-.10,-.111]],citrus);
    fill([[.075,-.156],[.081,-.11],[.121,-.077],[.111,-.117]],green);
    fill([[.067,-.123],[.028,-.098],[.036,-.080],[.068,-.096]],lavender);
    block(0,-.324,.21,.011,sienna);
  } else {
    // Dark wine and champagne-gold facets echo the existing ink of XERVOIX.
    fill([[0,.111],[.17,.060],[.234,-.028],[.19,-.235],[0,-.290],[-.19,-.235],[-.234,-.028],[-.17,.060]],wine);
    fill([[-.181,.045],[-.15,.07],[0,-.011],[0,-.263],[-.181,-.224],[-.221,-.028]],foil);
    fill([[0,-.015],[.159,.052],[.221,-.028],[.176,-.224],[0,-.263]],wine);
    fill([[-.056,.101],[0,.158],[.056,.101],[0,.081]],gold);
    block(0,-.138,.187,.061,burgundy);
    block(0,-.139,.147,.004,gold);
    block(0,-.322,.21,.009,foil);
  }
  return true;
}
