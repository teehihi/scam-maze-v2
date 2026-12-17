import { Finish, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

// Exact branch, Google Maps gallery: September 2026 storefront; April 2026 seating.
// https://maps.app.goo.gl/QeJWz18Wn7DgE4Zk7?g_st=ic
// These photographs supersede the 2016 opening fascia and the unlocated TikTok.
export const gogiHouseUnit = 'L5-11';
export const gogiTimber = veneer(0x8b613d);
export const gogiCloth = paint(0x53504b, Finish.textile, .81);
export const gogiOlive = paint(0x57634b, Finish.enamel, .52);
export const gogiTile = paint(0xa1957f, Finish.tile, .76);
export const gogiCabinet = paint(0x686561, Finish.enamel, .75);
const iron = steel(0x252627, .58), rim = steel(0xaaa9a3, .36);
const lamp = light(0xffe5bc, 1.36);
const concrete = paint(0x696764, Finish.stone, .84);

export function gogiHouseScheme(s: Scheme): Scheme {
  return {...s, fascia:veneer(0x8b6450), lining:gogiTile, ceiling:0x272726,
    cabinetry:gogiCabinet, top:paint(0xc8b799,Finish.stone,.66), fabric:gogiCloth, trim:gogiOlive,
    floor:paint(0x676864,Finish.stone,.88), backing:concrete, end:concrete, lamp};
}

// Black telescopic exhausts are aligned with existing table centers and never
// extend into an aisle. The existing 3.356m restaurant ceiling is unchanged.
export function gogiExhaust(a: Atelier, b: Bay, floor: number, ceiling: number) {
  const base = floor + 2.19;
  const at = (h: number) => locate(b,0,h,0);
  const shaftStart = base+.27;
  a.tube(at(shaftStart),at(ceiling-.025),.084,rim,18);
  for(let j=0;j<10;j++)a.round(...at(ceiling-.057-j*.025),.089,.011,iron,16);
  a.tube(at(base-.178),at(base+.053),.052,rim,16);
  a.round(...at(base-.168),.069,.025,rim,18);
  a.tube(at(shaftStart+.23),at(shaftStart+.28),.089,rim,12);
  a.round(...at(ceiling-.034),.143,.058,iron,12);
  form(a,b,0,base,0,[[0,.225,.225],[.038,.238,.238],[.092,.232,.232],
    [.149,.194,.194],[.211,.119,.119],[.25,.088,.088]],iron,16);
  a.round(...at(base+.023),.226,.020,iron,16);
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

// Square-tile wall bays capped by olive-painted steel with a hidden warm line.
export function gogiWall(a:Atelier,b:Bay,y:number,len:number) {
  a.block(b,0,y-.105,0,len,1.55,.046,gogiTile);
  a.block(b,0,y+.82,-.048,len,.238,.096,gogiOlive);
  a.block(b,0,y+.686,-.069,len-.06,.019,.038,lamp);
  const count=Math.max(2,Math.round(len/2.17));
  for(let i=0;i<=count;i++)
    a.block(b,(len-.075)*(i/count-.5),y-.153,-.056,.064,1.824,.075,gogiOlive);
}

// Cushioned backs below the slim natural-oak cap, as seen in the April photo.
export function gogiBoothBack(a: Atelier) {
  a.box(0,.674,.232,1.742,.442,.095,gogiCloth);
  for(const x of [-.576,0,.576])
    a.box(x,.69,.177,.005,.393,.013,concrete);
  a.box(0,.905,.238,1.804,.077,.086,gogiTimber);
}

// The ceiling is open, with exposed hangers, dark cross-rails and ducts.
export function gogiCeilingGrid(a: Atelier, b: Bay, width: number, depth: number, h: number) {
  const columns = Math.max(2, Math.round((width-.55)/1.76));
  const rows = Math.max(2, Math.round((depth-.55)/1.74));
  const spanW=width-.44, spanD=depth-.44;
  for(let i=0;i<=columns;i++)
    a.block(b,spanW*(i/columns-.5),h-.075,depth/2,.071,.135,spanD,iron);
  for(let j=0;j<=rows;j++)
    a.block(b,0,h-.079,.22+spanD*j/rows,spanW,.069,.088,iron);
  for(const k of [-1,1]){
    const u=k*spanW*.337;
    a.tube(locate(b,u,h-.134,.37),locate(b,u,h-.134,depth-.38),.085,rim,12);
    a.block(b,k*spanW*.468,h-.249,depth/2,.164,.202,spanD,gogiOlive);
    a.block(b,k*spanW*.468,h-.351,depth/2,.04,.015,spanD-.13,lamp);
  }
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    if((i+j)%2===1) continue;
    const x=spanW*((i+.5)/columns-.5), z=.22+spanD*(j+.5)/rows;
    a.round(...locate(b,x,h-.102,z),.068,.076,iron,12);
    a.round(...locate(b,x,h-.144,z),.045,.012,lamp,12);
  }
}

const tray = steel(0x8e8b82,.52), dish = paint(0xd7cdbb,Finish.enamel,.45);
export function gogiPlace(a: Atelier,b: Bay, m: number, k: number, top: number) {
  const x=m*.397,z=k*.224;
  a.block(b,x,top+.009,z,.212,.012,.147,tray);
  a.round(...locate(b,x-m*.015,top+.020,z),.064,.016,dish,12);
  for(const q of [-1,1])
    a.beam(locate(b,x+m*.092+q*.008,top+.017,z-.055),
      locate(b,x+m*.092+q*.008,top+.017,z+.057),.005,.006,tray);
}
