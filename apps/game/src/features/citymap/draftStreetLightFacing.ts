import type { CityRect } from "./cityGen";
import { CITY_SURFACE_CELL_METERS, type CitySurface, type SurfacePoint } from "./citySurface";
import type { DraftGameProp } from "./draftGameProps";

type RoadSurface = Pick<CitySurface, "tiles" | "onSurface">;
const SEARCH_M = 18;
const STEP_M = .25;
const ARM_M = 1.09;
/** +Z is the authored arm direction: yaw is atan2(east, south), as in the gameplay lamp batch. */
export const DRAFT_STREET_LIGHT_ARM_M = ARM_M;
type Heading = { x: number; z: number };
const compass = Array.from({length:48},(_,i) => {
  const a=i*Math.PI/24;
  return {x:Math.sin(a), z:Math.cos(a)};
});
function inside(x:number,z:number,b:CityRect) {
  return x>=b.x0 && x<=b.x1 && z>=b.z0 && z<=b.z1;
}
function project(x:number,z:number,a:SurfacePoint,b:SurfacePoint):Heading | undefined {
  const dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz;
  if(len<1e-8)return;
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/len));
  const ux=a[0]+t*dx-x,uz=a[1]+t*dz-z;
  const d=Math.hypot(ux,uz);
  if(d>1e-5 && d<=SEARCH_M) return {x:ux/d,z:uz/d};
}

export function draftStreetLightFacing(
  prop: Pick<DraftGameProp,"points"|"propAngle"|"propFacing">,
  surface: RoadSurface, buildings: readonly CityRect[] = [],
): { yaw:number; mode:"manual"|"auto"|"fallback"; roadDistanceM?:number } {
  const manual=prop.propAngle??0, legacyManual=manual%360!==0;
  if(prop.propFacing==="manual" || (prop.propFacing!=="auto" && legacyManual))
    return {yaw:manual*Math.PI/180,mode:"manual"};
  const [[x,z]]=prop.points;
  const candidates=[...compass];
  const cell = CITY_SURFACE_CELL_METERS;
  // Add exact face normals (including diagonal streets) rather than snapping
  // yaw to a compass. Ignore roads clipped out of the actual rendered map.
  for(let ix=Math.floor((x-SEARCH_M)/cell);ix<=Math.floor((x+SEARCH_M)/cell);ix++)
    for(let iz=Math.floor((z-SEARCH_M)/cell);iz<=Math.floor((z+SEARCH_M)/cell);iz++)
      for(const polygon of surface.tiles.get(`${ix}:${iz}`)?.asphalt??[])
        polygon.forEach((a,i)=>{const d=project(x,z,a,polygon[(i+1)%polygon.length]); if(d)candidates.push(d);});
  const localBuildings=buildings.filter(b=>b.x0<x+SEARCH_M&&b.x1>x-SEARCH_M&&b.z0<z+SEARCH_M&&b.z1>z-SEARCH_M&&!inside(x,z,b));
  const startOnRoad=surface.onSurface(x,z);
  let nearest:{score:number;d:Heading;first:number}|undefined;
  const seen=new Set<string>();
  for(const d of candidates) {
    const tag=`${d.x.toFixed(4)}:${d.z.toFixed(4)}`;
    if(seen.has(tag))continue;
    seen.add(tag);
    let first=undefined as number|undefined, roadDepth=0, throughBuilding=false;
    // Require a genuine strip of contiguous asphalt; a clipping speck or a
    // single point at a junction can't aim the arm into a side yard.
    for(let r=STEP_M;r<=SEARCH_M;r+=STEP_M){
      const sx=x+d.x*r,sz=z+d.z*r;
      const blocked=localBuildings.some(b=>inside(sx,sz,b));
      if(blocked) {
        if(first!==undefined)break;
        throughBuilding=true;
      }
      if(!blocked && surface.onSurface(sx,sz)) {
        if(first===undefined){
          let lo=r-STEP_M,hi=r;
          for(let i=0;i<6;i++){
            const m=(lo+hi)/2;
            if(surface.onSurface(x+d.x*m,z+d.z*m))hi=m;else lo=m;
          }
          first=hi;
        }
        roadDepth+=STEP_M;
        if(roadDepth>=4.5)break;
      }else if(first!==undefined)break;
    }
    if(first===undefined||roadDepth<.75)continue;
    // The nearest genuine road wins. Within a small tie window aim into
    // its depth, avoiding tangent headings and keeping the lamp over traffic.
    const score=(startOnRoad?0:first)-Math.min(4.5,roadDepth)*.175+
      (throughBuilding?SEARCH_M:0) + (first>ARM_M?0:(1-first/ARM_M)*.04);
    if(!nearest||score<nearest.score-1e-8)nearest={score,d,first};
  }
  if(!nearest)return {yaw:manual*Math.PI/180,mode:"fallback"};
  return {yaw:Math.atan2(nearest.d.x,nearest.d.z),mode:"auto",roadDistanceM:nearest.first};
}
