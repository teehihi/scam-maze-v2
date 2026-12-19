import { surfaceBrand } from './campaignArtwork';
import { Atelier, axis, brass, Finish, locate, nickel, paint, veneer, type Skin } from './atelier';
import { type Joinery, terminal } from './casework';
import { folded } from './clothing';
import { windowModel } from './collection';
import { counter, floatingSign, ink, lightBox, milk, mirror, satin, spot, stone } from './displayKit';
import { rotated, type Item } from './fit';
import { arc, form } from './forms';
import { project, type Bay } from './geometry';
import { leatherGoods } from './leather';
import type { Deck } from './plan';
import type { PrintRoom } from './printRoom';
import type { Space } from './programme';

const oak = veneer(0xc98f61),
  chestnut = veneer(0x713f31);
const spruce = paint(0x1b413d, Finish.enamel, 0.365),
  red = paint(0x91252c, Finish.enamel, 0.31);
const cloth = (rgb: number) => paint(rgb, Finish.textile, 0.74);
const cream = paint(0xf5eedc, Finish.enamel, 0.36);
const white = cloth(0xf6f3e7);

export const runfieldUnit = 'L2-49';
export const runfieldName = 'RUNFIELD EDIT';
const runfieldSlate = paint(0x434957, Finish.enamel, .49),
  runfieldMist = paint(0xe5e2de, Finish.enamel, .6),
  runfieldSeam = cloth(0x7f7690),
  runfieldLining = cloth(0xb79aa9);
const runfieldDyes = [0xe0d9cc, 0x756979, 0x4b515d, 0xa592a2, 0x2e3039, 0x949ba8, 0xceb6b8];

function runfieldLabel(print: PrintRoom, a: Atelier, b: Bay, u: number, y: number, v: number,
  w: number, h: number, inside = false) {
  if (!print.suppliedSign(runfieldUnit,a,b,u,y,v,Math.min(h,w/3),inside))
    print.sign(a,b,u,y,v,w,h,runfieldName,0xf5efe9,1,.55,inside);
}

/** Original scored paper folds, limited to the exact old poster inset.
 * The sheen alternates on the two folds like the runway jacket facings. */
function runfieldFoldPanel(a: Atelier, b: Bay, u: number, y: number, v: number, w: number, h: number, inside = false) {
  a.face(b,u,y,v,w,h,runfieldMist,undefined,inside);
  const pt = (x: number, t: number) => locate(b,u+x*w,y+t*h,v+(inside ? .002 : -.002));
  for (const [shift, rise, width, skin] of [[-.13,.19,.16,runfieldSlate],[.04,.11,.14,runfieldSeam],[.17,.25,.11,runfieldLining]] as const) {
    const q=[pt(shift-.17,rise-.25),pt(shift,rise-.08),pt(shift+width,rise+.17),pt(shift+width*.58,rise-.13)] as const;
    a.quad(...q,skin);
    a.quad(q[3],q[2],q[1],q[0],skin);
  }
}

const marivekkaUnit = 'L2-51';
const marivekkaName = 'MARIVEKKA';
const marivekkaDyes = [cloth(0xe4522c), cloth(0x9a2152), cloth(0xe58d49), cloth(0x602044), cloth(0x42122e)];
// Five asymmetric cut-paper petals with triangular folds, not a repeated soft-edged poppy print.
function marivekkaPetals(a: Atelier, map: (u: number, v: number) => ReturnType<typeof locate>, variant = 0) {
  for (let i = 0; i < 5; i++) {
    const theta = i * Math.PI * 2 / 5 + (variant ? -0.49 : 0.37);
    const span = [0.79, 0.93, 0.71, 0.86, 0.68][i];
    const point = (u: number, v: number) => map(u*Math.cos(theta)-v*Math.sin(theta),u*Math.sin(theta)+v*Math.cos(theta));
    a.quad(point(.12,-.035),point(span*.55,-.23),point(span,-.04),point(span*.53,.09),marivekkaDyes[(i+variant)%4]);
    a.quad(point(.12,-.035),point(span*.53,.09),point(span*.86,.21),point(span*.39,.23),marivekkaDyes[(i+1+variant)%4]);
  }
  a.quad(map(-.13,-.035),map(0,-.15),map(.14,.023),map(-.02,.14),marivekkaDyes[4]);
}
function marivekkaCloth(a: Atelier, b: Bay, u: number, y: number, v: number, w: number, h: number, inside = false) {
  a.face(b,u,y,v,w,h,cream,undefined,inside);
  for (const [dx,dy,r,variant] of [[-.13,.26,.38,0],[.14,-.14,.36,1],[-.24,-.34,.23,0]] as const)
    marivekkaPetals(a,(x,s)=>locate(b,u+(dx+x*r)*w,y+(dy+s*r*.70)*h,v+(inside?.002:-.002)),variant);
}
function marivekkaLabel(print: PrintRoom, a: Atelier, b: Bay, u: number, y: number, v: number, w: number, h: number,
  text: string, rgb = 0xfff8e6, style = 0, glow = 1.27, inside = false) {
  if (!print.suppliedSign(marivekkaUnit,a,b,u,y,v,Math.min(h,w/3),inside))
    print.sign(a,b,u,y,v,w,h,text,rgb,style,glow,inside);
}

