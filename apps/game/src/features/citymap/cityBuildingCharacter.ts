import type { CityBuilding } from "./cityGen";

/** 0 preserves the authored landmark skin; the other cells stay shared across a tower's setbacks. */
export type TowerFinish = 0 | 1 | 2 | 3;
export function towerFinishFor(klass: string, variation: number): Exclude<TowerFinish, 0> {
  if (klass === "corporate") return variation < .72 ? 1 : 3;
  if (klass === "residential" || klass === "market") return variation < .8 ? 2 : 3;
  return variation < .28 ? 1 : variation < .56 ? 2 : 3;
}

const HOUSE_KINDS = new Set(["house","room","boarding","shop","food","cafe","laundry"]);
/** Only dress ordinary sidewalk lots. Anchors, mission venues, service courts and markets keep their own art. */
export function isCityTubeHouse(b: CityBuilding, height: number): boolean {
  if (!/^bd-\d+$/.test(b.id) || b.anchor || b.poi || b.walkable ||
    b.on === "court" || b.on === "anchor" || !HOUSE_KINDS.has(b.kind)) return false;
  const w = b.x1 - b.x0, d = b.z1 - b.z0;
  const frontage = b.facing === "s" || b.facing === "n" ? w : d;
  const depth = b.facing === "s" || b.facing === "n" ? d : w;
  return height >= 5.3 && height <= 18 && frontage >= 3.2 && frontage <= 17 &&
    depth >= frontage * .68 && depth <= 30;
}
