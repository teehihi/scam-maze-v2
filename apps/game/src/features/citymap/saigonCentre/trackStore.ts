import { Atelier, axis, black, Finish, light, locate, nickel, paint, porcelain, steel, type V3 } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { makeShoe } from './footwear';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import { trackPrint } from './trackPrint';

const gunmetal = paint(0x292a30, Finish.enamel, 0.48, 0.24);
// A vertical Gaussian mask softens the falloff on the bright backing.
const cast = paint(0x08090a, Finish.halo, 0.86, 0, 0.254);
const iron = steel(0x525457, 0.38);
const graphite = paint(0x1e1e23, Finish.slats, 0.7);
const silver = paint(0xc9bfb4, Finish.enamel, 0.43);
const glow = light(0xfff7e9, 1.72);
const mirrored = paint(0xa6a7a8, Finish.mirror, 0.22, 0.83);
const weave = (n: number) => paint(n, Finish.textile, 0.8);
const ground = axis(0, 0);
const runs = [
  [0x181624, 0x5c6370, 0xe5e3d7, 0],
  [0xfaf6eb, 0x778089, 0xf9f9ef, 0.004],
  [0xece7dc, 0xee591f, 0x302932, 0.042],
  [0x1e222b, 0xd8313c, 0xf2e4d9, 0.041],
  [0x2846aa, 0xf7faf6, 0xd5dde6, 0.003],
  [0xecaa99, 0xe0767b, 0xf8e3ce, 0],
  [0x48544c, 0xdaba68, 0x181c22, 0.021],
  [0x232631, 0x68acb4, 0x6dc9d4, 0.012],
];

export function racingShoe(a: Atelier, id: number) {
  const [upper, tape, sole, ankle] = runs[id];
  makeShoe(a, id % 3, { upper, tape, sole, ankle });
}

function shoe(c: Joinery, b: Bay, x: number, y: number, z: number, n: number, yaw: number) {
  const id = n % runs.length;
  c.put('L3 track ' + id, (a) => racingShoe(a, id), b, x, y, z, 1, 1, 1, yaw);
  c.a.shade(b, x, y - 0.008, z, 0.38, 0.204, 0.58);
}

const colourways = [
  [0x202330, 0xe13d34, 0xe9e8df],
  [0xe55b2b, 0x252937, 0xf7ddc1],
  [0xece9e1, 0x243346, 0x3b769b],
  [0x629fa6, 0xf5f6f1, 0x22465b],
  [0xe4918e, 0x773645, 0xede7df],
  [0x37353f, 0x6c819c, 0xd2dcda],
];