const root = axis(0, 0);
const dyes = [
  [0x353439, 0x4c4751, 0x715c56, 0xc59172, 0xf7d5bb, 0xf7eace, 0xe9bb8a],
  [0x292a36, 0x4a2229, 0xac2b32, 0xa92b29, 0xf06858, 0xf0be9f, 0xe2d1b8],
  [0x17212c, 0x33485c, 0x446686, 0x648ba4, 0xb5cccf, 0xdfe3da, 0x95a3a9],
  [0x29413b, 0x527361, 0x969f7a, 0xcdc699, 0xe5c182, 0xf7e4c1, 0xeddece],
];

/** One visible folded shoulder and skirt per hanger, gathered at the
 * waist. The end garments face into the aisle, with button placket and
 * contrast facings. No plane of pre-printed fabric crosses the fixtures. */
function drape(a: Atelier, b: Bay, colour: Skin, length: number, long: boolean, hero: boolean, pattern: number, branded = false, editorial = false) {
  const hem = long ? 0.265 : 0.219;
  const at = (k: number, q: number, side: number, z: number) => {
    const levels = [
      [-length, hem, 0.046],
      [-length + 0.035, hem + 0.004, 0.044],
      [-0.436, 0.163, 0.034],
      [-0.165, 0.204, 0.042],
      [-0.098, 0.153, 0.034],
      [-0.067, 0.074, 0.027],
    ];
    const [y, r, d] = levels[k];
    const fold = Math.sin(q * 11 + pattern * 1.44 + k * 0.61);
    return locate(
      b,
      r * q + 0.011 * Math.sin(k * 0.7) + (editorial && hero && k < 2 ? .019 * q : 0),
      y + (k < 2 ? fold * 0.009 : 0.003 * fold) + (editorial && k < 2 ? .112 * (q + 1) / 2 : 0),
      z + side * (d + fold * (k === 0 ? 0.022 : 0.011)),
    );
  };
  arc(a, b, 0, -0.007, 0, 0.022, 0.025, 0.004, nickel, 6, -0.4, 4.1);
  a.tube(locate(b, -0.017, -0.023, 0), locate(b, 0, -0.049, 0), 0.005, nickel, 5);
  for (const side of [-1, 1]) {
    a.beam(locate(b, 0, -0.047, 0), locate(b, side * 0.189, -0.124, 0), 0.025, 0.019, oak);
    const segments = hero ? 12 : 4;
    for (let k = 0; k < 5; k++) {
      for (let j = 0; j < segments; j++) {
        const l = (2 * j) / segments - 1,
          r = l + 2 / segments;
        a.quad(
          at(k, l, side, 0),
          at(k, r, side, 0),
          at(k + 1, r, side, 0),
          at(k + 1, l, side, 0),
          branded && k < 2 && Math.abs((j - 6) + (k ? side : -side)) <= 4
            ? marivekkaDyes[(Math.floor(j/3)+k+pattern)%marivekkaDyes.length]
            : editorial && hero && k < 2 && j >= 7 && j <= 9 + k
              ? (k === 0 ? runfieldLining : runfieldSeam)
              : k === 0 && hero && pattern === 3 ? white : colour,
          [l, k, r, k + 1],
        );
      }
      a.quad(at(k, side, -1, 0), at(k, side, 1, 0), at(k + 1, side, 1, 0), at(k + 1, side, -1, 0), colour);
    }
    const sleeve = locate(b, side * 0.237, -(long ? 0.515 : 0.308), 0.011);
    a.tube(locate(b, side * 0.166, -0.146, 0), sleeve, 0.046, colour, 6, 0.037);
    a.tube(sleeve, [sleeve[0], sleeve[1] - 0.029, sleeve[2]], 0.041, hero ? white : colour, 6);
    if (!hero) continue;
    a.quad(
      locate(b, side * 0.061, -0.061, -0.035),
      locate(b, side * 0.107, -0.106, -0.052),
      locate(b, side * 0.063, -0.172, -0.073),
      locate(b, 0, -0.134, -0.065),
      editorial ? runfieldSeam : white,
    );
    if (long) a.block(b, side * 0.121, -0.499, -0.052, 0.081, 0.096, 0.009, colour);
  }
  if (!hero) return;
  a.block(b, 0, -0.363, -0.052, 0.016, 0.474, 0.014, colour);
  for (let j = 0; j < 5; j++)
    a.tube(locate(b, 0, -0.186 - j * 0.083, -0.059), locate(b, 0, -0.186 - j * 0.083, -0.064), 0.007, brass, 6);
  a.block(b, -0.092, -0.138, -0.074, 0.003, 0.143, 0.003, ink);
  a.block(b, -0.092, -0.238, -0.075, 0.058, 0.087, 0.005, cream);
  a.face(b, -0.092, -0.264, -0.079, 0.039, 0.009, ink);
  if (long) {
    a.block(b, 0, -0.411, -0.051, 0.319, 0.026, 0.014, ink);
    a.block(b, -0.032, -0.411, -0.061, 0.047, 0.032, 0.011, satin);
  }
}

