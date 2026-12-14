import type { Group } from 'three';
import { Atelier, axis, Finish, light, locate, paint, steel, veneer, type Studio, type V3 } from './atelier';
import type { Library } from './assemblies';
import { leaf, random } from './forms';
import { borderDistance, includes, type Bay } from './geometry';
import { bed, bedEdges, GARDEN_LEVEL, outdoorSeats } from './gardenPlan';
import { TERRACE } from './plan';

const deckY = GARDEN_LEVEL.y + 0.019;
const soilY = deckY + 0.39;
const origin = axis(0, 0);
const basalt = paint(0x726b5d, Finish.granite, 0.71);
const coping = paint(0xd6c9af, Finish.stone, 0.47);
const recess = steel(0x3a3632, 0.42);
const bronze = steel(0x82674c, 0.35);
const amber = light(0xffcf84, 1.45);
const soil = paint(0x392e20, Finish.stone, 0.9);
const teak = [0xad6845, 0x945334, 0x9d5b35, 0x9e6037].map((c) => veneer(c));
const greens = [0x244225, 0x2e5634, 0x236045, 0x446431, 0x68833c, 0x598242, 0x91a352, 0x79883e, 0x65856b].map(
  (c) => paint(c, Finish.leaf, 0.53),
);
const bark = paint(0x90705a, Finish.wood, 0.84);
const flower = paint(0xfff0c3, Finish.fabric, 0.54, 0.02, 0.14);

/** Root locations follow the registered Tree Garden, not the entire setback.
 * Lower understorey under the overhang, clear trunks out on the open rim.
 * Heights and species are landscape design choices. */
export const roots: [number, number, number][] = [
  [-57.98, 12.28, 1.39],
  [-64.66, 11.47, 1.32],
  [-75.93, 9.59, 1.18],
  [-79.157, 14.432, 3.58],
  [-82.27, 18.1, 3.83],
  [-85.44, 24.36, 4.09],
  [-88.43, 30.74, 3.74],
  [-82.58, 31.95, 4.28],
  [-76.5, 33.2, 3.53],
  [-71.04, 35.02, 4.61],
  [-68.24, 30.9, 3.47],
  [-65.97, 26.47, 3.96],
  [-63.33, 20.92, 3.18],
  [-60.03, 17.98, 3.67],
  [-56.88, 17.46, 1.18],
  [-70.63, 10.42, 4.14],
  [-61.7, 12.05, 3.92],
  [-73.49, 34.39, 4.03],
];

// Wider flowering trees shade the seating bays. Cap the canopy radius at
// the nearest glazed return. Keep the same clear stem above the path.
const planting = roots.map(([x, z, height], i) => {
  const tall = height > 2.7;
  const palm = [4, 6, 8, 9, 11].includes(i);
  const factor = height / (tall ? (palm ? 4.02 : 3.44) : 1.3);
  const tower = (-(x + 61.5) - 0.48256 * (z - 19.7)) / 1.11;
  const clearance = z < 19.7 ? Math.min(19.7 - z, z - 9.7 + Math.max(0, -67.6 - x) * 0.36) : tower;
  const radius = palm ? 2.02 : 2.11;
  const spread = tall
    ? Math.min(factor * (palm ? 1.05 : 1.31), Math.max(0.465, (clearance - 0.1) / radius))
    : factor;
  return { x, z, height, tall, palm, factor, spread, radius };
});

// Project a soft footprint from the same crowns as the geometry, without
// a shadow map, extra batches or additional textures on the street.
export const gardenCrowns = new Float32Array(
  planting.flatMap(({ x, z, height, tall, spread, radius }) =>
    tall ? [x, z, height * 0.84 + 0.39, spread * radius] : [],
  ),
);

