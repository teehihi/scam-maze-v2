import { Atelier, brass, Finish, glass, light, locate, nickel, paint, steel, type Skin } from './atelier';
import { cover, type Plate } from './campaigns';
import { rotated } from './fit';
import type { Bay } from './geometry';
import type { PrintRoom } from './printRoom';

export const ink = paint(0x18171c, Finish.enamel, 0.265, 0.14);
export const stone = paint(0xeee2ce, Finish.marble, 0.35);
export const satin = steel(0xcdab79, 0.275);
export const milk = light(0xffead0, 1.95);
export const ice = light(0xeef9ff, 1.72);
export const mirror = paint(0xc1d2d5, Finish.mirror, 0.09, 0.91);
const smoke = glass(0xa9ccd4, 0.135),
  edge = glass(0x598782, 0.61);

/** The reveal, diffuser and printed face all sit in front of the core.
 * A two-sided box can also be read on the way back to the lift. */
export function lightBox(
  a: Atelier,
  b: Bay,
  u: number,
  y: number,
  v: number,
  w: number,
  h: number,
  title: Plate,
  frame: Skin = ink,
  reverse?: Plate,
) {
  a.block(b, u, y, v, w, h, 0.076, frame);
  a.block(b, u, y, v, w - 0.05, h - 0.05, 0.081, ice);
  cover(a, b, u, y, v - 0.042, w - 0.069, h - 0.069, title);
  if (reverse) cover(a, b, u, y, v + 0.042, w - 0.069, h - 0.069, reverse, true);
  else a.face(b, u, y, v + 0.042, w - 0.066, h - 0.065, frame, undefined, true);
}

export function floatingSign(
  a: Atelier,
  b: Bay,
  top: number,
  y: number,
  w: number,
  h: number,
  name: string,
  print: PrintRoom,
  frame: Skin = ink,
  colour = 0xfff5e1,
) {
  const rod = top - y - h / 2;
  for (const k of [-1, 1]) a.block(b, k * w * 0.36, top - rod / 2, 0, 0.019, rod, 0.019, satin);
  a.block(b, 0, y, 0, w, h, 0.139, frame);
  a.block(b, 0, y - h * 0.5, 0, w - 0.05, 0.028, 0.118, milk);
  for (const side of [-1, 1]) {
    print.sign(
      a,
      b,
      0,
      y,
      side * 0.072,
      w - 0.13,
      h * 0.798,
      name,
      colour,
      1,
      colour < 0x777777 ? 0.035 : 1.35,
      side > 0,
    );
  }
}

/** Square-section brass profiles, laminated faces and individually ground
 * edges. The drawers stop at the plinth and stay within the fitted depth. */
export function counter(
  a: Atelier,
  b: Bay,
  y: number,
  d: number,
  base: Skin,
  top: Skin,
  trim: Skin,
  ht = 0.82,
  pane = 0.32,
) {
  const w = b.width;
  a.block(b, 0, y + 0.079, 0, w - 0.116, 0.151, d - 0.12, ink);
  a.block(b, 0, y + (ht + 0.065) / 2, 0, w - 0.048, ht - 0.175, d - 0.056, base);
  a.block(b, 0, y + 0.143, 0, w - 0.041, 0.051, d - 0.049, trim);
  a.block(b, 0, y + ht - 0.062, 0, w - 0.028, 0.021, d - 0.028, milk);
  a.block(b, 0, y + ht - 0.025, 0, w, 0.05, d, top);
  for (const k of [-1, 1]) {
    const s = rotated(b, 0, k * d * 0.5, w, k > 0 ? Math.PI : 0);
    for (let j = 1; j < 3; j++) a.face(s, (j / 3 - 0.5) * w, y + ht / 2 + 0.045, 0.025, 0.008, ht - 0.25, ink);
    for (const v of [-1, 1])
      a.block(s, v * (w * 0.5 - 0.04), y + ht / 2 + 0.045, 0.021, 0.028, ht - 0.215, 0.031, trim);
    if (pane <= 0) continue;
    a.face(s, 0, y + ht + pane / 2, 0, w - 0.026, pane, smoke);
    a.block(s, 0, y + ht + pane, 0.011, w, 0.018, 0.022, edge);
    a.block(s, 0, y + ht + pane - 0.018, 0.024, w - 0.044, 0.012, 0.016, ice);
    a.face(
      rotated(b, k * (w / 2 - 0.009), 0, d, (k * Math.PI) / 2),
      0,
      y + ht + pane * 0.5,
      0,
      d - 0.024,
      pane,
      smoke,
    );
    for (const v of [-1, 1]) a.block(s, v * (w * 0.5 - 0.016), y + ht + pane / 2, 0.017, 0.021, pane, 0.022, trim);
  }
  if (pane > 0) a.rug(b, 0, y + ht + pane, 0, w - 0.019, d - 0.02, smoke);
}

/** Double cylindrical track head with a recessed emitter aimed at the goods. */
export function spot(
  a: Atelier,
  b: Bay,
  u: number,
  top: number,
  v: number,
  aim: number,
  metal: Skin = ink,
  beam: Skin = milk,
) {
  const p = locate(b, u, top - 0.094, v),
    q = locate(b, u, top - 0.239, v + aim);
  a.block(b, u, top - 0.054, v, 0.028, 0.108, 0.033, metal);
  a.tube(p, q, 0.067, metal, 8);
  a.tube(q, locate(b, u, top - 0.247, v + aim * 1.05), 0.054, beam, 8);
}

export function handMirror(a: Atelier, b: Bay, u: number, y: number, v: number, r: number, trim: Skin = brass) {
  const p = locate(b, u, y + 0.016, v);
  a.round(p[0], p[1], p[2], r * 0.71, 0.031, trim, 16);
  a.round(p[0], y + 0.022 + r * 0.62, p[2], 0.012, r * 1.24, nickel, 7);
  const Y = y + 0.038 + r * 2.12;
  a.tube(locate(b, u, Y, v - 0.026), locate(b, u, Y, v + 0.026), r, trim, 24);
  for (const t of [-1, 1]) {
    a.tube(locate(b, u, Y, v + t * 0.026), locate(b, u, Y, v + t * 0.028), r - 0.011, ice, 24);
    a.tube(locate(b, u, Y, v + t * 0.028), locate(b, u, Y, v + t * 0.03), r - 0.025, mirror, 24);
  }
}