export function hangingRange(a: Atelier, palette: number, editorial = false) {
  const long = palette === 3 || palette === 1;
  for (let j = 0; j < 7; j++) {
    const b = axis((j - 3) * 0.121, 0.013 * Math.sin(j), -1.53 + 0.089 * Math.cos(palette + j));
    drape(
      a,
      b,
      cloth(editorial ? runfieldDyes[(j+palette)%runfieldDyes.length] : dyes[palette][j]),
      (long ? 1.168 : 0.746) + Math.sin(j * 26 + palette) * 0.047,
      long,
      false,
      j,
      false,
      editorial,
    );
  }
}
function heroTop(a: Atelier, palette: number, branded = false, editorial = false) {
  drape(a, root, editorial ? cloth(palette === 3 ? 0x474d5b : 0xa18caa) : branded ? cloth(0xe9dfc8) : cloth(dyes[palette][2]),
    palette === 3 ? 1.225 : 0.94, palette === 3, true, palette, branded, editorial);
}

function rail(c: Joinery, i: Item, sen: boolean) {
  const {
      a,
      y,
      mill: { print },
    } = c,
    { b, number: n, depth: d } = i;
  const editorial = c.s.id === runfieldUnit;
  const w = b.width,
    trim = sen ? satin : ink,
    ht = sen ? 1.741 : 1.66;
  const high = editorial ? runfieldSlate : sen ? spruce : red;
  a.block(b, 0, y + 0.099, 0, w - 0.036, 0.16, d - 0.077, sen ? oak : chestnut);
  a.block(b, 0, y + 0.174, 0, w - 0.025, 0.026, d - 0.067, trim);
  a.block(b, 0, y + 0.052, -d / 2 + 0.031, w - 0.122, 0.012, 0.018, milk);
  const start = -w / 2 + 0.119,
    end = w / 2 - 0.843;
  for (const u of [start, end, w / 2 - 0.107]) {
    a.block(b, u, y + (ht + 0.18) * 0.5, 0, 0.043, ht - 0.17, 0.053, trim);
    a.block(b, u, y + 0.253, 0, 0.057, 0.144, 0.381, trim);
  }
  a.tube(locate(b, start, y + ht, 0), locate(b, end, y + ht, 0), 0.021, trim, 9);
  for (let j = 0; j < 3; j++) {
    const tone = editorial ? [2,3,1][j] : sen ? (j === 2 ? 0 : 3) : (n % 2 === 0 ? [1, 0, 1] : [2, 2, 0])[j];
    const u = start + ((end - start) * (j + 0.5)) / 3;
    c.put((editorial ? 'RUNFIELD drape ' : 'Drape • ') + tone, (a) => hangingRange(a, tone, editorial),
      b, u, y + ht, 0, (end - start - 0.126) / 2.709);
  }
  const face = w / 2 - 0.471;
  a.block(b, face, y + ht, 0.09, 0.77, 0.052, 0.049, trim);
  a.block(b, face, y + ht, 0.036, 0.046, 0.046, 0.224, trim);
  const tone = editorial ? (n === 0 ? 3 : 2) : sen ? 3 : n === 0 ? 1 : 2;
  const branded = c.s.id === marivekkaUnit && n < 2;
  c.put((editorial ? 'RUNFIELD hero cut ' : branded ? 'MARIVEKKA sample ' : 'Show piece ') + tone,
    (a) => heroTop(a, tone, branded, editorial), b, face, y + ht, -0.028);
  a.block(b, face, y + ht + 0.131, 0.008, 0.713, 0.212, 0.06, high);
  if (editorial) runfieldLabel(print,a,b,face,y+ht+.133,-.027,.625,.169);
  else if (c.s.id === marivekkaUnit)
    marivekkaLabel(print,a,b,face,y+ht+.133,-.027,.625,.169,marivekkaName,0xfff2da,1,1.03);
  else print.sign(a, b, face, y + ht + 0.133, -0.027, 0.625, 0.169, surfaceBrand(c.s), 0xfff2da, 1, 1.03);
  a.shade(b, (start + end) * 0.5, y + 0.186, 0, end - start + 0.19, 0.716, 0.53);
}
function card(c: Joinery, b: Bay, x: number, h: number, v: number, width: number, sen: boolean) {
  const {
    a,
    mill: { print },
  } = c;
  a.block(b, x, h + 0.094, v, width, 0.188, 0.035,
    c.s.id === runfieldUnit ? runfieldSlate : sen ? spruce : red);
  a.block(b, x, h + 0.013, v, width + 0.026, 0.026, 0.111, satin);
  if (c.s.id === runfieldUnit) runfieldLabel(print,a,b,x,h+.105,v-.02,width-.032,.121);
  else if (c.s.id === marivekkaUnit)
    marivekkaLabel(print,a,b,x,h+.105,v-.02,width-.032,.121,marivekkaName,0xfff4e8,1,1.035);
  else print.sign(a, b, x, h + 0.105, v - 0.02, width - 0.032, 0.121, sen ? 'S E N' : 'D Á N G', 0xfff4e8, 1, 1.035);
}