function bench(a: Atelier, b: Bay, depth: number) {
  const w = b.width;
  const y = deckY;
  const start = depth * 0.5 - 0.031;
  a.shade(b, 0, y, -0.05, w + 0.77, 1.29, 0.48);
  for (const f of [-0.393, 0, 0.393]) {
    const u = w * f;
    a.block(b, u, y + 0.031, 0, 0.127, 0.062, 0.649, recess);
    a.block(b, u, y + 0.213, -0.032, 0.082, 0.32, 0.482, bronze);
    a.block(b, u, y + 0.387, 0.037, 0.085, 0.065, 0.643, recess);
    a.beam(locate(b, u, y + 0.339, -0.176), locate(b, u, y + 0.88, -0.323), 0.063, 0.078, bronze);
    if (f !== 0) {
      a.block(b, u, y + 0.549, 0.237, 0.035, 0.32, 0.045, bronze);
      a.block(b, u, y + 0.699, 0.013, 0.053, 0.049, 0.497, bronze);
      a.block(b, u, y + 0.724, 0.009, 0.079, 0.027, 0.52, teak[0]);
    }
    a.shade(b, u, y - 0.001, 0, 0.42, 0.917, 0.55);
  }
  const n = w > 3.1 ? 3 : 2;
  for (let panel = 0; panel < n; panel++) {
    const u = w * ((panel + 0.5) / n - 0.5);
    for (let j = 0; j < 7; j++) {
      a.block(b, u, y + 0.443, start - j * 0.087 - 0.04, w / n - 0.009, 0.052, 0.08, teak[(j + panel) % 4]);
    }
    for (let j = 0; j < 5; j++) {
      a.block(
        b,
        u,
        y + 0.506 + j * 0.088,
        -0.189 - j * 0.024,
        w / n - 0.009,
        0.081,
        0.047,
        teak[(j + panel + 1) % 4],
      );
    }
  }
  a.block(b, 0, y + 0.366, 0.274, w - 0.33, 0.044, 0.036, recess);
  a.block(b, 0, y + 0.345, 0.275, w - 0.38, 0.012, 0.023, amber);
}
function pavement(a: Atelier) {
  a.plane(TERRACE, deckY, paint(0xac734a, Finish.deckBoard, 0.57));
  a.plane(bed, soilY, soil);
  // The stone edge, coping and recessed light share the same segments
  // as the capsule stops. Positive v faces the soil side of this ring.
  for (const b of bedEdges) {
    const w = b.width;
    a.block(b, 0, deckY + 0.192, 0.025, w + 0.022, 0.348, 0.103, basalt);
    a.block(b, 0, deckY + 0.373, 0.031, w + 0.031, 0.047, 0.12, recess);
    a.block(b, 0, deckY + 0.409, 0.034, w + 0.035, 0.063, 0.166, coping);
    a.shade(b, 0, deckY, -0.013, w + 0.37, 0.62, 0.56);
    if (w < 0.72) continue;
    const count = Math.ceil(w / 1.45);
    for (let i = 0; i < count; i++) {
      const u = ((i + 0.5) * w) / count - w * 0.5;
      a.block(b, u, deckY + 0.354, -0.031, (w / count) * 0.84, 0.019, 0.015, amber);
      a.block(b, u, deckY + 0.178, -0.029, 0.007, 0.293, 0.004, recess);
    }
  }
  for (const { b, depth } of outdoorSeats) bench(a, b, depth);
}

// Folded leaves vary in shape and orientation within each clump. The thin
// ridge is shared by both halves so the sun can light them independently.
function shrub(a: Atelier, id: number) {
  const r = random(5751 + id);
  for (let j = 0; j < 13; j++) {
    const phi = j * 2.4 + r() * 0.29;
    const l = 0.166 + 0.251 * r(),
      high = (0.49 - l) * 0.73 + 0.13 * r(),
      w = l * (0.15 + 0.08 * r());
    const x = Math.cos(phi),
      z = Math.sin(phi);
    const foot: V3 = [x * l * 0.08, 0, z * l * 0.08];
    const tip: V3 = [l * x, high, l * z];
    const mid: V3 = [0.51 * l * x, high * 0.58 + 0.117, 0.51 * l * z];
    const lip = (k: number): V3 => [mid[0] - z * k * w, mid[1] - w * 0.57, mid[2] + x * k * w];
    const m = greens[Math.floor(r() * 5) + (id === 1 ? 2 : 0)];
    a.quad(foot, lip(-1), tip, mid, m, [0, 0, 1, 1]);
    a.quad(foot, mid, tip, lip(1), m, [0, 0, 1, 1]);
  }
}
function heliconia(a: Atelier) {
  const r = random(1987);
  for (let j = 0; j < 11; j++) {
    const angle = j * 2.4;
    const reach = 0.125 + r() * 0.39,
      h = (0.61 - reach) * 1.75 + 0.23 * r();
    const q: V3 = [Math.cos(angle) * reach, h, Math.sin(angle) * reach];
    a.tube([0, -0.01, 0], q, 0.014, greens[4], 4, 0.008, false);
    leaf(
      a,
      origin,
      q[0],
      h,
      q[2],
      0.216 + r() * 0.33,
      0.098 + r() * 0.05,
      0.11 + 0.34 * r(),
      0.178,
      angle,
      greens[(j * 2) % 7],
    );
  }
  const bract = paint(0xee6a25, Finish.fabric, 0.42);
  a.tube([0.021, 0, 0], [0.16, 1.13, -0.08], 0.012, greens[3], 5, 0.008, false);
  for (let j = 0; j < 5; j++)
    leaf(
      a,
      origin,
      0.14 + j * 0.005,
      0.91 + j * 0.053,
      -0.08,
      0.126 - j * 0.012,
      0.021,
      0.056,
      0.008,
      j * Math.PI,
      bract,
    );
}

