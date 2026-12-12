import type { CityBuilding, CityRect } from "./cityGen";
import { ROUTE_AUTHORED_HOUSES, ROUTE_GENERATED_HOUSES, type RouteHouseModel } from "./mainRouteHousePlan";
import { footprintBounds, type DraftEdit } from "./draftCityPlan";
import type { CitySurface } from "./citySurface";
import { AUTHORED_LOT_RESERVATIONS, Q10_POCKET_PARK } from "./cityAuthoredSiteBounds";
import { PASTEUR_HOUSE_KIT, type PasteurHouseAsset } from "./pasteurHouseKitPlan";

export type CityBuildingAssetId = "saigon-loggia" | "saigon-limestone-office" | "modern-villa" | `pasteur-${PasteurHouseAsset}` | `route-${RouteHouseModel}`;

// Optical swaps only: the VinFast/petrol corridor, the public side of
// Sông Xanh. Match reviewed
// coordinates instead of grabbing an arbitrary nearby lot after a map edit.
export const MISSION_HOUSE_SITES = [
  { street: "Đường 3/2 · nối dài về phía đông", lots: [
    { asset: "modern-villa", x: 154.442, z: -93.393, facing: "s", kind: "room", height: 11 },
    { asset: "saigon-loggia", x: 198.647, z: -58.599, facing: "n", kind: "kho", height: 13.2 },
  ] },
  { street: "Đường 3/2 · nối dài về phía đông", lots: [
    { asset: "modern-villa", x: 228.130, z: -58.601, facing: "n", kind: "house", height: 11 },
    { asset: "modern-villa", x: 236.312, z: -58.723, facing: "n", kind: "house", height: 11 },
  ] },
  { street: "Calmette", lots: [
    { asset: "saigon-limestone-office", x: 203.044, z: -2.766, facing: "s", kind: "room", height: 18 },
    { asset: "saigon-limestone-office", x: 202.414, z: -2.945, facing: "s", kind: "kho", height: 18 },
  ] },
] as const;

export type CityBuildingAssetSlot = {
  asset: CityBuildingAssetId;
  building: CityBuilding;
  width: number;
  depth: number;
  maxHeight: number;
  yaw: number;
  baseY?: number;
  addition?: boolean;
};

const YAW = { e: Math.PI / 2, w: -Math.PI / 2, n: Math.PI, s: 0 };
const overlaps = (a: CityRect, b: CityRect) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;

export function selectMissionHouseSlots(
  buildings: readonly CityBuilding[],
  surface: Pick<CitySurface, "intersectsReservation">,
  additionalReserved: readonly CityRect[] = [],
): CityBuildingAssetSlot[] {
  const reserved = [...AUTHORED_LOT_RESERVATIONS, Q10_POCKET_PARK, ...additionalReserved];
  return MISSION_HOUSE_SITES.flatMap(({ street, lots }) => {
    for (const site of lots) {
      const matches = buildings.filter(b =>
        !b.walkable && !b.anchor && !b.poi && !b.shuttered && b.on === "street" &&
        b.kind === site.kind && b.facing === site.facing && b.street === street &&
        Math.abs((b.x0 + b.x1) / 2 - site.x) < .08 && Math.abs((b.z0 + b.z1) / 2 - site.z) < .08 &&
        !surface.intersectsReservation(b) && !reserved.some(r => overlaps(b, r)),
      );
      if (matches.length !== 1) continue;
      const building = matches[0];
      const w = building.x1 - building.x0, d = building.z1 - building.z0;
      const alongX = building.facing === "n" || building.facing === "s";
      return [{ asset: site.asset, building, width: alongX ? w : d, depth: alongX ? d : w,
        maxHeight: Math.min(site.height, building.heightM), yaw: YAW[building.facing] }];
    }
    return [];
  });
}

