import { type Atelier, black, brass, Finish, light, locate, paint, steel, veneer } from './atelier';
import { cover } from './campaigns';
import { rotated, type Room } from './fit';
import { side } from './geometry';
import type { Mill } from './studio';

const sweep = light(0xffdda2, 1.54),
  trim = steel(0x926845, 0.41),
  gold = steel(0xd2a46a, 0.32);
const tile = paint(0x133c36, Finish.enamel, 0.344);
const paper = paint(0xffe1ae, Finish.fabric, 0.711, 0.011, 0.42);
const oak = veneer(0x84472e);

// This uninterrupted basement return is visible on the long approach
// from the market escalators. The outermost edge is within 90 mm of
// the physical wall. Retire it with the B1 / L2 campaign texture.
export function marketReturn(a: Atelier, y: number, mill: Mill) {
  const b = side([-32, 18.515], [-32, 29.71]);
  a.block(b, 0, y + 1.969, -0.014, b.width, 3.518, 0.027, oak);
  for (const k of [-1, 1]) {
    a.block(b, 0, y + 1.956 + k * 1.593, -0.047, b.width - 0.09, 0.156, 0.04, black);
    a.block(b, 0, y + 1.956 + k * 1.509, -0.066, b.width - 0.119, 0.032, 0.017, sweep);
    const u = k * 4.529;
    a.face(b, u, y + 1.929, -0.03, 1.614, 2.944, tile);
    for (let j = -3; j <= 3; j++) a.block(b, u + j * 0.216, y + 1.924, -0.039, 0.036, 2.936, 0.076, gold);
  }
  const titles = ['MẮT', 'BỘT', 'ANN'] as const;
  for (let j = 0; j < 3; j++) {
    const u = (j - 1) * 2.452;
    a.block(b, u, y + 1.931, -0.044, 2.234, 2.774, 0.031, gold);
    a.face(b, u, y + 1.931, -0.062, 2.182, 2.724, black);
    cover(a, b, u, y + 1.931, -0.065, 1.993, 2.631, titles[j]);
    for (const k of [-1, 1]) a.block(b, u + k * 1.055, y + 1.931, -0.069, 0.019, 2.686, 0.026, sweep);
  }
  mill.print.sign(a, b, 0, y + 3.555, -0.071, 1.989, 0.126, 'SAIGON CENTRE', 0xffdfae, 1, 1.064);
}

// The back of LA MIE faces the seated café on the opposite side.
// Three inlaid coffee illustrations stay tight to the green partition.
export function coffeeWall(a: Atelier, room: Room, y: number, mill: Mill) {
  const wall = room.walls.find((w) => w.kind === 'back');
  if (!wall) return;
  const b = rotated(wall.b, 0, wall.depth * 0.5, wall.b.width, Math.PI);
  const h = y + 1.899;
  for (let k = 0; k < 2; k++) a.block(b, 0, h - 1.134 + k * 2.442, -0.035, b.width - 0.159, 0.052, 0.038, trim);
  const menu = [
    ['Cà phê sữa', '45'],
    ['Bạc xỉu', '49'],
    ['Trà sen', '52'],
  ];
  const palette = [0x894424, 0x385349, 0x8c4938];
  for (let j = 0; j < 3; j++) {
    const u = (j - 1) * 3.336 + 0.296;
    const mark = (x: number, z: number, r: number, ink: typeof gold, layer: number) =>
      a.tube(locate(b, u + x, h + z, layer), locate(b, u + x, h + z, layer - 0.003), r, ink, 40);
    a.block(b, u, h, -0.027, 2.647, 2.182, 0.035, gold);
    a.face(b, u, h, -0.047, 2.596, 2.132, paint(palette[j], Finish.fabric, 0.69));
    for (let k = 0; k < 8; k++) {
      const v = (k - 3.5) * 0.248;
      a.face(b, u + v, h + 0.213, -0.049, 0.011, 1.439, trim);
    }
    mark(0, 0.224, 0.733, gold, -0.051);
    mark(0, 0.224, 0.694, paper, -0.055);
    // Coffee, milk and tea are layered separately inside a tapered cup.
    const line = (w1: number, w2: number, z1: number, z2: number, ink: typeof gold, dep = -0.073) => {
      const pt = (x: number, z: number) => locate(b, u + x, h + z, dep);
      a.quad(pt(w1, z1), pt(-w1, z1), pt(-w2, z2), pt(w2, z2), ink);
    };
    const roast = paint(j === 2 ? 0x72a345 : 0x683120, Finish.enamel, 0.47);
    const bottom = j === 1 ? -0.251 : -0.167,
      brim = j === 1 ? 0.508 : 0.352;
    if (j !== 1) {
      const arc = (i: number) =>
        locate(
          b,
          u - 0.309 - 0.21 * Math.sin((i * Math.PI) / 11),
          h + 0.155 + 0.169 * Math.cos((i * Math.PI) / 11),
          -0.068,
        );
      for (let k = 0; k < 11; k++) a.tube(arc(k), arc(k + 1), 0.026, roast, 7);
    }
    line(0.258, 0.395, bottom, brim, roast);
    line(0.208, 0.251, bottom + 0.029, bottom + 0.146, j === 2 ? tile : gold, -0.079);
    line(0.282, 0.326, brim - 0.103, brim - 0.027, j === 0 ? trim : paper, -0.079);
    line(0.336, 0.485, bottom - 0.066, bottom - 0.023, tile);
    for (let j = 0; j < 3; j++) {
      const at = (k: number) =>
        locate(
          b,
          u + (j - 1) * 0.113 + 0.033 * Math.cos(k * 0.929 + j * 0.8),
          h + brim + 0.072 + k * 0.043,
          -0.078,
        );
      for (let k = 0; k < 6; k++) a.tube(at(k), at(k + 1), 0.013, tile, 5, 0.011, false);
    }
    mill.print.sign(a, b, u + 0.235, h - 0.765, -0.053, 1.651, 0.295, menu[j][0], 0xffefc4, 1, 1.179);
    mill.print.sign(a, b, u - 0.896, h - 0.765, -0.053, 0.361, 0.242, menu[j][1], 0xffdeb2, 3, 1.114);
    a.block(b, u, h + 1.144, -0.028, 1.762, 0.054, 0.107, trim);
    a.block(b, u, h + 1.115, -0.073, 1.61, 0.019, 0.022, sweep);
  }
}
