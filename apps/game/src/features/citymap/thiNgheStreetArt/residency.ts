export const THI_NGHE_FRONTAGE_LOD={acquireM:54, retainM:63, maxDetailed:4, retainBiasM:6} as const;
type Centre = {id:string;x:number;z:number};
/** Bounded spatial activation; not affected by yaw or render order. */
export function selectDetailedFrontages<T extends Centre>(
 centers:readonly T[],x:number,z:number,previous:ReadonlySet<string>,
):T[]{
 const rule=THI_NGHE_FRONTAGE_LOD;
 if(!Number.isFinite(x)||!Number.isFinite(z))return [];
 return centers.flatMap(s=>{
  const d=Math.hypot(x-s.x,z-s.z), held=previous.has(s.id);
  return d<(held?rule.retainM:rule.acquireM)?[{s,priority:d-(held?rule.retainBiasM:0)}]:[];
 }).sort((a,b)=>a.priority-b.priority||a.s.id.localeCompare(b.s.id))
  .slice(0,rule.maxDetailed).map(({s})=>s);
}

/** Medium/High hardware use near-resident detail. Low/compatibility keep the original batches. */
export function useThiNgheFrontage(compatibility:boolean,override?:boolean):boolean {
 return override??!compatibility;
}

/** Match cameras in development without exposing a production renderer bypass. */
export function readThiNgheFrontageOverride(params:URLSearchParams,development:boolean):boolean|undefined {
 const value=development?params.get('thiNgheArt'):null;
 return value==='1'?true:value==='0'?false:undefined;
}