// An optical swap only. Match the generated ID AND the observed footprint, scale,
// orientation and safe building category; do not silently move to a different lot.
const EDITOR_ANGLE = { e: 90, w: 270, n: 0, s: 180 } as const;
const FIT_EPSILON = .001;
export function selectPasteurHouseKitSlots(
  buildings: readonly CityBuilding[],
  surface: Pick<CitySurface, "intersectsReservation">,
  additionalReserved: readonly CityRect[] = [],
): CityBuildingAssetSlot[] {
  const reserved = [...AUTHORED_LOT_RESERVATIONS, Q10_POCKET_PARK, ...additionalReserved];
  const plans = new Map(PASTEUR_HOUSE_KIT.map(lot => [lot.id, lot]));
  return buildings.flatMap(building => {
    const plan = plans.get(building.id);
    if (!plan || building.walkable || building.anchor || building.poi || building.shuttered ||
        (building.kind !== "house" && building.kind !== "kho" && building.kind !== "room") ||
        EDITOR_ANGLE[building.facing] !== plan.editorAngle ||
        reserved.some(r => overlaps(building, r)) || surface.intersectsReservation(building)) return [];
    const frontAlongX = building.facing === "n" || building.facing === "s";
    const w = building.x1 - building.x0, d = building.z1 - building.z0;
    const width = frontAlongX ? w : d, depth = frontAlongX ? d : w;
    if ([
      (building.x0 + building.x1) / 2 - plan.x, (building.z0 + building.z1) / 2 - plan.z,
      width - plan.width, depth - plan.depth, building.heightM - plan.height,
    ].some(delta => !Number.isFinite(delta) || Math.abs(delta) > FIT_EPSILON)) return [];
    return [{ asset: `pasteur-${plan.asset}` as const, building, width, depth, maxHeight: building.heightM,
      yaw: YAW[building.facing] }];
  });
}

// Only the anonymous east curb opposite Bình Tây's approach; never the hall,
// forecourt, stop or a surveyed storefront. Preserve the entire original AABB.
export function planNativeMarketHouse(z: number, side: number, footprint: CityRect, height: number): CityBuildingAssetSlot | undefined {
  if (side !== 1 || Math.abs(z + 129.57) > .05 || height < 10.24) return;
  const building: CityBuilding = { ...footprint, id: `native-market-house:${z.toFixed(2)}`, district: "native-market-approach",
    kind: "house", on: "street", street: "Lý Thái Tổ · Bus 06", facing: "w", heightM: height, floors: Math.round(height / 3.3) };
  return { asset: "saigon-loggia", building, width: footprint.z1-footprint.z0, depth: footprint.x1-footprint.x0,
    maxHeight: height, yaw: -Math.PI/2, baseY: .15 };
}

// Behind both rescue bikes, between the existing Phở 24 and GS36 towers.
// The entire board is more than eight metres inland from the work spot.
export const LONG_Q9_BACKFILL = { x0:87.25, x1:92.65, z0:-59.2, z1:-50.1 } as const;
export function planLongQ9Backfill(
  surface: Pick<CitySurface,"onSurface">,
  blockers: readonly CityRect[],
): CityBuildingAssetSlot | undefined {
  const rect = LONG_Q9_BACKFILL;
  // Regular spacing includes both edges; reject rather than pinch a path
  // if later urban changes introduce road, pavement, or another footprint.
  if (blockers.some(r => overlaps(rect,r))) return;
  const xs = Math.ceil((rect.x1-rect.x0)*2), zs = Math.ceil((rect.z1-rect.z0)*2);
  for (let i=0;i<=xs;i++) for (let j=0;j<=zs;j++) {
    const x = rect.x0 + (rect.x1-rect.x0)*i/xs, z = rect.z0 + (rect.z1-rect.z0)*j/zs;
    if (surface.onSurface(x,z) || surface.onSurface(x,z,"sidewalk")) return;
  }
  const building: CityBuilding = { ...rect, id: "long-q9-rescue-backdrop", district: "native-d32-frontage",
    kind:"house", on:"street", street:"Đường 3/2", facing:"n", heightM:12, floors:3 };
  return { asset:"saigon-loggia", building, width:rect.x1-rect.x0, depth:rect.z1-rect.z0,
    maxHeight:building.heightM, yaw:Math.PI, addition:true };
}

