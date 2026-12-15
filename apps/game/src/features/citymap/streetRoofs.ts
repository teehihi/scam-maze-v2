import { HOUSES, isHouseType } from "../map-editor/houses";
import { footprintBounds, type DraftCityPlan, type DraftEdit } from "./draftCityPlan";
import { draftHouseVisual } from "./draftHouseSet";
import type { CityRect } from "./cityGen";
import roofs from "./streetRoofs.json";

type Block = CityRect & {heightM:number};

/** Follow the translation applied to native near and far meshes. An
 * explicitly deleted shell must also leave the wind and lighting surveys. */
export function nativeSurveyShift(edit?: DraftEdit) {
  if (!edit) return {x:0,z:0};
  if (!edit.after || !edit.before) return;
  const a=footprintBounds(edit.before.points), b=footprintBounds(edit.after.points);
  return {x:(b.x0+b.x1-a.x0-a.x1)*.5,z:(b.z0+b.z1-a.z0-a.z1)*.5};
}

/** Only new GLB houses are absent from the procedural building list. Keep
 * the editor footprint for gameplay. Weather sees the upper envelope from
 * the original opaque triangles, including open yards and recessed soffits.
 */
export function editedRoofs(
  plan: DraftCityPlan,
  ground: (x:number,z:number)=>number,
  variants=false,
): Block[] {
  const result: Block[]=[];
  for(const {after:f,before} of plan.edits) {
    if(before || f?.kind!=="building" || !isHouseType(f.houseType))continue;
    const spec=HOUSES[f.houseType], angle=f.houseAngle??0;
    const x=f.points.reduce((s,p)=>s+p[0],0)/f.points.length;
    const z=f.points.reduce((s,p)=>s+p[1],0)/f.points.length;
    const base=.012+ground(x,z);
    const alternate=draftHouseVisual(f,variants);
    const height=alternate?.visualHeight??f.height??spec.h;
    if (alternate || angle%90 || !Object.hasOwn(roofs.sections,f.houseType)) {
      result.push({...footprintBounds(f.points),heightM:base+height});
      continue;
    }
    const yaw=Math.PI-angle*Math.PI/180;
    const c=Math.round(Math.cos(yaw)), s=Math.round(Math.sin(yaw));
    const key=f.houseType as keyof typeof roofs.sections;
    // Local +Z is the front face, matching mountDraftDetails.
    for(const [a,b,r,t,y] of roofs.sections[key]) {
      const u0=spec.w*(a/roofs.width-.5), u1=spec.w*(b/roofs.width-.5);
      const v0=spec.d*(r/roofs.depth-.5), v1=spec.d*(t/roofs.depth-.5);
      const x0=x+c*u0+s*v0,x1=x+c*u1+s*v1,z0=z-s*u0+c*v0,z1=z-s*u1+c*v1;
      result.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),
        z0:Math.min(z0,z1),z1:Math.max(z0,z1),heightM:base+height*y/10000});
    }
  }
  return result;
}
