import { subtractPavement } from './sidewalkCuts';
import type { Bounds, Feature, Point } from './types';
 
export type RoadSurfaceRun={road:Feature;run:Point[];surface:Feature};
type Buffer=(points:Point[],width:number,side?:'left'|'right'|'both',offset?:number)=>Point[];
export const roadSidewalkWidth=(roadWidth:number)=>roadWidth<4?1.15:roadWidth<7?1.5:1.85;
 
function bounds(points:Point[]):Bounds{
  const b:Bounds=[Infinity,Infinity,-Infinity,-Infinity];
  for(const [x,z] of points){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z);}
  return b;
}
const meets=(a:Bounds,b:Bounds)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const overlapMouth=.22;
 
export function roadSidewalkRings(run:Point[],width:number,buffer:Buffer):Point[][]{
  if(run.length<2)return [];
  const extend=(p:Point,q:Point):Point=>{const x=p[0]-q[0],z=p[1]-q[1],n=Math.hypot(x,z);return n?[p[0]+x/n*overlapMouth,p[1]+z/n*overlapMouth]:p;};
  const p=[extend(run[0],run[1]),...run.slice(1,-1),extend(run.at(-1)!,run.at(-2)!)];
  return (['left','right'] as const).map(side=>buffer(p,roadSidewalkWidth(width),side,width/2));
}
 
/** Both curb strips follow the drafted road, and stop at the next road's asphalt.
 * Existing sidewalk ends bordering the opening stay in place to meet those strips. */
export function connectDraftSidewalks(active:Feature[],runs:RoadSurfaceRun[],buffer:Buffer):Feature[]{
  if(!runs.length)return active;
  const ownedRoads=new Set(active.filter(f=>f.kind==='road'&&f.geometry==='polygon'&&f.owner).map(f=>f.owner));
  const roadCuts=active.flatMap(f=>{
    if(f.kind!=='road'||f.geometry==='point'||ownedRoads.has(f.id))return [];
    const points=f.geometry==='polygon'?f.points:buffer(f.points,f.width??4);
    return points.length>=3?[{points,box:bounds(points),owner:f.owner??f.id}]:[];
  });
  const surfaceCuts=runs.map(({surface})=>({points:surface.points,box:bounds(surface.points),owner:surface.owner}));
  const exactWalks=new Set(active.filter(f=>f.kind==='sidewalk'&&f.geometry==='polygon'&&f.owner).map(f=>f.owner));
  const trim=(ring:Point[],cuts:{points:Point[];box:Bounds;owner?:string}[])=>{
    const box=bounds(ring);
    return cuts.filter(c=>meets(box,c.box)).reduce((parts,c)=>{
      if(parts.length>=128)return parts;
      return parts.flatMap(p=>subtractPavement(p,c.points));
    },[ring]);
  };
  const out=active.flatMap(f=>{
    if(f.kind!=='sidewalk'||f.sidewalkErase||f.geometry==='point'||exactWalks.has(f.id))return [f];
    const polygon=f.geometry==='polygon'?f.points:buffer(f.points,f.width??1.6);
    if(polygon.length<3)return [f];
    const parts=trim(polygon,surfaceCuts);
    if(parts.length===1&&parts[0]===polygon)return [f];
    return parts.map((points,i):Feature=>({...f,id:'__road-mouth:'+i+':'+f.id,owner:f.owner??f.id,
      geometry:'polygon',points,width:undefined,locked:true}));
  });
  for(const {road,run,surface} of runs){
    for(const [side,ring] of roadSidewalkRings(run,road.width??4,buffer).entries()){
      if(ring.length<3)continue;
      for(const [i,points] of trim(ring,roadCuts.filter(c=>c.owner!==road.id)).entries())out.push({
        id:'__road-sidewalk:'+surface.id+':'+side+':'+i, kind:'sidewalk', geometry:'polygon',
        owner:road.id, label:'Vỉa hè · '+road.label, points, locked:true,
      });
    }
  }
  return out;
}
