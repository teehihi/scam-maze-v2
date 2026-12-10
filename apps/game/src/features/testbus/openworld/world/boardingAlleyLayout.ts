import type { DraftCityPlan } from "../../../citymap/draftCityPlan";
import { resolveDraftProp } from "../../../citymap/draftGameProps";
import { BOARDING_GATE } from "./boardingHouseGate";
import { HY3D_BOARDING_GATE } from "./boardingHouseGateHy3d";

export const ALEX_ALLEY_WALL = { x: 8.85, width: 8.6, depth: 0.14, northZ: -12.475, southZ: -10.025 } as const;
const ACCESS_START_X = 4.8;
const ACCESS_END_X = 13.5;

// The north party wall meets the courtyard wall just past the gate axis.
// Continuing the slab beyond that junction pinches the existing stair landing.
const STAIR_SIDE_WALL_INNER_END = BOARDING_GATE.x + .10;

export function alexAlleyWallSpan(centerX: number, width: number, clearStairLanding: boolean) {
  const x0 = centerX - width / 2;
  const uncutX1 = centerX + width / 2;
  const x1 = clearStairLanding && STAIR_SIDE_WALL_INNER_END > x0
    ? Math.min(uncutX1, STAIR_SIDE_WALL_INNER_END) : uncutX1;
  return { x: (x0 + x1) / 2, width: x1 - x0, x0, x1 };
}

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