const routeById = new Map(ROUTE_GENERATED_HOUSES.map(lot => [lot.id, lot]));
const close = (a: number, b: number) => Math.abs(a - b) < FIT_EPSILON;

export function selectMainRouteHouseSlots(
  buildings: readonly CityBuilding[],
  surface: Pick<CitySurface, "intersectsReservation">,
  protectedRects: readonly CityRect[],
  draftEdits: readonly DraftEdit[],
): CityBuildingAssetSlot[] {
  const authoredIds = new Set(draftEdits.map(edit => edit.id));
  return buildings.flatMap(building => {
    const lot = routeById.get(building.id);
    if (!lot || authoredIds.has(`building:${building.id}`) || building.street !== lot.street ||
      building.facing !== lot.facing || building.walkable || building.anchor || building.poi || building.shuttered ||
      building.on !== (lot.on ?? "street") || !["house", "room", "kho"].includes(building.kind)) return [];
    const alongX = building.facing === "n" || building.facing === "s";
    const dx = building.x1 - building.x0, dz = building.z1 - building.z0;
    const width = alongX ? dx : dz, depth = alongX ? dz : dx;
    if (!close(width, lot.width) || !close(depth, lot.depth) || !close(building.heightM, lot.height) ||
      !close((building.x0 + building.x1) / 2, lot.x) || !close((building.z0 + building.z1) / 2, lot.z) ||
      surface.intersectsReservation(building) || protectedRects.some(rect => overlaps(rect, building))) return [];
    return [{ asset: `route-${lot.asset}` as const, building, width, depth, maxHeight: lot.visualHeight ?? building.heightM, yaw: YAW[building.facing] }];
  });
}

export function planAuthoredMainRouteHouse(
  footprint: CityRect, height: number, facing: "n" | "s", edit: DraftEdit | undefined,
): CityBuildingAssetSlot | undefined {
  if (!edit?.before || !edit.after || edit.before.kind !== "building" || edit.after.kind !== "building" ||
    edit.after.geometry !== "polygon" || edit.after.houseType || edit.after.houseAngle !== undefined ||
    edit.after.height !== edit.before.height) return;
  const lot = ROUTE_AUTHORED_HOUSES.find(site => site.id === edit.id);
  if (!lot || lot.facing !== facing || !close(height, lot.height) ||
    !close((footprint.x0 + footprint.x1) / 2, lot.x) || !close((footprint.z0 + footprint.z1) / 2, lot.z) ||
    !close(footprint.x1 - footprint.x0, lot.width) || !close(footprint.z1 - footprint.z0, lot.depth)) return;
  const before = footprintBounds(edit.before.points), after = footprintBounds(edit.after.points);
  if (!close(footprint.x0, before.x0) || !close(footprint.x1, before.x1) ||
    !close(footprint.z0, before.z0) || !close(footprint.z1, before.z1)) return;
  const width = after.x1 - after.x0, depth = after.z1 - after.z0;
  if (!close(width, lot.width) || !close(depth, lot.depth)) return;
  const dx = after.x0 - before.x0, dz = after.z0 - before.z0;
  if (edit.before.points.length !== 4 || edit.after.points.length !== 4 ||
    !edit.before.points.every(([x, z]) => edit.after!.points.some(([u, v]) => close(x + dx, u) && close(z + dz, v)))) return;
  const building: CityBuilding = { ...after, id: lot.id, street: lot.street, kind: "house", district: "native-d32-frontage",
    on: "street", facing, heightM: height, floors: Math.round(height / 3.3) };
  return { asset: `route-${lot.asset}`, building, width, depth, maxHeight: height, yaw: YAW[facing], baseY: 0 };
}
