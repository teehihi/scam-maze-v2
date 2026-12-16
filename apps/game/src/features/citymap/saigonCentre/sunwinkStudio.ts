import { type Atelier, Finish, light, paint, steel, veneer, type V3 } from './atelier';
import type { Joinery } from './casework';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const sunwinkUnit = 'L3-13';
const mint = paint(0x8caea5, Finish.enamel, 0.62);
const melon = paint(0xd48b7e, Finish.enamel, 0.66);
const shell = paint(0xffe5d7, Finish.enamel, 0.67);
const teal = steel(0x436969, 0.31);

export function sunwinkScheme(base: Scheme): Scheme {
  return { ...base,
    fascia: shell, logo: 0x224b51, trim: teal,
    lining: paint(0xffeee3, Finish.stone, 0.78), end: mint,
    cabinetry: veneer(0xc28f7a), top: shell, backing: paint(0xd9e5d9, Finish.enamel, 0.71),
    lamp: light(0xffe6d6, 1.61), ceiling: paint(0xffede3, Finish.stone, 0.82),
  };
}

// Distinct 'sunwear' collection: a batwing brow, soft hex, flared square,
// and round wire. Full rim, bridge, lenses and receding temples are modeled.
const frames = [0x91473b, 0x6f8d87, 0x603f4f, 0xb28b57, 0x61443c, 0xa87164];
const lens = [0x673d46, 0x425d54, 0x5b4b66, 0x6d5145, 0x3d463b, 0x725245];
const powers = [0.82, 0.9, 0.56, 1];
const n = 16;
export function sunwinkTray(a: Atelier, variant: number) {
  a.box(0, 0.014, 0, 0.951, 0.028, 0.212,
    paint(variant % 2 ? 0xcabdae : 0xb0c7bb, Finish.fabric, 0.81));
  for (const k of [-1, 1]) a.box(0, 0.022, k * 0.101, 0.948, 0.016, 0.009, teal);
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.184;
    const shape = (j + variant) % 4;
    const c = (j + variant * 2) % frames.length;
    const frame = paint(frames[c], shape === 3 ? Finish.steel : Finish.enamel, 0.32);
    const tint = paint(lens[c], Finish.enamel, 0.17);
    const superellipse = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), powers[shape]);
    for (const side of [-1, 1]) {
      const contour = (i: number, r: number, z: number): V3 => {
        const phi = i * Math.PI * 2 / n;
        const u = superellipse(Math.cos(phi));
        const v = superellipse(Math.sin(phi));
        const wing = shape === 0 ? 0.0102 * (1 + u) * Math.max(0, v) : 0;
        const poly = shape === 1 && Math.abs(u) > 0.57 ? 0.91 : 1;
        return [x + side * (0.038 + r * u * 0.030 * poly), 0.063 + r * (0.0205 * v + wing), z];
      };
      const aperture = shape === 3 ? 0.94 : 0.80;
      const outward = (q: readonly [V3, V3, V3, V3]) =>
        side === 1 ? a.quad(q[3], q[2], q[1], q[0], frame) : a.quad(...q, frame);
      for (let i = 0; i < n; i++) {
        const edge = contour(i, 1, -0.065), next = contour(i + 1, 1, -0.065);
        const inside = contour(i, aperture, -0.067), insideNext = contour(i + 1, aperture, -0.067);
        const back = contour(i, 1, -0.055), backNext = contour(i + 1, 1, -0.055);
        outward([edge, next, insideNext, inside]);
        outward([edge, back, backNext, next]);
        outward([backNext, back, contour(i, aperture, -0.055), contour(i + 1, aperture, -0.055)]);
      }
      // Coplanar, opposite-winding polygons make the tinted lens visible
      // from both viewing sides without relying on DoubleSide materials.
      for (let i = 0; i < n / 2; i++) {
        const q = [contour(i, aperture + 0.025, -0.06), contour(i+1, aperture + 0.025, -0.06),
          contour(n-i-1, aperture + 0.025, -0.06), contour(n-i, aperture + 0.025, -0.06)] as const;
        a.quad(...q, tint);
        a.quad(q[3], q[2], q[1], q[0], tint);
      }
      const arm = x + side * (shape === 1 ? 0.065 : 0.068);
      a.beam([arm, 0.069, -0.061], [arm - side * 0.004, 0.057, 0.046], 0.005, 0.006, frame);
      a.beam([arm - side * 0.004, 0.057, 0.046], [arm - side * 0.015, 0.030, 0.086],
        0.005, 0.006, frame);
    }
    a.beam([x - 0.012, 0.066, -0.064], [x, 0.074, -0.063], 0.006, 0.005, frame);
    a.beam([x, 0.074, -0.063], [x + 0.012, 0.066, -0.064], 0.006, 0.005, frame);
  }
}

export function sunwinkStock(c: Joinery, b: Bay, u: number, y: number, v: number, scale: number, number: number, yaw = 0) {
  const variant = number % 4;
  c.put('L3 SUNWINK tinted frame tray ' + variant, a => sunwinkTray(a, variant), b, u, y, v, scale, 1, 1, yaw);
}

export function sunwinkCampaign(c: Joinery, p: Bay, depth: number, height: number, pattern: number) {
  const { a, y, mill: { print } } = c;
  const width = Math.min(p.width - 0.11, 1.27);
  const centre = y + height * 0.55;
  const mount = depth * 0.19;
  // Reuse only original campaign bay footprints; emblem and explainer
  // are thin inserts, not separate floor fixtures.
  a.block(p, 0, centre, mount, width, height - 0.69, 0.066, teal);
  a.face(p, 0, centre, mount - 0.035, width - 0.06, height - 0.755, pattern % 2 ? shell : mint);
  a.face(p, 0, centre + 0.48, mount - 0.036, width - 0.06, 0.033, melon);
  const artY = centre + 0.19, artH = (width - 0.15) / 3;
  if (!print.suppliedSign(sunwinkUnit, a, p, 0, artY, mount - 0.04, artH))
    print.sign(a, p, 0, artY, mount - 0.04, width - 0.15, 0.17, 'SUNWINK STUDIO', 0x224b51, 3, 0.8);
  print.sign(a, p, 0, centre - 0.32, mount - 0.04, width - 0.16, 0.13,
    pattern % 2 ? 'GỌNG RETRO' : 'KÍNH MÁT', 0x224b51, 3, 0.56);
}