function palm(a: Atelier) {
  const trunk: V3[] = [
    [0, -0.04, 0],
    [0.037, 0.73, -0.084],
    [0.087, 1.59, -0.172],
    [0.047, 2.54, -0.217],
    [0.016, 2.97, -0.206],
  ];
  for (let j = 0; j < 4; j++) {
    const lower = trunk[j],
      upper = trunk[j + 1];
    a.tube(lower, upper, 0.099 - j * 0.01, j === 3 ? greens[5] : bark, 10, 0.089 - j * 0.01, false);
    for (let i = 0; i < 5; i++) {
      const p = lower.map((k, t) => k + ((upper[t] - k) * (i + 0.5)) / 5) as V3;
      a.tube(p, [p[0], p[1] + 0.017, p[2]], 0.102 - j * 0.01, 0x786152, 8, 0.102 - j * 0.01, false);
    }
  }
  const r = random(451);
  for (let j = 0; j < 13; j++) {
    const phi = j * 2.4;
    const x = Math.cos(phi),
      z = Math.sin(phi),
      reach = 1.36 + r() * 0.56 - j * 0.034;
    const rise = -0.55 + j * 0.111;
    const at = (t: number): V3 => [
      0.016 + x * reach * t,
      2.882 + j * 0.006 + rise * t + 0.69 * Math.sin(t * Math.PI),
      -0.206 + z * reach * t,
    ];
    for (let k = 0; k < 8; k++) {
      const p = at(k / 8),
        q = at((k + 1) / 8);
      a.tube(p, q, 0.02 - 0.002 * k, greens[6], 4, 0.018 - 0.002 * k, false);
    }
    // A feather frond has a curved rachis and tapering, drooping pinnae.
    for (let k = 0; k < 17; k++) {
      const t = 0.155 + k * 0.048,
        base = at(t);
      const spread = 0.085 + Math.sin(Math.PI * t) * (0.22 + 0.115 * r());
      const next = at(t + 0.046);
      for (const s of [-1, 1]) {
        const tip = (f: number): V3 => [
          base[0] + x * f - z * spread * s,
          base[1] - 0.089 - spread * 0.38 + rise * 0.063,
          base[2] + z * f + x * spread * s,
        ];
        a.quad(base, next, tip(0.168), tip(0.145), greens[((k + j) % 5) + 1]);
      }
    }
  }
}
function frangipani(a: Atelier) {
  const r = random(6498);
  const fork: V3 = [0.059, 1.31, 0.121];
  const bend: V3 = [-0.068, 0.73, 0.106];
  a.tube([0, -0.04, 0], bend, 0.165, bark, 10, 0.118, false);
  a.tube(bend, fork, 0.118, bark, 10, 0.098, false);
  for (let k = 0; k < 5; k++) {
    const phi = k * 2.4;
    const joint: V3 = [Math.cos(phi) * 0.49, 1.76 + 0.43 * r(), Math.sin(phi) * 0.49];
    a.tube(fork, joint, 0.069, bark, 7, 0.041, false);
    for (let j = 0; j < 4; j++) {
      const angle = phi + (j - 1.5) * 0.48;
      const reach = j === 2 ? 0.52 : 1.07 + r() * 0.42;
      const h = 2.41 + r() * 0.38 + (j === 2 ? 0.58 : 0);
      const end: V3 = [Math.cos(angle) * reach, h, Math.sin(angle) * reach];
      const elbow: V3 = [(joint[0] + end[0]) * 0.5, (joint[1] + h) * 0.5 - 0.11, (joint[2] + end[2]) * 0.5];
      a.tube(joint, elbow, 0.034, bark, 5, 0.021, false);
      a.tube(elbow, end, 0.021, bark, 5, 0.014, false);
      for (let i = 0; i < 17; i++) {
        const spin = angle + 2.4 * i;
        const rise = -0.284 + i * 0.034;
        const extent = 0.37 + r() * 0.24;
        const X = Math.cos(spin) * extent,
          Z = Math.sin(spin) * extent;
        const pt = (t: number, w: number): V3 => [
          end[0] + X * t - Z * w,
          h + rise * t + Math.sin(t * Math.PI) * 0.086 - 0.082 * Math.abs(w),
          end[2] + Z * t + X * w,
        ];
        const colour = greens[(i + j * 3 + k) % 6];
        a.quad(end, pt(0.57, -0.228), pt(1, 0), pt(0.53, 0), colour);
        a.quad(end, pt(0.53, 0), pt(1, 0), pt(0.57, 0.228), colour);
      }
      if (j === 0 || j === 2) {
        a.tube(end, [end[0], h + 0.228, end[2]], 0.01, greens[4], 4, 0.007, false);
        for (let i = 0; i < 5; i++) {
          const spin = i * 2.4;
          const x = end[0] + 0.051 * Math.sin(spin),
            z = end[2] + 0.051 * Math.cos(spin);
          a.oval(x, h + 0.23 + 0.025 * r(), z, 0.047, 0.039, 0.041, flower, 5, 2);
        }
      }
    }
  }
}

