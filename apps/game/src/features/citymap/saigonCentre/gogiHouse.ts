import { Finish, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

// Visual reference: Saigon Centre’s GoGi House directory and branch photos.
// https://shopping.saigoncentre.com.vn/vi/thuong-hieu/gogi-house
// https://pasgo.vn/nha-hang/nha-hang-gogi-house-saigon-centre-2396
export const gogiHouseUnit = 'L5-11';
export const gogiTimber = veneer(0x563324);
export const gogiCloth = paint(0x51453f, Finish.textile, .77);
const iron = steel(0x2b2b2c, .48), rim = steel(0x858280, .35);
const lamp = light(0xffce89, 1.25);
const charcoal = paint(0x514d48, Finish.brick, .79);
const grey = paint(0xb8ad9e, Finish.stone, .78);

export function gogiHouseScheme(s: Scheme): Scheme {
  return {...s, fascia:paint(0x2e2721,Finish.slats,.61), lining:charcoal, ceiling:0x272726,
    cabinetry:gogiTimber, top:veneer(0x4d3024), fabric:gogiCloth, trim:iron,
    floor:paint(0x9a9287,Finish.stone,.62), backing:charcoal, end:grey, lamp};
}

// Black telescopic exhausts are aligned with existing table centers and never
// extend into an aisle. The existing 3.356m restaurant ceiling is unchanged.
export function gogiExhaust(a: Atelier, b: Bay, floor: number, ceiling: number) {
  const base = floor + 2.19;
  const at = (h: number) => locate(b,0,h,0);
  const shaftStart = base+.27;
  a.tube(at(shaftStart),at(ceiling-.025),.084,iron,12);
  a.tube(at(shaftStart+.23),at(shaftStart+.28),.089,rim,12);
  a.round(...at(ceiling-.034),.143,.058,iron,12);
  form(a,b,0,base,0,[[0,.226,.226],[.037,.232,.232],[.064,.225,.225],
    [.205,.103,.103],[.285,.088,.088]],iron,16);
  a.round(...at(base+.023),.226,.023,rim,16);
  a.round(...at(base+.014),.188,.017,iron,16);
}

// Reuse each cast-in table ring and chairs. Add the grill grate and distinct
// tabletop panchan rather than placing new furniture or collision objects.
export function gogiTabletop(a: Atelier, b: Bay, top: number, variant: number) {
  a.round(...locate(b,0,top+.009,0),.203,.018,rim,18);
  a.round(...locate(b,0,top+.019,0),.184,.012,iron,18);
  for(let j=-4;j<=4;j++){
    const u=j*.031, run=2*Math.sqrt(.177**2-u**2);
    a.block(b,u,top+.027,0,.008,.009,run,rim);
  }
  for(let i=0;i<3;i++){
    const x=.33+i*.108, s=variant%2?1:-1;
    a.round(...locate(b,x,top+.012,s*.034),.048,.025,0xebe0cd,12,.034);
    a.round(...locate(b,x,top+.030,s*.034),.034,.012,[0x9e3623,0x566047,0xa77739][i],10);
  }
}

// Original monochrome hanok-line panels, proportioned to the previous mural
// frame. No copied branch photo or real-world marks are shipped.
export function gogiWall(a:Atelier,b:Bay,y:number,len:number) {
  a.block(b,0,y,0,len,1.453,.052,iron);
  a.face(b,0,y,-.028,len-.061,1.389,grey);
  const N=Math.max(2,Math.round(len/2.17)), panel=len/N;
  for(let i=0;i<N;i++){
    const u=(i-(N-1)/2)*panel;
    const line=(x:number,t:number,v:number,k:number,thick=.014)=>
      a.beam(locate(b,u+x,y+t,-.035),locate(b,u+v,y+k,-.035),thick,thick,iron);
    const w=panel*.357;
    line(-w,-.39,w,-.39,.028); line(-w,.02,w,.02,.027);
    line(-w-.135,.19,-w*.65,.083,.039); line(-w*.65,.083,w*.65,.083,.031); line(w*.65,.083,w+.135,.19,.039);
    line(-w+.06,.12,-w*.36,.328,.027); line(-w*.36,.328,w*.36,.328,.027); line(w*.36,.328,w-.06,.12,.027);
    for(const k of [-.86,-.49,.0,.49,.86]) line(k*w,-.37,k*w,.011,.023);
    line(-w+.065,-.19,w-.065,-.19,.009);
    a.block(b,u-panel*.5,y,-.054,.032,1.381,.023,gogiTimber);
  }
  for(const s of [-1,1])a.block(b,0,y+s*.683,-.041,len-.061,.029,.046,gogiTimber);
}
