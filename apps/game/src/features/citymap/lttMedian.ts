import { crossingGeometry } from "../map-editor/crosswalk";
import type { Feature } from "../map-editor/types";
import { ROAD_WIDTH } from "../testbus/openworld/simulation/boarding";
import { DISTRICT_START } from "../testbus/openworld/simulation/q10-plan";
import { LTT_EAST_LANDING, LTT_EAST_ZEBRAS } from "../testbus/openworld/simulation/lttMidblockCrossing";
import { MARKET_WEST_MOUTHS } from "../testbus/openworld/world/lttMarketMouths";
import { THD_LINK_HALF, THD_LINK_Z } from "../testbus/openworld/world/tranHungDaoLink";
import { crossingCorridorCuts } from "./cityRoadFurnitureClearance";

export const LTT_MEDIAN_X = -ROAD_WIDTH / 2;
const start = DISTRICT_START, end = 99;

/** Editor and game share the same fence runs. Reserve the actual junction mouths
 * independently of paint: moving or deleting a zebra must not close a vehicle turn. */
export function lttMedianSpans(features: readonly Feature[]): [number, number][] {
  const gaps: [number,number][] = [];
  for (const {z,widthM} of [
    ...LTT_EAST_ZEBRAS.map(({z})=>({z,widthM:LTT_EAST_LANDING.roadHalfWidth*2})),
    ...MARKET_WEST_MOUTHS, {z:THD_LINK_Z,widthM:THD_LINK_HALF*2},
  ]) gaps.push([z-widthM/2-.9,z+widthM/2+.9]);
  for (const [from,to] of crossingCorridorCuts(crossingGeometry(features),
    {x:LTT_MEDIAN_X,z:start},0,1,end-start)) gaps.push([start+from,start+to]);

  // Do not leave a free-standing stub between a crosswalk and the adjacent opening.
  const runs: [number,number][]=[];
  let cursor=start;
  for (const [lo,hi] of gaps.sort(([a],[b])=>a-b)) {
    if(lo-cursor>=2.5) runs.push([cursor,lo]);
    cursor=Math.max(cursor,hi);
  }
  if(end-cursor>=2.5) runs.push([cursor,end]);
  return runs;
}
