import { Atelier, Finish, locate, paint, steel, veneer, type Skin, type V3 } from './atelier';
import { type Joinery } from './casework';
import { ice, ink, lightBox, milk, satin, spot } from './displayKit';
import { rotated, type Item } from './fit';
import { arc, form } from './forms';
import type { Bay } from './geometry';

const white = paint(0xe8e1d6, Finish.enamel, 0.31),
  night = paint(0x152735, Finish.enamel, 0.34);
const velvet = paint(0x1e3c3c, Finish.fabric, 0.77),
  oak = veneer(0xbc8250),
  pewter = steel(0x6e7374, 0.41);
const brick = paint(0xba462d, Finish.enamel, 0.38),
  lining = paint(0xcdb38c, Finish.fabric, 0.69);
const shell = [0xdb7140, 0xf0e6da, 0x2e526c, 0x202a2b, 0xc67f63, 0xe5c68f];
const accent = [0xffd37b, 0xa9312c, 0xfdf1cc, 0xdbad68, 0xf6d593, 0x472b2b];
const upper = [0.013, 0.03, 0.04, 0.052, 0.062, 0.093, 0.105, 0.077, 0.084, 0.081, 0.048];
const widths = [0.009, 0.038, 0.054, 0.055, 0.053, 0.048, 0.041, 0.043, 0.045, 0.03, 0.009];
const last = [-0.153, -0.142, -0.106, -0.068, -0.032, 0.005, 0.037, 0.079, 0.117, 0.136, 0.144];

/** Lateral sections run from the toe spring to the heel, in metres.
 * The vamp folds back into an open collar. The upper and the rubber
 * welt follow different profiles on running shoes and dress flats. */
export function makeShoe(
  a: Atelier,
  id: number,
  kit?: {
    upper: number;
    tape: number;
    sole: number;
    ankle: number;
  },
) {
  const formal = id >= 3;
  const rubber = paint(kit?.sole ?? (formal ? 0x5c4030 : 0xeee7db), Finish.fabric, 0.63);
  const leather = paint(kit?.upper ?? shell[id], formal ? Finish.enamel : Finish.textile, formal ? 0.415 : 0.71);
  const tape = paint(
    kit?.tape ?? accent[id],
    formal ? Finish.steel : Finish.fabric,
    formal ? 0.27 : 0.58,
    formal ? 0.68 : 0.04,
  );
  const welt = paint(formal ? 0x2a1c18 : 0x383535, Finish.fabric, 0.69);
  const point = (j: number, h: number, k: number, offset = 0): V3 => {
    const shape = formal ? [0.78, 0.64, 0.77, 0.84, 0.86, 0.83, 0.89, 0.83, 0.9, 0.9, 0.84][j] : 1;
    const w = widths[j] * shape;
    const rise = formal
      ? 0.009 * Math.max(0, 1 - j / 2) + 0.032 * Math.max(0, (j - 4) / 6)
      : Math.max(0, 1 - j / 2) * 0.02;
    const sole = rise + (formal ? 0.008 : 0.025 + (0.012 * j) / 10);
    const heel = kit && j >= 5 ? kit.ankle * [0.2, 0.78, 0.98, 1, 0.98, 0.59][j - 5] : 0;
    const top =
      heel +
      sole +
      (formal ? [0.008, 0.024, 0.032, 0.041, 0.044, 0.041, 0.032, 0.034, 0.046, 0.058, 0.041][j] : upper[j]);
    const heights = [rise, rise + 0.005, sole, sole + (top - sole) * 0.67, top, top - 0.019, sole + 0.006];
    const scale = [0.965, 1.013, 1, 0.951, formal && j > 4 ? 0.873 : 0.718, 0.63, 0.5];
    return [last[j], heights[h], k * (scale[h] * w + offset)];
  };
  for (let j = 1; j < last.length; j++) {
    const open = j > (formal ? 3 : 6) && j <= 9;
    for (const k of [-1, 1]) {
      for (let h = 0; h < (open ? 6 : 4); h++) {
        const material =
          h === 0
            ? welt
            : h === 1
              ? rubber
              : h === 4
                ? lining
                : h === 5
                  ? ink
                  : j === 9 && !formal
                    ? tape
                    : kit && (j === 1 || (j === 8 && h === 2))
                      ? rubber
                      : leather;
        a.quad(point(j - 1, h, k), point(j, h, k), point(j, h + 1, k), point(j - 1, h + 1, k), material);
      }
    }
    const lid = open ? 6 : 4;
    a.quad(point(j - 1, lid, -1), point(j, lid, -1), point(j, lid, 1), point(j - 1, lid, 1), open ? ink : leather);
    a.quad(point(j - 1, 0, 1), point(j, 0, 1), point(j, 0, -1), point(j - 1, 0, -1), welt);
    if (open && (j === (formal ? 4 : 7) || j === 9)) {
      const end = j === 9 ? j : j - 1;
      a.quad(point(end, 4, 1), point(end, 6, 1), point(end, 6, -1), point(end, 4, -1), lining);
    }
  }
  for (const j of [0, 10])
    for (let k = 0; k < 4; k++)
      a.quad(point(j, k, 1), point(j, k, -1), point(j, k + 1, -1), point(j, k + 1, 1), k < 2 ? rubber : leather);
  if (formal) {
    a.box(0.105, 0.013, 0, 0.049, 0.026, 0.046, welt);
    a.box(-0.075, 0.049, 0, 0.021, 0.006, 0.068, tape);
    for (const k of [-1, 1]) a.box(-0.075, 0.052, k * 0.016, 0.011, 0.004, 0.013, leather);
    return;
  }
  for (const k of [-1, 1]) {
    // Stitched two-piece foxing and oblique textile insert.
    a.quad(point(3, 3, k, 0.002), point(4, 2, k, 0.002), point(6, 3, k, 0.002), point(5, 3, k, 0.002), tape);
    a.quad(point(6, 3, k, 0.002), point(4, 2, k, 0.002), point(7, 3, k, 0.002), point(8, 3, k, 0.002), tape);
  }
  if (kit) {
    // Reflective piping runs around the outside of the midsole. The
    // heel tang is anchored in the collar, above the contrast counter.
    for (const k of [-1, 1])
      for (let j = 3; j <= 9; j++) {
        const p = point(j - 1, 2, k, 0.001),
          q = point(j, 2, k, 0.001);
        a.quad(p, q, [q[0], q[1] - 0.005, q[2]], [p[0], p[1] - 0.005, p[2]], tape);
      }
    a.box(0.129, 0.115 + kit.ankle, 0.0, 0.009, 0.048, 0.021, tape);
  }
  for (let j = 0; j < 5; j++) {
    const start = 3 + Math.floor(j / 2),
      l = (j % 2) * 0.5;
    const lc = (k: number, t: number): V3 => {
      const A = point(start, 4, k),
        B = point(start + 1, 4, k);
      return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + 0.002, k * 0.028];
    };
    a.tube(lc(-1, l), lc(1, l + 0.128), 0.0027, id === 1 ? ink : white, 4, 0.0024, false);
  }
}
/** Reduced solids keep the same toe height and heel position in the
 * opposite gallery. They never allocate the near product library. */
