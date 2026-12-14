import { Atelier, brass, Finish, glass, light, locate, nickel, paint, steel, veneer, type V3 } from './atelier';
import type { Joinery } from './casework';
import { counter, ice, ink, lightBox, milk, satin, spot } from './displayKit';
import { rotated, type Item } from './fit';
import type { Bay } from './geometry';
import type { Deck } from './plan';
import type { PrintRoom } from './printRoom';
import type { Space } from './programme';

const blue = paint(0x132a42, Finish.enamel, 0.211, 0.159);
const claret = paint(0x76242d, Finish.enamel, 0.255, 0.09);
const fawn = paint(0xd3b992, Finish.fabric, 0.737);
const timber = veneer(0x6a3423),
  steelBlue = steel(0x566474, 0.216);
const frosted = light(0xe1f0ff, 1.58);
const white = paint(0xfff6e7, Finish.ceramic, 0.29);
const twopi = Math.PI * 2;

/** A tilted watch cushion. Bezel, crown and hands share its normal. */
function movement(a: Atelier, x: number, y: number, z: number, id: number) {
  const gold = id % 2 === 0,
    steel = gold ? brass : nickel;
  const leather = id % 3 === 0;
  const band = leather ? paint(0x50322b, Finish.enamel, 0.39) : steel;
  const dial = [blue, white, claret, ink][id % 4];
  a.box(x, y + 0.049, z, 0.102, 0.092, 0.092, id % 2 ? fawn : ink);
  // Coordinates relative to the face, looking obliquely over the cabinet.
  const p = (u: number, h: number, v: number): V3 => [
    x + u,
    y + 0.096 + 0.707 * (h + v),
    z - 0.037 + 0.707 * (h - v),
  ];
  for (const k of [-1, 1]) {
    a.beam(p(0, k * 0.026, -0.007), p(0, k * 0.066, -0.007), 0.028, 0.009, band);
    if (!leather)
      for (let j = 0; j < 4; j++) {
        const t = k * (0.034 + j * 0.009);
        a.beam(p(-0.014, t, -0.002), p(0.014, t, -0.002), 0.007, 0.004, steel);
      }
  }
  a.tube(p(0, 0, -0.009), p(0, 0, 0.005), 0.031, steel, 14);
  a.tube(p(0, 0, 0.005), p(0, 0, 0.007), 0.026, dial, 14);
  a.tube(p(0.031, 0, 0), p(0.036, 0, 0), 0.004, steel, 6);
  for (const [u, v] of [
    [-0.014, 0.008],
    [0.017, 0.012],
  ]) {
    a.beam(p(0, 0, 0.009), p(u, v, 0.009), 0.0029, 0.002, steel);
  }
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
  print.sign(a, b, x, y - 0.319 * r, v - 0.164 * r, 0.871 * r, 0.224 * r, 'M Ú I', 0xffefce, 1, 1.08);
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
    print.sign(a, end, 0, h - 0.004, -0.146, 2.157, 0.432, 'M Ú I', 0xfffae8, 1, 1.59);
    print.sign(a, end, 0, h, 0.148, 1.878, 0.353, 'M Ú I', 0xffedd2, 1, 1.35, true);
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
    lightBox(a, side, 0, y + 1.396, -0.055, 1.408, 1.947, 'MÚI', steelBlue);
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
    c.put('MÚI • calibre ' + cut, (a) => watchTray(a, cut), p, x, h, z);
  };
  for (const side of [-1, 1]) {
    const face = rotated(b, 0, 0, w, side === 1 ? Math.PI : 0);
    for (let j = 0; j < 3; j++) tray(face, (j - 1) * 0.841, upper, -0.26, n + j + (side > 0 ? 1 : 0));
    a.block(face, 0, y + 0.477, -d / 2 + 0.016, w - 0.168, 0.391, 0.031, ink);
    a.face(face, 0, y + 0.477, -d / 2 - 0.002, w - 0.183, 0.368, body);
    print.sign(a, face, 0, y + 0.482, -d / 2 - 0.005, 1.183, 0.21, 'M Ú I', 0xffebca, 1, 1.18);
    for (const edge of [-1, 1])
      for (let j = 0; j < 5; j++)
        a.block(face, edge * (w * 0.5 - 0.161 - j * 0.052), y + 0.477, -d / 2 - 0.003, 0.019, 0.39, 0.015, satin);
  }
  const corner = rotated(b, k * (w / 2 - 0.389), 0, d, (k * Math.PI) / 2);
  a.block(corner, 0, y + 0.467, -0.381, d - 0.073, 0.573, 0.026, finish);
  print.sign(a, corner, 0, y + 0.471, -0.398, d - 0.137, 0.217, 'M Ú I', 0xfff4dd, 1, 1.03);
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
  a.face(corner, 0, h + 0.487, 0.244, d - 0.158, 0.706, frosted);
  print.sign(a, corner, 0, h + 0.731, 0.24, 0.566, 0.156, 'M Ú I', 0x202332, 1, 0.044);
  tray(corner, 0, h + 0.087, -0.155, n);
  tray(corner, 0, h + 0.389, 0.085, n + 1);
  a.halo(corner, 0, h + 0.816, -0.303, 1.37, 0.42, 0xc8edff, 0.157);
}