/** A low runway for the looks at the two outer department corners. The
 * three-dimensional mannequins use the established window collection. */
function runway(c: Joinery, i: Item, sen: boolean) {
  const {
      a,
      y,
      mill: { print },
    } = c,
    { b, depth: d } = i;
  const editorial = c.s.id === runfieldUnit;
  const w = b.width,
    fill = editorial ? runfieldSlate : sen ? spruce : red;
  const right = sen ? 1 : -1;
  const plinth = y + 0.249;
  a.block(b, 0, y + 0.084, 0, w - 0.191, 0.128, d - 0.126, ink);
  a.block(b, 0, y + 0.146, 0, w - 0.054, 0.028, d - 0.047, milk);
  a.block(b, 0, y + 0.201, 0, w, 0.096, d, sen ? oak : stone);
  const looks = sen ? [5] : [1, 3];
  for (const [j, id] of looks.entries()) {
    const x = right * (sen ? 0.027 : 0.495 - j * 0.876);
    const h = j === 0 ? 0.176 : 0.052;
    a.round(...locate(b, x, plinth + h / 2, 0.011), 0.39, h, fill, 22);
    a.round(...locate(b, x, plinth + h + 0.009, 0.011), 0.392, 0.018, satin, 22);
    a.shade(b, x, plinth + h + 0.014, 0, 0.741, 0.492, 0.5);
    c.put(
      (editorial ? 'RUNFIELD look ' : 'Window look ') + id,
      (a) => windowModel(a, id, editorial ? { body: 0x7b7288, trousers: 0x454a54 } : undefined),
      b,
      x,
      plinth + h + 0.018,
      0.011,
      1,
      1,
      1,
      (j === 0 ? 0.266 : -0.132) * right,
    );
  }
  const x = right * (w / 2 - 0.416);
  if (editorial) {
    const centre = plinth + 1.257;
    a.block(b,x,centre,.19,.78,1.283,.076,ink);
    a.block(b,x,centre,.19,.73,1.233,.081,runfieldMist);
    for(const inside of [false,true]) {
      const side = inside ? 1 : -1, v = .19 + side * .042;
      runfieldFoldPanel(a,b,x,centre,v,.711,1.214,inside);
      runfieldLabel(print,a,b,x,centre-.412,v+side*.004,.65,.16,inside);
    }
  } else if (c.s.id === marivekkaUnit) {
    // Both visible faces of the old freestanding poster, reprinted without adding to its frame.
    const centre = plinth + 1.257;
    a.block(b,x,centre,.19,.78,1.283,.076,ink);
    a.block(b,x,centre,.19,.73,1.233,.081,milk);
    for (const inside of [false,true]) {
      const v = .19+(inside?.042:-.042);
      marivekkaCloth(a,b,x,centre,v,.711,1.214,inside);
      marivekkaLabel(print,a,b,x,centre-.428,v+(inside?.005:-.005),.65,.16,marivekkaName,0x243241,1,.48,inside);
    }
  } else lightBox(a, b, x, plinth + 1.257, 0.19, 0.78, 1.283, sen ? 'SEN' : 'DÁNG', ink, sen ? 'SEN' : 'DÁNG');
  for (const k of [-1, 1]) {
    a.block(b, x + k * 0.339, plinth + 0.321, 0.19, 0.035, 0.642, 0.036, sen ? satin : ink);
    a.block(b, x + k * 0.34, plinth + 0.031, 0.19, 0.105, 0.062, 0.301, ink);
  }
  const pad = rotated(b, -x, -0.021, 0.704, right * 0.138);
  for (const [u, h, v, id] of [
    [0.073, 0.695, 0.156, sen ? 3 : 0],
    [-0.129, 0.402, -0.231, sen ? 4 : 5],
  ]) {
    form(
      a,
      pad,
      u,
      plinth,
      v,
      [
        [0, 0.265, 0.184],
        [h - 0.021, 0.265, 0.184],
        [h, 0.248, 0.159],
      ],
      fill,
      14,
      0.74,
    );
    c.put('ANN • cut ' + id, (k) => leatherGoods(k, id), pad, u, plinth + h, v, 1, 1, 1, -u);
  }
  const head = plinth + 2.173;
  for (const k of [-1, 1])
    a.block(b, k * (w / 2 - 0.081), plinth + 1.076, 0.337, 0.043, 2.152, 0.046, sen ? satin : ink);
  a.block(b, 0, head, 0.337, w - 0.111, 0.053, 0.044, sen ? satin : ink);
  a.block(b, x, head, 0.314, 0.853, 0.318, 0.089, fill);
  for (const inside of [false,true]) {
    const v = inside ? .364 : .265;
    if (editorial) runfieldLabel(print,a,b,x,head,v,.746,.204,inside);
    else if (c.s.id === marivekkaUnit) marivekkaLabel(print,a,b,x,head,v,.746,.204,marivekkaName,0xffeac4,1,1.19,inside);
    else print.sign(a,b,x,head,v,.746,.204,surfaceBrand(c.s),0xffeac4,1,1.19,inside);
  }
  a.halo(b, 0, head - 0.192, 0.282, w * 0.736, 0.393, 0xffc899, 0.121);
}

