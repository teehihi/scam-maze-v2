import {
  Atelier,
  axis,
  black,
  brass,
  Finish,
  nickel,
  paint,
  porcelain,
  steel,
  veneer,
  type Skin,
} from './atelier';
import { form } from './forms';

// One metre of stock per instance. Sides face the aisle at negative z.
// The stockroom cartons below the display range can share the same shelf.
const b = axis(0, 0);
const oak = veneer(0xd69e60);
const cloth = (rgb: number) => paint(rgb, Finish.textile, 0.78);
const glaze = (rgb: number) => paint(rgb, Finish.ceramic, 0.23);
const tones = [0x225758, 0xb94222, 0xd1a061, 0x4d6383, 0x8aab91, 0xe3c8b3];
const indigo = glaze(0x233a59);
const vermilion = glaze(0xc74531);

function castIron(a: Atelier, x: number, r: number, h: number, skin: Skin) {
  // Curved belly and rounded foot, with an overhanging lid on a dark seal.
  form(
    a,
    b,
    x,
    0,
    0,
    [
      [0, r * 0.7, r * 0.7],
      [0.016, r * 0.9, r * 0.9],
      [h * 0.42, r * 0.98, r * 0.98],
      [h, r, r],
    ],
    skin,
    14,
  );
  a.round(x, h + 0.004, 0, r * 1.012, 0.008, black, 14);
  form(
    a,
    b,
    x,
    h + 0.008,
    0,
    [
      [0, r * 1.04, r * 1.04],
      [0.014, r * 1.04, r * 1.04],
      [0.043, r * 0.57, r * 0.57],
      [0.047, r * 0.18, r * 0.18],
    ],
    skin,
    14,
  );
  a.round(x, h + 0.066, 0, 0.014, 0.022, black, 9);
  a.round(x, h + 0.082, 0, 0.027, 0.01, brass, 10);
  for (const k of [-1, 1]) {
    const u = x + k * (r + 0.043);
    for (const z of [-0.033, 0.033])
      a.tube([x + k * (r - 0.012), h - 0.027, z], [u, h - 0.011, z], 0.009, skin, 5);
    a.tube([u, h - 0.011, -0.034], [u, h - 0.011, 0.034], 0.011, skin, 6);
  }
}

function teaWare(a: Atelier, v: number) {
  const rim = v ? indigo : glaze(0x488976);
  for (const [x, r, n] of [
    [-0.315, 0.133, 4],
    [-0.035, 0.095, 2],
  ]) {
    for (let j = 0; j < n; j++) {
      const h = j * 0.037;
      // The visible inside returns to a recessed well. Nest the smaller
      // bases in the preceding bowl, leaving a thin line of coloured glaze.
      form(
        a,
        b,
        x,
        h,
        0,
        [
          [0, r * 0.44, r * 0.44],
          [0.011, r * 0.44, r * 0.44],
          [0.038, r * 0.78, r * 0.78],
          [0.092, r, r],
        ],
        j % 2 ? rim : porcelain,
        12,
        1,
        false,
      );
      if (j === n - 1)
        form(
          a,
          b,
          x,
          h,
          0,
          [
            [0.092, r, r],
            [0.094, r - 0.006, r - 0.006],
            [0.051, r * 0.71, r * 0.71],
            [0.027, r * 0.45, r * 0.45],
          ],
          porcelain,
          12,
        );
    }
  }
  const x = 0.274;
  form(
    a,
    b,
    x,
    0,
    0,
    [
      [0, 0.075, 0.075],
      [0.044, 0.102, 0.102],
      [0.157, 0.108, 0.108],
      [0.213, 0.072, 0.072],
      [0.253, 0.055, 0.055],
      [0.271, 0.059, 0.059],
    ],
    rim,
    14,
  );
  a.round(x, 0.135, 0, 0.11, 0.015, porcelain, 14);
  a.round(x, 0.162, 0, 0.108, 0.005, brass, 14);
  a.round(x, 0.276, 0, 0.062, 0.01, porcelain, 14);
  a.round(x, 0.282, 0, 0.048, 0.003, 0x302826, 14);
  for (const k of [-1, 1]) {
    const u = x + 0.139 * k;
    a.tube([x + 0.05 * k, 0.213, 0], [u, 0.202, 0], 0.011, rim, 6);
    a.tube([u, 0.202, 0], [x + k * 0.092, 0.119, 0], 0.011, rim, 6);
  }
}

function towels(a: Atelier, v: number) {
  for (let i = 0; i < 2; i++) {
    const x = (i - 0.5) * 0.467;
    const count = 3 + ((i + v) % 2);
    for (let j = 0; j < count; j++) {
      const dye = cloth([0x43524b, 0xb78d6b, 0xede5d8, 0x95b2bb, 0x64504f][(j + i + v) % 5]);
      const u = x + 0.006 * Math.cos(4 * j + i);
      form(
        a,
        b,
        u,
        j * 0.071,
        0,
        [
          [0, 0.191, 0.121],
          [0.013, 0.211, 0.151],
          [0.055, 0.211, 0.151],
          [0.071, 0.195, 0.126],
        ],
        dye,
        10,
        0.28,
      );
      a.box(u, j * 0.071 + 0.031, -0.15, 0.325, 0.006, 0.004, 0xdacfbc);
      if (j === count - 1) {
        a.box(u - 0.053, j * 0.071 + 0.071, 0, 0.067, 0.004, 0.276, 0xece4cf);
        a.box(u - 0.053, j * 0.071 + 0.037, -0.151, 0.067, 0.067, 0.005, 0xece4cf);
      }
    }
  }
}

