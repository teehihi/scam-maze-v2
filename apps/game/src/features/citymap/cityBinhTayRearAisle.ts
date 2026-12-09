import type { City, CityRect, CityStreet } from "./cityGen";
import { BINH_TAY_KEEP_CLEAR } from "../testbus/openworld/world/binhTaySite";

export const BINH_TAY_REAR_ALLEY_ID = "hem-v--41--104-3";
export const BINH_TAY_REAR_BYPASS_X = -55.65;
const CROSSING_ID = "hem-h--41--104-3";
const overlaps = (a:CityRect,b:CityRect) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;

/** Clear only the generated service strip and connect the moved alley to the same cross alley. */
export function planBinhTayRearAisle(city:Pick<City,"streets"|"buildings"|"props">) {
  const alley = city.streets.find(s=>s.id===BINH_TAY_REAR_ALLEY_ID);
  const crossing = city.streets.find(s=>s.id===CROSSING_ID);
  if (alley?.points.length!==2 || crossing?.points.length!==2 || alley.klass!=="alley") return;
  const [a,b]=alley.points;
  const z=crossing.points[0][1];
  if (Math.abs(a[0]-b[0])>.01 || a[1]>-169 || b[1]<z || z < -105 || z > -103) return;
  const rear:CityStreet={...alley,points:[a,[a[0],-166],[BINH_TAY_REAR_BYPASS_X,-155],[BINH_TAY_REAR_BYPASS_X,z]]};
  const north:CityStreet={...alley,id:alley.id+"-north",points:[[a[0],z],b]};
  const strip={x0:BINH_TAY_REAR_BYPASS_X-2.45,x1:a[0]+1.8,z0:-168,z1:z-0.15};
  const buildings=city.buildings.filter(b=> b.anchor || b.poi || b.walkable ||
    !(overlaps(b,strip)||overlaps(b,BINH_TAY_KEEP_CLEAR)));
  const props=city.props.filter(p=>p.streetId !== alley.id || p.z<-168 || p.z>=z)
    .filter(p=> ![strip,BINH_TAY_KEEP_CLEAR].some(r=> overlaps(r,{x0:p.x-.45,x1:p.x+.45,z0:p.z-.45,z1:p.z+.45})))
    .map(p=>p.streetId===alley.id&&p.z>=z?{...p,streetId:north.id}:p);
  return {streets:city.streets.flatMap(s=>s===alley?[rear,north]:[s]),buildings,props};
}
