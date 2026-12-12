import { withNativePropHandles } from '../map-editor/nativeProps';
import { CITY_AVENUE_WIDTH, urbanRoadProfile } from './roadSpec';
import { approvedBinhTayLayout } from "../testbus/openworld/world/binhTayExpansionPlan";
import type { Feature, Point, Snapshot } from '../map-editor/types';
import { DraftEditor, bufferSidewalk } from '../map-editor/model';
import type { City, CityBuilding, CityRect, CityStreet } from './cityGen';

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
  return [{...s,points:e.after.points,widthM:e.after.width??s.widthM}];
 });
 for(const e of plan.edits){
  const f=e.after;
  if(e.before||!f||f.kind!=='road'||f.geometry!=='line'||!f.width)continue;
  streets.push({id:f.id,name:f.label,klass:f.width<5?'alley':f.width>=17?'avenue':'street',points:f.points,widthM:f.width});
  found.add(e.id);
 }
 return {city:{...city,buildings,streets, marketLayout: approvedBinhTayLayout(plan)},found};
}