function lastAt(a: Atelier, b: Bay, u: number, y: number, v: number, id: number, yaw: number) {
  const t = rotated(b, u, v, 0.3, -yaw);
  a.block(t, 0, y + 0.025, 0, 0.288, 0.041, 0.093, id > 2 ? pewter : white);
  a.block(t, 0.063, y + 0.071, 0, 0.141, 0.072, 0.087, shell[id]);
  a.block(t, -0.068, y + 0.051, 0, 0.153, 0.029, 0.095, shell[id]);
}
function displayShoe(
  a: Atelier,
  c: Joinery | undefined,
  b: Bay,
  u: number,
  y: number,
  v: number,
  id: number,
  yaw: number,
) {
  if (!c) return lastAt(a, b, u, y, v, id, yaw);
  c.put('Last ' + id, (a) => makeShoe(a, id), b, u, y, v, 1, 1, 1, yaw);
  a.shade(b, u, y + 0.003, v, 0.342, 0.176, 0.54);
}
function shoebox(a: Atelier, b: Bay, x: number, y: number, z: number, colour: Skin) {
  a.block(b, x, y + 0.058, z, 0.342, 0.116, 0.21, colour);
  a.block(b, x, y + 0.106, z, 0.35, 0.033, 0.217, colour);
  a.block(b, x - 0.067, y + 0.054, z - 0.106, 0.124, 0.052, 0.005, white);
  for (const k of [-1, 1]) a.block(b, x - 0.067, y + 0.054 + k * 0.009, z - 0.109, 0.09, 0.006, 0.003, ink);
}
/** Five shallow double-sided display walls separate the L2 fitting aisle
 * from the glass overlooking the light well. Both faces are public. */
