import { Atelier, brass, Finish, glass, light, locate, nickel, paint, steel, veneer, type V3 } from './atelier';
import type { Joinery } from './casework';
import { counter, ice, ink, milk, satin, spot } from './displayKit';
import { rotated, type Item } from './fit';
import type { Bay } from './geometry';
import type { Deck } from './plan';
import type { PrintRoom } from './printRoom';
import type { Space } from './programme';

export const thanhNhipUnit = 'L2-50';
const blue = paint(0x293a44, Finish.enamel, 0.25, 0.13);
const claret = paint(0x623c39, Finish.enamel, 0.39, 0.08);
const fawn = paint(0xdcc6a7, Finish.fabric, 0.76);
const timber = veneer(0x73523b),
  steelBlue = steel(0x72645a, 0.33);
const frosted = light(0xffe6c1, 1.44);
const white = paint(0xfff3dc, Finish.ceramic, 0.34);
const antique = steel(0xae885c, .46), ring = steel(0xc1a58a, .33);
const jade = paint(0x405a50, Finish.enamel, .38, .1);
const twopi = Math.PI * 2;

/** A tilted watch cushion. Bezel, crown and hands share its normal. */
function movement(a: Atelier, x: number, y: number, z: number, id: number) {
  const warm = id % 2 === 0;
  const metal = warm ? antique : nickel;
  const polished = warm ? brass : ring;
  const leather = id % 3 !== 1;
  const band = leather ? paint(id%2?0x6d4c39:0x51372a, Finish.fabric, 0.61) : metal;
  const dial = [jade, white, blue, claret, fawn][id % 5];
  const hands = id % 5 === 1 || id % 5 === 4 ? ink : satin;
  const r = (.028 + .002 * (id % 3));
  a.box(x, y + 0.049, z, 0.102, 0.092, 0.092, id % 2 ? fawn : ink);
  // Coordinates relative to the face, looking obliquely over the cabinet.
  const p = (u: number, h: number, v: number): V3 => [
    x + u,
    y + 0.096 + 0.707 * (h + v),
    z - 0.037 + 0.707 * (h - v),
  ];
  for (const k of [-1, 1]) {
    const lug = r-.005;
    a.beam(p(0,k*lug,-.009),p(0,k*.067,-.011),.027,.009,band);
    for (const end of [-1,1])
      a.beam(p(end*.012,k*lug,-.008),p(end*.012,k*(r+.008),-.01),.0045,.005,polished);
    for(let j=0;j<5;j++){
      const t=k*(.038+j*.0058);
      if(!leather){
        for(const side of [-1,1])
          a.beam(p(side*.0056,t,-.0015),p(side*.0132,t,-.0015),.0048,.0037,metal);
        a.beam(p(-.0055,t,.0005),p(.0055,t,.0005),.0047,.0036,polished);
      } else for(const side of [-1,1])
        a.beam(p(side*.0112,t,-.002),p(side*.0112,t+k*.0022,-.002),.0012,.0014,fawn);
    }
  }
  a.tube(p(0,0,-.009),p(0,0,.003),r,metal,23);
  a.tube(p(0,0,.003),p(0,0,.006),r*.973,polished,23);
  a.tube(p(0,0,.006),p(0,0,.0077),r*.871,dial,23);
  a.tube(p(r,0,.001),p(r+.006,0,.001),.0046,polished,8);
  for(let j=0;j<12;j++){
    const t=j*twopi/12, q=(radius:number)=>p(Math.sin(t)*radius*r,Math.cos(t)*radius*r,.0083);
    a.beam(q(j%3===0?.627:.692),q(.791),j%3===0?.00185:.00128,.0014,hands);
  }
  if(id%2===0) {
    const angle=.017;
    a.quad(p(-.019,-.0056,.008),p(-.009,-.0056,.008),p(-.009,.0039,.008),p(-.019,.0039,.008),
      id%5===1?ink:white);
    for(let j=0;j<2;j++) a.beam(p(-.017+j*.003,-.003,.0085),p(-.017+j*.003,angle*.153,.0085),.001,.0008,metal);
  }
  const ends=[[-.011,.011],[.018,.011],[.006,-.020]];
  for (const [n,[u,v]] of ends.entries())
    a.beam(p(0,0,.010+n*.00055),p(u,v,.010+n*.00055),n===2?.00082:.00255,n===2?.0007:.0016,n===2?claret:hands);
  a.tube(p(0,0,.0109),p(0,0,.0127),.0025,polished,9);
}
export function watchTray(a: Atelier, id: number) {
  const cloth = id === 0 ? blue : id === 1 ? fawn : ink;
  a.box(0, 0.016, 0, 0.717, 0.032, 0.274, cloth);
  a.box(0, 0.032, -0.133, 0.712, 0.007, 0.004, id === 2 ? nickel : satin);
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.209,
      h = j === 0 ? 0.089 : 0.044;
    a.box(x, 0.032 + h / 2, 0.019, 0.173, h, 0.176, id === 1 ? ink : white);
    movement(a, x, h + 0.032, 0.031, id * 3 + j + 1);
    a.box(x, 0.039, -0.093, 0.093, 0.012, 0.044, white);
  }
}