// A hanger hook bears on the rail at local y=0. The folded shoulder,
// contrast panels, neck opening and cuffs are cut separately. The same
// pieces face out on the wall and are turned side-on on the floor rails.
export function warmUp(a: Atelier, n: number) {
  const [rgb, panel, detail] = colourways[n].map(weave);
  const jacket = n < 2 || n === 5;
  const len = jacket ? 0.79 : n === 4 ? 0.5 : 0.68;
  const at = (u: number, y: number, v: number): V3 => [u, y, v];
  arc(a, ground, 0, -0.009, 0, 0.023, 0.026, 0.0035, nickel, 7, -0.3, 4.62);
  a.tube([-0.005, -0.035, 0], [0, -0.068, 0], 0.004, nickel, 5);
  form(
    a,
    ground,
    0,
    0,
    0,
    [
      [-len, 0.222, 0.041, 0.007],
      [-len + 0.042, 0.224, 0.043, 0.008],
      [-len * 0.62, 0.19, 0.034, -0.005],
      [-0.207, 0.221, 0.043],
      [-0.147, 0.19, 0.04],
      [-0.098, 0.104, 0.035],
      [-0.08, 0.073, 0.029],
    ],
    rgb,
    12,
    0.6,
    false,
  );
  form(
    a,
    ground,
    0,
    0,
    0,
    [
      [-0.11, 0.13, 0.043],
      [-0.089, 0.086, 0.038],
      [-0.071, 0.079, 0.03],
    ],
    panel,
    12,
    0.66,
    false,
  );
  a.box(0, -0.105, 0, 0.139, 0.016, 0.059, 0x3c3739);
  for (const k of [-1, 1]) {
    a.beam([0, -0.064, 0], [k * 0.189, -0.139, 0], 0.023, 0.015, black);
    const cuffY = jacket ? -0.715 : -0.347;
    const armX = jacket ? 0.254 : 0.285;
    form(
      a,
      ground,
      0,
      0,
      0,
      [
        [cuffY, 0.046, 0.032, k * armX, 0.008],
        [jacket ? -0.412 : -0.281, 0.058, 0.04, k * (jacket ? 0.246 : 0.24), 0],
        [-0.212, 0.065, 0.044, k * 0.207, 0],
        [-0.14, 0.031, 0.024, k * 0.181, 0],
      ],
      rgb,
      8,
      0.78,
    );
    form(
      a,
      ground,
      0,
      0,
      0,
      [
        [cuffY - 0.005, 0.047, 0.034, k * armX, 0.008],
        [cuffY + 0.031, 0.05, 0.036, k * (armX - 0.006), 0.006],
      ],
      panel,
      8,
      0.78,
    );
    a.quad(
      at(0.073 * k, -0.108, -0.042),
      at(0.19 * k, -0.162, -0.044),
      at(0.252 * k, -0.26, -0.04),
      at(0.182 * k, -0.206, -0.046),
      panel,
    );
    if (jacket) {
      a.beam([k * 0.17, -0.504, -0.033], [k * 0.118, -0.645, -0.043], 0.012, 0.009, panel);
      a.beam([k * 0.256, -0.287, -0.042], [k * 0.274, -0.686, -0.024], 0.01, 0.012, panel);
    }
  }
  if (jacket) {
    a.box(0, -0.441, -0.043, 0.009, 0.696, 0.008, panel);
    a.box(0.007, -0.137, -0.05, 0.015, 0.041, 0.008, iron);
  }
  for (let i = 0; i < 3; i++)
    a.beam([0.101 + i * 0.011, -0.215, -0.047], [0.116 + i * 0.011, -0.191, -0.047], 0.007, 0.006, detail);
  // Suspended size tag, attached at the left shoulder seam.
  a.tube([-0.138, -0.15, -0.044], [-0.154, -0.232, -0.052], 0.0015, iron, 4);
  a.box(-0.154, -0.265, -0.053, 0.043, 0.069, 0.004, porcelain);
  a.box(-0.154, -0.278, -0.056, 0.03, 0.011, 0.002, black);
}
function hanging(c: Joinery, b: Bay, u: number, h: number, v: number, n: number, turn = 0) {
  const id = n % colourways.length;
  c.put('Drape training ' + id, (a) => warmUp(a, id), b, u, h, v, 1, 1, 1, turn);
}

export function trackRail(c: Joinery, i: Item) {
  const { a, y } = c,
    { b, depth: d, number: n } = i;
  const at = b.width / 2 - 0.082,
    h = y + (n % 2 ? 1.597 : 1.725);
  for (const k of [-1, 1]) {
    a.block(b, at * k, y + 0.05, 0, 0.064, 0.077, d - 0.24, gunmetal);
    a.block(b, at * k, (y + h) / 2, 0, 0.044, h - y, 0.042, iron);
    for (const side of [-1, 1]) a.block(b, at * k, y + 0.02, side * (d / 2 - 0.16), 0.079, 0.033, 0.055, black);
  }
  a.block(b, 0, y + 0.18, 0, at * 2, 0.031, 0.044, iron);
  a.tube(locate(b, -at, h, 0), locate(b, at, h, 0), 0.017, iron, 9);
  const pitch = (2 * at - 0.28) / 19;
  for (let j = 0; j < 20; j++) {
    const group = j < 4 ? 0 : j < 9 ? 1 : j < 15 ? 2 : 3,
      id = [0, 2, 4, 3, 5, 1][(group + n * 2) % 6];
    hanging(
      c,
      b,
      (j - 9.5) * pitch + 0.013 * Math.sin(2 * j),
      h,
      0,
      id,
      Math.PI * 0.5 + 0.033 * Math.sin(j * 5 + n),
    );
  }
  a.shade(b, 0, y + 0.016, 0, 2 * at, 0.83, 0.27);
}

