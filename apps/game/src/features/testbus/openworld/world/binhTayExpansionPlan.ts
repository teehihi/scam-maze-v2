/** Surveyed from the reviewed market block: meters, with x east and z south. The
 * southeast edge steps in to retain the existing houses fronting Lý Thái Tổ.
 * The two public cross streets and the outside Nguyễn Trãi row are not market. */
export const BINH_TAY_EXPANSION_PARCELS = [
  { x0: -78.35, x1: -20, z0: -167.95, z1: -104.05 },
  { x0: -78.35, x1: -23.6, z0: -104.05, z1: -68.0 },
  { x0: -78.35, x1: -26.7, z0: -68.0, z1: -34.38 },
] as const;

type Rect = { x0: number; x1: number; z0: number; z1: number };

export const BINH_TAY_EXPANSION_LABEL = { x: -49, z: -100.3 } as const;

export const BINH_TAY_EXPANSION_WINGS = {
  west: { x0: -76.4, x1: -59.55, z0: -158.25, z1: -109.4 },
  south: { x0: -76.4, x1: -45.25, z0: -76.3, z1: -37.25 },
  canopy: { x0: -37.6, x1: -30.6, z0: -91.1, z1: -49.72 },
} as const;
export const BINH_TAY_TON_THAT_TUNG_ENTRY = { x: -61.45, half: 2.1 } as const;
// Table positions for the two parallel indoor rows, inset from the side
// walls. The signed central entrance/spine remains untouched.
export const BINH_TAY_SOUTH_TRADE_ROWS = { housewares: -64.98, dry: -57.75 } as const;
export const BINH_TAY_SOUTH_HALL_ENTRY = { x: -39.45, half: 1.63 } as const;

export function overlapsBinhTayExpansion(r: Rect) {
  return BINH_TAY_EXPANSION_PARCELS.some(p =>
    r.x0 < p.x1 && r.x1 > p.x0 && r.z0 < p.z1 && r.z1 > p.z0);
}
