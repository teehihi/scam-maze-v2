import { LTT_EAST_LANDING, LTT_EAST_ZEBRAS } from "../simulation/lttMidblockCrossing";
import { SURVEY } from "../simulation/survey462";

export type RoadMirrorRegion = {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  eastWest?: boolean;
  surfaceY: number;
  /** The pilot only captures the nearby authored boulevard chunk. */
  pilot?: true;
};

export const SURVEY_ROAD_MIRROR: RoadMirrorRegion = {
  id: "ly-thai-to",
  x: -SURVEY.width / 2,
  z: -52,
  width: SURVEY.width - 0.08,
  length: 300,
  surfaceY: 0.011,
};

/** Contained in the actual authored asphalt before the Hải Triều intersection.
 * Do not infer asphalt from a street-name label: near the cross streets a wide
 * rectangle would put reflection geometry on the sidewalk. */
export const BOULEVARD_ROAD_MIRRORS: readonly RoadMirrorRegion[] = LTT_EAST_ZEBRAS.map(({ id, z }) => ({
  id,
  x: 32,
  z,
  width: 2 * LTT_EAST_LANDING.roadHalfWidth - 0.08,
  length: 32,
  eastWest: true,
  surfaceY: 0.011,
  pilot: true,
}));

/** Cache tag on authored near/LOD chunks, not on the entire district. */
export const ROAD_MIRROR_BOULEVARD_GROUP = "saigon-wet-road-east-boulevards";

function distanceOutside(region: RoadMirrorRegion, x: number, z: number) {
  const halfX = (region.eastWest ? region.length : region.width) / 2;
  const halfZ = (region.eastWest ? region.width : region.length) / 2;
  return Math.max(0, Math.abs(x - region.x) - halfX, Math.abs(z - region.z) - halfZ);
}

/** One owner for the shared target, with an exit margin so the pass does not
 * flap outdoors at the edge of a wet corridor. */
export function selectRoadMirror(
  x: number,
  z: number,
  previous: RoadMirrorRegion | undefined,
  allowPilot: boolean,
): RoadMirrorRegion | undefined {
  if (previous && (!previous.pilot || allowPilot) &&
      distanceOutside(previous, x, z) <= (previous.pilot ? 7 : 13)) return previous;
  if (distanceOutside(SURVEY_ROAD_MIRROR, x, z) <= 9) return SURVEY_ROAD_MIRROR;
  if (allowPilot) {
    for (const region of BOULEVARD_ROAD_MIRRORS) {
      if (distanceOutside(region, x, z) <= 4) return region;
    }
  }
}

export function roadMirrorEnabled(
  suppressed: boolean, enabled: boolean, tier: "low" | "medium" | "high" | undefined,
  wetness: number, cameraY: number,
) {
  return !suppressed && enabled && tier !== "low" && wetness > 0.08 && cameraY > 0.03;
}