/** A raised silk panel behind the collection. The two faces of a folded
 * petal catch the warm spots differently from the brushed-metal surround. */
function silkPanel(a: Atelier, b: Bay, x: number, y: number, sen: boolean) {
  const trim = sen ? satin : ink;
  const inlay = sen ? cloth(0x183a35) : cloth(0x681b21);
  a.block(b, x, y, -0.072, 1.318, 1.944, 0.045, trim);
  a.block(b, x, y, -0.096, 1.265, 1.888, 0.019, milk);
  a.block(b, x, y, -0.106, 1.222, 1.848, 0.012, inlay);
  const stitch = sen ? [0xe8d693, 0xc29353, 0x7caa82, 0xf4edd7] : [0xf4bc90, 0xd2442d, 0xe58879, 0xf7e7bd];
  const wave = (t: number) => x + Math.cos(t * 4.8 + 1.03) * 0.21;
  for (let j = 0; j < 23; j++) {
    const p = (n: number) => locate(b, wave(n / 23), y - 0.82 + (n / 23) * 1.24, -0.126);
    a.tube(p(j), p(j + 1), 0.009, satin, 4, 0.009, false);
  }
  for (let row = 0; row < 3; row++) {
    const t = [0.112, 0.437, 1][row],
      at = wave(t),
      base = y - 0.82 + t * 1.24;
    const count = row < 2 ? 3 : sen ? 7 : 9;
    for (let j = 0; j < count; j++) {
      const theta =
        (j - (count - 1) / 2) * (0.37 + (sen ? 0 : 0.013)) + (row === 0 ? 0.93 : row === 1 ? -0.85 : 0.16);
      const dx = Math.sin(theta),
        dy = Math.cos(theta);
      const length = (row < 2 ? 0.262 : 0.381) * (1 + 0.073 * Math.sin(j * 3.75));
      const skin = row < 2 ? 2 : (j + 1) % 4;
      const pt = (f: number, k: number) => {
        const wing = k * length * (sen ? 0.152 : 0.088) * Math.sin(Math.PI * f);
        return locate(
          b,
          at + dx * length * f + wing * dy,
          base + dy * length * f - wing * dx,
          -0.134 - 0.017 * (1 - Math.abs(k)) * Math.sin(f * Math.PI) - j * 0.001,
        );
      };
      for (let part = 0; part < 4; part++) {
        const u = part / 4,
          v = (part + 1) / 4;
        for (const k of [-1, 1])
          a.quad(pt(u, 0), pt(v, 0), pt(v, k), pt(u, k), k === 1 ? cloth(stitch[skin]) : satin);
      }
    }
  }
}

