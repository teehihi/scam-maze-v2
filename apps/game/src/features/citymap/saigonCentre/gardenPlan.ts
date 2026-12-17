import { borderDistance, clamp, includes, project, side, sides, type Bay, type Ring } from './geometry';
import { LEVELS, TERRACE } from './plan';

export const GARDEN_LEVEL = LEVELS[5];
// A single portal across the public corridor between TRANG and TRÀ MỘC.
// The outer glass wall belongs to the setback below L5. Its other panels
// remain closed, including the return beside the bookstore.
export const gardenGate = side([-45.17, 9.7], [-50.47, 9.7]);
export const gardenOpening = 2.56;
export const gardenFixed = [side([-33, 9.7], [-45.17, 9.7]), side([-50.47, 9.7], [-67.6, 9.7]), LEVELS[6].walls[8]];
export const exposedRail = sides(TERRACE).filter((_, j) => j === 2 || j === 3 || j === 4 || j === 7 || j === 8);

/** The registered visitor plan's Tree Garden wraps the open centre.
 * Follow its two necks and angled south edge, inset from the existing slab.
 * Order from the bookstore, round the court, back along the outer rail. */
export const bed: Ring = [
  [-50.13, 11.06],
  [-50.13, 11.97],
  [-56.73, 11.97],
  [-57.01, 12.11],
  [-57.23, 13.09],
  [-57.5, 13.35],
  [-58.02, 13.39],
  [-62.68, 12.98],
  [-65.39, 12.47],
  [-73.76, 10.49],
  [-75.98, 10.29],
  [-76.74, 10.5],
  [-77.27, 10.92],
  [-77.6, 11.69],
  [-77.71, 13.72],
  [-78.19, 15.09],
  [-79.38, 16.28],
  [-81.32, 17.39],
  [-81.71, 17.88],
  [-87.28, 29.15],
  [-87.21, 29.58],
  [-86.86, 29.8],
  [-71.31, 33.52],
  [-70.81, 33.24],
  [-64.09, 19.25],
  [-63.39, 18.17],
  [-61.84, 16.96],
  [-60.86, 16.62],
  [-59.73, 16.48],
  [-54.55, 16.43],
  [-54.29, 16.68],
  [-54.27, 17.45],
  [-56.27, 17.45],
  [-56.27, 19.35],
  [-61.75, 19.35],
  [-70.09, 36.49],
  [-90.79, 31.95],
  [-77.81, 8.17],
  [-64, 11.06],
];
export const bedEdges = sides(bed);
export const outdoorSeats = [
  [-52.8, 12.495, 3.48, 0.81, 0],
  [-60.94, 16.12, 2.75, 0.804, 2.951592653589793],
  [-73.88, 11.37, 3.311, 0.807, 0.234],
  [-82.78, 21.58, 3.508, 0.82, -1.11],
  [-82.16, 30.18, 2.962, 0.798, -2.906],
  [-70.04, 30.15, 3.8, 0.84, 2.019],
  [-65.72, 21.24, 3.42, 0.828, 2.019],
].map(([x, z, width, depth, angle]) => ({
  b: { x, z, dx: Math.cos(angle), dz: Math.sin(angle), width } as Bay,
  depth,
}));

/** Block static hardscape even when only the distant building is live. */
export function gardenBoundary(x: number, z: number, r: number) {
  if (x > -32 + r || z < 5 - r) return false;
  if (gardenFixed.some((b) => borderDistance(b, x, z) < r + 0.086)) return true;
  if (x > -44 || z < 7) return false;
  return includes(bed, x, z) || bedEdges.some((b) => borderDistance(b, x, z) < r + 0.049);
}

export function makeGardenGate() {
  let amount = 0;
  return {
    get amount() {
      return amount;
    },
    step(dt: number, x: number, y: number, z: number) {
      const [u, v] = project(gardenGate, x, z);
      const active =
        Math.abs(y - GARDEN_LEVEL.y) < 0.94 && Math.abs(u) < gardenOpening * 0.5 + 1.14 && Math.abs(v) < 4.28;
      amount = clamp(amount + (active ? 1.68 : -1.06) * dt);
    },
    blocked(x: number, z: number, r: number, saving: boolean) {
      const [u, v] = project(gardenGate, x, z);
      if (Math.abs(v) > r + 0.114 || Math.abs(u) > gardenGate.width / 2 + r + 0.03) return false;
      // An unloaded scene restores with the leaves closed. Keep the
      // threshold clear of checkpoints even while the player can pass.
      return saving || Math.abs(u) + r + 0.036 >= (amount * gardenOpening) / 2;
    },
  };
}

// Retain the lease envelope and all six tea fittings. Return the glazed
// corner along the diagonal on the visitor plan so the path past the
// clothing hall no longer narrows to 0.69 m before capsule clearance.
export const teaFloor: Ring = [
  [-45.17, 2.12],
  [-36.26, 2.12],
  [-33.86, 7.94],
  [-33.86, 9.33],
  [-45.17, 9.33],
];
export const teaReturn = side([-36.26, 2.243], [-33.923, 7.94]);
export const teaFascia = side(teaFloor[0], teaFloor[1]);