export function terraceGarden(root: Group, studio: Studio, library: Library) {
  const a = new Atelier();
  const { put, emit } = library.batch(studio);
  const r = random(946);
  pavement(a);
  for (const { x, z, tall, palm: pinnate, factor, spread } of planting) {
    put(
      tall ? (pinnate ? 'L4 palms' : 'L4 frangipani') : 'L4 broadleaf',
      tall ? (pinnate ? palm : frangipani) : heliconia,
      origin,
      x,
      soilY,
      z,
      spread,
      factor,
      spread,
      r() * 6.28,
    );
    a.shade(origin, x, soilY, z, 1.8, 1.6, 0.59);
    if (tall) a.shade(origin, x, deckY + 0.004, z, 3.68 * spread, 3.63 * spread, 0.21);
  }
  // Jitter a triangular lattice within the measured outline. No individual
  // mesh per plant and no roots in the narrow walk beside the seats.
  for (let j = 0; j < 60; j++)
    for (let i = 0; i < 73; i++) {
      const x = -90.73 + (i + 0.5 * (j % 2) + 0.38 * r()) * 0.563;
      const z = 8.1 + (j + 0.36 * r()) * 0.484;
      if (!includes(bed, x, z)) continue;
      let margin = 1;
      for (const b of bedEdges) margin = Math.min(margin, borderDistance(b, x, z));
      if (margin < 0.127) continue;
      const id = r() > 0.45 ? 0 : 1;
      // Scale down the rosettes closest to the stone cap, especially
      // at the pointed ends of the bed beside the glass doors.
      const size = Math.min(0.89 + 0.49 * r(), margin * 3.63);
      put(
        'L4 understorey ' + id,
        (k) => shrub(k, id),
        origin,
        x,
        soilY,
        z,
        size,
        0.79 + r() * 0.93,
        size,
        r() * 6.28,
      );
      if (r() < 0.102) {
        const h = 0.419 + r() * 0.289;
        put('L4 broadleaf', heliconia, origin, x, soilY, z, h * 0.82, h, h * 0.82, r() * 6.28);
      }
    }
  a.emit(root, studio, 'L4 garden paving and benches');
  emit(root);
}
