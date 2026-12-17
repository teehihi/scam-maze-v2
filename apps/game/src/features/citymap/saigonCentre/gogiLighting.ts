import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { dinerChair } from './chairPlan';
import { gogiPlan, sharingTable } from './gogiPlan';
import type { Space } from './programme';

// Shared with the physical track heads. Local metres from the entrance.
export const gogiSpots = [
  [-6.94, 1.01], [-3.53, 1.01], [-1.52, 1.01], [.735, 1.01], [2.496, 1.01],
  [3.937, 1.01], [-4.958, 2.845], [-4.958, 6.8], [-.39, 3.03], [-.39, 5.973], [4.912, 1.885],
  [4.912, 5.667], [4.912, 8.165], [-6.815, 7.962], [-2.437, 7.962], [.378, 7.962],
  [3.394, 10.43], [6.364, 10.43], [-5.474, 10.873], [-2.716, 10.873], [1.104, 11.393],
] as const;

// One local field for the hood lamps, track lights, cool display spill and
// floor contact. Bake from the collision layout, including pulled-out chairs,
// so edits to a table never leave a lit patch or a black square behind.
export function gogiLightField(s: Space) {
  const w = 768, h = Math.round(w * s.depth / s.width);
  const pixels = new Uint8Array(w * h * 4);
  const sx = w / s.width, sy = h / s.depth;
  function pool(channel: number, u: number, v: number, rx: number, rz: number, strength: number, angle = 0) {
    const c = Math.cos(angle), t = Math.sin(angle);
    const x = w / 2 + u * sx, z = v * sy;
    const dx = Math.hypot(rx * c, rz * t) * sx;
    const dz = Math.hypot(rx * t, rz * c) * sy;
    const left = Math.max(0, Math.floor(x - dx)), right = Math.min(w, Math.ceil(x + dx));
    const start = Math.max(0, Math.floor(z - dz)), end = Math.min(h, Math.ceil(z + dz));
    for (let j = start; j < end; j++) {
      const b = (j + .5 - z) / sy;
      for (let i = left; i < right; i++) {
        const a = (i + .5 - x) / sx;
        const xx = ((a * c + b * t) / rx) ** 2, zz = ((b * c - a * t) / rz) ** 2;
        const falloff = 1 - xx - zz;
        if (falloff <= 0) continue;
        const index = (j * w + i) * 4 + channel;
        pixels[index] = Math.max(pixels[index], Math.round(255 * strength * falloff * falloff));
      }
    }
  }
  // Individual track heads alternate a tight accent with a softer coverage
  // beam. Keep their measured positions; avoid an identical stamp at each.
  for (const [id, [u, v]] of gogiSpots.entries()) {
    if (v < 2.6 && u > .55) { pool(1, u, v, 1.14, 1.31, .84); continue; }
    const broad = id % 4 === 1 || id % 4 === 2;
    pool(1, u, v, broad ? 1.48 : 1.02, broad ? 1.61 : 1.1, broad ? .6 : .93);
  }
  for (const k of [-1, 1])
    for (const v of [1.66, 4.05, 6.53, 9.01, 11.5]) pool(1, k * 7.59, v, .92, .991, 1);
  let n = 0;
  gogiPlan((kind, u, v, width, depth, turn = 0) => {
    const id = n++;
    if (kind === 'directory' || kind === 'cabinet')
      pool(2, u - .63 * Math.sin(-turn), v - .63 * Math.cos(turn), 1.26, 1.58, .9, turn);
    if (kind === 'cart' || kind === 'counter' || kind === 'kitchen')
      pool(3, u, v, width * .63, depth * .67, .81, turn);
    if (kind !== 'table' && kind !== 'booth') return;
    const sharing = sharingTable(u, v);
    if (sharing) pool(0, u, v, 1.228, .985, .51, turn);
    else pool(0, u, v, 1.047, .878, .83 + (id % 4) * .05, turn);
    const c = Math.cos(turn), t = Math.sin(turn);
    // The broad light over the grill casts a much softer, weaker shadow
    // from the back rail than from the feet. Use the projected extent of
    // the lamp at each height to widen the falloff along each member.
    const footprint = (x: number, z: number, rx: number, rz: number, a: number, r = 0) =>
      pool(3, u + c * x - t * z, v + t * x + c * z, rx, rz, a, turn + r);
    footprint(0, .017, width * .73, depth * .6, .94);
    // Contact directly under the two folded steel feet of the grill stand.
    for (const side of [-1, 1]) footprint(side * .649, 0, .163, .42, .97);
    if (kind === 'booth') footprint(0, .71, 1.404, .558, .89);
    const source = sharing ? 2.89 : 2.24;
    const pad = source / (source - .47), rail = source / (source - .8);
    const cast = (x0: number, z0: number, x1: number, z1: number, lift: number, strength: number) => {
      const r = .038 + (lift - 1) * .293;
      footprint((x0 + x1) / 2, (z0 + z1) / 2, .708 * Math.hypot(x1 - x0, z1 - z0) + r,
        r, strength, Math.atan2(z1 - z0, x1 - x0));
    };
    for (const k of [-1, 1]) {
      if (kind === 'booth' && k === 1) continue;
      for (const m of [-1, 1]) {
        const seat = dinerChair(id, m, k);
        const cos = Math.cos(seat.angle), sin = Math.sin(seat.angle);
        const x = (i: number, j: number) => seat.u + i * cos + j * sin;
        const z = (i: number, j: number) => seat.v + j * cos - i * sin;
        footprint(seat.u, seat.v, .452, .441, .706, -seat.angle);
        footprint(seat.u * pad, seat.v * pad, .39 * pad, .342 * pad, .516, -seat.angle);
        for (const i of [-1, 1]) {
          for (const j of [-1, 1]) {
            const fx = x(i * .211, j * .211), fz = z(i * .211, j * .211);
            // A small radial contact survives the floor mipmaps at seated
            // height. Only the tips of the feet get this deeper occlusion.
            footprint(fx, fz, .109, .115, .924, -seat.angle);
            cast(fx, fz, pad * x(i * .187, j * .165), pad * z(i * .187, j * .165), pad, .414);
          }
          cast(pad * x(i * .187, .165), pad * z(i * .187, .165),
            rail * x(i * .212, .212), rail * z(i * .212, .212), rail, .213);
        }
        cast(rail * x(-.212, .211), rail * z(-.212, .211),
          rail * x(.212, .211), rail * z(.212, .211), rail, .189);
      }
    }
  });
  const map = new DataTexture(pixels, w, h);
  map.name = 'Saigon Centre • L5-11 table and track light';
  map.magFilter = LinearFilter;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}
