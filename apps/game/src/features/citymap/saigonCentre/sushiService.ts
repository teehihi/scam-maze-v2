import { surfaceBrand } from './campaignArtwork';
import {
  Atelier,
  axis,
  black,
  Finish,
  glass,
  light,
  locate,
  nickel,
  paint,
  porcelain,
  steel,
  veneer,
  type Skin,
  type V3,
} from './atelier';
import { barChair, barSetting, seatStretch, stoneRise } from './chairPlan';
import { menuCard } from './diningPrint';
import { terminal, type Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form, leaf } from './forms';
import { point, type Point } from './geometry';
import { ribbon } from './sushiFront';
import { barCurve, waveSoffit } from './sushiPlan';
import { archChair, tsukiTable } from './sushiSeats';
const beech = paint(0xce9356, Finish.counterOak, 0.402);
const panel = veneer(0xb2733c);
const sage = paint(0x284641, Finish.ceramic, 0.252);
const depth = paint(0x131f34, Finish.fabric, 0.638);
const shadow = paint(0x151219, Finish.enamel, 0.635);
const shell = paint(0xd6d9dc, Finish.enamel, 0.368);
const edge = steel(0xe4cd92, 0.4);
const glow = light(0xffd688, 1.963);
const root = axis(0, 0);

// Sculpted display portions sit above the porcelain rim. Preserve the
// slightly irregular rice foot, flared end cuts and thin layers of fat.
export function sashimi(a: Atelier, n: number) {
  const roll = n === 1;
  const plate = roll ? sage : n === 2 ? shadow : porcelain;
  form(
    a,
    root,
    0,
    0,
    0,
    [
      [0, 0.122, 0.089],
      [0.007, 0.122, 0.091],
      [0.026, 0.192, 0.139],
      [0.031, 0.192, 0.139],
      [0.026, 0.159, 0.112],
    ],
    plate,
    18,
    roll ? 1 : 0.537,
  );
  const fish = [0xed895b, 0xfb9d65, 0xc94246, 0xf3b359].map((col) => paint(col, Finish.enamel, 0.356));
  const rice = paint(0xf7e9dc, Finish.fabric, 0.588);
  if (roll) {
    for (const k of [-1, 1])
      for (let j = -1; j <= 1; j++) {
        const x = j * 0.077,
          z = k * 0.0375;
        a.round(x, 0.046, z, 0.036, 0.039, 0x1c2a1e, 10);
        a.round(x, 0.066, z, 0.032, 0.003, rice, 10);
        a.round(x - 0.008, 0.068, z, 0.014, 0.003, fish[0], 8);
        a.box(x + 0.009, 0.068, z, 0.012, 0.007, 0.021, 0x779955);
      }
  } else {
    for (let j = 0; j < 4; j++) {
      // The slate platter opens into a shallow fan. Keep the cuts on the
      // inner well of the plate, with the pickled ginger behind the row.
      const offset = j - 1.5;
      const b = axis(offset * 0.078, n === 2 ? 0.029 - 0.006 * offset * offset : 0.024,
        n === 2 ? offset * 0.139 : 0.176 + 0.02 * j);
      form(
        a,
        b,
        0,
        0.026,
        0,
        [
          [0, 0.026, 0.049],
          [0.011, 0.031, 0.052],
          [0.032, 0.026, 0.049],
          [0.041, 0.016, 0.041],
        ],
        rice,
        9,
        0.741,
      );
      form(
        a,
        b,
        0,
        0.026,
        0,
        [
          [0.032, 0.034, 0.065],
          [0.049, 0.037, 0.071],
          [0.057, 0.026, 0.051],
        ],
        fish[(j + n) % 4],
        10,
        0.565,
      );
      for (let k = 0; k < 4; k++) {
        const z = (k - 1.5) * 0.024;
        a.tube(locate(b, -0.024, 0.083, z - 0.006), locate(b, 0.03, 0.082, z + 0.008), 0.0014, porcelain, 4);
      }
      if (j === 2) a.block(b, 0, 0.061, 0, 0.075, 0.048, 0.017, 0x223226);
    }
  }
  for (let j = 0; j < 6; j++)
    leaf(a, root, 0.071, 0.031, -0.034, 0.097, 0.021, 0.083, 0.024, 1.1 + j * 0.49, 0x456427);
  a.oval(-0.119, 0.043, -0.067, 0.018, 0.014, 0.017, 0xa4b367, 7, 5);
  for (let j = 0; j < 4; j++) a.oval(-0.087, 0.037 + 0.007 * j, -0.069, 0.018, 0.006, 0.016, 0xeda281, 8, 4);
}

