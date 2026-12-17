import type { Feature } from '../../map-editor/types';
import { includes } from './geometry';
import { GROUND, ORIGIN_X, ORIGIN_Z, PODIUM, ROOF, TOWERS, toWorld } from './plan';
import { CENTRE_SITE_RING, insideCentreLot } from './site';

export const CENTRE_ID = 'fixed:saigon-centre';
export const CENTRE_PLACE = { name:'Saigon Centre', at:toWorld([-31,1]), area:false, featureId:CENTRE_ID };
export const CENTRE_ROOF = PODIUM.map(toWorld);
export const onCentreGround = (x:number,z:number) =>
  insideCentreLot(x,z) && includes(GROUND.outline,x-ORIGIN_X,z-ORIGIN_Z);

/** Presentation layer only. Keeping these out of DraftEditor preserves the
 * base hash, undo history, user-authored handles and the exact 858 operations. */
export function centreFeatures(): Feature[] {
  const locked = {kind:'protected',geometry:'polygon',locked:true} as const;
  return [
    {...locked,id:CENTRE_ID+':court',label:'Saigon Centre · Plaza',points:CENTRE_SITE_RING,tint:'#918471',height:.16},
    {...locked,id:CENTRE_ID,label:CENTRE_PLACE.name,points:CENTRE_ROOF,tint:'#81aca4',height:ROOF},
    ...TOWERS.map(t=>({...locked,id:CENTRE_ID+':'+t.id,label:'Saigon Centre · '+t.id,
      points:t.base.map(toWorld),height:t.top,tint:t.id==='pasteur'?'#5c8291':'#416975'})),
  ];
}

export function keepOutsideCentre(feature:Feature) {
  if (feature.geometry!=='point' || !feature.points.length) return true;
  if (feature.kind!=='prop' && feature.kind!=='signal' && !feature.id.startsWith('fixed:poi:')) return true;
  return !insideCentreLot(...feature.points[0]);
}