function clockFace(a: Atelier, b: Bay, x: number, y: number, v: number, r: number, print: PrintRoom) {
  function p(u: number, h: number, depth: number) {
    return locate(b, x + u * r, y + h * r, v - depth * r);
  }
  a.tube(p(0, 0, 0), p(0, 0, 0.137), r, satin, 32);
  a.tube(p(0, 0, 0.137), p(0, 0, 0.154), r * 0.907, blue, 32);
  for (let j = 0; j < 60; j++) {
    const t = (j * twopi) / 60,
      major = j % 5 === 0;
    const ray = (len: number) => p(Math.cos(t) * len, Math.sin(t) * len, 0.162);
    a.beam(
      ray(major ? 0.68 : 0.801),
      ray(0.864),
      major ? 0.012 : 0.004,
      major ? 0.011 : 0.004,
      major ? milk : satin,
    );
  }
  a.beam(p(-0.11, -0.071, 0.18), p(0.617, 0.413, 0.18), 0.017, 0.017, ice);
  a.beam(p(0.093, -0.05, 0.2), p(-0.432, 0.256, 0.2), 0.023, 0.023, satin);
  a.tube(p(0, 0, 0.169), p(0, 0, 0.238), 0.042 * r, satin, 9);
  print.suppliedSign(thanhNhipUnit,a,b,x,y-.319*r,v-.164*r,.216*r);
}

/** End boards face the aisle. The spine remains parallel to the long
 * glazed cases and the centre passage has its original clear width. */
