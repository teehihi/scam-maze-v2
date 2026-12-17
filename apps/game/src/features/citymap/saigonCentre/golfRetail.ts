import { type Atelier, axis, Finish, glass, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { folded } from './clothing';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export type GolfUnit = 'L2-06' | 'L2-07';
export function isGolfUnit(id: string): id is GolfUnit {
  return id === 'L2-06' || id === 'L2-07';
}
const par = 'L2-06';
const mist = paint(0xd7d6d2, Finish.honedTile, .62);
const limestone = paint(0xe3e0d8, Finish.stone, .69);
const graphite = paint(0x35383a, Finish.enamel, .48);
const fluted = paint(0x505354, Finish.slats, .54);
const aluminium = steel(0xa6adae, .45);
const coolLed = light(0xe0edff, 1.68);
const clear = glass(0xc3dadd, .19);
const oak = veneer(0x946d4f);
const walnut = veneer(0x624733);
const brass = steel(0xa7834d, .5);
const parchment = paint(0xddd1b7, Finish.honedTile, .61);
const evergreen = paint(0x47554a, Finish.enamel, .52);
const vermilion = paint(0x823c32, Finish.textile, .78);
const warmLed = light(0xffe7bc, 1.31);
const parPolos = [0xe5e4df, 0x3e444a, 0x687374, 0xc4c3b8, 0x242528, 0xa3b3af, 0xedece7];
const hazzlePolos = [0xf2eadb, 0x576853, 0x304251, 0xbeac88, 0x823c32, 0xd9c58b, 0x757f64];

export function golfPalette(id: GolfUnit) {
  return id === par ? parPolos : hazzlePolos;
}

export function golfScheme(s: Scheme, id: GolfUnit): Scheme {
  // Local wall, casework and floor finishes only, not fascia art or glazing.
  return id === par ? {
    ...s, floor: mist, lining: limestone, end: graphite, backing: graphite,
    cabinetry: fluted, top: limestone, trim: aluminium, lamp: coolLed,
    ceiling: limestone, swatch: parPolos,
  } : {
    ...s, floor: oak, lining: parchment, end: walnut, backing: walnut,
    cabinetry: oak, top: parchment, trim: brass, lamp: warmLed,
    ceiling: parchment, swatch: hazzlePolos,
  };
}

function visorAndCap(a: Atelier, u: number, style: number, colour: number) {
  const b = axis(u, 0, style * .13 - .14);
  const cloth = paint(colour, Finish.textile, .79);
  const seam = paint(0xd1c7ae, Finish.textile, .72);
  a.oval(...locate(b, 0, .051, .015), .116, .067, .127, cloth, 12, 7);
  a.oval(...locate(b, 0, .023, -.101), .126, .017, .116, cloth, 12, 5);
  a.oval(...locate(b, 0, .122, .016), .013, .009, .013, cloth, 7, 4);
  a.block(b, 0, .055, -.100, .044, .019, .006, seam);
}

function shoePouch(a: Atelier, u: number) {
  const b = axis(u, .013, .165);
  form(a,b,0,0,0,[[0,.133,.087],[.025,.164,.112],[.16,.169,.127],[.207,.151,.103]],evergreen,12,.48);
  a.block(b,0,.197,-.089,.23,.011,.014,brass);
  a.block(b,0,.224,.023,.129,.034,.024,walnut);
  a.block(b,0,.134,-.112,.099,.028,.010,vermilion);
}

function golfDisplayStand(a: Atelier) {
  const b = axis(0,0);
  const lacquer = paint(0x313737, Finish.enamel, .52);
  const web = paint(0xd2d0c1, Finish.textile, .68);
  form(a,b,0,0,0,[[0,.121,.11],[.056,.141,.113],[.54,.13,.113],[.641,.135,.11]],lacquer,12,.48);
  a.block(b,0,.316,-.109,.083,.325,.012,web);
  for(let j=0;j<4;j++){
    const u=(j-1.5)*.054,h=.802+j*.034;
    a.tube(locate(b,u,.599,.044),locate(b,u*1.39,h,.033),.008,aluminium,8);
    a.oval(...locate(b,u*1.39+.018,h+.012,.025),.038,.018,.021,graphite,10,5);
  }
}

const nColors = 7;
export function golfStock(c: Joinery, id: GolfUnit, b: Bay, x: number, h: number, z: number, width: number, n: number) {
  const isPar = id === par, palette = golfPalette(id);
  const style = n % nColors;
  // Distinct, restrained golf equipment and apparel replace the generic gym stock.
  if (style % 3 === 1) c.put(`GOLF ${id} cap row ${style}`, a => {
    for (let i=0;i<3;i++) visorAndCap(a, (i-1)*.296, i, palette[(style+i)%nColors]);
  },b,x,h,z,width,.91,.66);
  else if (!isPar && style%3===2) c.put(`GOLF ${id} heritage pouches ${style}`, a => {
    shoePouch(a,-.231); shoePouch(a,.234);
  },b,x,h,z,width,.96,.73);
  else c.put(`GOLF ${id} club polos ${style}`, a => folded(a,style,true,palette),b,x,h,z,width,.72,.74);
}

export function golfEditorial(c: Joinery, b: Bay, d: number, h: number, n: number, id: GolfUnit) {
  const { a,y,mill }=c;
  const isPar=id===par;
  const w=b.width-.07, back=d*.5-.105, bottom=y+.391, top=y+h-.23;
  const wood=isPar?graphite:walnut, metal=isPar?aluminium:brass, led=isPar?coolLed:warmLed;
  a.block(b,0,(top+bottom)/2,back,w,top-bottom,.076,wood);
  a.block(b,0,top-.043,0,w,.086,d-.082,wood);
  a.block(b,0,top-.110,-d*.36,w-.116,.018,.029,led);
  for(const side of [-1,1]) {
    a.block(b,side*(w*.47),(top+bottom)*.5,back-.043,.026,top-bottom-.12,.028,metal);
    if(isPar) {
      // Glass side cheeks and a lit open face; no bright pane covering the products.
      const v1=-d*.40, v2=back-.050;
      a.block(b,side*(w*.465),bottom+.615,(v1+v2)*.5,.019,1.103,v2-v1,clear);
      a.block(b,side*(w*.429),(top+bottom)*.5,back-.057,.018,top-bottom-.33,.018,led);
    } else {
      a.block(b,side*(w*.402),bottom+1.20,back-.040,.059,1.64,.020,oak);
    }
  }
  const lip=isPar?limestone:oak;
  const lH=Math.min(.285,(w-.19)/3);
  mill.print.suppliedSign(id,a,b,0,top-.331,back-.043,lH);
  if(isPar && n===5) {
    const yi=bottom+.257;
    a.block(b,0,yi-.027,0,w-.12,.055,d-.186,lip);
    c.put('GOLF L2-06 club fitting stand',golfDisplayStand,b,0,yi,-.044,1,1,1);
    const yh=bottom+1.44;
    a.block(b,0,yh-.023,0,w-.15,.047,d-.18,clear);
    a.block(b,0,yh-.047,-(d-.18)*.49,w-.146,.016,.021,metal);
    golfStock(c,id,b,0,yh,-.040,w-.21,1);
  } else {
    for(let j=0;j<3;j++) {
      const yi=bottom+.34+j*.447;
      const skin=isPar && j===1?clear:lip;
      a.block(b,0,yi-.021,0,w-.13,.043,d-.161,skin);
      a.block(b,0,yi-.046,-d*.33,w-.17,.019,.024,metal);
      golfStock(c,id,b,0,yi,-.034,w-.19,isPar?j:j+1);
    }
  }
}
