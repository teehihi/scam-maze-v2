import { Atelier, Finish, axis, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { windowModel } from './collection';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const mianvellUnit = 'L3-34';
const origin = axis(0, 0);
const forest = paint(0x203b33, Finish.enamel, .57);
const jade = paint(0x65715c, Finish.enamel, .64);
const saddle = veneer(0x684939);
const limestone = paint(0xe4d9c4, Finish.honedTile, .69);
const cream = paint(0xe4d8c0, Finish.stone, .53);
const bronze = steel(0xab825d, .53);
const warm = light(0xffe4bb, 1.14);
const wardrobe = [0x532e2c, 0x455345, 0xc1ab8c, 0x313332, 0x822f34, 0xe4d7bf, 0x625849];
const textile = (rgb: number) => paint(rgb, Finish.textile, .73);

export function mianvellScheme(st: Scheme): Scheme {
  return {
    ...st, fascia: forest, trim: bronze, top: cream, backing: cream, end: paint(0xa59778, Finish.stone, .70),
    lining: paint(0xc2b698, Finish.stone, .69), cabinetry: saddle, floor: limestone,
    ceiling: paint(0xefe7d8, Finish.stone, .68), lamp: warm, logo: 0xffedcb, style: 1,
    swatch: wardrobe, fabric: textile(0x766752),
  };
}

// Fixed rail collection: boat-neck twist, soft pleated midi, and a short
// belted dolman piece. All hanger hooks meet the same rail datum (1.045 m).
export function mianvellGarment(a: Atelier, look: number, colour: number) {
  const fabric = textile(wardrobe[colour % wardrobe.length]);
  const facing = textile(wardrobe[(colour + 2) % wardrobe.length]);
  const belt = textile(wardrobe[(colour + 3) % wardrobe.length]);
  if (look === 1) {
    // Knife pleats gathered into a narrow bound waist, instead of denim or suit rails.
    form(a, origin, 0, 0, 0, [[0,.201,.084],[.07,.197,.087],[.305,.153,.084],[.567,.113,.059],
      [.644,.111,.051]], fabric, 16, .45);
    for (let i = -3; i <= 3; i++) {
      const u = i * .044;
      a.beam([u,.013,-.084 + Math.abs(i) * .006],[u * .51,.595,-.058 + Math.abs(i) * .003],.009,.009,i % 2 ? fabric : facing);
    }
    a.block(origin, 0, .632, -.02, .221, .032, .081, belt);
    a.block(origin, 0, .715, .021, .307, .018, .021, saddle);
    for (const k of [-1, 1]) a.block(origin, k*.108, .678, .021, .032, .084, .026, bronze);
    a.tube([0,.723,.021],[0,1.011,.021],.007,bronze,7);
  } else {
    const dolman = look === 2;
    form(a, origin, 0, 0, -.005, dolman
      ? [[.29,.192,.078],[.401,.163,.070],[.493,.132,.073],[.631,.176,.08],[.766,.205,.075],
        [.873,.218,.066],[.927,.119,.050]]
      : [[0,.198,.081,-.024,.004],[.11,.195,.082,-.015,.004],[.368,.173,.073,-.009,.013],
        [.518,.119,.078,.009,.018],[.653,.157,.085,0,.009],[.796,.218,.067,-.006,.004],
        [.887,.194,.052],[.908,.115,.047]], fabric, 18, .42);
    for (const k of [-1, 1]) {
      form(a, origin, k * .188, 0, -.001, dolman
        ? [[.555,.041,.043,k*.091,0],[.642,.076,.055,k*.064,.004],[.803,.105,.062,k*.028,.004],
          [.879,.075,.062,0,0]]
        : [[.558,.034,.038,k*.061,0],[.628,.045,.052,k*.057,-.004],[.762,.064,.055,k*.028,-.002],
          [.856,.072,.054,0,0]], fabric, 12, .57);
      a.tube([k*.165,.869,.024],[0,.998,.021],.008,bronze,7);
    }
    if (dolman) {
      a.tube([-.15,.482,-.067],[.14,.473,-.073],.014,belt,7);
      a.block(origin,.097,.478,-.079,.047,.028,.01,bronze);
      a.beam([.115,.463,-.07],[.13,.382,-.068],.015,.008,belt);
      a.beam([.106,.461,-.079],[.168,.421,-.067],.015,.008,belt);
    } else {
      for (let i=0;i<3;i++) a.beam([-.13,.546+i*.016,-.061],[.085,.505+i*.008,-.076],.011,.009,i % 2 ? belt : facing);
      a.oval(.086,.52,-.081,.024,.021,.011,belt,8,4);
      a.beam([-.11,.883,-.053],[.107,.887,-.055],.009,.004,belt);
    }
  }
  a.tube([0,.997,.021],[0,1.024,.032],.007,bronze,7);
  a.tube([0,1.024,.032],[0,1.04,.044],.007,bronze,7);
}

function foldedWool(a: Atelier, b: Bay, x: number, y: number, v: number, tone: number, scale: number) {
  for (let j=0;j<3;j++) {
    const f = textile(wardrobe[(tone + j) % wardrobe.length]);
    const dy = y + .039*j;
    const u = x + scale * .014 * (j % 2);
    const z = v + .007*j;
    form(a, b, u, dy, z, [[0,.168*scale,.106],[.008,.181*scale,.122],[.031,.174*scale,.119],
      [.036,.158*scale,.109]], f, 14, .36);
    a.block(b,u+scale*.011,dy+.026,z-.119,.273*scale,.005,.004, j===2 ? cream : jade);
  }
}

function stockShelf(a: Atelier,b: Bay,u: number,y: number,w: number,d: number,st: Scheme) {
  a.block(b,u,y-.019,0,w-.076,.038,d-.085,st.top);
  a.block(b,u,y-.029,-d*.407,w-.094,.018,.017,st.trim);
}

function mianvellWall(c: Joinery, i: Item) {
  const {a, y, st, mill} = c, {b, depth:d,number:n}=i;
  const w=b.width,m=(w-.076)/2;
  a.block(b,0,y+1.355,d/2-.055,w,2.692,.096,st.backing);
  a.block(b,0,y+.137,0,w-.033,.27,d-.019,st.cabinetry);
  a.block(b,0,y+2.59,0,w-.022,.229,d-.034,st.fascia);
  a.block(b,0,y+2.467,-d*.324,w-.119,.024,.042,st.lamp);
  for (const k of [-1,0,1]) a.block(b,k*m,y+1.35,-.007,.059,2.27,d-.085,st.cabinetry);
  for (let j=0;j<2;j++){
    const u=(j-.5)*m;
    const editor=(n===0 && j===1) || (n===3 && j===0);
    const foldOnly=(n===1 && j!==0) || (n===4 && j===0);
    if(editor) {
      // A dimensional fabric-study plaque instead of the public campaign atlas.
      const v=d*.20;
      a.block(b,u,y+1.72,v,m-.163,1.23,.048,st.fascia);
      mill.print.suppliedSign(mianvellUnit,a,b,u,y+2.021,v-.027,.254);
      mill.print.sign(a,b,u,y+1.789,v-.028,m-.39,.102,'THE CUT',0xeedbba,1,.46);
      for(let k=0;k<5;k++) {
        const x=u+(k-2)*(m-.21)*.177;
        a.block(b,x,y+1.497,v-.031,.144,.32,.025,textile(wardrobe[(k+n)%wardrobe.length]));
        a.block(b,x,y+1.473,v-.046,.107,.014,.006,bronze);
      }
      stockShelf(a,b,u,y+.746,m,d,st);
      for(const k of [-1,1]) foldedWool(a,b,u+k*m*.215,y+.746,-.059,k>0?5:1,.91);
    } else if(foldOnly) {
      for(let k=0;k<3;k++) {
        const h=y+.72+k*.49;
        stockShelf(a,b,u,h,m,d,st);
        for(const sign of [-1,1]) foldedWool(a,b,u+sign*m*.198,h,-.032,(n+k+(sign>0?1:4))%wardrobe.length,1.02);
      }
    } else {
      const h=y+2.267;
      a.tube(locate(b,u-m*.462,h,.028),locate(b,u+m*.462,h,.028),.020,bronze,10);
      for(let k=0;k<3;k++) {
        const look=(n+j+k)%3, tone=(n*2+j*3+k)%wardrobe.length;
        c.put('MIANVELL tailored '+look+' '+tone,kit=>mianvellGarment(kit,look,tone),
          b,u+(k-1)*m*.285,h-1.04,.018,.79,1,.87,(k-1)*.192);
      }
      stockShelf(a,b,u,y+.81,m,d,st);
      for(const k of [-1,1]) foldedWool(a,b,u+k*m*.20,y+.81,-.041,(j+n+(k>0?3:0))%wardrobe.length,.95);
    }
  }
}

function mianvellWindow(c: Joinery,i: Item) {
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width;
  const side=n%2===0?-1:1;
  a.block(b,0,y+.112,0,w-.085,.206,d-.051,st.fascia);
  a.block(b,0,y+.226,0,w-.020,.027,d-.041,st.top);
  a.block(b,0,y+.173,-d*.418,w-.075,.012,.014,st.trim);
  mill.print.suppliedSign(mianvellUnit,a,b,0,y+.103,-d*.472,.151);
  // Long hemlines in front, softly draped stock folded off-centre: no carried props,
  // no double dummy cluster around the original narrow approved window.
  const look=side===1?1:5;
  const body=side===1?0x763939:0x4b594c;
  c.put('MIANVELL midi window '+look,kit=>windowModel(kit,look,{body,trousers:0x38352f}),
    b,side*.142,y+.2395,.057,.91,.94,.88,side*.157);
  a.block(b,-side*.433,y+.398,.048,.287,.318,.391,st.cabinetry);
  a.block(b,-side*.433,y+.563,.048,.299,.020,.407,st.top);
  foldedWool(a,b,-side*.433,y+.573,.052,side===1?3:0,.69);
}

export function mianvellTill(c: Joinery,i: Item) {
  const {a,y,st,mill}=c,{b,depth:d}=i,v=-d/2+.007;
  a.block(b,0,y+.453,v+.007,.905,.302,.027,st.fascia);
  mill.print.suppliedSign(mianvellUnit,a,b,0,y+.461,v-.009,.259);
  a.block(b,0,y+.306,v-.007,.887,.012,.012,st.trim);
  a.block(b,-.479,y+1.031,-.125,.357,.033,.234,cream);
  a.block(b,-.479,y+1.064,-.125,.245,.036,.152,forest);
  a.block(b,-.479,y+1.083,-.128,.126,.008,.016,bronze);
}

export function mianvellItem(c: Joinery,i: Item) {
  if(c.s.id!==mianvellUnit)return false;
  if(i.kind==='wall')mianvellWall(c,i);
  else if(i.kind==='mannequin')mianvellWindow(c,i);
  else return false; // the actual checkout uses cashDesk's shared shell and terminal
  return true;
}
