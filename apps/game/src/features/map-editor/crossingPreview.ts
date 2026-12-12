import { ShapeUtils, Vector2 } from 'three';
import { landingLevel, makeClearanceIndex, planCrossingLandings, type CrossingLanding } from '../citymap/cityRoadFurnitureClearance';
import { LTT_MEDIAN_X, lttMedianSpans } from '../citymap/lttMedian';
import { crossingGeometry } from './crosswalk';
import { bufferSidewalk } from './model';
import type { Feature, Point } from './types';

export type CrossingPreview = Feature & { ramp?:CrossingLanding; median?:true };
export const RAMP_COLOR = '#55bda5';
export function previewHeight(f:CrossingPreview, x:number, z:number, top:number, roadY:number) {
  return f.ramp ? roadY + (top-roadY)*landingLevel(f.ramp,x,z) : top;
}

function contains(points:Point[],x:number,z:number) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [ax,az]=points[i], [bx,bz]=points[j];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  }
  return inside;
}

/** Display-only fragments. They pick back to the source feature and never enter
 * the operation history, so moving/deleting the paint restores the original kerb. */
export function crossingPreview(features:readonly Feature[]):CrossingPreview[]{
  const owners=new Set(features.filter(f=>f.owner&&f.geometry==='polygon').map(f=>f.owner));
  const rings=new Map<Feature,Point[]>();
  const index=makeClearanceIndex(features.flatMap(f=>{
    if((f.kind!=='sidewalk'&&f.kind!=='road')||f.geometry==='point'||owners.has(f.id))return [];
    const points=f.geometry==='polygon'?f.points:bufferSidewalk(f.points,f.width??1.6);
    if(points.length<3)return [];
    rings.set(f,points);
    const xs=points.map(p=>p[0]), zs=points.map(p=>p[1]);
    return [{x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),points,kind:f.kind}];
  }));
  const plan=planCrossingLandings(crossingGeometry(features),{
    onSurface:(x,z,type='asphalt')=>index.at(x,z).some(r=>r.kind===(type==='asphalt'?'road':'sidewalk')&&contains(r.points,x,z)),
  });
  const result:CrossingPreview[]=[];
  for(const f of features){
    const points=rings.get(f);
    if(!points||f.kind!=='sidewalk'||f.curbCut){result.push(f);continue;}
    const xs=points.map(p=>p[0]), zs=points.map(p=>p[1]);
    if(!plan.hitsLanding({x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)})){
      result.push(f);continue;
    }
    // Match the runtime's convex input contract for clipping concave paths.
    const pieces:CrossingPreview[]=[];
    for(const triangle of ShapeUtils.triangulateShape(points.map(([x,z])=>new Vector2(x,z)),[])){
      const {flat,ramps}=plan.splitSidewalk(triangle.map(i=>points[i]));
      const add=(poly:readonly (readonly [number,number])[],ramp?:CrossingLanding)=>{
        pieces.push({...f,geometry:'polygon',owner:f.owner??f.id,id:'__landing:'+pieces.length+':'+f.id,
          points:poly.map(([x,z])=>[x,z]),...(ramp?{ramp,tint:RAMP_COLOR}:{})});
      };
      for(const part of flat)add(part);
      for(const {poly,landing} of ramps)add(poly,landing);
    }
    // An unowned path stays in the 3D lookup as a hidden selection/move guide.
    if(!pieces.length||!f.owner)result.push(f);
    result.push(...pieces);
  }
  const road=features.find(f=>f.id==='base:road:337'&&f.kind==='road');
  if(road)for(const [z0,z1] of lttMedianSpans(features))result.push({
    id:'__ltt-median:'+z0,owner:road.id,kind:'road',geometry:'line',label:'Dải phân cách Lý Thái Tổ',
    points:[[LTT_MEDIAN_X,z0],[LTT_MEDIAN_X,z1]],width:.16,tint:'#e1b96a',median:true,
  });
  return result;
}
