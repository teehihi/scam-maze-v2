
import { ROAD_WIDTH } from '../simulation/boarding';
export const MARKET_WEST_CURB_X = -ROAD_WIDTH;
export const MARKET_WEST_ROAD_CAP = .075;
export const MARKET_WEST_MOUTHS = [
  {streetId:'st-z--176', z:-175.88833810435608, widthM:12.8, walkM:1.6, oldEndX:-28},
  {streetId:'st-z--29', z:-29.00141220120713, widthM:7.2, walkM:1.6, oldEndX:-29.475},
] as const;
export function atMarketWestMouth(z:number,padding=0) {
  return MARKET_WEST_MOUTHS.some(m=>Math.abs(z-m.z)<m.widthM/2+m.walkM+padding);
}
export function marketWestWalkSpans(z0:number,z1:number): [number,number][] {
  const result:[number,number][]=[]; let from=z0;
  for(const m of MARKET_WEST_MOUTHS){
    const half=m.widthM/2+m.walkM;
    const a=Math.max(z0,m.z-half), b=Math.min(z1,m.z+half);
    if(b<=a)continue;
    if(a>from)result.push([from,a]);
    from=Math.max(from,b);
  }
  if(z1>from)result.push([from,z1]);
  return result;
}