export function shoeArcade(a: Atelier, i: Item, y: number, c?: Joinery) {
  const { b: inner, number: n, depth: d } = i,
    w = inner.width;
  const outer = rotated(inner, 0, 0, w, Math.PI),
    edge = n % 2 === 0 ? velvet : night;
  a.block(inner, 0, y + 1.518, 0, w, 3.036, 0.072, edge);
  a.block(inner, 0, y + 0.193, 0, w, 0.386, d - 0.01, oak);
  a.block(inner, 0, y + 0.39, 0, w, 0.028, d, white);
  a.block(inner, 0, y + 2.937, 0, w, 0.183, d, night);
  for (const side of [-1, 1]) {
    const b = side > 0 ? inner : outer;
    a.block(b, 0, y + 2.832, -0.217, w - 0.064, 0.029, 0.076, milk);
    a.block(b, 0, y + 0.28, -0.346, w - 0.092, 0.034, 0.014, satin);
    for (const k of [-1, 1]) a.block(b, k * (w * 0.5 - 0.081), y + 1.596, -0.18, 0.055, 2.471, 0.282, satin);
    if (side > 0) {
      for (let f = 0; f < 3; f++) {
        const u = ((f - 1) * (w - 0.32)) / 3;
        const wid = (w - 0.32) / 3 - 0.051;
        if ((n === 1 || n === 3) && f === 1) {
          a.block(b, u, y + 1.604, -0.062, wid, 2.314, 0.045, satin);
          a.block(b, u, y + 1.604, -0.088, wid - 0.075, 2.24, 0.015, paint(0x97afb9, Finish.mirror, 0.15, 0.85));
          continue;
        }
        a.block(b, u, y + 1.62, -0.046, wid, 2.366, 0.015, f === 1 ? white : edge);
        for (let l = 0; l < 4; l++) {
          const h = y + 0.58 + l * 0.418;
          a.block(b, u, h - 0.016, -0.18, wid - 0.056, 0.032, 0.282, f === 1 ? night : oak);
          if (c) a.block(b, u, h - 0.034, -0.302, wid - 0.061, 0.014, 0.025, milk);
          for (let col = -1; col <= 1; col++) {
            const x = u + col * 0.418;
            displayShoe(a, c, b, x, h, -0.185, 3 + ((n + l + col + f + 4) % 3), 0.234 + 0.067 * l);
          }
        }
      }
      if (c && n % 2 === 0)
        c.mill.print.sign(a, b, 0, y + 2.51, -0.076, 1.046, 0.242, 'S Á N G', 0x1c302d, 1, 0.086);
      continue;
    }
    // Three distinct niches at the atrium side, each illuminated from
    // inside its curved brass reveals. The centre bay has a stepped plinth.
    for (let j = 0; j < 3; j++) {
      const x = ((j - 1) * (w - 0.19)) / 3;
      const width = (w - 0.19) / 3,
        r = width * 0.416,
        top = y + 2.084;
      const field =
        (n + j) % 3 === 0
          ? paint(0xe5b586, Finish.fabric, 0.79)
          : j === 1
            ? paint(0xf0dfbf, Finish.stone, 0.54)
            : paint(0x9d5041, Finish.fabric, 0.72);
      const foot = y + 0.404;
      a.block(b, x, (foot + top) / 2, -0.061, 2 * r, top - foot, 0.033, field);
      for (const k of [-1, 1]) {
        a.block(b, x + k * r, (foot + top) / 2, -0.127, 0.029, top - foot, 0.166, satin);
        if (c) a.block(b, x + k * (r - 0.021), (foot + top) / 2, -0.11, 0.013, top - foot, 0.035, milk);
      }
      const pt = (l: number, h: number, v: number) =>
        locate(b, x + r * Math.cos((l * Math.PI) / 12), top + h * r * Math.sin((l * Math.PI) / 12), v);
      for (let l = 0; l < 12; l++) {
        a.quad(pt(l, 0, -0.078), pt(l + 1, 0, -0.078), pt(l + 1, 1, -0.078), pt(l, 1, -0.078), field);
        a.quad(pt(l, 1, -0.078), pt(l + 1, 1, -0.078), pt(l + 1, 1, -0.21), pt(l, 1, -0.21), satin);
      }
      arc(a, b, x, top, -0.207, r, r, 0.013, satin, 12);
      if (c) arc(a, b, x, top, -0.119, r - 0.021, r - 0.021, 0.013, milk, 12);
      const show = j === 1 || (n + j) % 4 === 0;
      for (let k = -1; k <= 1; k++) {
        const dx = k * 0.364;
        if (show) {
          const h = (k === 0 ? 0.846 : k === -1 ? 0.384 : 0.593) + (n % 2) * 0.125;
          a.block(b, x + dx, foot + h / 2, -0.205, 0.316, h, 0.215, k === 0 ? edge : white);
          a.block(b, x + dx, foot + h - 0.014, -0.204, 0.322, 0.026, 0.222, satin);
          displayShoe(a, c, b, x + dx, foot + h, -0.206, 3 + ((j + n + 1 + k) % 3), k * -0.442 + 0.09);
        } else {
          const h = foot + 0.45 + 0.431 * (k + 1);
          a.block(b, x, h - 0.014, -0.189, 0.78, 0.028, 0.225, j === 2 ? white : night);
          for (const s of [-1, 1])
            displayShoe(a, c, b, x + s * 0.176, h, -0.199, 3 + ((n + k + s + 3) % 3), s * -0.124);
        }
      }
      if (show) {
        arc(a, b, x, top - 0.196, -0.118, 0.277, 0.277, 0.011, satin, 18, 0, Math.PI * 2);
        if (c) c.mill.print.sign(a, b, x, top - 0.196, -0.097, 0.307, 0.321, 'S', 0x34332b, 1, 0.084);
      }
    }
  }
}
/** Track-lit trainer collection in B1-29. All freestanding plinths reuse
 * the measured blockers. The illustrated end bay faces the open door. */
