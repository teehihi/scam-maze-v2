import { CURB_HEIGHT } from "../simulation/boarding";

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

// Reviewed v2 footprint, inspired by Bình Tây's roofed galleries around open
// courts. This is the fictional map layout, not a claim about real stall locations.
export const BINH_TAY_INFILL = {
  north: { x0:-70.6, x1:-27, z0:-165.15, z1:-154.5 },
  northLink: { x0:-49.7, x1:-43.7, z0:-154.5, z1:-150.7 },
  westLink: { x0:-59.5, x1:-50.35, z0:-148.7, z1:-141.3 },
  west: { x0:-69.3, x1:-60.05, z0:-106.9, z1:-77 },
  hallLink: { x0:-42, x1:-34.5, z0:-107.5, z1:-91.1 },
  east: { x0:-44.95, x1:-37.62, z0:-91, z1:-50.5 },
  south: { x0:-44.95, x1:-31.2, z0:-50.4, z1:-38 },
} as const;
export const BINH_TAY_NEW_COURT = { x0:-59.4, x1:-45.1, z0:-101.9, z1:-81.3 } as const;
export const BINH_TAY_ANNEX_EAST_PASSAGE = { z0:-47.5, z1:-43.8 } as const;

export function overlapsBinhTayExpansion(r: Rect) {
  return BINH_TAY_EXPANSION_PARCELS.some(p =>
    r.x0 < p.x1 && r.x1 > p.x0 && r.z0 < p.z1 && r.z1 > p.z0);
}


// Match the existing main hall's terrazzo at the new connection. The receiving
// sidewalk is at curb height, so the entry only needs a gentle 11 mm transition.
export const BINH_TAY_ANNEX_DATUM = CURB_HEIGHT + .011;
export const BINH_TAY_ENTRY_BLEND_Z=BINH_TAY_EXPANSION_PARCELS[2].z1-.75;
export const BINH_TAY_MARKET_LINKS = [
  { x0: BINH_TAY_EXPANSION_WINGS.south.x1, x1: BINH_TAY_INFILL.south.x0,
    z0: BINH_TAY_ANNEX_EAST_PASSAGE.z0, z1: BINH_TAY_ANNEX_EAST_PASSAGE.z1 },
  { x0: BINH_TAY_SOUTH_HALL_ENTRY.x - BINH_TAY_SOUTH_HALL_ENTRY.half,
    x1: BINH_TAY_SOUTH_HALL_ENTRY.x + BINH_TAY_SOUTH_HALL_ENTRY.half,
    z0: -107.65, z1: BINH_TAY_INFILL.hallLink.z0 },
] as const;
export const BINH_TAY_ANNEX_INDOORS = [
  BINH_TAY_EXPANSION_WINGS.south, BINH_TAY_EXPANSION_WINGS.west,
  ...Object.values(BINH_TAY_INFILL), ...BINH_TAY_MARKET_LINKS,
];

export function binhTayAnnexWalkY(x:number,z:number) {
  if (!BINH_TAY_EXPANSION_PARCELS.some(p => x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1)) return;
  return binhTayAnnexProfileY(z);
}

export function binhTayAnnexProfileY(z:number) {
  const edge=BINH_TAY_EXPANSION_PARCELS[2].z1;
  const southEntryMix=Math.max(0,Math.min(1,(edge-z)/(edge-BINH_TAY_ENTRY_BLEND_Z)));
  return CURB_HEIGHT + (BINH_TAY_ANNEX_DATUM-CURB_HEIGHT)*southEntryMix;
}

/** Split along shared boundaries, without stacking outdoor slabs under the hall or court. */
export function subtractMarketFloor(r:Rect, cut:Rect):Rect[] {
  const x0=Math.max(r.x0,cut.x0),x1=Math.min(r.x1,cut.x1);
  const z0=Math.max(r.z0,cut.z0),z1=Math.min(r.z1,cut.z1);
  if(x0>=x1 || z0>=z1) return [r];
  return [
    {x0:r.x0,x1:x0,z0:r.z0,z1:r.z1}, {x0:x1,x1:r.x1,z0:r.z0,z1:r.z1},
    {x0,x1,z0:r.z0,z1:z0}, {x0,x1,z0:z1,z1:r.z1},
  ].filter(p=>p.x1-p.x0>1e-6 && p.z1-p.z0>1e-6);
}

/** Visible ground finishes for the annex only. The original hall owns its floor. */
export function binhTaySurfacePlan(oldHall:Rect) {
  const plans = [
    {...BINH_TAY_NEW_COURT, finish:1},
    ...BINH_TAY_ANNEX_INDOORS.map(r=>({...r,finish:2})),
    {...BINH_TAY_EXPANSION_WINGS.canopy,finish:3},
    ...BINH_TAY_EXPANSION_PARCELS.map(r=>({...r,finish:4})),
  ];
  const placed: (Rect & {finish:number})[]=[];
  for(const {finish,...bounds} of plans) {
    const clipped=[oldHall,...placed].reduce<Rect[]>((areas,cut)=>areas.flatMap(r=>subtractMarketFloor(r,cut)),[bounds]);
    placed.push(...clipped.flatMap(r=>r.z0<BINH_TAY_ENTRY_BLEND_Z && r.z1>BINH_TAY_ENTRY_BLEND_Z ?
      [{...r,z1:BINH_TAY_ENTRY_BLEND_Z,finish},{...r,z0:BINH_TAY_ENTRY_BLEND_Z,finish}] : [{...r,finish}]));
  }
  return placed;
}