function islandSpine(c: Joinery, i: Item, sen: boolean) {
  const {
      a,
      y,
      mill: { print },
    } = c,
    { b, depth: d } = i,
    w = b.width;
  const editorial = c.s.id === runfieldUnit;
  const fill = editorial ? runfieldSlate : sen ? spruce : red,
    trim = sen ? satin : ink;
  a.block(b, 0, y + 1.336, 0, w, 2.67, d - 0.067, fill);
  for (const k of [-1, 1]) {
    const f = rotated(b, 0, 0, w, k === 1 ? Math.PI : 0);
    a.block(f, 0, y + 0.104, -0.06, w, 0.184, 0.034, trim);
    const x = w * 0.197;
    if (k > 0) a.block(f, x, y + 1.403, -0.062, 1.186, 2.151, 0.036, mirror);
    else if (editorial) {
      a.block(f,x,y+1.406,-.072,1.318,1.944,.045,trim);
      a.block(f,x,y+1.406,-.096,1.265,1.888,.019,milk);
      a.block(f,x,y+1.406,-.106,1.222,1.848,.012,runfieldMist);
      runfieldFoldPanel(a,f,x,y+1.406,-.114,1.21,1.832);
    } else if (c.s.id === marivekkaUnit) {
      a.block(f,x,y+1.406,-.072,1.318,1.944,.045,ink);
      a.block(f,x,y+1.406,-.096,1.265,1.888,.019,milk);
      a.block(f,x,y+1.406,-.106,1.222,1.848,.012,cream);
      marivekkaCloth(a,f,x,y+1.406,-.114,1.21,1.832);
    } else silkPanel(a, f, x, y + 1.406, sen);
    for (let j = 0; j < 9; j++)
      a.block(f, -w * 0.407 + j * 0.115, y + 1.357, -0.062, 0.046, 1.714, 0.038, sen ? oak : chestnut);
    a.block(f, -x, y + 1.474, -0.091, w * 0.391, 0.438, 0.026, fill);
    if (editorial) runfieldLabel(print,a,f,-x,y+1.474,-.109,w*.356,.282);
    else if (c.s.id === marivekkaUnit) marivekkaLabel(print,a,f,-x,y+1.474,-.109,w*.356,.282,marivekkaName,0xffeedd,1,1.16);
    else print.sign(a, f, -x, y + 1.474, -0.109, w * 0.356, 0.282, sen ? 'S E N' : 'D Á N G', 0xffeedd, 1, 1.16);
    a.block(f, 0, y + 2.554, -0.06, w, 0.027, 0.034, milk);
  }
}