export function horologyFront(a: Atelier, d: Deck, s: Space, print: PrintRoom, fine: boolean) {
  const { front: b, width: w, depth } = s;
  const h = d.y + 2.898;
  for (const k of [-1, 1]) {
    const end = rotated(b, 0, k < 0 ? 0.235 : depth - 0.235, w - 0.071, k < 0 ? 0 : Math.PI);
    const rail = k * (w * 0.5 - 0.211);
    a.block(b, rail, h + 0.045, depth * 0.5, 0.286, 0.247, depth - 0.274, ink);
    a.block(b, rail, h - 0.089, depth * 0.5, 0.208, 0.037, depth - 0.324, frosted);
    a.block(end, 0, h, 0, w - 0.042, 0.567, 0.283, ink);
    a.block(end, 0, h - 0.287, 0, w - 0.026, 0.038, 0.287, satin);
    a.block(end, 0, h - 0.308, 0, w - 0.046, 0.021, 0.222, ice);
    print.suppliedSign(thanhNhipUnit,a,end,0,h-.004,-.146,.441);
    print.suppliedSign(thanhNhipUnit,a,end,0,h,.148,.355,true);
    for (const side of [-1, 1]) {
      const x = side * (w * 0.5 - 0.265),
        high = d.soffit - h - 0.284;
      a.block(end, x, h + 0.283 + high / 2, 0, 0.024, high, 0.024, satin);
      if (!fine) continue;
      for (let j = 0; j < 5; j++)
        a.block(end, side * 1.519, h + (j - 2) * 0.095, -0.144, 1.172, 0.022, 0.026, steelBlue);
      if (side < 0)
        for (let j = 0; j < 3; j++) spot(a, b, rail, h - 0.099, depth * 0.5 + 1.488 * (j - 1), -0.085, ink, ice);
    }
  }
  if (!fine) return;
  a.rug(b, 0, d.y + 0.014, depth / 2, w, depth, paint(0x968476, Finish.marble, 0.269));
  for (const k of [-1, 1]) {
    a.rug(b, k * (w * 0.5 - 0.035), d.y + 0.017, depth / 2, 0.069, depth, ink);
    a.rug(b, 0, d.y + 0.0175, depth / 2 + k * (depth * 0.5 - 0.036), w, 0.073, ink);
  }
}
function spine(c: Joinery, i: Item) {
  const {
      a,
      y,
      mill: { print },
    } = c,
    { b, depth: d } = i,
    w = b.width;
  a.block(b, 0, y + 1.36, 0, w, 2.72, d - 0.082, blue);
  for (const k of [-1, 1]) {
    const side = rotated(b, 0, 0, w, k > 0 ? Math.PI : 0);
    const end = rotated(b, k * w * 0.5, 0, d, (k * Math.PI) / 2);
    a.block(end, 0, y + 1.26, 0, d, 2.51, 0.045, ink);
    a.block(end, 0, y + 1.23, -0.027, 0.044, 2.392, 0.009, milk);
    a.block(side, 0, y + 0.183, -0.053, w, 0.324, 0.054, timber);
    // Existing 1.408m lightbox; original mark and a quiet analog reference
    // replace its earlier campaign while staying on the exact front plane.
    const v=-.055;
    a.block(side,0,y+1.396,v,1.408,1.947,.076,steelBlue);
    a.block(side,0,y+1.396,v,1.358,1.897,.081,frosted);
    a.face(side,0,y+1.396,v-.042,1.339,1.878,ink);
    a.face(side,0,y+1.396,v+.042,1.342,1.882,steelBlue,undefined,true);
    print.suppliedSign(thanhNhipUnit,a,side,0,y+1.99,v-.046,.365);
    const center = (u:number,h:number)=>locate(side,u,y+1.325+h,v-.046);
    for(let j=0;j<20;j++) {
      const t=j*twopi/20, next=(j+1)*twopi/20;
      a.beam(center(.297*Math.cos(t),.297*Math.sin(t)),
        center(.297*Math.cos(next),.297*Math.sin(next)),.011,.008,j%5?ring:antique);
    }
    a.beam(center(0,0),center(.168,.13),.02,.011,satin);
    a.beam(center(0,0),center(-.133,.053),.019,.011,antique);
    a.face(side,0,y+.733,v-.045,.605,.018,antique);
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 7; j++)
        a.block(
          side,
          sign * (0.789 + j * 0.071),
          y + 1.393,
          -0.062,
          0.029,
          1.971,
          0.044,
          j % 3 === 0 ? satin : steelBlue,
        );
    }
    clockFace(a, end, 0, y + 2.675, -0.051, 0.376, print);
  }
  a.block(b, 0, y + 3.011, 0, w + 0.08, 0.089, 0.288, satin);
  for (const k of [-1, 1])
    a.block(b, k * 0.829, (c.soffit + y + 3.055) * 0.5, 0, 0.023, c.soffit - y - 3.055, 0.023, steelBlue);
}

