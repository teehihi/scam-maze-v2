import { withNativePropHandles } from '../map-editor/nativeProps';
import { CITY_AVENUE_WIDTH, urbanRoadProfile } from './roadSpec';
import { approvedBinhTayLayout } from "../testbus/openworld/world/binhTayExpansionPlan";
import type { Feature, Point, Snapshot } from '../map-editor/types';
import { DraftEditor, bufferSidewalk } from '../map-editor/model';
import type { City, CityBuilding, CityRect, CityStreet } from './cityGen';
import { rasterize } from './cityGen';
import { buildUrbanStreetPlan } from './cityUrbanNetwork';
import { REAL_WORLD_RECTS } from './realWorldFootprint';
import { CENTRE_LOT, hasCentreBoundary, insideCentreLot } from './saigonCentre/site';
import { onCentreGround } from './saigonCentre/map';

export type DraftEdit = { id:string; before?:Feature; after?:Feature };
export type DraftCityPlan = {
  base:string; editCount:number; conflicts:ReturnType<DraftEditor['conflicts']>;
  edits:DraftEdit[]; pavement:{id:string;kind:'asphalt'|'sidewalk';points:Point[]}[];
};

export function compileDraftCity(snapshot:Snapshot,text:string):DraftCityPlan{
  const editor=new DraftEditor(withNativePropHandles(snapshot));
  const before=new Map(editor.features.map(f=>[f.id,f]));
  editor.importDraft(text);
  if(editor.protectedImportCount)throw new Error('Draft changes a protected boarding house');
  const stable=JSON.parse(editor.exportDraft()) as {ops:Array<{id?:string;feature?:Feature}>};
  const after=new Map(editor.features.map(f=>[f.id,f]));
  const edits=stable.ops.map(op=>{
    const id=op.id??op.feature!.id;
    const source=before.get(id), target=after.get(id);
    // Preserve the native traffic profile in the compiled plan; widening paint
    // alone is not an instruction to change the underlying traffic graph.
    if (id.startsWith('road:') && source?.kind==='road' && source.width) {
      const widthM=source.width;
      const profile=urbanRoadProfile({id:id.slice(5),widthM,
        klass:id.startsWith('road:hem-')?'alley':widthM>=CITY_AVENUE_WIDTH?'avenue':'street'});
      const info={laneProfileWidthM:widthM,lanesPerDirection:profile.lanesPerDirection,signalPolicy:profile.signals};
      return {id,before:{...source,...info},after:target&&{...target,...info}};
    }
    return {id,before:source,after:target};
  });
  const effective=editor.effectiveFeatures();
  const withPolygons=new Set(effective.filter(f=>f.owner&&f.geometry==='polygon').map(f=>f.owner));
  const pavement:DraftCityPlan['pavement']=[];
  for(const f of effective){
    if((f.kind!=='road'&&f.kind!=='sidewalk')||f.geometry==='point'||withPolygons.has(f.id))continue;
    const points=f.geometry==='polygon'?f.points:bufferSidewalk(f.points,f.width??1.6);
    if(points.length>=3)pavement.push({id:f.id,kind:f.kind==='road'?'asphalt':'sidewalk',points});
  }
  return {base:snapshot.base,editCount:edits.length,conflicts:editor.conflicts(),edits,pavement};
}

export function footprintBounds(points:readonly Point[]):CityRect{
  return {x0:Math.min(...points.map(p=>p[0])),x1:Math.max(...points.map(p=>p[0])),
    z0:Math.min(...points.map(p=>p[1])),z1:Math.max(...points.map(p=>p[1]))};
}

/** Keep gameplay object identities and materials on edited generated parcels. */
export function withDraftCity(city:City,plan:DraftCityPlan){
 const edits=new Map(plan.edits.map(e=>[e.id,e]));
 const found=new Set<string>();
 const buildings=city.buildings.flatMap((b):CityBuilding[]=>{
  const e=edits.get('building:'+b.id);
  if(!e)return [b];
  found.add(e.id);
  if(!e.after)return [];
  return [{...b,...footprintBounds(e.after.points),heightM:e.after.height??b.heightM}];
 });
 const streets=city.streets.flatMap((s):CityStreet[]=>{
  const e=edits.get('road:'+s.id);
  if(!e)return [s];
  found.add(e.id);
  if(!e.after)return [];
  return [{...s,name:e.after.label || s.name,points:e.after.points,widthM:e.after.width??s.widthM}];
 });
 for(const e of plan.edits){
  const f=e.after;
  if(e.before||!f||f.kind!=='road'||f.geometry!=='line'||!f.width)continue;
  streets.push({id:f.id,name:f.label,klass:f.width<5?'alley':f.width>=17?'avenue':'street',points:f.points,widthM:f.width});
  found.add(e.id);
 }
 const saigonCentre = hasCentreBoundary(id => edits.get(id)?.after);
 const outside = ({x,z}:{x:number;z:number}) => !insideCentreLot(x,z);
 // The layout worker produces the original city. Its street index and cell
 // occupancy include the retired road and the buildings removed in this edit.
 const urbanRoadPlan = city.urbanRoadPlan && buildUrbanStreetPlan(streets,{frame:city.frame,authored:REAL_WORLD_RECTS});
 const walk = city.walk && rasterize({...city, buildings}, city.walk.step);
 if (walk && saigonCentre) {
   // Pedestrian routes outdoors must stop at the actual façade. Shoppers
   // move on the separate seven-level circulation graph.
   const {frame}=city, {step,nx,nz,cells}=walk;
   const i0=Math.max(0,Math.floor((CENTRE_LOT.x0-frame.x0)/step)), i1=Math.min(nx,Math.ceil((CENTRE_LOT.x1-frame.x0)/step));
   const j0=Math.max(0,Math.floor((CENTRE_LOT.z0-frame.z0)/step)), j1=Math.min(nz,Math.ceil((CENTRE_LOT.z1-frame.z0)/step));
   for(let j=j0;j<j1;j++) for(let i=i0;i<i1;i++)
     if(onCentreGround(frame.x0+(i+.5)*step,frame.z0+(j+.5)*step))cells[j*nx+i]=1;
 }
 return {city:{...city,buildings,streets,walk,urbanRoadPlan,saigonCentre,
    props:saigonCentre ? city.props.filter(outside) : city.props,
    pois:saigonCentre ? city.pois.filter(outside) : city.pois,
    marketLayout: approvedBinhTayLayout(plan)},found};
}
