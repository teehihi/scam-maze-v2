import { PASTEUR_HOUSE_KIT } from '../citymap/pasteurHouseKitPlan';
import type { Feature } from './types';
import type { HouseType } from './houses';

export type GameHouseLook = {asset:HouseType;editorAngle:number;x:number;z:number;width:number;depth:number;height:number;alongFront?:number};
export type StyledHouse = Feature & {gameHouse?:GameHouseLook};
export const synchronizedGameLooks:ReadonlyMap<string,GameHouseLook>=new Map(PASTEUR_HOUSE_KIT.map(lot=>['building:'+lot.id,lot]));
export function supportedGameLooks(baseline:readonly Feature[]):ReadonlyMap<string,GameHouseLook>{
 const indexed=new Map(baseline.filter(f=>f.kind==='building').map(f=>[f.id,f]));
 return new Map([...synchronizedGameLooks].filter(([id,look])=>{
  const f=indexed.get(id);if(!f||f.geometry!=='polygon')return false;
  const xs=f.points.map(p=>p[0]), zs=f.points.map(p=>p[1]);
  return Math.hypot((Math.min(...xs)+Math.max(...xs))/2-look.x,(Math.min(...zs)+Math.max(...zs))/2-look.z)<.1;
 }));
}


/** Game art metadata never rewrites a map footprint, draft operation, or snapshot revision. */
export function decorateGameHouses(features:Feature[],looks:ReadonlyMap<string,GameHouseLook>):StyledHouse[]{
  return features.map(f=>{
    const look=looks.get(f.id);
    if(!look||f.kind!=='building')return f;
    if(f.houseType&&f.houseType!==look.asset)return f; // deliberate user style wins over baseline game art
    return {...f,houseType:look.asset,houseAngle:f.houseAngle??look.editorAngle,gameHouse:look};
  });
}
