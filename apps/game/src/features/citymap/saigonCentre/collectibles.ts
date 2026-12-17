import { Atelier, axis, Finish, light, locate, paint } from './atelier';
import type { Joinery } from './casework';
import type { Bay } from './geometry';
import type { Space } from './programme';

const chrome = paint(0xcacccd, Finish.brushedBand, 0.31, 0.81);
const rim = paint(0xe6e8ea, Finish.brushedRail, 0.32, 0.69);
const shell = paint(0xfffcf2, Finish.enamel, 0.29, 0.04, 0.065);
const visor = paint(0x172538, Finish.enamel, 0.19, 0.24);
const lens = light(0xe1fffb, 0.9);
const lemon = paint(0xffcc19, Finish.enamel, 0.31, 0.05, 0.71);
const white = light(0xfffdf2, 2.3);
const editions = [0xf16549, 0x23acb5, 0xfdcb29, 0x9280d2, 0x5b92dd, 0xed8cad];
const root = axis(0, 0);

// Original wind-up radios. The little tuning dial and forked aerial
// distinguish these from the enamel cars in the other toy stores.
function radio(a: Atelier, edition: number) {
  const enamel = paint(editions[edition], Finish.enamel, 0.272, 0.06, 0.13);
  const trim = edition % 2 ? shell : visor;
  for (const k of [-1, 1]) {
    const x = 0.048 * k;
    a.oval(x, 0.031, -0.016, 0.044, 0.031, 0.058, trim, 8, 4);
    a.round(x, 0.068, 0, 0.026, 0.064, rim, 7);
    a.tube([0.066 * k, 0.159, 0], [0.111 * k, 0.107, -0.008], 0.024, trim, 7);
    a.oval(0.109 * k, 0.101, -0.012, 0.032, 0.035, 0.034, enamel, 8, 4);
    a.tube([0.12 * k, 0.256, 0], [0.145 * k, 0.256, 0], 0.043, rim, 10);
    a.tube([0.143 * k, 0.256, 0], [0.154 * k, 0.256, 0], 0.034, enamel, 10);
  }
  a.round(0, 0.135, 0, 0.088, 0.104, enamel, 12, 0.075);
  a.round(0, 0.094, 0, 0.089, 0.013, trim, 12);
  a.tube([0, 0.14, -0.072], [0, 0.14, -0.087], 0.035, chrome, 12);
  a.tube([0, 0.14, -0.087], [0, 0.14, -0.091], 0.026, trim, 12);
  a.box(0, 0.153, -0.092, 0.005, 0.021, 0.004, lemon);
  a.oval(0, 0.254, 0, 0.136, 0.104, 0.109, enamel, 14, 8);
  a.oval(0, 0.253, -0.071, 0.121, 0.075, 0.052, trim, 14, 8);
  a.oval(0, 0.251, -0.082, 0.114, 0.068, 0.048, visor, 14, 8);
  for (const side of [-1, 1]) {
    const slit = side === 1 && edition % 3 === 0;
    a.oval(side * 0.045, 0.258, -0.126, slit ? 0.023 : 0.013, slit ? 0.006 : 0.024, 0.008, lens, 8, 4);
    if (edition % 3 === 1 && side < 0) continue;
    const end = 0.061 * side;
    a.tube([0.025 * side, 0.345, 0], [end, 0.406, 0], 0.006, chrome, 5);
    a.oval(end, 0.406, 0, 0.017, 0.017, 0.017, edition % 2 ? lemon : shell, 6, 4);
  }
}

function cartons(a: Atelier, edition: number) {
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.214;
    const ink = editions[(edition + (i > 2 ? 1 : 0)) % editions.length];
    a.box(x, 0.13, 0, 0.206, 0.26, 0.192, paint(ink, Finish.enamel, 0.52));
    a.face(root, x, 0.13, -0.097, 0.202, 0.252, paint(ink, Finish.carton, 0.57, 0, 0.088), [0, 0, 1, 1]);
    a.box(x, 0.2675, 0, 0.209, 0.015, 0.196, shell);
  }
}

function rail(c: Joinery, b: Bay, at: number, pattern: number, back: number) {
  const { a, put } = c;
  const n = Math.max(3, Math.floor(b.width / 0.407));
  const span = b.width - 0.134;
  a.tube(locate(b, -span / 2, at, 0.146), locate(b, span / 2, at, 0.146), 0.018, chrome, 8);
  for (const k of [-1, 1]) {
    a.tube(locate(b, k * span / 2, at, 0.146), locate(b, k * span / 2, at, back), 0.022, rim, 8);
  }
  for (let j = 0; j < n; j++) {
    const x = span * ((j + 0.5) / n - 0.5);
    const z = -0.061;
    const [px, , pz] = locate(b, x, at, z);
    const rad = Math.min(0.174, span / n * 0.47);
    a.tube(locate(b, x, at, 0.146), locate(b, x, at, z), 0.015, chrome, 8);
    a.round(px, at + 0.014, pz, rad, 0.027, chrome, 16);
    a.round(px, at + 0.03, pz, rad - 0.011, 0.005, shell, 16);
    const style = (j + pattern) % editions.length;
    const scale = Math.min(1.12, rad / 0.138);
    put('L4 radio ' + style, (p) => radio(p, style), b, x, at + 0.0325, z,
      scale, scale, scale, (j - (n - 1) / 2) * 0.095);
    a.shade(b, x, at + 0.0245, z - 0.015, rad * 1.71, rad * 1.45, 0.52);
  }
}