function displayTable(c: Joinery, i: Item, sen: boolean) {
  const { a, y } = c,
    { b, number: n, depth: d } = i;
  const w = b.width,
    h = y + 0.807,
    wood = sen ? oak : chestnut,
    metal = sen ? satin : ink;
  const pay = sen ? n === 3 : n === 7;
  if (pay) {
    counter(a, b, y, d, wood, stone, metal, 0.97, 0);
    terminal(a, b, w * 0.191, y + 0.97, 0.014);
    card(c, b, -0.143, y + 0.97, -0.28, 0.413, sen);
    const editorial = c.s.id === runfieldUnit;
    c.put((editorial ? 'RUNFIELD folded ' : 'Knitwear ') + (sen ? 3 : 0),
      a => folded(a, sen ? 3 : 0, true, editorial ? runfieldDyes : undefined), b, -0.979, y + 0.971, 0.062);
    return;
  }
  for (const k of [-1, 1]) {
    a.block(b, k * (w / 2 - 0.127), y + 0.409, 0, 0.106, 0.778, d - 0.058, metal);
    a.block(b, 0, h - 0.114, k * (d / 2 - 0.117), w - 0.14, 0.071, 0.073, metal);
  }
  a.block(b, 0, y + 0.161, 0, w - 0.116, 0.061, d - 0.022, wood);
  a.block(b, 0, h - 0.052, 0, w, 0.104, d, wood);
  a.block(b, 0, h - 0.091, -d * 0.5, w - 0.029, 0.032, 0.018, milk);
  const chosen = n === 2 ? 1 : 2;
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * w * 0.308,
      palette = (j + chosen) % 4;
    const z = j % 2 ? -0.167 : 0.148;
    const step = j === 1 ? 0.142 : 0.019;
    a.block(b, x, h + step / 2, z, 1.083, step, 0.497, stone);
    c.put('Knitwear ' + palette, (a) => folded(a, palette, true), b, x, h + step, z);
    c.put('Packed shirts ' + palette, (a) => folded(a, palette), b, x, y + 0.192, -0.19);
    if (j !== 1) c.put('Packed shirts ' + palette, (a) => folded(a, palette), b, x, h, -0.274, 0.926, 0.84, 0.919);
  }
  card(c, b, 0.031, h, 0.283, 0.403, sen);
}

// A coordinated rail at each public department window. The face-out
// sample and size blade break up the long runs of side-on shoulders.
export function departmentRail(c: Joinery, i: Item) {
  const { a, s, y } = c,
    { b, depth: d, number: n } = i,
    w = b.width;
  const kids = s.use === 'kids',
    denim = s.use === 'denim';
  const h = kids ? 1.29 : 1.61;
  const flank = project(s.front, b.x, b.z)[0] > 0 ? 1 : 0;
  const r = (s.variant + flank + Math.floor(n / 2) + Math.floor(n / 5)) % 4;
  const palette = denim ? (flank ? 0 : 2) : r;
  const facing = Math.floor(n / 2) % 2 === 0 ? 1 : -1;
  const dye = kids ? red : denim ? ink : spruce;
  const trim = kids ? chestnut : satin;
  a.block(b, 0, y + 0.112, 0, w - 0.015, 0.164, d * 0.75, oak);
  a.block(b, 0, y + 0.203, 0, w - 0.021, 0.022, d * 0.75, trim);
  a.block(b, 0, y + 0.056, -d * 0.375, w - 0.119, 0.019, 0.01, milk);
  for (const k of [-1, 1]) {
    const u = k * (w / 2 - 0.064);
    a.block(b, u, y + h * 0.5, 0, 0.029, h, 0.048, trim);
    a.block(b, u, y + 0.243, 0, 0.047, 0.061, d * 0.707, trim);
  }
  const edge = facing * (w * 0.5 - 0.456),
    width = w - 1.108;
  const mid = -facing * 0.418;
  a.tube(locate(b, -w / 2 + 0.047, y + h, 0), locate(b, w / 2 - 0.047, y + h, 0), 0.017, trim, 7);
  // The garment hanger sits on the transverse bar. Its front is held
  // clear of the next run of clothes and the outer shop window.
  a.tube(locate(b, edge, y + h, 0), locate(b, edge, y + h, -0.243), 0.016, trim, 7);
  const scale = kids ? 0.816 : 1;
  c.put('Department sample ' + palette, (a) => heroTop(a, palette), b, edge, y + h, -0.158, scale, scale, 1);
  for (const k of [-1, 1]) {
    const group = denim ? 2 : (palette + (k === 1 ? 1 : 0)) % 4;
    c.put(
      'Drape • ' + group,
      (a) => hangingRange(a, group),
      b,
      mid + k * width * 0.249,
      y + h,
      0,
      (width * 0.49) / 0.928,
      scale,
      scale,
    );
  }
  // Hanging price tab on the upright. It stays within the rail.
  const u = -facing * (w / 2 - 0.176);
  a.block(b, u, y + h + 0.148, 0, 0.024, 0.326, 0.017, trim);
  a.block(b, u, y + h + 0.248, 0, 0.329, 0.231, 0.041, dye);
  c.mill.print.sign(a, b, u, y + h + 0.252, -0.025, 0.279, 0.118, surfaceBrand(s), 0xfdf5e6, 3, 1.048);
}

