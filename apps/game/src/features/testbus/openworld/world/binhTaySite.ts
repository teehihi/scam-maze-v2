import { overlapsBinhTayExpansion } from "./binhTayExpansionPlan";

/* Authored hall bounds are shared by the market and the surrounding street scenery. */
export const BINH_TAY = {
  x0: -50.32, x1: -19.86, z0: -151.1, z1: -107.65,
  entry: -136, sideEntrances: [-145, -113],
  court: { x0: -46.38, x1: -27.38, z0: -138.35, z1: -126.15 },
} as const;

/** Closed wholesale bays on the west wall, clear of the public courtyard and entrances. */
export const BINH_TAY_WEST_SHUTTERS = [-148.95, -145.55, -142.15, -138.75, -135.35, -131.95,
  -128.55, -125.15, -121.75, -118.35, -114.95, -111.55] as const;

/** The hall shell and wall-mounted fixtures both use this surveyed section. */
export const BINH_TAY_REAR_WALL = {
  x: BINH_TAY.x0 + 0.22,
  thickness: 0.42,
} as const;

const REAR_WALL_PRE_EXPANSION = -38.32;

/** Keep the paired west shopfronts, clearance and lighting fixed relative to the rear wall. */
export const binhTayWestGalleryX = (x: number) => x + (BINH_TAY.x0 - REAR_WALL_PRE_EXPANSION);

/** Move unpaired rear-side pieces proportionately without enlarging the objects themselves. */
export function binhTayBackX(x: number) {
  const rear = REAR_WALL_PRE_EXPANSION, fixed = BINH_TAY.court.x1;
  return x + (BINH_TAY.x0 - rear) * Math.min(1, Math.max(0, (fixed - x) / (fixed - rear)));
}

export const BINH_TAY_PLANTERS = [binhTayBackX(-33.12), -28.55].flatMap(x =>
  [-127.61, -137.17].map(z => ({x,z})));

 /** Includes the public forecourt and the rooftop/fascia overhangs outside the walls. */
export const BINH_TAY_KEEP_CLEAR = {
  x0: BINH_TAY.x0 - 1.2, x1: -12.56, z0: BINH_TAY.z0 - 1.25, z1: BINH_TAY.z1 + 1.25,
} as const;

type Bounds = { x0: number; x1: number; z0: number; z1: number };

export function overlapsBinhTayParcel(rect: Bounds): boolean {
  const r = BINH_TAY_KEEP_CLEAR;
  return rect.x0 < r.x1 && rect.x1 > r.x0 && rect.z0 < r.z1 && rect.z1 > r.z0;
}

/** Decorative depth blocks have no collision and cannot occupy the hall, its roof or its plaza. */
export function planWestSkyline() {
  return Array.from({ length: 12 }, (_, i) => {
    const z = -175 + i * 19.5;
    const originalX = -29 - (i % 3) * 6;
    const width = 8 + (i % 3) * 2.5;
    const height = 11 + (i % 4) * 3.5;
    const depth = 10;
    const boundsAt = (x: number): Bounds => ({
      x0: x - width / 2, x1: x + width / 2 + .05, // include the applied window façade
      z0: z - depth / 2, z1: z + depth / 2,
    });
    const x = overlapsBinhTayParcel(boundsAt(originalX))
      ? BINH_TAY_KEEP_CLEAR.x0 - width / 2 - .4
      : originalX;
    return { paletteIndex: i, x, z, width, height, depth, bounds: boundsAt(x) };
  }).filter(({ bounds }) => !overlapsBinhTayExpansion(bounds));
}