function trainersBadgeBox(c:Joinery,b:Item['b'],u:number,y:number,v:number,w:number,h:number,frame:typeof ink,dual=false){
  const {a,mill,s}=c;
  if(!mill.print.hasSuppliedSign(s.id)){
    lightBox(a,b,u,y,v,w,h,'KẺ',frame,dual?'KẺ':undefined);
    return;
  }
  a.block(b,u,y,v,w,h,.076,frame);
  a.block(b,u,y,v,w-.050,h-.050,.081,night);
  const artH=Math.min((w-.104)/3,h*.48);
  mill.print.suppliedSign(s.id,a,b,u,y,v-.043,artH);
  if(dual)mill.print.suppliedSign(s.id,a,b,u,y,v+.043,artH,true);
}
export function trainers(c: Joinery, i: Item) {
  const { a, y } = c,
    { b, number: n, depth: d } = i,
    w = b.width;
  if (i.kind === 'wall') {
    const columns = 3,
      step = (w - 0.12) / columns;
    a.block(b, 0, y + 1.45, d * 0.5 - 0.072, w, 2.9, 0.144, ink);
    a.block(b, 0, y + 0.214, 0, w, 0.428, d, ink);
    a.block(b, 0, y + 2.852, 0, w, 0.094, d, pewter);
    for (let j = 0; j < columns; j++) {
      const x = step * (j - 1),
        wid = step - 0.042;
      a.block(b, x, y + 1.62, d * 0.5 - 0.151, wid, 2.34, 0.023, (n + j) % 2 === 0 ? night : ink);
      a.block(b, x, y + 2.781, -0.083, wid - 0.02, 0.021, 0.267, ice);
      a.block(b, x, y + 0.376, -d * 0.5, wid, 0.017, 0.011, brick);
      if (j === 1 && (n === 3 || n === 6)) {
        // Tall fitting mirror opposite each of the two upholstered seats.
        a.block(b, x, y + 1.564, 0.127, wid - 0.096, 2.145, 0.063, pewter);
        a.block(b, x, y + 1.564, 0.091, wid - 0.172, 2.082, 0.019, paint(0xa6b4b6, Finish.mirror, 0.162, 0.83));
        for (const k of [-1, 1])
          a.block(b, x + k * (wid * 0.5 - 0.073), y + 1.564, 0.088, 0.014, 2.064, 0.022, ice);
        continue;
      }
      if (j === 1 && n === 1) {
        trainersBadgeBox(c,b,x,y+1.598,.11,wid-.106,2.087,night);
        continue;
      }
      if ((n === 1 && j !== 1) || (n > 2 && (j + n) % 4 === 0)) {
        for (let l = 0; l < 4; l++) {
          const h = y + 0.428 + l * 0.1225;
          for (let k = -1; k <= 1; k++) shoebox(a, b, x + k * 0.383, h, -0.116, (k + n + l) % 2 ? night : brick);
        }
        a.block(b, x, y + 0.9415, 0, wid, 0.047, d - 0.024, white);
        const size = wid * 0.371;
        arc(a, b, x, y + 1.83, 0.052, size, size, 0.02, brick, 24, 0, Math.PI * 2);
        arc(a, b, x, y + 1.83, 0.082, size - 0.028, size - 0.028, 0.012, milk, 24, 0, Math.PI * 2);
        for (let k = -1; k <= 1; k++) {
          const h = y + 1.832 + 0.278 * k;
          const X = x + k * 0.291;
          a.block(b, X, h - 0.013, -0.061, 0.346, 0.026, 0.208, white);
          a.tube(locate(b, X, h - 0.028, -0.063), locate(b, X, h - 0.028, 0.19), 0.014, pewter, 5);
          displayShoe(a, c, b, X, h, -0.073, (k + n + 1) % 3, 0.31);
        }
        continue;
      }
      for (let r = 0; r < 5; r++) {
        const h = y + 0.55 + r * 0.412;
        a.block(b, x, h - 0.019, -0.014, wid - 0.012, 0.038, d - 0.119, white);
        a.block(b, x, h - 0.045, -0.241, wid - 0.017, 0.014, 0.044, ice);
        for (let col = -1; col <= 1; col++) {
          const u = x + col * wid * 0.31;
          displayShoe(a, c, b, u, h, -0.064, (r + n + j + col + 1) % 3, -0.342 + 0.138 * col);
          a.block(b, u + 0.052, h - 0.02, -d * 0.5 + 0.043, 0.087, 0.034, 0.009, brick);
        }
      }
    }
    return;
  }
  const glass = n === 7 || n === 8;
  a.block(b, 0, y + 0.053, 0, w - 0.229, 0.094, d - 0.181, ink);
  const h = glass ? 0.435 : 0.716;
  a.block(b, 0, y + 0.095 + (h - 0.119) * 0.5, 0, w - 0.086, h - 0.119, d - 0.066, n === 8 ? brick : ink);
  a.block(b, 0, y + h - 0.016, 0, w, 0.033, d, white);
  a.block(b, 0, y + 0.128, 0, w - 0.077, 0.021, d - 0.047, milk);
  for (const k of [-1, 1])
    if(!c.mill.print.suppliedSign(c.s.id,a,b,0,y+h/2+.048,k*(d/2-.024),.182,k>0))
    c.mill.print.sign(
      a,
      b,
      0,
      y + h / 2 + 0.048,
      k * (d / 2 - 0.025),
      0.898,
      0.188,
      'K Ẻ',
      0xfff8eb,
      3,
      1.41,
      k > 0,
    );
  if (glass) {
    const s = n === 7 ? -1 : 1,
      cx = s * (w * 0.5 - 0.645);
    a.block(b, cx, y + h + 0.838, 0.221, 0.994, 1.681, 0.062, ink);
    trainersBadgeBox(c,b,cx,y+h+.876,.161,.954,1.504,pewter,true);
    for (let j = 0; j < 4; j++) {
      const x = s * (-w * 0.5 + 0.417 + j * 0.517),
        lev = [0.262, 0.51, 0.927, 0.675][j];
      form(
        a,
        b,
        x,
        y + h,
        0,
        [
          [0, 0.181, 0.194],
          [lev, 0.181, 0.194],
        ],
        j % 2 ? brick : white,
        14,
        0.68,
      );
      a.shade(b, x, y + h + 0.002, 0, 0.48, 0.518, 0.33);
      displayShoe(a, c, b, x, y + h + lev, 0, (j + n) % 3, j * 0.184 - 0.318);
    }
    const rail = y + h + 2.063;
    a.block(b, 0, rail, 0.123, w - 0.174, 0.045, 0.06, ink);
    for (const k of [-1, 1]) {
      a.block(b, k * (w * 0.5 - 0.113), rail - 1.032, 0.123, 0.043, 2.064, 0.043, ink);
      spot(a, b, k * w * 0.293, rail - 0.037, 0.112, 0.104, night);
    }
  } else {
    a.block(b, 0, y + h + 0.074, 0, w - 0.179, 0.148, 0.294, brick);
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 0.472;
      for (const k of [-1, 1]) {
        if (j === 0 && k === 1) shoebox(a, b, x, y + h, 0.343, brick);
        else displayShoe(a, c, b, x, y + h, k * 0.353, (j + n + 1 + k) % 3, -k * 0.883);
      }
      displayShoe(a, c, b, x, y + h + 0.148, 0, (j + n) % 3, 0.263);
    }
  }
}