function display(c: Joinery, i: Item) {
  const { a, y } = c,
    { b } = i;
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 0.455,
      v = j % 2 ? 0.151 : -0.152;
    const h = y + 0.714 + 0.144 * Math.sin(0.83 * j) + 0.171 * (j % 2);
    const base = locate(b, x, y + 0.025, v),
      top = locate(b, x, h - 0.024, v);
    a.shade(b, x, y + 0.006, v, 0.281, 0.245, 0.61);
    a.round(...base, 0.089, 0.023, porcelain, 10);
    a.tube(base, top, 0.014, shell, 8);
    for (const k of [-1, 1]) {
      a.tube(locate(b, x, h - 0.18, v), locate(b, x + 0.184 * k, h - 0.024, v), 0.008, shell, 7);
      a.block(b, x + 0.158 * k, h - 0.011, v, 0.008, 0.021, 0.31, edge);
    }
    a.block(b, x, h - 0.012, v, 0.433, 0.024, 0.327, shell);
    const id = j % 3;
    c.put('L5 tasting ' + id, (a) => sashimi(a, id), b, x, h, v, 1, 1, 1, 0.031 * (j - 3));
    a.shade(b, x, h - 0.007, v, 0.362, 0.22, 0.58);
  }
}

// The stool row follows the same curve as the two bar slabs. Mill all
// exposed edges from that curve, including the service-side waterfall.
function counter(c: Joinery, i: Item) {
  const { a, y } = c,
    { b } = i,
    w = b.width;
  const path = (z: number): Point[] =>
    Array.from({ length: 90 }, (_, j): Point => {
      const x = (j / 89 - 0.5) * w;
      return [x, z + barCurve(x)];
    });
  const loop = (z0: number, z1: number) => [...path(z0), ...path(z1).reverse()].map(([u, v]) => point(b, u, v));
  function solid(z0: number, z1: number, h: number, top: number, m: Skin) {
    for (const z of [z0, z1]) ribbon(a, b, path(z), y + h, y + top, m);
    for (const x of [-w / 2, w / 2])
      ribbon(
        a,
        b,
        [
          [x, z0 + barCurve(x)],
          [x, z1 + barCurve(x)],
        ],
        y + h,
        y + top,
        m,
      );
    a.plane(loop(z0, z1), y + top, m);
    if (h > 0.1) a.plane(loop(z0, z1), y + h, m, [], true);
  }
  a.plane(loop(-0.894, 0.372), y + stoneRise, paint(0xe2dac6, Finish.fleck, 0.516));
  solid(0.125, 0.668, 0.018, 1.053, panel);
  solid(0.089, 0.714, 1.053, 1.105, beech);
  solid(-0.291, 0.148, 0.763, 0.816, beech);
  ribbon(a, b, path(0.11), y + 0.694, y + 0.738, glow);
  ribbon(a, b, path(0.107), y + 0.063, y + 0.089, glow);
  for (let j = 0; j < 19; j++) {
    const { u: x, v: z, angle: back } = barChair(j);
    const angle = back - Math.PI;
    c.put('L5 indigo seat 1', (a) => archChair(a, 1), b, x, y + stoneRise, z, 1, seatStretch, 1, back);
    // Directional penumbra from the plinth, then the four actual feet.
    const feet = rotated(b, x, z, 0.52, -back);
    a.shade(feet, 0, y + stoneRise, 0.068, 0.736, 0.837, 0.315);
    for (const u of [-0.206, 0.206])
      for (const v of [-0.193, 0.193]) {
        a.shade(feet, u, y + stoneRise, v, 0.134, 0.124, 0.49);
      }
    if (barSetting(j)) {
      a.shade(b, x, y + 0.809, barCurve(x) - 0.084, 0.328, 0.194, 0.54);
      const kind = j % 3;
      c.put(
        'L5 tasting ' + kind,
        (a) => sashimi(a, kind),
        b,
        x,
        y + 0.816,
        barCurve(x) - 0.084,
        0.854,
        0.909,
        0.854,
        angle,
      );
    }
    if (j % 4 === 2) {
      const tray = rotated(b, x, barCurve(x) - 0.089, 0.209, -angle);
      a.block(tray, 0, y + 0.849, 0, 0.212, 0.066, 0.143, shadow);
      a.round(...locate(tray, 0.05, y + 0.932, 0), 0.034, 0.1, sage, 10);
      a.round(...locate(tray, 0.05, y + 0.993, 0), 0.024, 0.023, black, 10);
      for (let k = -1; k <= 1; k++) a.block(tray, -0.051 + k * 0.014, y + 0.96, 0, 0.009, 0.155, 0.094, porcelain);
    }
  }
  for (const x of [-6.848, 5.421]) {
    const z = barCurve(x);
    terminal(a, b, x, y + 1.105, z + 0.346);
    const card = rotated(b, x + 0.551, z + 0.203, 0.372, 0.049);
    a.block(card, 0, y + 1.318, 0, 0.273, 0.426, 0.028, depth);
    menuCard(a, card, 0, y + 1.318, -0.017, 0.227, 0.402, 'sushi');
  }
  for (let j = -2; j <= 2; j++) {
    const x = j * 1.553;
    const z = barCurve(x);
    const tray = rotated(b, x, z + 0.421, 0.932, Math.atan2(barCurve(x + 0.1) - barCurve(x - 0.1), 0.2));
    a.block(tray, 0, y + 1.126, 0, 1.137, 0.042, 0.418, sage);
    for (const k of [-1, 1]) {
      const style = (j + k + 3) % 3;
      c.put('L5 tasting ' + style, (a) => sashimi(a, style), tray, 0.261 * k, y + 1.147, 0, 0.94, 0.94, 0.94);
    }
  }
}

