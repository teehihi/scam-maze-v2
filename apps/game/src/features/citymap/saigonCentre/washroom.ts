import type { AddKit } from './assemblies';
import { Atelier, axis, black, Finish, light, locate, nickel, paint, porcelain, steel } from './atelier';
import type { Item, Room } from './fit';
import { form, leaf } from './forms';
import { project, type Bay } from './geometry';

const ash = paint(0x906548, Finish.wood, 0.56);
const trim = steel(0x675f54, 0.42);
const stone = paint(0xe3dfd5, Finish.granite, 0.51);
const strip = light(0xffefd3, 1.3);
const silver = steel(0xc3d6d7, 0.16);
const counter = 0.743;

// A single sector instance per setting. The top ring turns back into the
// bowl. The drain closes the smaller opening at the bottom of the well.
function basin(a: Atelier) {
  const b = axis(0, 0);
  form(a, b, 0, 0, -0.071, [
    [0, 0.193, 0.109], [0.029, 0.246, 0.146], [0.116, 0.287, 0.188],
    [0.127, 0.28, 0.183], [0.127, 0.264, 0.166], [0.048, 0.202, 0.119],
    [0.028, 0.034, 0.034],
  ], porcelain, 20, 0.68, false);
  a.round(0, 0.023, -0.071, 0.041, 0.011, black, 16);
  a.round(0, 0.03, -0.071, 0.029, 0.006, nickel, 16);

  // Tap clears the lip, with the spout centred over the drain.
  a.round(0, 0.009, 0.185, 0.037, 0.018, trim, 10);
  a.round(0, 0.137, 0.185, 0.023, 0.256, nickel, 10);
  a.block(b, 0, 0.255, 0.057, 0.051, 0.036, 0.31, nickel);
  a.round(0, 0.227, -0.071, 0.019, 0.021, trim, 10);
  a.face(b, 0, 0.187, 0.161, 0.022, 0.028, black);

  const amber = paint(0x935227, Finish.enamel, 0.33);
  a.round(0.312, 0.071, 0.117, 0.044, 0.142, amber, 10);
  a.round(0.312, 0.082, 0.117, 0.045, 0.056, porcelain, 10);
  a.round(0.312, 0.159, 0.117, 0.017, 0.035, black, 8);
  a.block(b, 0.312, 0.18, 0.081, 0.019, 0.013, 0.099, black);
}

function endShelf(a: Atelier, b: Bay, u: number, y: number) {
  a.round(...locate(b, u, y + 0.088, 0.117), 0.079, 0.176, porcelain, 12, 0.11);
  a.round(...locate(b, u, y + 0.177, 0.117), 0.096, 0.005, 0x3c3328, 12);
  for (let n = 0; n < 9; n++) {
    const high = n % 3 === 1;
    leaf(a, b, u, y + 0.18, 0.117, high ? 0.102 : 0.143, 0.033, high ? 0.351 : 0.162,
      0.087, n * 2.4, paint(high ? 0x4c7544 : 0x6a8c55, Finish.leaf, 0.68));
  }
  const cotton = paint(0xf4f1e9, Finish.fabric, 0.86);
  for (let j = 0; j < 3; j++) {
    a.block(b, u + (j % 2) * 0.014, y + 0.026 + j * 0.052, -0.168, 0.31, 0.052, 0.225, cotton);
    a.face(b, u + (j % 2) * 0.014, y + 0.026 + j * 0.052, -0.282, 0.294, 0.005, 0xbeb5a6);
  }
}

