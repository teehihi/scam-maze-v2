import type { City, CityRect, CityStreet } from "./cityGen";
import { BINH_TAY_EXPANSION_PARCELS, overlapsBinhTayExpansion } from "../testbus/openworld/world/binhTayExpansionPlan";
import { BINH_TAY_KEEP_CLEAR } from "../testbus/openworld/world/binhTaySite";

export const BINH_TAY_REAR_ALLEY_ID = "hem-v--41--104-3";
export const BINH_TAY_REAR_BYPASS_X = -55.65;
const CROSSING_ID = "hem-h--41--104-3";
const overlaps = (a:CityRect,b:CityRect) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;

/** Clear the reviewed market precinct and retain the existing public street mouths. */
export function planBinhTayRearAisle(city:Pick<City,"streets"|"buildings"|"props"|"pois">) {
  const alley = city.streets.find(s=>s.id===BINH_TAY_REAR_ALLEY_ID);
  const crossing = city.streets.find(s=>s.id===CROSSING_ID);
  if (alley?.points.length!==2 || crossing?.points.length!==2 || alley.klass!=="alley") return;
  const [a,b]=alley.points;
  const z=crossing.points[0][1];
  if (Math.abs(a[0]-b[0])>.01 || a[1]>-169 || b[1]<z || z < -105 || z > -103) return;
  const rear:CityStreet={...alley,pedestrianOnly:true,name:"Lối đi Chợ Bình Tây",points:[a,[a[0],-166],[BINH_TAY_REAR_BYPASS_X,-155],[BINH_TAY_REAR_BYPASS_X,z]]};
  const north:CityStreet={...rear,id:alley.id+"-north",points:[[a[0],z],b]};
  const westBoundary = BINH_TAY_EXPANSION_PARCELS[0].x0;
  const strip={x0:BINH_TAY_REAR_BYPASS_X-2.45,x1:a[0]+1.8,z0:-168,z1:z-0.15};
  const protectedPois = new Set(city.pois.filter(p => p.tier === "venue").map(p => p.id));
  const retiredPoiIds = new Set<string>();
  const buildings = city.buildings.filter(b => {
    // These are generated infill lots in the reviewed clearance, not real locations or story venues.
    if (b.anchor || b.walkable || (b.poi && protectedPois.has(b.poi))) return true;
    const oldHallClearance = !b.poi && (overlaps(b, strip) || overlaps(b, BINH_TAY_KEEP_CLEAR));
    if (!oldHallClearance && !overlapsBinhTayExpansion(b)) return true;
    if (b.poi) retiredPoiIds.add(b.poi);
    return false;
  });
  const pois = city.pois.filter(p => !retiredPoiIds.has(p.id));
  const crossWalk:CityStreet={...crossing, id:crossing.id+"-market-walk", pedestrianOnly:true,
    name:"Lối ngang Chợ Bình Tây",points:[[westBoundary,z],crossing.points[1]]};
  const crossStreet:CityStreet={...crossing,points:[crossing.points[0],[westBoundary,z]]};
  const props=city.props.filter(p=>p.streetId !== alley.id || p.z<-168 || p.z>=z)
    .filter(p => {
      const footprint = {x0:p.x-.45,x1:p.x+.45,z0:p.z-.45,z1:p.z+.45};
      return ![strip,BINH_TAY_KEEP_CLEAR].some(r=>overlaps(r,footprint)) && !overlapsBinhTayExpansion(footprint);
    })
    .map(p=>p.streetId===alley.id&&p.z>=z?{...p,streetId:north.id}:p);
  return {streets:city.streets.flatMap(s=>s===alley?[rear,north]:s===crossing?[crossStreet,crossWalk]:[s]),buildings,props,pois};
}
