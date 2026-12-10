
import type { CityRect, CityStreet } from './cityGen';
import { MARKET_WEST_CURB_X, MARKET_WEST_MOUTHS, MARKET_WEST_ROAD_CAP } from '../testbus/openworld/world/lttMarketMouths';
export const MARKET_WEST_JOIN_X = MARKET_WEST_CURB_X - MARKET_WEST_ROAD_CAP;
const same=(a:number,b:number)=>Math.abs(a-b)<.001;
export function marketWestMouth(street:CityStreet) {
  const end=street.points[1];
  return street.points.length===2 && same(end[0],MARKET_WEST_JOIN_X)
    ? MARKET_WEST_MOUTHS.find(m=>m.streetId===street.id && same(m.z,end[1])) : undefined;
}
export function joinMarketWestRoad(street:CityStreet, solids:readonly CityRect[]): CityStreet {
  if(street.points.length!==2)return street;
  const [[x,z],[end,ez]]=street.points;
  const m=MARKET_WEST_MOUTHS.find(m=>m.streetId===street.id&&same(m.z,z)&&same(z,ez)&&same(street.widthM,m.widthM));
  if(!m || !same(x,-100) || !(same(end,m.oldEndX)||m.streetId==='st-z--29'&&same(end,120)))return street;
  const half=m.widthM/2+m.walkM;
  if(solids.some(r=>r.x0<MARKET_WEST_CURB_X-.01&&r.x1>m.oldEndX+.01&&r.z0<z+half-.01&&r.z1>z-half+.01))return street;
  return {...street,points:[street.points[0],[MARKET_WEST_JOIN_X,z]],pavedTermini:street.pavedTermini?.filter(e=>e!=='end')};
}
