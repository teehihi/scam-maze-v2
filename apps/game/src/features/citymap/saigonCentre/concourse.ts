import {
  type Atelier,
  black,
  brass,
  Finish,
  glass,
  light,
  locate,
  paint,
  porcelain,
  steel,
  veneer,
} from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form, leaf } from './forms';
import { side, type Bay } from './geometry';
import { LEVELS, type Deck } from './plan';
import type { Mill } from './studio';

const oak = veneer(0x82513a),
  champagne = steel(0xc59e6b, 0.32),
  graphite = steel(0x302e30, 0.42);
const green = paint(0x163733, Finish.enamel, 0.44),
  ivory = paint(0xede2c9, Finish.stone, 0.37);
const warm = light(0xffdda5, 1.4),
  glaze = paint(0x2d665a, Finish.ceramic, 0.23);
const categories = ['Chợ & bánh', 'Phụ kiện', 'Mỹ phẩm', 'Thời trang', 'Gia đình', 'Sân vườn', 'Ẩm thực'];

// Readable from the approach. Highlight the current floor separately from
// the live car position indicator over the doors.
export function liftIndex(a: Atelier, b: Bay, d: Deck, mill: Mill) {
  const h = d.y + 1.637,
    u = -1.504;
  a.block(b, u, h, -0.034, 0.681, 1.677, 0.049, champagne);
  a.block(b, u, h, -0.058, 0.649, 1.635, 0.009, green);
  mill.print.sign(a, b, u, h + 0.578, -0.066, 0.532, 0.292, d.label, 0xffdfa3, 1, 1.145);
  a.block(b, u, h + 0.374, -0.065, 0.526, 0.009, 0.005, champagne);
  for (const l of LEVELS) {
    const here = l === d,
      y = h + 0.256 - (6 - l.index) * 0.158;
    if (here) a.face(b, u, y, -0.065, 0.625, 0.147, light(0xe2bf8d, 0.97));
    const ink = here ? 0x172f2d : 0xfbefd4;
    mill.print.sign(a, b, u + 0.22, y, -0.069, 0.115, 0.094, l.label, ink, 3, here ? 0.13 : 1.11);
    mill.print.sign(a, b, u - 0.063, y, -0.069, 0.39, 0.088, categories[l.index], ink, 0, here ? 0.11 : 1.11);
  }
}

