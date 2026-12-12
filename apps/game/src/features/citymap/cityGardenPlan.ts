import type { CityBuilding } from "./cityGen";

const BRIDGE_SHAFTS: Readonly<Record<string, readonly [number, number]>> = {
  "bd-3694": [536.61, -373.50],
  "bd-3709": [560.49, -353.84],
  "bd-3697": [566.05, -373.68],
  "bd-3699": [588.87, -373.62],
  "bd-3713": [604.99, -353.97],
};

export type CityGardenSlot = {
  id: string;
  x: number;
  z: number;
  baseY: number;
  topY: number;
  width: number;
  depth: number;
};

export function matchCityGardenShaft(lot: CityBuilding, x: number, z: number) {
  if (lot.anchor || lot.walkable || lot.poi || lot.district !== "thanh-my-tay" ||
      x < lot.x0 || x > lot.x1 || z < lot.z0 || z > lot.z1) return false;
  const target = Object.hasOwn(BRIDGE_SHAFTS, lot.id) ? BRIDGE_SHAFTS[lot.id] : undefined;
  return target !== undefined && Math.hypot(target[0] - x, target[1] - z) < .22;
}