// One narrow return for each collection, with two lines of face-outs
// on different drop lengths. Lower strips belong to the rack, not the aisle.
function clothing(c: Joinery, b: Bay, x: number, w: number, n: number) {
  const { a, y } = c;
  const bay = Math.max(1, Math.floor(w / 0.692));
  for (let k = 0; k < 2; k++) {
    const h = y + (k ? 2.208 : 1.262);
    for (let j = 0; j < bay; j++) {
      const u = x + w * ((j + 0.5) / bay - 0.5);
      a.face(b, u + 0.048, h - 0.475, 0.189, 1.17, 1.234, cast, [0, 0, 1, 1]);
      a.tube(locate(b, u, h, -0.192), locate(b, u, h, 0.239), 0.017, iron, 7);
      a.block(b, u, h + 0.017, -0.19, 0.034, 0.053, 0.014, nickel);
      for (let r = 0; r < 3; r++) hanging(c, b, u, h, 0.108 - r * 0.106, (n + j + 2 * k) % 6);
    }
  }
  a.block(b, x, y + 0.255, -0.014, w - 0.037, 0.052, 0.556, gunmetal);
  a.block(b, x, y + 0.136, 0.197, w - 0.052, 0.211, 0.064, iron);
  a.block(b, x, y + 2.503, -0.006, w - 0.028, 0.445, 0.145, gunmetal);
  trackPrint(a, b, x, y + 2.506, -0.082, w - 0.082, 0.406, (n % 2) + 1);
}

function pegs(c: Joinery, b: Bay, u: number, w: number, n: number, dark: boolean) {
  const { a, y } = c,
    count = Math.floor(w / 0.394),
    step = w / count;
  const metal = dark ? iron : silver;
  const title = dark ? 'CHẠY BỘ' : n % 2 ? 'SÂN ĐẤU' : 'TẬP LUYỆN';
  c.mill.print.sign(a, b, u, y + 2.4, 0.186, Math.min(w - 0.052, 2.2), 0.167, title, dark ? 0xfff9eb : 0x312e30, 3);
  // Individual floating blades leave an open negative space and allow a
  // shorter last line, as in the Saigon Centre performance wall.
  for (let k = 0; k < 5; k++)
    for (let j = 0; j < count; j++) {
      if (k === 0 && j >= count - 2) continue;
      const x = u + step * (j + 0.5 - count / 2);
      const v = -0.054;
      const h = y + 0.642 + k * 0.329;
      a.face(b, x + 0.022, h - 0.064, 0.189, 0.612, 0.298, cast, [0, 0, 1, 1]);
      a.block(b, x, h - 0.008, 0.017, 0.324, 0.016, 0.361, metal);
      a.block(b, x, h - 0.042, 0.102, 0.026, 0.067, 0.171, metal);
      a.block(b, x, h - 0.036, -0.159, 0.076, 0.04, 0.011, porcelain);
      a.block(b, x, h - 0.035, -0.166, 0.048, 0.009, 0.002, black);
      const series = [0, 1, 3, 2, 7, 4, 6, 5, 1, 0, 2];
      const id = series[(j * 3 + 5 * k + n + (k % 2) * 2) % series.length];
      shoe(c, b, x, h, v, id, 0.108 + 0.049 * ((n + j) % 3));
    }
}

