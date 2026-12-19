import { surfaceBrand } from './campaignArtwork';
import { Atelier, axis, Finish, locate, paint, steel, veneer } from './atelier';
import { type Plate } from './campaigns';
import { type Joinery, terminal } from './casework';
import { tester } from './cosmetics';
import { botanyCounter, botanyHeader, botanyLook, botanyUnit } from './botanyRoom';
import { luxiLoopCounter, luxiLoopHeader, luxiLoopLook, luxiLoopUnit } from './luxiLoop';
import { prismEditCounter, prismEditHeader, prismEditLook, prismEditUnit } from './prismEdit';
import { floatingSign, handMirror, ink, lightBox, satin, spot, stone } from './displayKit';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Deck } from './plan';
import type { Space } from './programme';
import type { PrintRoom } from './printRoom';

const lacquer = paint(0x581e30, Finish.enamel, 0.205, 0.115);
const rose = steel(0xc98369, 0.245),
  oat = veneer(0xd1a670);
const salt = paint(0xf3eee3, Finish.stone, 0.42);
const mineral = paint(0x315453, Finish.enamel, 0.26);
const chrome = steel(0xafc8c6, 0.21);
const base = axis(0, 0);
const looks = {
  'B1-30': prismEditLook,
  'B1-31': luxiLoopLook,
  'L2-53': {
    name: 'MÁT',
    ...botanyLook,
  },
} as const;
export function hasVanity(s: Space) {
  return Object.hasOwn(looks, s.id);
}
const look = (s: Space) => looks[s.id as keyof typeof looks];

/** Keep the hanging header aligned to the lease, not to the sector seam.
 * There is no post or projected case outside the collision footprint. */
export function vanityFront(a: Atelier, d: Deck, s: Space, print: PrintRoom, fine: boolean) {
  const { front: b, width: w, depth } = s,
    p = look(s),
    tint = p.name === 'MÀU',
    green = p.name === 'MÁT';
  const centre = rotated(b, 0, depth * 0.5, w);
  const y = d.y,
    top = y + (tint ? 2.71 : green ? 2.845 : 2.56);
  const frame = s.id===luxiLoopUnit ? p.top : s.id===prismEditUnit ? p.top : green ? p.body : tint ? ink : salt;
  if(s.id===luxiLoopUnit)luxiLoopHeader(a,centre,d.soffit,top,print);
  else if(s.id===prismEditUnit)prismEditHeader(a,centre,d.soffit,top,print);
  else if(s.id===botanyUnit)botanyHeader(a,centre,d.soffit,top,print);
  else floatingSign(
    a,
    centre,
    d.soffit,
    top,
    green ? 2.52 : tint ? 3.4 : 2.678,
    tint ? 0.571 : 0.473,
    green ? 'M Á T' : tint ? 'M À U' : 'B Ộ T',
    print,
    frame,
    p.ink,
  );
  if (!fine) return;
  const span = w - 0.231;
  a.rug(
    centre,
    0,
    y + 0.014,
    0,
    w,
    Math.min(depth, 1.942),
    green ? paint(0x9baca0, Finish.marble, 0.33) : tint ? paint(0x6a5152, Finish.granite, 0.34) : stone,
  );
  for (const side of [-1, 1]) {
    const x = side * (span / 2);
    const v = side * 0.624;
    a.block(centre, 0, top + 0.123, v, span, 0.086, 0.09, p.trim);
    a.block(centre, 0, top + 0.073, v, span - 0.052, 0.018, 0.071, p.light);
    a.block(centre, x, top + 0.123, 0, 0.081, 0.086, 1.322, p.trim);
    for (const k of [-1, 1]) {
      const dy = d.soffit - top - 0.162;
      a.block(centre, x, top + 0.162 + dy * 0.5, k * 0.593, 0.018, dy, 0.018, p.trim);
      spot(a, centre, side * span * 0.339, top + 0.096, k * 0.625, k * -0.079, frame, p.light);
    }
    if (green) continue;
    const blade = rotated(centre, x, 0, 1.28, (side * Math.PI) / 2);
    a.block(blade, 0, top + 0.005, 0, 1.311, 0.322, 0.074, frame);
    if(s.id===luxiLoopUnit) print.suppliedSign(luxiLoopUnit,a,blade,0,top+.012,-.041,.238);
    else if(s.id===prismEditUnit) print.suppliedSign(prismEditUnit,a,blade,0,top+.012,-.041,.239);
    else print.sign(a, blade, 0, top + 0.012, -0.041, 1.07, 0.24, surfaceBrand(s), p.ink, 1, tint ? 1.36 : 0.047);
  }
}

const stain = [0xf19576, 0xdd7161, 0xdd4637, 0xbc3132, 0xd17179, 0x9d4750, 0xb32652, 0x702b44, 0x4c2230];
const powder = [0xffdfc7, 0xf4cdad, 0xeabe99, 0xdca777, 0xd98a69, 0xba7c5c];
const water = [0xe7f3de, 0xb4dad6, 0x63ac9d, 0x528381, 0x16504e, 0x46686a];