function wagon(a: Atelier, x: number, red: boolean, engine: boolean) {
  const body = red ? vermilion : glaze(0x277d83);
  a.box(x, 0.083, 0, 0.416, 0.05, 0.179, oak);
  for (const q of [-1, 1]) {
    const u = x + q * 0.13;
    for (const k of [-1, 1]) {
      // A multiple of four places the bottom vertex on the shelf.
      a.tube([u, 0.059, k * 0.084], [u, 0.059, k * 0.119], 0.059, black, 12);
      a.tube([u, 0.059, k * 0.118], [u, 0.059, k * 0.126], 0.031, 0xffcc52, 9);
    }
  }
  if (engine) {
    a.tube([x - 0.034, 0.173, 0], [x + 0.184, 0.173, 0], 0.076, body, 10);
    a.tube([x + 0.182, 0.173, 0], [x + 0.193, 0.173, 0], 0.065, 0xffca44, 10);
    a.round(x + 0.114, 0.273, 0, 0.028, 0.065, black, 8, 0.039);
    a.box(x - 0.118, 0.188, 0, 0.149, 0.162, 0.151, body);
    a.box(x - 0.118, 0.223, 0, 0.089, 0.073, 0.158, 0x1c333e);
    a.box(x - 0.118, 0.284, 0, 0.18, 0.03, 0.194, black);
  } else {
    for (let i = 0; i < 3; i++) {
      const u = x + (i - 1) * 0.126;
      const h = [0.136, 0.181, 0.092][i];
      a.box(u, 0.108 + h * 0.5, 0, 0.117, h, 0.13, [0xffb930, body, 0x6b9d70][i]);
      a.round(u, 0.118 + h, 0, 0.024, 0.024, oak, 7);
    }
  }
}

function plush(a: Atelier, x: number, rabbit: boolean, tone: Skin) {
  const fur = cloth(0xf9e3c0);
  for (const k of [-1, 1]) {
    a.oval(x + k * 0.067, 0.049, -0.046, 0.051, 0.049, 0.077, fur, 7, 4);
    a.oval(x + k * 0.085, 0.14, 0, 0.045, 0.071, 0.047, tone, 7, 4);
    a.oval(x + k * 0.062, rabbit ? 0.31 : 0.284, 0, 0.04, rabbit ? 0.072 : 0.044, 0.035, tone, 7, 4);
  }
  a.oval(x, 0.108, 0, 0.087, 0.105, 0.075, tone, 9, 5);
  a.oval(x, 0.228, 0, 0.105, 0.089, 0.091, tone, 10, 6);
  a.oval(x, 0.206, -0.081, 0.056, 0.036, 0.027, fur, 7, 4);
  a.oval(x, 0.217, -0.106, 0.014, 0.011, 0.01, 0x3e2820, 6, 3);
  for (const k of [-1, 1]) a.oval(x + k * 0.045, 0.244, -0.081, 0.011, 0.013, 0.009, 0x292225, 6, 3);
  a.round(x, 0.162, 0, 0.082, 0.024, rabbit ? vermilion : indigo, 10);
}

function cartons(a: Atelier, v: number) {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.306;
    const h = 0.192 + 0.048 * ((i + v) % 3);
    const skin = tones[(i + v * 2) % 6];
    a.box(x, h / 2, 0, 0.284, h, 0.236, skin);
    a.box(x, h - 0.032, 0, 0.291, 0.034, 0.241, 0xe8d8bc);
    a.box(x, h * 0.44, -0.119, 0.196, 0.071, 0.004, 0xf0e9d9);
    a.box(x, h * 0.445, -0.122, 0.095, 0.012, 0.003, steel(0x564b40));
  }
}

export type FamilySet = 'cookware' | 'stoneware' | 'towels' | 'train' | 'plush' | 'cartons';
export function familySet(a: Atelier, key: FamilySet, v: number) {
  switch (key) {
    case 'cookware':
      castIron(a, -0.223, 0.151, 0.139, v ? glaze(0xd37d31) : glaze(0x38645f));
      castIron(a, 0.237, 0.126, 0.177, v ? nickel : vermilion);
      return;
    case 'stoneware':
      return teaWare(a, v);
    case 'towels':
      return towels(a, v);
    case 'train':
      wagon(a, -0.231, !!v, false);
      wagon(a, 0.231, !v, true);
      a.box(0, 0.073, 0, 0.073, 0.019, 0.044, black);
      return;
    case 'plush':
      plush(a, -0.212, !!v, cloth(v ? 0xdda7a3 : 0xac7041));
      plush(a, 0.212, !v, cloth(v ? 0xbe8152 : 0x89a7b4));
      return;
    case 'cartons':
      return cartons(a, v);
  }
}
