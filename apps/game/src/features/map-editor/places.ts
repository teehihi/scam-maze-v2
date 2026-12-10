import { cityPlan } from '../citymap/cityPlan';
import type { Feature, Point } from './types';

export interface MapPlace { name:string; at:Point; area:boolean; featureId?:string }
const canonical = [
  'fixed:market','fixed:boarding','fixed:residence','fixed:showroom','fixed:landmark',
  'fixed:poi:poi-2160','fixed:poi:poi-2162','fixed:poi:poi-2163','fixed:poi:poi-2165',
  'fixed:poi:venue-tap-hoa-co-ba','fixed:poi:venue-vinhomes-park',
];
/** World coordinates from the existing city plan and the loaded snapshot. */
export function mapPlaces(features:readonly Feature[]): MapPlace[] {
  const byId=new Map(features.map(f=>[f.id,f]));
  const landmarks=canonical.flatMap(id=>{
    const f=byId.get(id); return f?.geometry==='point'&&f.points.length?[{name:f.label,at:f.points[0],area:false,featureId:id}]:[];
  });
  const districts=cityPlan.districts.flatMap(d=>{
    const area=(t:number[])=>(t[2]-t[0])*(t[3]-t[1]);
    const tile=[...d.tiles].sort((a,b)=>area(b)-area(a))[0];
    return tile?[{name:d.ward,at:[(tile[0]+tile[2])/2,(tile[1]+tile[3])/2] as Point,area:true}]:[];
  });
  const water=cityPlan.water.find(a=>a.id==='thi-nghe');
  if(water)districts.push({name:water.name,at:[(water.x0+water.x1)/2,(water.z0+water.z1)/2],area:true});
  return [...landmarks,...districts];
}