export function horology(c: Joinery, i: Item) {
  if (i.kind === 'screen') return spine(c, i);
  const {
      a,
      y,
      mill: { print },
    } = c,
    { b, number: n, depth: d } = i;
  const w = b.width;
  const k = n % 2 ? 1 : -1;
  const main = n < 2;
  const finish = n === 1 || n === 2 ? claret : blue;
  const body = main ? finish : timber;
  const upper = y + 0.799;
  counter(a, b, y, d, body, main ? white : fawn, satin, 0.799, 0.349);
  const tray = (p: Bay, x: number, h: number, z: number, type: number) => {
    const cut = type % 3;
    c.put('THÀNH NHỊP analogue tray ' + cut, (a) => watchTray(a, cut), p, x, h, z);
  };
  for (const side of [-1, 1]) {
    const face = rotated(b, 0, 0, w, side === 1 ? Math.PI : 0);
    for (let j = 0; j < 3; j++) tray(face, (j - 1) * 0.841, upper, -0.26, n + j + (side > 0 ? 1 : 0));
    a.block(face, 0, y + 0.477, -d / 2 + 0.016, w - 0.168, 0.391, 0.031, ink);
    a.face(face, 0, y + 0.477, -d / 2 - 0.002, w - 0.183, 0.368, body);
    print.suppliedSign(thanhNhipUnit,a,face,0,y+.482,-d/2-.005,.233);
    for (const edge of [-1, 1])
      for (let j = 0; j < 5; j++)
        a.block(face, edge * (w * 0.5 - 0.161 - j * 0.052), y + 0.477, -d / 2 - 0.003, 0.019, 0.39, 0.015, satin);
  }
  const corner = rotated(b, k * (w / 2 - 0.389), 0, d, (k * Math.PI) / 2);
  a.block(corner, 0, y + 0.467, -0.381, d - 0.073, 0.573, 0.026, finish);
  print.suppliedSign(thanhNhipUnit,a,corner,0,y+.471,-.398,Math.min((d-.137)/3,.256));
  if (!main) return;
  const h = upper + 0.353;
  a.block(corner, 0, h + 0.034, 0, d - 0.043, 0.069, 0.672, ink);
  a.block(corner, 0, h + 0.075, 0, d - 0.053, 0.019, 0.653, ice);
  for (const side of [-1, 1]) {
    const x = side * (d / 2 - 0.051);
    a.block(corner, x, h + 0.474, 0.292, 0.036, 0.816, 0.044, satin);
    a.block(corner, x, h + 0.453, -0.295, 0.024, 0.817, 0.023, steelBlue);
    a.face(
      rotated(corner, x, 0, 0.581, (side * Math.PI) / 2),
      0,
      h + 0.457,
      0,
      0.573,
      0.746,
      glass(0xbcdbda, 0.111),
    );
  }
  a.block(corner, 0, h + 0.904, 0, d - 0.04, 0.121, 0.66, ink);
  a.block(corner, 0, h + 0.836, 0, d - 0.065, 0.024, 0.614, frosted);
  a.block(corner, 0, h + 0.233, 0.087, 0.896, 0.29, 0.217, finish);
  a.block(corner, 0, h + 0.378, 0.087, 0.899, 0.02, 0.224, satin);
  a.face(corner, 0, h + 0.457, -0.296, d - 0.117, 0.747, glass(0xd7f1ff, 0.129));
  a.block(corner, 0, h + 0.483, 0.27, d - 0.125, 0.746, 0.048, steelBlue);
  a.face(corner, 0, h + 0.487, 0.244, d - 0.158, 0.706, paint(0xc1d2d5,Finish.mirror,.12,.72));
  print.suppliedSign(thanhNhipUnit,a,corner,0,h+.731,.24,.171);
  tray(corner, 0, h + 0.087, -0.155, n);
  tray(corner, 0, h + 0.389, 0.085, n + 1);
  a.halo(corner, 0, h + 0.816, -0.303, 1.37, 0.42, 0xc8edff, 0.157);
}