// Public face towards the lifts. The measured 5.30 × 1.54 m base stays
// put, including the writing space on the staff side.
export function informationDesk({ a, mill, y, soffit }: Joinery, i: Item) {
  const { b: base, depth: d } = i,
    w = base.width,
    b = rotated(base, 0, 0, w, Math.PI);
  const edge = -d * 0.5;
  const slab = (bottom: number, h: number, sx: number, sz: number, finish: typeof green) =>
    form(
      a,
      b,
      0,
      y + bottom,
      0,
      [
        [0, w / 2 - sx, d / 2 - sz],
        [h, w / 2 - sx, d / 2 - sz],
      ],
      finish,
      40,
      0.24,
    );
  slab(0.017, 0.117, 0.094, 0.092, graphite);
  slab(0.123, 0.823, 0.037, 0.034, oak);
  slab(0.936, 0.044, 0.029, 0.028, warm);
  slab(0.98, 0.071, 0, 0, ivory);
  a.block(b, 0, y + 0.578, edge + 0.034, 2.743, 0.68, 0.101, champagne);
  a.block(b, 0, y + 0.578, edge - 0.02, 2.709, 0.648, 0.016, green);
  mill.print.sign(a, b, 0, y + 0.653, edge - 0.032, 2.255, 0.331, 'THÔNG TIN', 0xffe5b6, 1, 1.13);
  mill.print.sign(a, b, 0, y + 0.411, edge - 0.032, 1.636, 0.106, 'INFORMATION', 0xffeddd, 3, 0.78);
  for (const k of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const u = k * (1.436 + 0.081 * j);
      // Match the flutes to the rounded return of the veneer.
      const z = -(d / 2 - 0.034) * Math.pow(1 - Math.pow(Math.abs(u) / (w / 2 - 0.037), 2 / 0.24), 0.12);
      a.block(b, u, y + 0.535, z, 0.024, 0.785, 0.027, j % 4 ? oak : champagne);
    }
    for (let j = 0; j < 3; j++) {
      const u = k * (0.428 + 0.752 * j);
      a.block(b, u, y + 0.544, d / 2 - 0.027, 0.725, 0.741, 0.026, oak);
      a.block(b, u, y + 0.835, d / 2 - 0.009, 0.267, 0.021, 0.018, champagne);
    }
    const u = k * 0.923;
    a.block(b, u, y + 1.068, 0.166, 0.276, 0.034, 0.212, graphite);
    a.block(b, u, y + 1.174, 0.163, 0.047, 0.185, 0.067, champagne);
    a.block(b, u, y + 1.338, 0.102, 0.517, 0.321, 0.053, graphite);
    a.face(b, u, y + 1.338, 0.131, 0.481, 0.282, light(0x356355, 0.62), undefined, true);
    for (let j = 0; j < 4; j++)
      a.face(b, u + 0.058, y + 1.396 - 0.036 * j, 0.133, 0.244 - 0.024 * (j % 2), 0.009, warm, undefined, true);
    a.block(b, u, y + 1.065, 0.484, 0.42, 0.027, 0.139, black);
    for (let j = 0; j < 4; j++) a.block(b, u, y + 1.079, 0.436 + j * 0.032, 0.386, 0.009, 0.025, graphite);
    a.block(b, u - 0.268, y + 1.081, 0.491, 0.071, 0.061, 0.112, black);
    a.block(b, u, y + 1.326, 0.071, 0.077, 0.041, 0.013, brass);
    // Slim ring light and a round information blade above either end.
    const x = k * 2.049;
    const top = y + 2.678;
    for (const m of [-1, 1])
      a.block(b, x + m * 0.138, (top + soffit) / 2, 0, 0.017, soffit - top, 0.017, graphite);
    a.tube(locate(b, x, top, -0.083), locate(b, x, top, 0.083), 0.403, champagne, 32);
    for (const m of [-1, 1]) {
      a.tube(locate(b, x, top, m * 0.083), locate(b, x, top, m * 0.091), 0.378, green, 32);
      mill.print.sign(a, b, x, top + 0.018, m * 0.097, 0.437, 0.644, 'i', 0xffefcd, 1, 1.48, m > 0);
    }
  }
  // Fan of folded maps with visible cover and spine.
  for (let j = 0; j < 3; j++) {
    const u = 1.756 + j * 0.216;
    a.block(b, u, y + 1.091, -0.187, 0.202, 0.08, 0.311, porcelain);
    a.block(b, u, y + 1.133, -0.187, 0.205, 0.006, 0.311, j === 0 ? green : j === 1 ? oak : graphite);
    a.block(b, u + 0.077, y + 1.136, -0.187, 0.012, 0.007, 0.305, brass);
    for (let k = 0; k < 3; k++)
      a.block(b, u - 0.017, y + 1.137, -0.275 + 0.028 * k, 0.11 - k * 0.014, 0.004, 0.012, ivory);
  }
  a.block(b, 0, y + 1.073, -0.251, 0.384, 0.044, 0.275, oak);
  a.block(b, 0, y + 1.214, -0.216, 0.278, 0.259, 0.036, graphite);
  mill.print.sign(a, b, 0, y + 1.207, -0.24, 0.243, 0.152, 'L1', 0xffe7c1, 1, 0.95);
  const x = -2.022,
    z = -0.09;
  form(
    a,
    b,
    x,
    y + 1.051,
    z,
    [
      [0, 0.087, 0.087],
      [0.056, 0.137, 0.137],
      [0.28, 0.148, 0.148],
      [0.373, 0.079, 0.079],
      [0.402, 0.091, 0.091],
    ],
    glaze,
    16,
  );
  for (let j = 0; j < 11; j++) {
    const ang = j * 2.399,
      rad = 0.092 + 0.052 * (j % 4),
      u = x + rad * Math.cos(ang),
      v = z + rad * Math.sin(ang),
      h = y + 1.739 - 0.073 * (j % 3);
    a.tube(locate(b, x, y + 1.395, z), locate(b, u, h, v), 0.005, green, 5);
    leaf(a, b, x, y + 1.431, z, 0.274, 0.041, 0.143, 0.114, ang, glaze);
    for (let k = 0; k < 5; k++)
      leaf(a, b, u, h, v, 0.066, 0.034, 0.041, 0.016, ang + k * 1.257, j % 4 ? 0xffe2cf : 0xd3787c);
    a.oval(...locate(b, u, h + 0.024, v), 0.023, 0.021, 0.024, 0xffbd41, 7, 4);
  }
  // Back-painted glazing over a lit room index on the existing solid
  // return behind the counter. Keep all trim clear of the near jamb.
  const wall = side([-32.745, 20.58], [-25.992, 20.58]);
  a.block(wall, 0, y + 1.939, -0.026, 5.664, 3.096, 0.063, oak);
  for (const k of [-1, 1]) {
    a.block(wall, k * 2.724, y + 1.939, -0.078, 0.024, 2.993, 0.02, warm);
    for (let j = 0; j < 8; j++)
      a.block(wall, k * (1.88 + j * 0.105), y + 1.939, -0.066, 0.033, 2.906, 0.045, champagne);
  }
  a.block(wall, 0, y + 1.952, -0.069, 3.42, 2.798, 0.038, green);
  mill.print.sign(a, wall, 0, y + 3.054, -0.092, 2.906, 0.343, 'SAIGON CENTRE', 0xffebb7, 1, 1.13);
  for (const l of LEVELS) {
    const high = y + 2.67 - (6 - l.index) * 0.289;
    mill.print.sign(a, wall, 0.996, high, -0.093, 0.41, 0.198, l.label, 0xffdfae, 3, 1.051);
    mill.print.sign(a, wall, -0.27, high, -0.093, 1.756, 0.214, categories[l.index], 0xffebd9, 0, 0.98);
    a.block(wall, 0, high - 0.141, -0.091, 2.839, 0.008, 0.004, l.index === 2 ? warm : brass);
  }
  a.face(wall, 0, y + 1.952, -0.112, 3.413, 2.791, glass(0xacb7b4, 0.078));
}