function cubicle(a: Atelier, item: Item, y: number, close: boolean) {
  const { b, depth } = item, w = b.width, front = -depth / 2;
  const opening = Math.min(0.937, w - 0.21);
  // Recessed shadow behind the closed fronts. Hardware and returns all
  // stay behind the existing collision line, including at the corner.
  a.block(b, 0, y + 1.06, 0.066, w - 0.003, 1.94, depth - 0.138, 0x383431);
  a.block(b, 0, y + 1.055, front + 0.108, opening, 1.811, 0.044, ash);
  a.block(b, 0, y + 2.002, front + 0.098, w - 0.003, 0.056, 0.085, trim);
  for (const k of [-1, 1]) {
    a.block(b, k * (w + opening) / 4, y + 1.052, front + 0.094,
      (w - opening) / 2 - 0.012, 1.844, 0.076, stone);
  }
  if (!close) return;
  const latch = opening / 2 - 0.101;
  a.round(...locate(b, w / 2 - 0.076, y + 0.07, front + 0.096), 0.033, 0.14, trim, 8);
  for (const h of [0.338, 1.729]) {
    a.block(b, -opening / 2 - 0.008, y + h, front + 0.05, 0.058, 0.092, 0.025, nickel);
  }
  a.block(b, latch, y + 1.062, front + 0.076, 0.073, 0.182, 0.023, trim);
  a.face(b, latch, y + 1.121, front + 0.062, 0.044, 0.016, 0xd5e6d9);
  for (const h of [0.98, 1.064]) a.block(b, latch, y + h, front + 0.042, 0.02, 0.018, 0.055, nickel);
  a.round(...locate(b, latch, y + 1.022, front + 0.015), 0.011, 0.105, nickel, 8);
}

/** Preserve the original feet and privacy partition. The plan envelopes
 * overlap at the return, so stop the visible stone short of the first stall. */
export function washroom(a: Atelier, room: Room, item: Item, y: number, put?: AddKit) {
  if (item.kind === 'cubicle') return cubicle(a, item, y, !!put);
  if (item.kind !== 'wash') return;
  const b = item.b;
  const stall = room.items.find((i) => i.kind === 'cubicle');
  const left = -b.width / 2 + 0.014;
  const right = stall
    ? Math.min(b.width / 2, project(b, stall.b.x, stall.b.z)[0] - stall.depth / 2 - 0.041)
    : b.width / 2;
  const run = right - left, mid = (left + right) / 2;
  const usable = run - 0.53, count = Math.max(2, Math.floor(usable / 0.98)), step = usable / count;

  a.block(b, mid, y + 0.471, 0.037, run - 0.042, 0.458, 0.66, ash);
  a.block(b, mid, y + counter - 0.031, 0.003, run, 0.062, 0.8, stone);
  a.block(b, mid, y + 1.548, 0.365, run, 1.61, 0.087, stone);
  a.block(b, mid, y + 2.325, 0.285, run, 0.056, 0.105, trim);
  if (put) {
    a.block(b, mid, y + 0.239, -0.248, run - 0.05, 0.017, 0.048, strip);
    a.block(b, mid, y + 2.294, 0.277, run - 0.05, 0.013, 0.054, strip);
    endShelf(a, b, left + 0.249, y + counter);
  }
  for (let i = 0; i < count; i++) {
    const u = right - (i + 0.5) * step;
    a.block(b, u, y + 1.626, 0.294, step - 0.064, 1.186, 0.065, trim);
    a.face(b, u, y + 1.626, 0.259, step - 0.095, 1.15, silver);
    if (!put) {
      a.block(b, u, y + counter + 0.06, -0.071, 0.55, 0.12, 0.36, porcelain);
      continue;
    }
    for (const k of [-1, 1]) {
      const edge = u + k * (step / 2 - 0.091);
      a.face(b, edge, y + 1.626, 0.255, 0.021, 1.082, strip);
      a.halo(b, edge, y + 1.626, 0.25, 0.187, 1.298, 0xffebd7, 0.26);
    }
    a.face(b, u - step / 2, y + 0.461, -0.295, 0.007, 0.435, trim);
    a.shade(b, u, y + counter - 0.007, -0.071, 0.73, 0.49, 0.43);
    put('porcelain washbasin', basin, b, u, y + counter, 0);
  }
}