function kitchen(c: Joinery, i: Item) {
  const { a, y } = c,
    { b } = i,
    w = b.width,
    h = y + waveSoffit;
  // The scales are open metal. The staggered stencil on the oak lining
  // approximates the overlapping shadows from the downward spots.
  a.face(b, 0, y + waveSoffit * 0.5, 0.4, w, waveSoffit, paint(0xb67845, Finish.scaleShadow, 0.653));
  a.block(b, 0, y + 0.463, 0.003, w, 0.87, 0.738, panel);
  a.block(b, 0, y + 0.932, 0.004, w, 0.071, 0.825, beech);
  for (let j = 0; j < 15; j++) {
    const x = w * ((j + 0.5) / 15 - 0.5);
    a.block(b, x, y + 0.455, -0.369, 0.017, 0.828, 0.007, 0x61492d);
    if (j % 3 === 1) {
      for (let k = 0; k < 4; k++)
        a.round(...locate(b, x, y + 0.983 + 0.022 * k, -0.074), 0.127, 0.022, porcelain, 14);
    }
    if (j === 8 || j === 11) {
      a.block(b, x, y + 1.151, 0.012, 0.461, 0.363, 0.401, black);
      a.block(b, x, y + 1.242, -0.194, 0.474, 0.166, 0.203, nickel);
      a.block(b, x, y + 1.266, -0.298, 0.295, 0.061, 0.012, light(0x86bdc5, 0.81));
    }
  }
  for (const k of [-1, 1]) {
    const x = k * 2.777;
    a.block(b, x, y + 1.648, 0.369, 1.123, 2.236, 0.044, shadow);
    a.block(b, x, y + 1.861, 0.324, 1.038, 1.777, 0.035, depth);
    c.mill.print.sign(a, b, x, y + 1.92, 0.302, 0.803, 0.234, surfaceBrand(c.s), 0xe8d9c0, 1, 0.14);
  }
  for (let j = 0; j < 2; j++) {
    const x = -6.04;
    a.block(b, x, y + 1.315 + 0.499 * j, 0.042, 2.27, 0.49, 0.456, black);
    a.block(b, x, y + 1.312 + 0.499 * j, -0.193, 2.194, 0.453, 0.011, light(0x1275a1, 0.71));
    for (const k of [-1, 1]) {
      a.block(b, x + 1.106 * k, y + 1.316 + 0.499 * j, -0.241, 0.041, 0.482, 0.122, black);
      for (const side of [-1, 1])
        a.block(b, x + 0.555 * k, y + 1.316 + 0.499 * j + 0.236 * side, -0.243, 1.098, 0.029, 0.12, nickel);
      a.block(b, x + 0.555 * k, y + 1.316 + 0.499 * j, -0.287, 1.063, 0.456, 0.046, glass(0x71cbfd, 0.428));
      for (let t = 0; t < 4; t++) {
        const u = x + 0.555 * k + 0.206 * (t - 1.5),
          h = y + 1.196 + 0.499 * j + 0.079 * ((t * 2 + j) % 3);
        const dir = t === 1 ? -k : k;
        const scale = j === 0 ? 0xf0c892 : 0x88c7d0;
        const at = (dx: number, dy: number, dz = 0.0) => locate(b, u + dir * dx, h + dy, -0.226 + dz);
        a.oval(...at(0, 0), 0.076, 0.039, 0.026, scale, 9, 5);
        a.quad(at(-0.049, 0.012), at(-0.126, 0.046), at(-0.102, 0), at(-0.049, -0.006), scale);
        a.quad(at(-0.049, -0.012), at(-0.126, -0.046), at(-0.102, 0), at(-0.049, 0.006), scale);
        a.quad(at(0.027, 0.029), at(-0.011, 0.063), at(-0.042, 0.034), at(-0.034, 0.022), scale);
        a.oval(...at(0.044, 0.009, -0.018), 0.008, 0.008, 0.005, black, 6, 3);
      }
    }
  }
  // Bronze suspension track and a fine weighted hem. The screen
  // follows the ceiling and ends above the service zone.
  a.block(b, 0, h - 0.018, -0.702, w, 0.036, 0.038, edge);
  const mesh = paint(0xd9d4c5, Finish.scales, 0.394, 0.72);
  for (let j = 0; j < 65; j++) {
    const x = (i: number) => w * (i / 65 - 0.5);
    const at = (i: number, low: boolean): V3 =>
      locate(
        b,
        x(i),
        low ? h - 0.803 + 0.319 * Math.cos(x(i) * 0.86) : h,
        low ? -0.925 + 0.127 * Math.sin(x(i)) : -0.702,
      );
    a.beam(at(j, true), at(j + 1, true), 0.012, 0.013, edge);
    a.quad(at(j, false), at(j + 1, false), at(j + 1, true), at(j, true), mesh, [
      x(j),
      0,
      x(j + 1),
      0.859,
    ]);
  }
}

export function sushiCase(c: Joinery, i: Item) {
  switch (i.kind) {
    case 'cabinet':
      return display(c, i);
    case 'seat': {
      const { a, y } = c,
        { b } = i,
        width = b.width;
      a.block(b, 0, y + 0.217, 0, width, 0.397, 0.474, beech);
      a.block(b, 0, y + 0.444, 0, width - 0.008, 0.077, 0.467, paint(0x276f9e, Finish.textile, 0.769));
      return;
    }
    case 'counter':
      return counter(c, i);
    case 'kitchen':
      return kitchen(c, i);
    default:
      return tsukiTable(c, i);
  }
}