export function collectibleBay(c: Joinery, b: Bay, depth: number, h: number, pattern: number) {
  const { a, y, put } = c;
  const bottom = y + 0.389, top = y + h - 0.165;
  const stocked = pattern % 4 === 0 || pattern % 4 === 3;
  const shelves = stocked ? 4 : 1;
  const w = b.width, back = depth / 2 - 0.075;
  a.face(b, 0, (bottom + top) / 2, back, w + 0.042, top - bottom,
    paint(stocked ? 0xa6a5a2 : 0xfff4da, Finish.displayBack, 0.44), [0, 0, 1, 1]);
  for (let j = 0; j < shelves; j++) {
    const at = bottom + j * 0.418;
    const tint = (pattern * 2 + j) % editions.length;
    if (j > 0) a.block(b, 0, at - 0.023, -0.023, w + 0.04, 0.046, depth * 0.81, chrome);
    a.block(b, 0, at - 0.027, j === 0 ? -depth / 2 + 0.012 : -depth * 0.405 - 0.024, w, 0.019, 0.008, j === 0 ? lemon : white);
    put('L4 cartons ' + tint, (p) => cartons(p, tint), b, 0, at, -0.092, Math.min(1.29, (w - 0.04) / 1.07), 1, 1);
  }
  const rows = stocked ? 1 : 3;
  for (let j = 0; j < rows; j++) rail(c, b, top - 0.728 - 0.602 * j, pattern + j * 2, back);
  // The illuminated yellow hood and tubular silver returns are confined to the case.
  const half = Math.min(0.57, w * 0.34);
  a.block(b, 0, top - 0.107, 0.006, half * 2, 0.116, 0.147, lemon);
  a.block(b, 0, top - 0.111, -0.07, half * 2 - 0.054, 0.059, 0.012, white);
  for (const k of [-1, 1])
    a.tube(locate(b, k * half, top - 0.107, 0), locate(b, k * half, top - 0.107, back), 0.023, rim, 8);
}

/** Original toys and the approved fascia art, inside the former poster bay. */
export function collectibleFeature(c: Joinery, b: Bay, depth: number, h: number, pattern: number) {
  const { a, y, put, mill, s } = c;
  const w = b.width - 0.064, top = y + h - 0.19, base = y + 0.69;
  const back = depth / 2 - 0.09;
  const lilac = paint(0xd8c7e6, Finish.enamel, 0.48);
  const grape = paint(0x503b70, Finish.enamel, 0.43);
  a.block(b, 0, (y + 0.39 + top) / 2, back + 0.015, w, top - y - 0.39, 0.029, lilac);
  a.block(b, 0, base - 0.139, 0.01, w - 0.081, 0.278, depth - 0.113, grape);
  a.block(b, 0, base - 0.023, 0.01, w - 0.056, 0.046, depth - 0.09, chrome);
  a.block(b, 0, top - 0.075, 0, w - 0.047, 0.071, Math.min(0.29, depth - 0.075), grape);
  a.block(b, 0, top - 0.118, -0.065, w - 0.111, 0.015, 0.043, white);
  const mark = Math.min((w - 0.125) / 3, 0.39);
  mill.print.suppliedSign(s.id, a, b, 0, top - 0.36, back - 0.004, mark);
  mill.print.sign(a, b, 0, top - 0.77, back - 0.004, w - 0.165, 0.128, 'RADIO CLUB', 0x3c254f, 3, 0.52);
  const style = pattern % 2 === 0 ? 3 : 1;
  const scale = Math.min(2.55, (depth - 0.085) / 0.292, (w - 0.11) / 0.315);
  put('L4 radio ' + style, (p) => radio(p, style), b, 0, base, 0.014, scale, scale, scale);
}

export function collectorLights(a: Atelier, { front: b, depth }: Space, soffit: number) {
  // Existing track lights flank the centreline. A dark reveal separates
  // three overlapping discs from each rectangular ceiling panel.
  const count = Math.round(depth / 3.45);
  for (let j = 0; j < count; j++) {
    const v = (j + 0.5) * depth / count;
    a.block(b, 0, soffit - 0.125, v, 2.092, 0.052, 0.948, visor);
    a.block(b, 0, soffit - 0.164, v, 2.031, 0.026, 0.897, light(0xfffbf0, 1.08));
    for (const k of [-1, 0, 1]) {
      const [x, , z] = locate(b, k * 0.652, soffit, v - 0.375);
      a.round(x, soffit - 0.22, z, 0.307, 0.094, visor, 20);
      a.round(x, soffit - 0.274, z, 0.277, 0.015, white, 20);
    }
  }
}