export function apparel(c: Joinery, i: Item) {
  const sen = c.s.id === 'L2-49';
  if (i.kind === 'rail') return rail(c, i, sen);
  if (i.kind === 'screen') return islandSpine(c, i, sen);
  if (i.number === (sen ? 2 : 6)) return runway(c, i, sen);
  displayTable(c, i, sen);
}

export function apparelFront(a: Atelier, d: Deck, s: Space, print: PrintRoom, fine: boolean) {
  const sen = s.id === 'L2-49',
    b = s.front,
    y = d.y,
    w = b.width;
  const editorial = s.id === runfieldUnit;
  const colour = editorial ? runfieldSlate : sen ? spruce : red,
    metal = sen ? satin : ink;
  const gantry = rotated(b, 0, 0.787, w);
  const head = y + 3.121;
  if (editorial) {
    const brandedPrint = { ...print, sign: (a: Atelier, b: Bay, u: number, y: number, v: number, w: number, h: number,
      _name: string, _colour?: number, _style?: number, _glow?: number, inside = false) =>
      runfieldLabel(print,a,b,u,y,v,w,h,inside) };
    floatingSign(a,gantry,d.soffit,head,2.317,.49,runfieldName,brandedPrint,colour);
  } else if (s.id === marivekkaUnit) {
    const brandedPrint = { ...print, sign: (...args: Parameters<PrintRoom['sign']>) => marivekkaLabel(print,...args) };
    floatingSign(a,gantry,d.soffit,head,3.06,.49,marivekkaName,brandedPrint,colour);
  } else floatingSign(a, gantry, d.soffit, head, sen ? 2.317 : 3.06, 0.49, sen ? 'S E N' : 'D Á N G', print, colour);
  if (!fine) return;
  a.rug(b, 0, y + 0.015, s.depth / 2, w, s.depth, veneer(sen ? 0xba8b5a : 0xc29a68));
  for (const k of [-1, 1]) {
    const u = k * (w / 2 - 0.043),
      z = k === 1 ? 0.052 : s.depth - 0.052;
    a.rug(b, u, y + 0.016, s.depth / 2, 0.076, s.depth, metal);
    a.rug(b, 0, y + 0.016, z, w - 0.088, 0.091, metal);
    a.block(b, 0, head + 0.168, z, w - 0.15, 0.077, 0.064, metal);
    a.block(b, u, head + 0.168, s.depth / 2, 0.062, 0.079, s.depth - 0.11, metal);
    const gap = d.soffit - head - 0.21;
    const count = sen ? 3 : 5;
    for (let j = 0; j < count; j++) {
      const x = (j / (count - 1) - 0.5) * (w - 0.196);
      a.block(b, x, head + 0.21 + gap * 0.5, z, 0.014, gap, 0.014, metal);
      spot(a, b, x, head + 0.134, z, k * 0.126, metal);
      if (Math.abs(x) > 0.5) spot(a, b, x * 0.85, head + 0.134, z, k * 0.169, metal);
    }
  }
  const v = s.depth / 2;
  for (const k of [-1, 1]) {
    const side = rotated(b, k * (w / 2 - 0.049), v, s.depth, (k * Math.PI) / 2);
    a.block(side, 0, head + 0.026, 0, 1.61, 0.343, 0.081, colour);
    if (editorial) runfieldLabel(print,a,side,0,head+.026,-.045,1.433,.26);
    else if (s.id === marivekkaUnit) marivekkaLabel(print,a,side,0,head+.026,-.045,1.433,.26,marivekkaName,0xffecd6,1,1.24);
    else print.sign(a, side, 0, head + 0.026, -0.045, 1.433, 0.26, surfaceBrand(s), 0xffecd6, 1, 1.24);
    a.block(side, 0, head - 0.154, 0, 1.591, 0.018, 0.054, milk);
  }
}