/** The refill carton and tester on each tread use one palette index.
 * This kit is shared by all display runs in the same streamed sector. */
export function shadeRange(a: Atelier, title: Plate) {
  const tint = title === 'MÀU',
    green = title === 'MÁT';
  const shades = tint ? stain : green ? water : powder;
  const dark = tint ? ink : green ? mineral : oat;
  const metal = tint ? rose : green ? chrome : satin;
  a.block(base, 0, 0.02, 0, 0.844, 0.04, 0.522, dark);
  for (let row = 0; row < 3; row++) {
    const z = (row - 1) * 0.164,
      h = 0.058 + row * 0.086;
    a.box(0, h * 0.5, z, 0.82, h, 0.153, dark);
    a.box(0, h - 0.01, z - 0.075, 0.811, 0.009, 0.009, metal);
    for (let j = 0; j < shades.length; j++) {
      const dx = 0.782 / shades.length;
      const x = (j - (shades.length - 1) * 0.5) * dx;
      const pigment = shades[j],
        mat = paint(pigment, Finish.enamel, 0.31);
      if (row === 2) {
        const height = tint ? 0.166 : green ? 0.248 : 0.199;
        a.box(x, h + height / 2, z, dx * 0.877, height, 0.091, mat);
        a.box(x, h + 0.026, z - 0.047, dx * 0.846, 0.007, 0.004, metal);
        a.face(base, x, h + height * 0.63, z - 0.047, dx * 0.436, 0.025, salt);
      } else if (tint) {
        a.round(x, h + 0.036, z, 0.027, 0.072, ink, 7);
        a.round(x, h + 0.081, z, 0.022, 0.018, rose, 7);
        if (row === 0) a.round(x, h + 0.101, z, 0.018, 0.032, mat, 7, 0.015);
        else a.round(x, h + 0.116, z, 0.027, 0.054, mat, 7);
      } else if (row === 0) {
        a.round(x, h + 0.024, z, 0.053, 0.048, metal, 10);
        a.round(x, h + 0.051, z, 0.049, 0.007, mat, 10);
      } else {
        const ht = green ? 0.16 : 0.122;
        a.round(x, h + ht * 0.5, z, 0.044, ht, mat, 9, 0.038);
        a.round(x, h + ht + 0.019, z, 0.032, 0.038, metal, 9);
        a.round(x, h + ht + 0.048, z, 0.019, 0.024, dark, 7);
        a.box(x + 0.014, h + ht + 0.065, z, 0.058, 0.011, 0.019, dark);
        a.face(base, x, h + 0.065, z - 0.045, 0.033, 0.031, salt);
      }
      a.box(x, h + 0.002, z - 0.064, dx * 0.794, 0.004, 0.017, mat);
    }
  }
}