export function trackWall(c: Joinery, i: Item) {
  const { a, y } = c,
    { b, number: n, depth: d } = i,
    w = b.width;
  const dark = n === 2 || n === 4 || n === 5;
  const garmentOnly = n === 0 || n === 3 || n === 6;
  const trim = dark ? iron : steel(0x908c87, 0.55);
  a.block(b, 0, y + 1.387, 0.245, w, 2.774, 0.105, dark || garmentOnly ? graphite : silver);
  a.block(b, 0, y + 0.127, 0.039, w, 0.249, d - 0.094, gunmetal);
  a.block(b, 0, y + 2.745, -0.012, w, 0.064, d - 0.055, gunmetal);
  a.block(b, 0, y + 2.704, -d * 0.5 + 0.069, w - 0.09, 0.012, 0.042, glow);
  for (const k of [-1, 1]) a.block(b, k * (w / 2 - 0.021), y + 1.48, 0.123, 0.022, 2.46, 0.15, trim);
  const span = w - 0.074;
  if (garmentOnly) {
    const count = Math.round(w / 1.8);
    for (let j = 0; j < count; j++) clothing(c, b, span * ((j + 0.5) / count - 0.5), span / count, n + j);
  } else if (n === 1 || n === 2) {
    const side = n === 1 ? 1 : -1;
    const split = span * 0.328;
    clothing(c, b, (side * (span - split)) / 2, split, n);
    pegs(c, b, (-side * split) / 2, span - split, n, dark);
  } else pegs(c, b, 0, span, n, dark);
}

export function trackTable(c: Joinery, i: Item) {
  const { b, number: n, depth: d } = i,
    { a, y } = c;
  const w = b.width,
    step = (w - 0.074) / 3;
  a.block(b, 0, y + 0.041, 0, w - 0.119, 0.081, d - 0.14, black);
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * step,
      h = y + 0.652 + 0.147 * (n % 2 ? j : 2 - j);
    const apron = h - 0.116;
    a.block(b, x, (y + 0.081 + apron) / 2, 0, step - 0.016, apron - y - 0.081, d - 0.04, mirrored);
    a.block(b, x, h - 0.058, 0, step - 0.005, 0.116, d - 0.01, gunmetal);
    for (let side = 0; side < 2; side++) {
      const v = side === 0 ? -0.166 : 0.166;
      const turn = (side === 0 ? 0.29 : Math.PI + 0.29) + 0.13 * j;
      const model = n + j + side * 2;
      for (const k of [-1, 1]) shoe(c, b, x + k * 0.162, h, v - 0.049 * k, model, turn);
      const sign = side ? 1 : -1;
      a.block(b, x, h + 0.0245, sign * 0.404, 0.157, 0.049, 0.03, porcelain);
      for (let j = 0; j < 2; j++)
        a.block(
          b,
          x - 0.032 + j * 0.026,
          h + 0.029 - 0.016 * j,
          sign * 0.42,
          0.062 + 0.043 * j,
          0.008,
          0.004,
          gunmetal,
        );
    }
  }
}

export function trackWindow(c: Joinery, i: Item) {
  const { a, y } = c,
    { b, depth: d } = i;
  const width = b.width,
    h = 2.946;
  a.block(b, 0, y + 0.043, 0, width - 0.119, 0.082, d - 0.12, black);
  a.block(b, 0, y + h / 2, 0.014, width, h - 0.028, 0.287, gunmetal);
  for (const k of [-1, 1]) {
    const z = k * 0.161 + 0.014;
    a.block(b, 0, y + 1.516, z, width - 0.122, 1.703, 0.082, black);
    trackPrint(a, b, 0, y + 1.516, z + k * 0.045, width - 0.193, 1.626, 0, k === 1);
    a.block(b, k * (width / 2 - 0.028), y + h / 2, 0.014, 0.055, h, 0.374, iron);
  }
}
