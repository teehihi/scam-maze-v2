import type { DraftCityPlan } from "../../../citymap/draftCityPlan";
import { resolveDraftProp } from "../../../citymap/draftGameProps";
import { BOARDING_GATE } from "./boardingHouseGate";
import { HY3D_BOARDING_GATE } from "./boardingHouseGateHy3d";

export const ALEX_ALLEY_WALL = { x: 8.85, width: 8.6, depth: 0.14, northZ: -12.475, southZ: -10.025 } as const;
const ACCESS_START_X = 4.8;
const ACCESS_END_X = 13.5;

export function boardingAlleyLayout(plan: DraftCityPlan | undefined) {
  const { x, northZ, southZ, depth } = ALEX_ALLEY_WALL;
  const north = resolveDraftProp(plan, "alex-alley", "alley-wall", x, northZ);
  const south = resolveDraftProp(plan, "alex-alley", "alley-wall", x, southZ);
  if ((!north && !south) || (north && !north.after) || (south && !south.after)) return undefined;
  const northPoint = north?.after?.points[0] ?? [x, northZ];
  const southPoint = south?.after?.points[0] ?? [x, southZ];
  const z0 = northPoint[1] + depth / 2;
  const z1 = southPoint[1] - depth / 2;
  const width = z1 - z0;
  if (width < 1.4 || width > 5 || (north?.after?.propAngle ?? 0) % 180 || (south?.after?.propAngle ?? 0) % 180)
    return undefined;
  const z = (z0 + z1) / 2;
  return {
    z0, z1, z, width, x0: ACCESS_START_X, x1: ACCESS_END_X,
    gate: {
      x: BOARDING_GATE.x, z, halfOpening: width / 2 * HY3D_BOARDING_GATE.hingeWidth / HY3D_BOARDING_GATE.sourceHalfFrameWidth,
    },
    includes: (px: number, pz: number) => px >= ACCESS_START_X && px <= ACCESS_END_X && pz >= z0 && pz <= z1,
  };
}