function display(c: Joinery, b: Bay, x: number, y: number, z: number, sample: number) {
  const p = look(c.s);
  if (sample === -1) {
    c.put('Spectrum • ' + p.name, (a) => shadeRange(a, p.name), b, x, y, z);
  } else if (sample === -2) {
    handMirror(c.a, b, x, y, z, 0.178, p.trim);
  } else
    c.put('Gallery testers ' + sample, (a) => tester(a, sample, c.mill.print), b, x, y, z, 0.948, 0.933, 0.824);
}
export function vanityCounter(c: Joinery, i: Item) {
  if(c.s.id===prismEditUnit)return prismEditCounter(c,i);
  if(c.s.id===luxiLoopUnit)return luxiLoopCounter(c,i);
  if(c.s.id===botanyUnit)return botanyCounter(c,i);
  const {
      a,
      y,
      s,
      mill: { print },
    } = c,
    { b, depth: d, number: n } = i;
  const w = b.width,
    p = look(s),
    green = p.name === 'MÁT',
    tint = p.name === 'MÀU';
  const top = tint ? 0.949 : green ? 0.924 : 0.878;
  const room = (width: number, depth: number) => [width * 0.5, depth * 0.5] as const;
  const cut = green ? 0.52 : 0.367;
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [0.025, ...room(w - 0.189, d - 0.173)],
      [0.144, ...room(w - 0.189, d - 0.173)],
    ],
    ink,
    16,
    cut,
  );
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [0.129, ...room(w - 0.114, d - 0.115)],
      [top - 0.078, ...room(w - 0.069, d - 0.069)],
    ],
    p.body,
    20,
    cut,
  );
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [0.119, ...room(w - 0.096, d - 0.09)],
      [0.154, ...room(w - 0.096, d - 0.09)],
    ],
    p.trim,
    20,
    cut,
  );
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [top - 0.097, ...room(w - 0.057, d - 0.057)],
      [top - 0.069, ...room(w - 0.046, d - 0.04)],
    ],
    p.light,
    20,
    cut,
  );
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [top - 0.069, ...room(w, d)],
      [top - 0.014, ...room(w, d)],
      [top, ...room(w - 0.025, d - 0.025)],
    ],
    p.top,
    20,
    cut,
  );
  const h = y + top;
  const hero = green ? n === 0 : n === 1;
  if (hero) {
    // Face the left and right campaigns out of the aisle, not into each other.
    lightBox(a, b, 0, h + 0.585, 0, 0.855, 1.17, p.name, p.trim, p.name);
    a.block(b, 0, h + 0.017, 0, 0.889, 0.034, 0.232, p.trim);
    for (const k of [-1, 1]) a.block(b, k * 0.466, h + 0.575, 0, 0.026, 1.15, 0.038, p.light);
  } else if (n === 0 || green) {
    terminal(a, b, 0, h, 0);
  } else {
    a.block(b, 0, h + 0.193, 0, 0.654, 0.386, 0.13, p.body);
    for (const k of [-1, 1])
      print.sign(
        a,
        b,
        0,
        h + 0.205,
        k * 0.069,
        0.552,
        0.178,
        surfaceBrand(s),
        p.ink,
        1,
        p.ink > 0x777777 ? 1.415 : 0.04,
        k > 0,
      );
  }
  for (const k of [-1, 1]) {
    const side = rotated(b, 0, 0, w, k === 1 ? Math.PI : 0);
    const face = -d / 2 + 0.022;
    const wide = w * (hero ? 0.48 : 0.56);
    // Reserve the wordmark for one counter. The satellite cases have
    // a continuous furniture face and a recessed kick light.
    if (!hero) {
      a.block(side, 0, y + 0.164, face + 0.004, w * 0.741, 0.021, 0.037, p.light);
      for (let j = -1; j <= 1; j++)
        a.block(side, j * w * 0.211, y + 0.465, face + 0.003, 0.008, 0.493, 0.039, p.trim);
      a.block(side, 0, y + 0.683, face + 0.006, w * 0.748, 0.017, 0.036, p.trim);
    } else {
      a.block(side, 0, y + top * 0.517, face, wide, 0.524, 0.035, p.trim);
      a.face(side, 0, y + top * 0.517, face - 0.021, wide - 0.034, 0.49, tint ? ink : green ? mineral : salt);
      a.block(side, 0, y + 0.168, face + 0.01, wide - 0.057, 0.025, 0.049, p.light);
      print.sign(
        a,
        side,
        0,
        y + top * 0.526,
        face - 0.024,
        wide - 0.19,
        0.293,
        green ? 'M Á T' : tint ? 'M À U' : 'B Ộ T',
        p.ink,
        1,
        tint || green ? 1.42 : 0.032,
      );
      for (const j of [-1, 1])
        for (let f = 0; f < 6; f++) {
          a.block(
            side,
            j * (wide / 2 + 0.046 + f * 0.047),
            y + 0.476,
            face + 0.01 + f * f * 0.001,
            0.024,
            0.581,
            0.034,
            p.trim,
          );
        }
    }
    const left = hero ? -1 : n === 0 ? -2 : green ? 3 : tint ? 2 : 1;
    const right = hero ? (green ? 3 : tint ? 2 : 1) : n === 0 ? -1 : -2;
    const pos = w * 0.301;
    display(c, side, -pos, h, -0.319, k === 1 ? left : right);
    display(c, side, pos, h, -0.319, k === 1 ? right : left);
    if (hero) {
      const ht = h + 0.117;
      const skin = tint ? lacquer : p.body;
      a.block(side, 0, ht - 0.061, -0.311, 0.793, 0.122, 0.361, skin);
      // Product plinth below the illustration with a low tester rail.
      for (let j = -2; j <= 2; j++) {
        const x = j * 0.137;
        const shade = tint ? stain[j + 4] : green ? water[j + 2] : powder[j + 2];
        a.round(...locate(side, x, ht + 0.054, -0.286), 0.043, 0.108, paint(shade, Finish.enamel, 0.13), 8);
        a.round(...locate(side, x, ht + 0.126, -0.286), 0.039, 0.036, p.trim, 8);
        a.block(side, x, ht + 0.004, -0.436, 0.119, 0.011, 0.053, shade);
      }
      print.sign(a, side, 0, ht - 0.057, -0.495, 0.678, 0.094, surfaceBrand(s), p.ink, 1);
    } else {
      const shade = tint ? stain : green ? water : powder;
      for (let j = 0; j < shade.length; j++) {
        const dx = 0.767 / shade.length,
          off = (j - (shade.length - 1) * 0.5) * dx;
        a.block(side, off, h + 0.026, -0.464, dx - 0.005, 0.052, 0.195, p.trim);
        a.block(side, off, h + 0.055, -0.464, dx - 0.012, 0.017, 0.181, shade[j]);
      }
    }
  }
}
