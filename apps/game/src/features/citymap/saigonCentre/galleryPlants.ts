import { Atelier, Finish, locate, paint, steel, type Skin } from './atelier';
import { form, leaf, random } from './forms';
import { panel, sides, type Bay } from './geometry';
import { ATRIUM } from './plan';

const greens = [0x34542a, 0x436b37, 0x577e39, 0x729049, 0x234f36, 0x738641, 0x286446].map((c) =>
  paint(c, Finish.fabric, 0.68),
);
const enamel = paint(0xe7ddca, Finish.enamel, 0.32);
const shoe = steel(0x736b61, 0.29);
const peat = paint(0x483528, Finish.stone, 0.89);
const veins = paint(0x99a559, Finish.fabric, 0.6);

/** Broad leaves on branching stems. +v is towards the centre of the
 * light well. Keep the walk, comb plates and sight lines over the drop. */
function birdOfParadise(a: Atelier, b: Bay, u: number, y: number, v: number, h: number, r: () => number) {
  for (let j = 0; j < 7; j++) {
    const spin = r() * Math.PI * 2,
      grow = 0.54 + 0.43 * r();
    const base = h * grow,
      reach = (1.1 - grow) * 0.473;
    const U = u + Math.cos(spin) * reach;
    const V = v + Math.sin(spin) * reach;
    const mat = greens[Math.floor(r() * greens.length)];
    const eye = locate(b, U, y + base, V);
    a.tube(locate(b, u, y, v), eye, 0.011, greens[2], 5, 0.006, false);
    const rise = 0.08 + 0.28 * r(),
      curve = 0.095,
      length = 0.17 + 0.14 * r();
    leaf(a, b, U, y + base, V, length, 0.064 + length * 0.13, rise, curve, spin, mat);
    a.tube(
      eye,
      locate(
        b,
        U + Math.cos(spin) * length * 0.5,
        y + base + rise * 0.5 + curve,
        V + Math.sin(spin) * length * 0.5,
      ),
      0.004,
      veins,
      3,
      0.001,
      false,
    );
  }
}

// Low trailing growth conceals the potting mix between the larger crowns.
// Each folded leaf has a ridge, a shaded underside and a lighter tip.
function carpet(a: Atelier, b: Bay, y: number, half: number, r: () => number) {
  const count = Math.round(half * 13);
  for (let j = 0; j < count; j++) {
    const u = ((j + 0.5) / count - 0.5) * (half * 2 - 0.24);
    const z = j % 3 === 0 ? 0.563 : 0.24 + 0.097 * r();
    const h = 0.046 + 0.071 * r();
    const stem = locate(b, u, y, z);
    for (let k = 0; k < 7; k++) {
      const spin = k * 2.4 + 0.8 * r();
      const dx = Math.cos(spin),
        dz = Math.sin(spin),
        length = 0.091 + r() * 0.126;
      const width = 0.033 + r() * 0.024;
      const tip = locate(b, u + dx * length, y + h - 0.092 * r(), z + dz * length);
      const mid = locate(b, u + dx * length * 0.53, y + h + 0.027, z + dz * length * 0.53);
      const rim = (s: number) =>
        locate(b, u + dx * length * 0.53 - dz * width * s, y + h - 0.024, z + dz * length * 0.53 + dx * width * s);
      a.quad(stem, rim(-1), tip, mid, greens[(j + k + 1) % 7]);
      a.quad(stem, mid, tip, rim(1), greens[(j + k) % 7]);
    }
  }
}
function pocket(a: Atelier, b: Bay, y: number, seed: number, body: Skin) {
  const w = b.width,
    r = random(77 + seed * 1849);
  const v = 0.408;
  // Stainless cantilevers return under the rim of the guard.
  for (const f of [-0.37, 0.37]) {
    a.block(b, f * w, y - 0.048, v - 0.137, 0.071, 0.075, 0.707, shoe);
    a.block(b, f * w, y - 0.144, 0.124, 0.071, 0.27, 0.066, shoe);
    a.beam(locate(b, f * w, y - 0.252, 0.152), locate(b, f * w, y - 0.068, v + 0.051), 0.041, 0.042, shoe);
  }
  const core = w * 0.5;
  form(
    a,
    b,
    0,
    y,
    v,
    [
      [0, core - 0.061, 0.223],
      [0.471, core - 0.018, 0.282],
      [0.518, core, 0.299],
      [0.545, core, 0.299],
    ],
    body,
    22,
    0.28,
  );
  form(
    a,
    b,
    0,
    y,
    v,
    [
      [0.506, core + 0.002, 0.301],
      [0.527, core + 0.002, 0.301],
    ],
    shoe,
    22,
    0.28,
    false,
  );
  form(
    a,
    b,
    0,
    y,
    v,
    [
      [0.545, core - 0.026, 0.268],
      [0.553, core - 0.026, 0.268],
    ],
    peat,
    22,
    0.28,
  );
  carpet(a, b, y + 0.553, core, random(756 + seed));
  for (let j = 0; j < 6; j++) {
    const u = w * (j - 2.5) * 0.146;
    const d = v + (0.5 - r()) * 0.213;
    for (let k = 0; k < 9; k++) {
      const spin = (k + r()) * 2.401;
      const height = r() * 0.34;
      leaf(
        a,
        b,
        u,
        y + 0.55,
        d,
        0.146 + r() * 0.089,
        0.038 + r() * 0.021,
        height,
        0.089 + height * 0.17,
        spin,
        greens[(j + k) % greens.length],
      );
    }
    if (j === 2 || j === 4) birdOfParadise(a, b, u, y + 0.548, v, 0.43 + 0.56 * r(), r);
    if (j === 0 || j === 3 || j === 5) {
      for (let k = 0; k < 5; k++) {
        const f = k / 5,
          side = k % 2 === 0 ? 1 : -1;
        leaf(
          a,
          b,
          u + f * 0.038,
          y + 0.82 - f * 0.31,
          v + 0.034 + f * 0.227,
          0.163,
          0.039,
          0.03,
          0.075,
          Math.PI / 2 + side * 0.62,
          greens[(seed + k) % greens.length],
        );
      }
      a.tube(locate(b, u, y + 0.55, v + 0.09), locate(b, u, y + 0.824, v + 0.034), 0.006, greens[2], 4, 0.004);
      a.tube(
        locate(b, u, y + 0.824, v + 0.034),
        locate(b, u + 0.038, y + 0.51, v + 0.261),
        0.004,
        greens[2],
        4,
        0.003,
      );
    }
  }
}
const edges = sides(ATRIUM);
export const brackets = [
  panel(edges[0], -12.739, 0, 2.211),
  panel(edges[0], 5.236, 0, 1.915),
  panel(edges[0], 12.723, 0, 1.581),
  panel(edges[1], 3.876, 0, 2.751),
  panel(edges[3], -3.589, 0, 2.481),
];
export function galleryPlants(a: Atelier, y: number) {
  brackets.forEach((b, i) => pocket(a, b, y, i, enamel));
}
