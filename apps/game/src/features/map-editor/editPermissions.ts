import type { Feature } from './types';

// Exact solids of Alex's two-storey room block in this v2 baseline. Nearby Lý Thái Tổ shells are not included.
const alexSolids=new Set(['base:building:2445','base:building:2446','base:building:2447']);
export const isAlexBoarding=(id:string)=>alexSolids.has(id);
export function isEditableFeature(f:Feature){
 return !isAlexBoarding(f.id)&&f.kind!=='water'&&f.kind!=='protected'&&(!f.locked||f.kind==='building'||(f.kind==='road'||f.kind==='crosswalk'||f.kind==='sidewalk'||f.kind==='signal')&&!f.owner);
}
